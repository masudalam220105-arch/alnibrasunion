'use client';

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FileText,
  FolderOpen,
  GraduationCap,
  Search,
  Send,
  UserCheck,
  X,
} from 'lucide-react';
import {
  getDefaultAssignmentsCatalog,
  getDefaultCoursesCatalog,
  getDefaultStudyResourcesCatalog,
} from '@/lib/seed-data';
import {
  filterCourses,
  filterStudyResources,
  getAssignmentStatusForStudent,
} from '@/lib/portal-logic';
import type {
  AssignmentRecord,
  AssignmentSubmissionRecord,
  CourseRecord,
  StudyResource,
  UserProfile,
} from '@/lib/types';

interface AcademicModuleProps {
  currentUser: UserProfile;
  courses: CourseRecord[];
  resources: StudyResource[];
  assignments: AssignmentRecord[];
  submissions: AssignmentSubmissionRecord[];
  onMutate: (payload: Record<string, unknown>) => Promise<{ ok: boolean; error?: string }>;
  showToast: (text: string, type?: 'success' | 'error') => void;
}

export function StudentCoursesSection({
  courses,
  resources,
  onNavigateMaterials,
}: {
  courses: CourseRecord[];
  resources: StudyResource[];
  onNavigateMaterials?: () => void;
}) {
  const [query, setQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [selectedCourse, setSelectedCourse] = useState<CourseRecord | null>(null);

  const effectiveCourses = useMemo(
    () => (courses && courses.length > 0 ? courses : getDefaultCoursesCatalog()),
    [courses]
  );

  const isSampleCatalog = !courses || courses.length === 0;

  const departments = useMemo(
    () => Array.from(new Set(effectiveCourses.map((c) => c.department))).filter(Boolean),
    [effectiveCourses]
  );

  const filtered = useMemo(
    () => filterCourses(effectiveCourses, { query, department: departmentFilter }),
    [effectiveCourses, query, departmentFilter]
  );

  return (
    <div className="space-y-6" data-testid="student-courses-view">
      {/* Header Summary Strip */}
      <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#0A7C7E] dark:text-[#14B8A6]">
            <GraduationCap className="w-4 h-4 text-[#F58B00]" /> DHBC – 11th Batch Curriculum
          </div>
          <h2 className="text-2xl font-bold text-[#0A2240] dark:text-white mt-1">
            Enrolled Courses &amp; Academic Syllabus
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
            Review active term subjects, faculty schedules, credit hours, and module progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] text-right">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              Active Courses
            </div>
            <div className="text-lg font-bold text-[#0A2240] dark:text-white tabular-nums">
              {effectiveCourses.length}
            </div>
          </div>
          {onNavigateMaterials && (
            <button
              type="button"
              onClick={onNavigateMaterials}
              className="px-4 py-2.5 rounded-xl bg-[#0A7C7E] hover:bg-[#0A2240] text-white text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-2"
            >
              <FolderOpen className="w-4 h-4" />
              Open Study Materials
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by course code, title, or instructor..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1F38] text-xs text-[#0A2240] dark:text-white focus:outline-none focus:border-[#0A7C7E]"
          />
        </div>
        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1F38] text-xs font-medium text-[#0A2240] dark:text-white focus:outline-none focus:border-[#0A7C7E]"
        >
          <option value="all">All Departments ({effectiveCourses.length})</option>
          {departments.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>
      </div>

      {isSampleCatalog && (
        <div className="px-4 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] text-[11px] text-[#64748B] dark:text-[#94A3B8]">
          Showing standard DHBC – 11th Batch curriculum framework. Custom updates added by faculty appear here automatically.
        </div>
      )}

      {/* Course Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-10 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
          No courses match your current search filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((course) => {
            const pct = Math.min(100, Math.max(0, Number(course.progressPercent ?? 60)));
            const linkedMaterialCount = resources.filter(
              (r) => r.courseId === course.id || r.subject === course.title
            ).length;

            return (
              <div
                key={course.id}
                className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-5 shadow-xs hover:shadow-md hover:border-[#0A7C7E]/50 transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#0A2240]/8 dark:bg-[#14B8A6]/15 text-[#0A2240] dark:text-[#14B8A6] text-[11px] font-bold font-mono">
                      {course.code}
                    </span>
                    <span className="text-[11px] font-semibold text-[#F58B00] tabular-nums">
                      {course.credits} Credits
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-[#0A2240] dark:text-white leading-snug">
                      {course.title}
                    </h3>
                    <p className="text-[11px] font-medium text-[#0A7C7E] dark:text-[#14B8A6] mt-0.5">
                      {course.department} · {course.semester}
                    </p>
                  </div>

                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed line-clamp-2">
                    {course.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#F1F5F9] dark:border-[#1E3A5F] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#0A2240] dark:text-[#F8FAFC]">
                      <UserCheck className="w-3.5 h-3.5 text-[#0A7C7E]" />
                      {course.instructorName}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#F58B00]" />
                      {course.schedule}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="text-[#64748B] dark:text-[#94A3B8]">Term Syllabus Progress</span>
                      <span className="font-bold text-[#0A2240] dark:text-white tabular-nums">
                        {pct}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#F1F5F9] dark:bg-[#061325] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#0A2240] via-[#0A7C7E] to-[#F58B00] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      {linkedMaterialCount > 0
                        ? `${linkedMaterialCount} study file(s) attached`
                        : 'Core syllabus module'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedCourse(course)}
                      className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-[#0A7C7E] text-[#0A2240] hover:text-white dark:bg-[#061325] dark:text-[#F8FAFC] dark:hover:bg-[#0A7C7E] border border-[#E2E8F0] dark:border-[#1E3A5F] text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      Course Details
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Course Details Drawer/Modal */}
      {selectedCourse && (
        <div className="fixed inset-0 z-50 bg-[#061325]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#0A2240] text-white flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-[#F58B00]">
                  {selectedCourse.code} · {selectedCourse.semester}
                </div>
                <h3 className="text-lg font-bold mt-0.5">{selectedCourse.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F]">
                  <span className="text-[#64748B] block">Faculty Instructor</span>
                  <span className="font-bold text-[#0A2240] dark:text-white mt-0.5 block">
                    {selectedCourse.instructorName}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F]">
                  <span className="text-[#64748B] block">Class Schedule</span>
                  <span className="font-bold text-[#0A2240] dark:text-white mt-0.5 block">
                    {selectedCourse.schedule}
                  </span>
                </div>
              </div>
              <p className="text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                {selectedCourse.description}
              </p>
              {selectedCourse.syllabusUrl && selectedCourse.syllabusUrl !== '#' && (
                <a
                  href={selectedCourse.syllabusUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0A7C7E] text-white font-semibold hover:bg-[#0A2240] transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open Full Syllabus Document
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function StudentStudyMaterialsSection({ resources }: { resources: StudyResource[] }) {
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [activeResource, setActiveResource] = useState<StudyResource | null>(null);

  const effectiveResources = useMemo(
    () => (resources && resources.length > 0 ? resources : getDefaultStudyResourcesCatalog()),
    [resources]
  );
  const isSample = !resources || resources.length === 0;

  const subjects = useMemo(
    () => Array.from(new Set(effectiveResources.map((r) => r.subject))).filter(Boolean),
    [effectiveResources]
  );

  const filtered = useMemo(
    () => filterStudyResources(effectiveResources, { query, subject: subjectFilter }),
    [effectiveResources, query, subjectFilter]
  );

  return (
    <div className="space-y-6" data-testid="student-study-materials-view">
      <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#0A7C7E] dark:text-[#14B8A6]">
            <BookOpen className="w-4 h-4 text-[#F58B00]" /> Digital Library &amp; Lecture Notes
          </div>
          <h2 className="text-2xl font-bold text-[#0A2240] dark:text-white mt-1">
            Study Materials &amp; Reference Guides
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
            Access verified lecture notes, workbooks, and curriculum resources curated for DHBC – 11th Batch.
          </p>
        </div>
        <div className="px-4 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] text-right">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
            Resources Available
          </div>
          <div className="text-lg font-bold text-[#0A2240] dark:text-white tabular-nums">
            {effectiveResources.length}
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search study notes, workbooks, or subjects..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1F38] text-xs text-[#0A2240] dark:text-white focus:outline-none focus:border-[#0A7C7E]"
          />
        </div>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1F38] text-xs font-medium text-[#0A2240] dark:text-white focus:outline-none focus:border-[#0A7C7E]"
        >
          <option value="all">All Subjects</option>
          {subjects.map((sub) => (
            <option key={sub} value={sub}>
              {sub}
            </option>
          ))}
        </select>
      </div>

      {isSample && (
        <div className="px-4 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] text-[11px] text-[#64748B] dark:text-[#94A3B8]">
          Showing core DHBC – 11th Batch study guides. Faculty uploads appear immediately as published.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((item) => {
          const hasDownloadUrl = Boolean(item.fileUrl && !item.fileUrl.startsWith('#'));
          return (
            <div
              key={item.id}
              className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-5 shadow-xs hover:shadow-md hover:border-[#0A7C7E]/50 transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0A7C7E] dark:text-[#14B8A6]">
                    <FileText className="w-3.5 h-3.5 text-[#F58B00]" />
                    {item.fileType || 'Study Resource'}
                  </span>
                  <span className="text-[10px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                    {item.updatedAt.slice(0, 10)}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[#0A2240] dark:text-white leading-snug">
                  {item.title}
                </h3>
                <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                  {item.subject}
                </p>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed line-clamp-3">
                  {item.description}
                </p>
              </div>

              <div className="pt-3 border-t border-[#F1F5F9] dark:border-[#1E3A5F] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setActiveResource(item)}
                  className="text-xs font-semibold text-[#0A2240] dark:text-[#14B8A6] hover:text-[#0A7C7E] cursor-pointer"
                >
                  Read Summary
                </button>
                {hasDownloadUrl ? (
                  <a
                    href={item.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A7C7E] hover:bg-[#0A2240] text-white text-[11px] font-semibold transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Open File
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveResource(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A2240] hover:bg-[#0A7C7E] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" /> View Notes
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {activeResource && (
        <div className="fixed inset-0 z-50 bg-[#061325]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#0A2240] text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#F58B00]">
                  {activeResource.subject} · {activeResource.fileType}
                </span>
                <h3 className="text-base font-bold mt-0.5">{activeResource.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveResource(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs text-[#475569] dark:text-[#CBD5E1]">
              <p className="leading-relaxed">{activeResource.description}</p>
              {activeResource.fileUrl && !activeResource.fileUrl.startsWith('#') && (
                <a
                  href={activeResource.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0A7C7E] text-white font-semibold hover:bg-[#0A2240]"
                >
                  <ExternalLink className="w-4 h-4" /> Download / Open Attachment
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function StudentAssignmentsSection({
  currentUser,
  assignments,
  submissions,
  onMutate,
  showToast,
}: Omit<AcademicModuleProps, 'courses' | 'resources'>) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'submitted' | 'graded'>('all');
  const [submittingAssignment, setSubmittingAssignment] = useState<AssignmentRecord | null>(null);
  const [submissionText, setSubmissionText] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [localSampleSubmissions, setLocalSampleSubmissions] = useState<
    Record<string, AssignmentSubmissionRecord>
  >({});

  const usingRealAssignments = Boolean(assignments && assignments.length > 0);
  const effectiveAssignments = useMemo(
    () => (usingRealAssignments ? assignments : getDefaultAssignmentsCatalog()),
    [usingRealAssignments, assignments]
  );

  const mergedSubmissions = useMemo(() => {
    const map = new Map<string, AssignmentSubmissionRecord>();
    for (const sub of submissions || []) {
      if (sub.studentUid === currentUser.uid) {
        map.set(sub.assignmentId, sub);
      }
    }
    for (const [aid, sub] of Object.entries(localSampleSubmissions)) {
      if (!map.has(aid)) map.set(aid, sub);
    }
    return map;
  }, [submissions, currentUser.uid, localSampleSubmissions]);

  const enriched = useMemo(() => {
    return effectiveAssignments.map((assign) => {
      const sub = mergedSubmissions.get(assign.id) || null;
      const computedStatus = getAssignmentStatusForStudent(assign, sub);
      return { assign, sub, computedStatus };
    });
  }, [effectiveAssignments, mergedSubmissions]);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return enriched;
    if (statusFilter === 'pending') {
      return enriched.filter((e) => e.computedStatus === 'pending' || e.computedStatus === 'overdue');
    }
    return enriched.filter((e) => e.computedStatus === statusFilter);
  }, [enriched, statusFilter]);

  const handleOpenSubmit = (assign: AssignmentRecord) => {
    const existing = mergedSubmissions.get(assign.id);
    setSubmittingAssignment(assign);
    setSubmissionText(existing?.submissionText || '');
    setAttachmentUrl(existing?.attachmentUrl || '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittingAssignment) return;
    setSaving(true);
    try {
      if (usingRealAssignments) {
        const res = await onMutate({
          action: 'SUBMIT_ASSIGNMENT',
          assignmentId: submittingAssignment.id,
          submissionText,
          attachmentUrl: attachmentUrl.trim() || undefined,
        });
        if (res.ok) {
          showToast('Assignment submitted successfully.', 'success');
          setSubmittingAssignment(null);
        } else {
          showToast(res.error || 'Could not submit assignment.', 'error');
        }
      } else {
        setLocalSampleSubmissions((prev) => ({
          ...prev,
          [submittingAssignment.id]: {
            id: `sample_sub_${submittingAssignment.id}`,
            assignmentId: submittingAssignment.id,
            studentUid: currentUser.uid,
            studentName: currentUser.fullName,
            studentId: currentUser.studentId,
            submissionText,
            attachmentUrl: attachmentUrl.trim() || undefined,
            status: 'submitted',
            maxMarks: submittingAssignment.maxMarks,
            submittedAt: new Date().toISOString(),
          },
        }));
        showToast('Draft response saved locally for curriculum preview assignment.', 'success');
        setSubmittingAssignment(null);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="student-assignments-view">
      <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#0A7C7E] dark:text-[#14B8A6]">
            <ClipboardCheck className="w-4 h-4 text-[#F58B00]" /> Coursework &amp; Evaluations
          </div>
          <h2 className="text-2xl font-bold text-[#0A2240] dark:text-white mt-1">
            Assignments &amp; Submissions
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
            Track deadlines, submit written coursework or resource links, and view graded faculty feedback.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'pending', 'submitted', 'graded'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize transition-colors cursor-pointer ${
                statusFilter === tab
                  ? 'bg-[#0A2240] text-white'
                  : 'bg-[#F8FAFC] dark:bg-[#061325] text-[#475569] dark:text-[#94A3B8] border border-[#E2E8F0] dark:border-[#1E3A5F]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {filtered.map(({ assign, sub, computedStatus }) => (
          <div
            key={assign.id}
            className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-5 shadow-xs hover:border-[#0A7C7E]/50 transition-all flex flex-col md:flex-row md:items-center md:justify-between gap-4"
          >
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5 text-[11px]">
                <span className="font-bold text-[#0A7C7E] dark:text-[#14B8A6]">{assign.subject}</span>
                <span className="text-[#CBD5E1]">•</span>
                <span className="inline-flex items-center gap-1 text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-[#F58B00]" />
                  Due {assign.dueDate}
                </span>
                <span className="text-[#CBD5E1]">•</span>
                <span className="font-semibold text-[#0A2240] dark:text-white tabular-nums">
                  {assign.maxMarks} Marks
                </span>
              </div>

              <h3 className="text-base font-bold text-[#0A2240] dark:text-white">{assign.title}</h3>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                {assign.description}
              </p>

              {sub?.status === 'graded' && (
                <div className="pt-2 text-xs text-[#0A7C7E] dark:text-[#14B8A6] font-semibold">
                  Graded: {sub.score}/{sub.maxMarks || assign.maxMarks} marks
                  {sub.feedback ? ` — "${sub.feedback}"` : ''}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span
                className={`px-3 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider ${
                  computedStatus === 'graded'
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : computedStatus === 'submitted'
                    ? 'bg-[#0A7C7E]/10 text-[#0A7C7E] dark:bg-[#14B8A6]/15 dark:text-[#14B8A6]'
                    : computedStatus === 'overdue'
                    ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'
                    : 'bg-[#F58B00]/15 text-[#C26A00] dark:text-[#F58B00]'
                }`}
              >
                {computedStatus}
              </span>

              {computedStatus !== 'graded' && (
                <button
                  type="button"
                  onClick={() => handleOpenSubmit(assign)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A7C7E] hover:bg-[#0A2240] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {sub ? 'Update Submission' : 'Submit Work'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Submission Modal */}
      {submittingAssignment && (
        <div className="fixed inset-0 z-50 bg-[#061325]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 bg-[#0A2240] text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#F58B00]">
                  Assignment Submission
                </span>
                <h3 className="text-base font-bold mt-0.5">{submittingAssignment.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSubmittingAssignment(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                  Written Response / Summary
                </label>
                <textarea
                  rows={4}
                  required
                  value={submissionText}
                  onChange={(e) => setSubmissionText(e.target.value)}
                  placeholder="Write your analysis, key conclusions, or submission summary..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs text-[#0A2240] dark:text-white focus:outline-none focus:border-[#0A7C7E]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                  Optional Document / Drive Link
                </label>
                <input
                  type="url"
                  value={attachmentUrl}
                  onChange={(e) => setAttachmentUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs text-[#0A2240] dark:text-white focus:outline-none focus:border-[#0A7C7E]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSubmittingAssignment(null)}
                  className="px-4 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] text-xs font-semibold text-[#64748B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0A7C7E] hover:bg-[#0A2240] text-white text-xs font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {saving ? 'Submitting...' : 'Confirm Submission'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
