'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  Calendar,
  Camera,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileText,
  Medal,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  CertificateRecord,
  ContentStatus,
  CustomTypeRecord,
  PortalDatabaseState,
  ProgramParticipant,
  ProgramResult,
  ResultGrade,
  ResultPosition,
  UserProfile,
} from '@/lib/types';
import {
  calculateResultPoints,
  filterProgramResults,
  getIndiaDateISO,
} from '@/lib/portal-logic';
import { resolveCertificateCandidateAvatar } from '@/lib/certificate-layout';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import CertificatePreviewModal, { downloadCertificateAsPdf } from './CertificateModalAndPdf';
import SelectWithCustom from './SelectWithCustom';
import { SafeImage } from './SafeImage';

export interface ProgramResultsViewProps {
  currentUser: UserProfile;
  state: PortalDatabaseState;
  programResults?: ProgramResult[];
  customTypes?: CustomTypeRecord[];
  onMutate: (payload: Record<string, unknown>) => Promise<{ ok: boolean; error?: string }>;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  onAddNewCustomType?: (module: string, name: string) => void;
}

const DEFAULT_CATEGORIES = ['Debate', 'Quiz', 'Cultural', 'Sports', 'Academic', 'General'];
const POSITIONS: ResultPosition[] = ['1st Place', '2nd Place', '3rd Place', 'None'];
const GRADES: ResultGrade[] = ['A', 'B', 'None'];
const AWARD_PRESETS = [
  'None',
  'Best Performer',
  'Best Speaker',
  'Special Jury Award',
  'Excellence Award',
  'Most Creative',
  'Distinction Award',
];

export function ProgramResultsView({
  currentUser,
  state,
  onMutate,
  showToast,
}: ProgramResultsViewProps) {
  const isAdmin = currentUser.role === 'admin';
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingResult, setEditingResult] = useState<ProgramResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form states
  const [programName, setProgramName] = useState('');
  const [programVenue, setProgramVenue] = useState('');
  const [description, setDescription] = useState('');
  const [programDate, setProgramDate] = useState(() => getIndiaDateISO());
  const [publicationDate, setPublicationDate] = useState(() => getIndiaDateISO());
  const [status, setStatus] = useState<ContentStatus>('published');
  const [participants, setParticipants] = useState<ProgramParticipant[]>([]);

  // Searchable student dropdown & custom candidate state
  const [studentSearch, setStudentSearch] = useState('');
  const [customCandidateName, setCustomCandidateName] = useState('');
  const [customCandidateDept, setCustomCandidateDept] = useState('');
  const [customCandidateAvatar, setCustomCandidateAvatar] = useState('');
  const rowCounterRef = useRef(0);

  // Certificate preview modal state
  const [previewCertificate, setPreviewCertificate] = useState<CertificateRecord | null>(null);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'PROGRAM' | 'STUDENT_RESULT';
    id: string;
    title: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const registeredStudents = useMemo(
    () => (state.users || []).filter((u) => u.role === 'student'),
    [state.users]
  );

  const customCategories = useMemo(() => {
    const custom = (state.customTypes || [])
      .filter((ct: CustomTypeRecord) => ct.module === 'programResults')
      .map((ct: CustomTypeRecord) => ct.name);
    return Array.from(new Set([...DEFAULT_CATEGORIES, ...custom]));
  }, [state.customTypes]);

  const filteredResults = useMemo(() => {
    return filterProgramResults(state.programResults || [], {
      query: searchQuery,
      category: categoryFilter,
      userRole: currentUser.role,
    });
  }, [state.programResults, searchQuery, categoryFilter, currentUser.role]);

  const filteredStudentCandidates = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return registeredStudents.filter((s) => {
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q)
      );
    });
  }, [registeredStudents, studentSearch]);

  const openCreateModal = () => {
    setEditingResult(null);
    setProgramName('');
    setProgramVenue('');
    setDescription('');
    setProgramDate(getIndiaDateISO());
    setPublicationDate(getIndiaDateISO());
    setStatus('published');
    setParticipants([]);
    setStudentSearch('');
    setCustomCandidateName('');
    setCustomCandidateDept('');
    setModalOpen(true);
  };

  const openEditModal = (res: ProgramResult) => {
    setEditingResult(res);
    setProgramName(res.programName);
    setProgramVenue(res.programVenue || res.venue || '');
    setDescription(res.description);
    setProgramDate(res.programDate);
    setPublicationDate(res.publicationDate || res.programDate);
    setStatus(res.status);
    setParticipants(
      (res.participants || []).map((p) => {
        const calc = calculateResultPoints(p.position, p.grade);
        return {
          ...p,
          position: calc.position,
          grade: calc.grade,
          positionPoints: calc.positionPoints,
          gradePoints: calc.gradePoints,
          totalPoints: calc.totalPoints,
          award: p.award || '',
          isCustomCandidate: Boolean(p.isCustomCandidate || !p.studentUid),
        };
      })
    );
    setStudentSearch('');
    setCustomCandidateName('');
    setCustomCandidateDept('');
    setModalOpen(true);
  };

  const handleSelectStudentForProgram = (student: UserProfile) => {
    const defaultPos: ResultPosition =
      participants.length === 0
        ? '1st Place'
        : participants.length === 1
        ? '2nd Place'
        : participants.length === 2
        ? '3rd Place'
        : 'None';
    const defaultGrade: ResultGrade = 'A';
    const calc = calculateResultPoints(defaultPos, defaultGrade);
    rowCounterRef.current += 1;
    const seq = rowCounterRef.current;

    setParticipants((prev) => [
      ...prev,
      {
        id: `sr_${Date.now()}_${seq}_${prev.length}`,
        studentUid: student.uid,
        studentId: student.studentId,
        studentAvatar: student.avatarUrl,
        studentDepartment: student.department,
        name: student.fullName,
        position: calc.position,
        grade: calc.grade,
        positionPoints: calc.positionPoints,
        gradePoints: calc.gradePoints,
        totalPoints: calc.totalPoints,
        award: '',
        isCustomCandidate: false,
        remarks: '',
        isWinner: calc.position === '1st Place',
      },
    ]);
  };

  const handleAddCustomCandidate = () => {
    const cleanName = customCandidateName.trim();
    if (!cleanName) {
      showToast('Please type a candidate name to add.', 'error');
      return;
    }
    const cleanDept = customCandidateDept.trim();
    const defaultPos: ResultPosition =
      participants.length === 0
        ? '1st Place'
        : participants.length === 1
        ? '2nd Place'
        : participants.length === 2
        ? '3rd Place'
        : 'None';
    const defaultGrade: ResultGrade = 'A';
    const calc = calculateResultPoints(defaultPos, defaultGrade);
    rowCounterRef.current += 1;
    const seq = rowCounterRef.current;

    setParticipants((prev) => [
      ...prev,
      {
        id: `sr_${Date.now()}_${seq}_${prev.length}`,
        studentUid: '',
        studentId: cleanDept || 'Custom Candidate',
        studentAvatar: customCandidateAvatar || undefined,
        studentDepartment: cleanDept || 'DHBC – 11th Batch',
        name: cleanName,
        position: calc.position,
        grade: calc.grade,
        positionPoints: calc.positionPoints,
        gradePoints: calc.gradePoints,
        totalPoints: calc.totalPoints,
        award: '',
        isCustomCandidate: true,
        remarks: '',
        isWinner: calc.position === '1st Place',
      },
    ]);
    setCustomCandidateName('');
    setCustomCandidateDept('');
    setCustomCandidateAvatar('');
  };

  const handleCandidatePhotoFile = (
    file: File | undefined,
    onLoaded: (dataUrl: string) => void
  ) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (JPG, PNG, or WEBP).', 'error');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      showToast('Photo must be smaller than 4 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const updateParticipant = (idx: number, patch: Partial<ProgramParticipant>) => {
    setParticipants((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const next = { ...item, ...patch };
        const calc = calculateResultPoints(next.position, next.grade);
        return {
          ...next,
          position: calc.position,
          grade: calc.grade,
          positionPoints: calc.positionPoints,
          gradePoints: calc.gradePoints,
          totalPoints: calc.totalPoints,
          isWinner: calc.position === '1st Place',
        };
      })
    );
  };

  const removeParticipantRow = (idx: number) => {
    setParticipants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!programName.trim()) {
      showToast('Program name is required.', 'error');
      return;
    }
    if (participants.length === 0) {
      showToast('Please select at least one participating student.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await onMutate({
        action: 'SAVE_PROGRAM_RESULT',
        id: editingResult?.id,
        programName,
        programVenue,
        description,
        programDate,
        publicationDate,
        category: editingResult?.category || 'General',
        status,
        participants,
      });

      if (res.ok) {
        showToast(
          editingResult
            ? 'Program result updated! Student points and certificates recalculated.'
            : 'Official program result published! Points and certificates generated automatically.',
          'success'
        );
        setModalOpen(false);
      } else {
        showToast(res.error || 'Failed to save program result.', 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmAndExecuteDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      if (deleteTarget.type === 'PROGRAM') {
        const res = await onMutate({
          action: 'DELETE_PROGRAM_RESULT',
          programResultId: deleteTarget.id,
        });
        if (res.ok) {
          showToast(
            'Program result deleted. Associated student points and certificates were deducted.',
            'success'
          );
        } else {
          showToast(res.error || 'Failed to delete program result.', 'error');
        }
      } else {
        const res = await onMutate({
          action: 'DELETE_STUDENT_RESULT',
          resultId: deleteTarget.id,
        });
        if (res.ok) {
          showToast('Student result removed and points adjusted.', 'success');
        } else {
          showToast(res.error || 'Failed to delete student result.', 'error');
        }
      }
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const findCertificateForParticipant = (
    prog: ProgramResult,
    p: ProgramParticipant
  ): CertificateRecord => {
    const existing =
      (state.certificates || []).find(
        (c) =>
          (p.certificateId && c.id === p.certificateId) ||
          (p.id && c.resultId === p.id)
      ) ||
      (state.certificates || []).find(
        (c) =>
          !p.isCustomCandidate &&
          c.programId === prog.id &&
          p.studentUid &&
          c.studentUid === p.studentUid
      );
    if (existing) {
      const resolvedAvatar = resolveCertificateCandidateAvatar(
        { ...existing, studentAvatar: existing.studentAvatar || p.studentAvatar },
        state
      );
      return {
        ...existing,
        studentAvatar: resolvedAvatar || undefined,
        award: existing.award || p.award,
        programVenue: existing.programVenue || prog.programVenue || prog.venue,
      };
    }

    const calc = calculateResultPoints(p.position, p.grade);
    const resolvedAvatar = resolveCertificateCandidateAvatar(
      {
        id: p.certificateId || `cert_${prog.id}_${p.id}`,
        resultId: p.id,
        programId: prog.id,
        studentUid: p.studentUid || '',
        studentAvatar: p.studentAvatar,
      },
      state
    );
    return {
      id: p.certificateId || `cert_${prog.id}_${p.id}`,
      certificateNumber: `ALN-CERT-2026-${p.id.slice(-4).toUpperCase()}`,
      resultId: p.id,
      programId: prog.id,
      programName: prog.programName,
      programCategory: prog.category,
      programDate: prog.programDate,
      programVenue: prog.programVenue || prog.venue,
      publicationDate: prog.publicationDate || prog.programDate,
      studentUid: p.studentUid || '',
      studentId: p.studentId || 'AN-2026',
      studentName: p.name,
      studentAvatar: resolvedAvatar || undefined,
      studentDepartment: p.studentDepartment || 'AL-NIBRAS Scholar',
      position: calc.position,
      grade: calc.grade,
      award: p.award,
      positionPoints: calc.positionPoints,
      gradePoints: calc.gradePoints,
      totalPoints: calc.totalPoints,
      authorizedByName: state.certificateSettings?.authorizedByName || 'SUPER ADMIN',
      authorizedByDesignation:
        state.certificateSettings?.authorizedByDesignation ||
        'Director General · AL-NIBRAS Class Union',
      unionName: state.certificateSettings?.unionName || 'AL-NIBRAS Class Union',
      qrVerificationCode: `https://alnibras-union.edu/verify/${prog.id}-${p.id}`,
      status: 'active',
      createdAt: prog.createdAt,
      updatedAt: prog.updatedAt,
    };
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#0A2240] text-white rounded-xl p-6 border border-[#14B8A6]/30 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[#14B8A6] text-xs font-bold uppercase tracking-widest mb-1">
            <Trophy className="w-4 h-4 text-[#F58B00]" /> Official Result, Automatic Points &amp; Certificate Engine
          </div>
          <h2 className="font-serif text-2xl font-bold">
            Program Results &amp; Honors Conferment
          </h2>
          <p className="text-slate-300 text-sm mt-1">
            {isAdmin
              ? 'Publish competition results for registered students. Position points (1st=3, 2nd=2, 3rd=1) and Grade points (A=5, B=3) are calculated automatically with instant A4 certificate generation.'
              : 'Explore official union competition rankings, automatic merit points, and verified digital certificates.'}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openCreateModal}
            data-testid="open-publish-result-modal"
            className="inline-flex items-center gap-2 bg-[#F58B00] hover:bg-[#EA580C] text-[#0A2240] font-bold px-5 py-2.5 rounded-lg text-sm transition-all shadow-md shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Publish New Program Result
          </button>
        )}
      </div>

      {/* Automatic Point Formula Reference Strip */}
      <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0A2240] dark:text-white">
          <Sparkles className="w-4 h-4 text-[#F58B00]" /> Official Point Calculation Formula:
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 font-semibold">
            1st Place = 3 pts
          </span>
          <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-semibold">
            2nd Place = 2 pts
          </span>
          <span className="px-2.5 py-1 rounded-md bg-[#FFF7ED] dark:bg-orange-950/40 border border-[#FED7AA] dark:border-orange-900 text-[#EA580C] dark:text-[#F58B00] font-semibold">
            3rd Place = 1 pt
          </span>
          <span className="text-slate-400 font-bold">+</span>
          <span className="px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 font-semibold">
            A Grade = 5 pts
          </span>
          <span className="px-2.5 py-1 rounded-md bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-[#0A7C7E] dark:text-[#14B8A6] font-semibold">
            B Grade = 3 pts
          </span>
          <span className="text-slate-400 font-bold">=</span>
          <span className="px-2.5 py-1 rounded-md bg-[#0A2240] text-[#F58B00] font-mono font-bold tabular-nums">
            Max 8 pts / Program
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-[#0D1F38] rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] p-4 flex flex-col sm:flex-row gap-3 items-center justify-between shadow-xs">
        <div className="relative w-full sm:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search programs, winners, student names, or categories..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-white focus:outline-none focus:border-[#0A7C7E]"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-[#0A2240] text-white'
                : 'bg-[#F8FAFC] dark:bg-[#061325] text-[#475569] dark:text-[#94A3B8] hover:bg-slate-200/70'
            }`}
          >
            All Categories
          </button>
          {customCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#0A2240] text-white'
                  : 'bg-[#F8FAFC] dark:bg-[#061325] text-[#475569] dark:text-[#94A3B8] hover:bg-slate-200/70'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Results List */}
      {filteredResults.length === 0 ? (
        <div className="bg-white dark:bg-[#0D1F38] rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] p-12 text-center">
          <Trophy className="w-10 h-10 text-[#0A7C7E] mx-auto mb-3 opacity-60" />
          <h3 className="font-serif text-lg font-bold text-[#0A2240] dark:text-white">No Program Results Found</h3>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-1">
            No program results match your current filter criteria.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {filteredResults.map((res) => (
            <div
              key={res.id}
              data-testid={`program-result-card-${res.id}`}
              className="bg-white dark:bg-[#0D1F38] rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
            >
              <div className="p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-[#0A7C7E]/10 text-[#0A7C7E] dark:text-[#14B8A6] text-xs font-bold uppercase tracking-wider">
                        {res.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-[#64748B] dark:text-[#94A3B8] font-mono">
                        <Calendar className="w-3.5 h-3.5" /> Program: {res.programDate}
                      </span>
                      {res.publicationDate && (
                        <span className="inline-flex items-center gap-1 text-xs text-[#0A7C7E] dark:text-[#14B8A6] font-mono">
                          · Published: {res.publicationDate}
                        </span>
                      )}
                      {isAdmin && (
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${
                            res.status === 'published'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {res.status}
                        </span>
                      )}
                    </div>
                    <h3 className="font-serif text-xl font-bold text-[#0A2240] dark:text-white">
                      {res.programName}
                    </h3>
                    <p className="text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">{res.description}</p>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(res)}
                        data-testid={`edit-program-result-${res.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] text-xs font-semibold text-[#0A2240] dark:text-white hover:bg-[#F8FAFC] dark:hover:bg-white/5 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-[#0A7C7E]" /> Edit Result
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            type: 'PROGRAM',
                            id: res.id,
                            title: res.programName,
                          })
                        }
                        data-testid={`delete-program-result-${res.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-950/30 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-100 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  )}
                </div>

                {/* Winner Highlight Banner */}
                {res.winnerSummary && (
                  <div className="bg-[#F8FAFC] dark:bg-[#061325] border border-[#0A7C7E]/30 rounded-lg p-3.5 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#F58B00] text-[#0A2240] flex items-center justify-center shrink-0">
                      <Medal className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-[#0A7C7E] dark:text-[#14B8A6]">
                        Official Honors Summary
                      </div>
                      <div className="text-sm font-bold text-[#0A2240] dark:text-white">{res.winnerSummary}</div>
                    </div>
                  </div>
                )}

                {/* Participating Students, Points & Certificates Table */}
                {res.participants && res.participants.length > 0 && (
                  <div className="border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl overflow-hidden">
                    <div className="bg-[#F8FAFC] dark:bg-[#061325] px-4 py-2.5 border-b border-[#E2E8F0] dark:border-[#1E3A5F] flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#0A2240] dark:text-white">
                        Student Standings, Automatic Points &amp; Digital Certificates (
                        {res.participants.length})
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                            <th className="py-2.5 px-4">Student Scholar</th>
                            <th className="py-2.5 px-3">Position</th>
                            <th className="py-2.5 px-3">Grade</th>
                            <th className="py-2.5 px-3">Award</th>
                            <th className="py-2.5 px-3">Points Breakdown</th>
                            <th className="py-2.5 px-3">Total Points</th>
                            <th className="py-2.5 px-4 text-right">Certificate &amp; Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E3A5F] text-sm">
                          {res.participants.map((p) => {
                            const calc = calculateResultPoints(p.position, p.grade);
                            const cert = findCertificateForParticipant(res, p);
                            const cleanAward = (p.award || '').trim();
                            const hasAward = Boolean(cleanAward && cleanAward.toLowerCase() !== 'none');
                            return (
                              <tr key={p.id} className="hover:bg-[#F8FAFC] dark:hover:bg-white/5 transition-colors">
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-full bg-[#0A2240] text-[#14B8A6] flex items-center justify-center font-serif font-bold text-xs shrink-0">
                                      {p.name.charAt(0)}
                                    </div>
                                    <div>
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-semibold text-[#0A2240] dark:text-white">{p.name}</span>
                                        {(p.isCustomCandidate || !p.studentUid) && (
                                          <span className="px-1.5 py-0.5 rounded bg-teal-50 dark:bg-teal-950/50 text-[#0A7C7E] dark:text-[#14B8A6] text-[10px] font-semibold">
                                            Custom
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                                        {p.studentId || (p.isCustomCandidate ? 'Custom Candidate' : 'AN-SCHOLAR')}
                                        {p.remarks ? ` · ${p.remarks}` : ''}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3 px-3">
                                  <span
                                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold ${
                                      calc.position === '1st Place'
                                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                        : calc.position === '2nd Place'
                                        ? 'bg-slate-200 text-slate-900'
                                        : calc.position === '3rd Place'
                                        ? 'bg-[#FFF7ED] text-[#EA580C] border border-[#FED7AA]'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    {calc.position === 'None' ? 'None' : calc.position}
                                  </span>
                                </td>
                                <td className="py-3 px-3">
                                  <span
                                    className={`inline-flex px-2.5 py-0.5 rounded-md text-xs font-bold ${
                                      calc.grade === 'A'
                                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                        : calc.grade === 'B'
                                        ? 'bg-teal-50 text-[#0A7C7E] border border-[#14B8A6]/40'
                                        : 'bg-slate-100 text-[#334155] border border-slate-200'
                                    }`}
                                  >
                                    {calc.grade === 'None' ? 'None' : `${calc.grade} Grade`}
                                  </span>
                                </td>
                                <td className="py-3 px-3">
                                  {hasAward ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold bg-[#FFF7ED] dark:bg-orange-950/30 text-[#EA580C] dark:text-[#F58B00] border border-[#FED7AA] dark:border-orange-800/50">
                                      <Award className="w-3 h-3 shrink-0" />
                                      {cleanAward}
                                    </span>
                                  ) : (
                                    <span className="text-xs text-[#94A3B8]">—</span>
                                  )}
                                </td>
                                <td className="py-3 px-3 font-mono text-xs text-[#475569] dark:text-[#94A3B8] tabular-nums">
                                  Pos ({calc.positionPoints}) + Grade ({calc.gradePoints})
                                </td>
                                <td className="py-3 px-3">
                                  <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#0A2240] text-[#F58B00] font-mono text-xs font-bold tabular-nums">
                                    +{calc.totalPoints} pts
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setPreviewCertificate(cert)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-white dark:bg-[#061325] hover:bg-[#F8FAFC] text-xs font-semibold text-[#0A2240] dark:text-white transition-colors cursor-pointer"
                                      title="Preview Official Certificate"
                                    >
                                      <Eye className="w-3.5 h-3.5 text-[#0A7C7E]" /> Preview
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        downloadCertificateAsPdf(
                                          cert,
                                          state.certificateSettings,
                                          state.branding,
                                          {
                                            fallbackVenue: res.programVenue || res.venue,
                                            candidateAvatar: cert.studentAvatar,
                                          }
                                        )
                                      }
                                      data-testid={`download-cert-${p.id}`}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0A7C7E] hover:bg-[#086365] text-white text-xs font-semibold transition-colors cursor-pointer"
                                      title="Download A4 Landscape Certificate PDF"
                                    >
                                      <Download className="w-3.5 h-3.5" /> PDF
                                    </button>
                                    {isAdmin && p.id.startsWith('sr_') && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setDeleteTarget({
                                            type: 'STUDENT_RESULT',
                                            id: p.id,
                                            title: `${p.name} (${res.programName})`,
                                          })
                                        }
                                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                                        title="Remove student result and deduct points"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Attached Scoresheets */}
                {res.documentUrl && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={res.documentUrl}
                      download={res.documentName || 'Result_Sheet.pdf'}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#061325] hover:bg-slate-200/70 text-[#0A2240] dark:text-white border border-[#E2E8F0] dark:border-[#1E3A5F] text-xs font-semibold transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#0A7C7E]" />
                      {res.documentName || 'Download Official Scoresheet'}
                      <Download className="w-3 h-3 ml-1" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Admin Create / Edit Result Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-[#0D1F38] rounded-2xl border border-[#E2E8F0] dark:border-[#1E3A5F] max-w-4xl w-full overflow-hidden shadow-2xl my-8">
            <div className="bg-[#0A2240] text-white px-6 py-4 flex items-center justify-between border-b border-[#14B8A6]/30">
              <div className="flex items-center gap-2.5">
                <Trophy className="w-5 h-5 text-[#F58B00]" />
                <h3 className="font-serif text-lg font-bold">
                  {editingResult
                    ? 'Edit Program Result & Recalculate Student Points'
                    : 'Publish New Program Result & Auto-Generate Certificates'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="p-6 space-y-6 max-h-[82vh] overflow-y-auto"
            >
              {/* Program Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] dark:text-[#94A3B8] mb-1">
                    Program Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={programName}
                    onChange={(e) => setProgramName(e.target.value)}
                    placeholder="e.g. Annual Class Union Parliamentary Debate Championship"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-white focus:outline-none focus:border-[#0A7C7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] dark:text-[#94A3B8] mb-1">
                    Program Venue
                  </label>
                  <input
                    type="text"
                    value={programVenue}
                    onChange={(e) => setProgramVenue(e.target.value)}
                    placeholder="e.g. Al-Nibras Auditorium, Campus Hall"
                    data-testid="program-venue-input"
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-white focus:outline-none focus:border-[#0A7C7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] dark:text-[#94A3B8] mb-1">
                    Publication Status
                  </label>
                  <SelectWithCustom
                    aria-label="Publication Status"
                    value={status}
                    onChange={(val) => setStatus(val as ContentStatus)}
                    options={[
                      { value: 'published', label: 'Published (Award Points & Certificates Immediately)' },
                      { value: 'draft', label: 'Draft (Internal Review Only)' },
                    ]}
                    customPlaceholder="Type publication status..."
                    selectClassName="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-white focus:outline-none focus:border-[#0A7C7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] dark:text-[#94A3B8] mb-1">
                    Program Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={programDate}
                    onChange={(e) => setProgramDate(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] dark:text-[#94A3B8] mb-1">
                    Result Publication Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={publicationDate}
                    onChange={(e) => setPublicationDate(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] dark:text-[#94A3B8] mb-1">
                    Program Description
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Provide details on evaluation criteria, judges, and program highlights..."
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-white"
                  />
                </div>
              </div>

              {/* Searchable Student Selection & Automatic Point Assignment */}
              <div className="bg-[#F8FAFC] dark:bg-[#061325] p-4 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#0A2240] dark:text-white flex items-center gap-1.5">
                      <UserPlus className="w-4 h-4 text-[#0A7C7E]" /> Select Participating Candidates &amp; Assign Position / Grade / Award
                    </h4>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Click any registered student (you can select the same candidate multiple times) or type a custom candidate name below.
                    </p>
                  </div>
                  <span className="text-xs font-mono font-bold text-[#0A2240] dark:text-white bg-white dark:bg-[#0D1F38] px-3 py-1 rounded-md border border-[#E2E8F0] dark:border-[#1E3A5F] tabular-nums">
                    Entries: {participants.length}
                  </span>
                </div>

                {/* Searchable Student Picker */}
                <div className="bg-white dark:bg-[#0D1F38] rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] p-3 space-y-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Search registered students by name, Student ID (e.g. AN-2026-101), or department..."
                      className="w-full pl-9 pr-3 py-1.5 text-xs rounded-md border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-white focus:outline-none focus:border-[#0A7C7E]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-40 overflow-y-auto pr-1">
                    {filteredStudentCandidates.map((stu) => {
                      const selectedCount = participants.filter(
                        (p) => p.studentUid === stu.uid && !p.isCustomCandidate
                      ).length;
                      return (
                        <button
                          key={stu.uid}
                          type="button"
                          onClick={() => handleSelectStudentForProgram(stu)}
                          data-testid={`select-student-${stu.uid}`}
                          className={`flex items-center justify-between gap-2 p-2 rounded-lg border text-left transition-all cursor-pointer ${
                            selectedCount > 0
                              ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100 hover:bg-emerald-100/80'
                              : 'bg-[#F8FAFC] dark:bg-[#061325] hover:bg-[#0A7C7E]/5 border-[#E2E8F0] dark:border-[#1E3A5F] text-[#0A2240] dark:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-7 h-7 rounded-full bg-[#0A2240] text-[#14B8A6] flex items-center justify-center font-serif font-bold text-xs shrink-0">
                              {stu.fullName.charAt(0)}
                            </div>
                            <div className="truncate">
                              <div className="text-xs font-bold truncate">{stu.fullName}</div>
                              <div className="text-[10px] font-mono text-[#64748B] dark:text-[#94A3B8] truncate">
                                {stu.studentId} · Roll #{stu.rollNumber}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {selectedCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-700 text-white font-mono text-[10px] font-bold tabular-nums">
                                ×{selectedCount}
                              </span>
                            )}
                            <Plus className="w-4 h-4 text-[#0A7C7E]" />
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Candidate Entry (Custom Type) */}
                  <div className="pt-2.5 border-t border-[#E2E8F0] dark:border-[#1E3A5F] space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#0A7C7E] dark:text-[#14B8A6]">
                      Add Custom Candidate (Custom Type)
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={customCandidateName}
                        onChange={(e) => setCustomCandidateName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomCandidate();
                          }
                        }}
                        placeholder="Type any student or candidate name..."
                        data-testid="custom-candidate-name-input"
                        className="flex-1 px-3 py-1.5 text-xs rounded-md border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-white focus:outline-none focus:border-[#0A7C7E]"
                      />
                      <input
                        type="text"
                        value={customCandidateDept}
                        onChange={(e) => setCustomCandidateDept(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomCandidate();
                          }
                        }}
                        placeholder="ID / Batch / Note (optional)"
                        data-testid="custom-candidate-dept-input"
                        className="sm:w-48 px-3 py-1.5 text-xs rounded-md border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-white focus:outline-none focus:border-[#0A7C7E]"
                      />
                      <label
                        title="Optional candidate photo for certificate"
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] hover:border-[#0A7C7E] text-xs font-semibold text-[#0A2240] dark:text-white shrink-0 cursor-pointer"
                      >
                        {customCandidateAvatar ? (
                          <img
                            src={customCandidateAvatar}
                            alt="Custom candidate preview"
                            className="w-4 h-4 rounded-full object-cover"
                          />
                        ) : (
                          <Camera className="w-3.5 h-3.5 text-[#0A7C7E]" />
                        )}
                        <span>{customCandidateAvatar ? 'Photo Set' : 'Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          data-testid="custom-candidate-photo-input"
                          className="sr-only"
                          onChange={(e) => {
                            handleCandidatePhotoFile(e.target.files?.[0], (url) =>
                              setCustomCandidateAvatar(url)
                            );
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={handleAddCustomCandidate}
                        data-testid="add-custom-candidate-btn"
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#0A2240] hover:bg-[#0A7C7E] text-white text-xs font-bold transition-colors shrink-0 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5 text-[#F58B00]" />
                        <span>Add Custom</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Selected Students Table with Position + Grade + Award Selectors */}
                {participants.length === 0 ? (
                  <div className="bg-white dark:bg-[#0D1F38] border border-dashed border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg p-6 text-center text-xs text-[#64748B]">
                    No candidates added yet. Click any registered student or type a custom candidate name above.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {participants.map((p, idx) => {
                      const calc = calculateResultPoints(p.position, p.grade);
                      const isCustom = Boolean(p.isCustomCandidate || !p.studentUid);
                      return (
                        <div
                          key={p.id || idx}
                          data-testid={`participant-row-${idx}`}
                          className="bg-white dark:bg-[#0D1F38] rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] p-3 space-y-2.5"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                            <div className="sm:col-span-3 flex items-center gap-2.5">
                              {isCustom ? (
                                <label
                                  title="Upload or change candidate photo for certificate"
                                  className="relative w-9 h-9 rounded-full overflow-hidden border border-[#0A7C7E]/50 bg-[#0A2240] text-[#14B8A6] flex items-center justify-center font-serif font-bold text-xs shrink-0 cursor-pointer group"
                                >
                                  {p.studentAvatar ? (
                                    <SafeImage
                                      src={p.studentAvatar}
                                      alt={p.name}
                                      className="w-full h-full object-cover object-top"
                                    />
                                  ) : (
                                    <span>{p.name.charAt(0)}</span>
                                  )}
                                  <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                    <Camera className="w-3.5 h-3.5 text-white" />
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="sr-only"
                                    onChange={(e) => {
                                      handleCandidatePhotoFile(e.target.files?.[0], (url) =>
                                        updateParticipant(idx, { studentAvatar: url })
                                      );
                                      e.target.value = '';
                                    }}
                                  />
                                </label>
                              ) : (
                                <div className="w-9 h-9 rounded-full overflow-hidden border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#0A2240] text-[#14B8A6] flex items-center justify-center font-serif font-bold text-xs shrink-0">
                                  {p.studentAvatar ? (
                                    <SafeImage
                                      src={p.studentAvatar}
                                      alt={p.name}
                                      className="w-full h-full object-cover object-top"
                                    />
                                  ) : (
                                    <span>{p.name.charAt(0)}</span>
                                  )}
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                {isCustom ? (
                                  <input
                                    type="text"
                                    value={p.name}
                                    onChange={(e) =>
                                      updateParticipant(idx, { name: e.target.value })
                                    }
                                    aria-label="Custom Candidate Name"
                                    className="w-full px-2 py-1 text-xs font-bold rounded border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-white"
                                  />
                                ) : (
                                  <div className="text-xs font-bold text-[#0A2240] dark:text-white truncate">
                                    {p.name}
                                  </div>
                                )}
                                <div className="text-[10px] font-mono text-[#64748B] truncate mt-0.5 flex items-center gap-1">
                                  {isCustom && (
                                    <span className="px-1 py-0.2 rounded bg-teal-50 dark:bg-teal-950/50 text-[#0A7C7E] dark:text-[#14B8A6] font-sans font-semibold">
                                      Custom
                                    </span>
                                  )}
                                  <span className="truncate">{p.studentId || 'Registered Student'}</span>
                                </div>
                              </div>
                            </div>

                            <div className="sm:col-span-2">
                              <label className="block text-[10px] font-bold uppercase text-[#64748B] mb-0.5">
                                Position
                              </label>
                              <SelectWithCustom
                                aria-label="Participant Position"
                                value={calc.position}
                                onChange={(val) =>
                                  updateParticipant(idx, {
                                    position: val as ResultPosition,
                                  })
                                }
                                options={POSITIONS.map((pos) => ({
                                  value: pos,
                                  label: pos === 'None' ? 'No Position (0 pt)' : pos,
                                }))}
                                customPlaceholder="Type position..."
                                selectClassName="w-full px-2.5 py-1.5 text-xs rounded border border-[#E2E8F0] dark:border-[#1E3A5F] bg-white dark:bg-[#061325] font-semibold text-[#0A2240] dark:text-white"
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className="block text-[10px] font-bold uppercase text-[#64748B] mb-0.5">
                                Grade
                              </label>
                              <SelectWithCustom
                                aria-label="Participant Grade"
                                value={calc.grade}
                                onChange={(val) =>
                                  updateParticipant(idx, {
                                    grade: val as ResultGrade,
                                  })
                                }
                                options={GRADES.map((g) => ({
                                  value: g,
                                  label: g === 'None' ? 'None (0 pt)' : `${g} Grade`,
                                }))}
                                customPlaceholder="Type grade..."
                                selectClassName="w-full px-2.5 py-1.5 text-xs rounded border border-[#E2E8F0] dark:border-[#1E3A5F] bg-white dark:bg-[#061325] font-semibold text-[#0A2240] dark:text-white"
                              />
                            </div>

                            <div className="sm:col-span-3">
                              <label className="block text-[10px] font-bold uppercase text-[#64748B] mb-0.5">
                                Award
                              </label>
                              <SelectWithCustom
                                aria-label="Participant Award"
                                value={(p.award || '').trim() || 'None'}
                                onChange={(val) =>
                                  updateParticipant(idx, {
                                    award: val === 'None' ? '' : val,
                                  })
                                }
                                options={AWARD_PRESETS.map((a) => ({
                                  value: a,
                                  label: a === 'None' ? 'No Award' : a,
                                }))}
                                customPlaceholder="Type custom award..."
                                selectClassName="w-full px-2.5 py-1.5 text-xs rounded border border-[#E2E8F0] dark:border-[#1E3A5F] bg-white dark:bg-[#061325] font-semibold text-[#0A2240] dark:text-white"
                              />
                            </div>

                            <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2">
                              <div className="text-right">
                                <div className="text-[10px] font-mono text-[#64748B] tabular-nums">
                                  {calc.positionPoints} + {calc.gradePoints} pts
                                </div>
                                <div className="inline-flex px-2 py-0.5 rounded bg-[#0A2240] text-[#F58B00] font-mono text-xs font-bold tabular-nums">
                                  = {calc.totalPoints} pts
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeParticipantRow(idx)}
                                className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
                                title="Remove candidate from program"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="pt-1 border-t border-slate-100 dark:border-[#1E3A5F]/60">
                            <input
                              type="text"
                              value={p.remarks || ''}
                              onChange={(e) =>
                                updateParticipant(idx, { remarks: e.target.value })
                              }
                              placeholder="Optional citation / program item note (e.g. Arabic Speech, Poetry)..."
                              className="w-full px-2.5 py-1.5 text-xs rounded border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-white"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2E8F0] dark:border-[#1E3A5F]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] text-sm font-semibold text-[#475569] dark:text-[#CBD5E1] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  data-testid="submit-program-result"
                  className="px-6 py-2.5 rounded-lg bg-[#0A7C7E] hover:bg-[#086365] text-white text-sm font-semibold transition-all shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting
                    ? 'Saving & Calculating Points...'
                    : editingResult
                    ? 'Update Result & Recalculate Points'
                    : 'Publish Result & Generate Certificates'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Official Certificate Preview & PDF Modal */}
      <CertificatePreviewModal
        certificate={previewCertificate}
        candidateAvatar={
          previewCertificate
            ? resolveCertificateCandidateAvatar(previewCertificate, state)
            : undefined
        }
        settings={state.certificateSettings}
        branding={state.branding}
        fallbackVenue={
          previewCertificate
            ? (state.programResults || []).find((pr) => pr.id === previewCertificate.programId)
                ?.programVenue ||
              (state.programResults || []).find((pr) => pr.id === previewCertificate.programId)
                ?.venue
            : undefined
        }
        onClose={() => setPreviewCertificate(null)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title={
          deleteTarget?.type === 'PROGRAM'
            ? 'Delete Program Result'
            : 'Remove Individual Student Result'
        }
        description={
          deleteTarget?.type === 'PROGRAM'
            ? `Are you sure you want to permanently delete "${deleteTarget.title}"? All points awarded from this program will be automatically deducted from the participating students' balances, and associated certificates will be removed.`
            : `Are you sure you want to remove the result for ${deleteTarget?.title}? Their earned points for this program will be deducted from their total balance.`
        }
        confirmLabel="Delete & Deduct Points"
        isLoading={isDeleting}
        onConfirm={confirmAndExecuteDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default ProgramResultsView;

