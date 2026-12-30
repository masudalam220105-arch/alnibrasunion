'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  GraduationCap,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  getDefaultAssignmentsCatalog,
  getDefaultCoursesCatalog,
  getDefaultStudyResourcesCatalog,
} from '@/lib/seed-data';
import type {
  AssignmentRecord,
  AssignmentSubmissionRecord,
  CourseRecord,
  StudyResource,
} from '@/lib/types';

interface AdminAcademicProps {
  courses: CourseRecord[];
  resources: StudyResource[];
  assignments: AssignmentRecord[];
  submissions: AssignmentSubmissionRecord[];
  onMutate: (payload: Record<string, unknown>) => Promise<{ ok: boolean; error?: string }>;
  showToast: (text: string, type?: 'success' | 'error') => void;
}

export function AdminAcademicModulesView({
  courses,
  resources,
  assignments,
  submissions,
  onMutate,
  showToast,
}: AdminAcademicProps) {
  const [subTab, setSubTab] = useState<'courses' | 'materials' | 'assignments'>('courses');

  // Course Form
  const [editingCourseId, setEditingCourseId] = useState<string>('');
  const [courseCode, setCourseCode] = useState('DHBC-105');
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDept, setCourseDept] = useState('Islamic Jurisprudence & Legal Theory');
  const [courseInstructor, setCourseInstructor] = useState('');
  const [courseSemester, setCourseSemester] = useState('Semester I · 11th Batch');
  const [courseCredits, setCourseCredits] = useState(3);
  const [courseSchedule, setCourseSchedule] = useState('Mon & Wed · 09:00 AM');
  const [courseDesc, setCourseDesc] = useState('');
  const [courseProgress, setCourseProgress] = useState(50);

  // Study Material Form
  const [editingResId, setEditingResId] = useState<string>('');
  const [resTitle, setResTitle] = useState('');
  const [resSubject, setResSubject] = useState('Usool al-Fiqh & Islamic Jurisprudence');
  const [resType, setResType] = useState('PDF Study Guide');
  const [resUrl, setResUrl] = useState('');
  const [resDesc, setResDesc] = useState('');

  // Assignment Form
  const [editingAssignId, setEditingAssignId] = useState<string>('');
  const [assignTitle, setAssignTitle] = useState('');
  const [assignSubject, setAssignSubject] = useState('Usool al-Fiqh & Islamic Jurisprudence');
  const [assignDueDate, setAssignDueDate] = useState('2026-12-30');
  const [assignMaxMarks, setAssignMaxMarks] = useState(100);
  const [assignDesc, setAssignDesc] = useState('');

  // Grading inline state
  const [gradeScores, setGradeScores] = useState<Record<string, number>>({});
  const [gradeFeedbacks, setGradeFeedbacks] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const handleSeedDefaults = async () => {
    setBusy(true);
    try {
      for (const c of getDefaultCoursesCatalog()) {
        await onMutate({ action: 'SAVE_COURSE', ...c });
      }
      for (const r of getDefaultStudyResourcesCatalog()) {
        await onMutate({ action: 'SAVE_RESOURCE', ...r });
      }
      for (const a of getDefaultAssignmentsCatalog()) {
        await onMutate({ action: 'SAVE_ASSIGNMENT', ...a });
      }
      showToast('Published DHBC – 11th Batch courses, study materials & assignments.', 'success');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await onMutate({
        action: 'SAVE_COURSE',
        id: editingCourseId || undefined,
        code: courseCode,
        title: courseTitle,
        department: courseDept,
        instructorName: courseInstructor || 'Faculty Mentor',
        semester: courseSemester,
        credits: courseCredits,
        schedule: courseSchedule,
        description: courseDesc,
        progressPercent: courseProgress,
        status: 'published',
      });
      if (res.ok) {
        showToast(editingCourseId ? 'Course updated.' : 'Course published to students.', 'success');
        setEditingCourseId('');
        setCourseTitle('');
        setCourseDesc('');
      } else {
        showToast(res.error || 'Could not save course.', 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSaveResource = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await onMutate({
        action: 'SAVE_RESOURCE',
        id: editingResId || undefined,
        title: resTitle,
        subject: resSubject,
        fileType: resType,
        fileUrl: resUrl || '#',
        description: resDesc,
        status: 'published',
      });
      if (res.ok) {
        showToast(editingResId ? 'Study material updated.' : 'Study material published.', 'success');
        setEditingResId('');
        setResTitle('');
        setResUrl('');
        setResDesc('');
      } else {
        showToast(res.error || 'Could not save study material.', 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await onMutate({
        action: 'SAVE_ASSIGNMENT',
        id: editingAssignId || undefined,
        title: assignTitle,
        subject: assignSubject,
        dueDate: assignDueDate,
        maxMarks: assignMaxMarks,
        description: assignDesc,
        status: 'published',
      });
      if (res.ok) {
        showToast(editingAssignId ? 'Assignment updated.' : 'Assignment published.', 'success');
        setEditingAssignId('');
        setAssignTitle('');
        setAssignDesc('');
      } else {
        showToast(res.error || 'Could not save assignment.', 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGrade = async (sub: AssignmentSubmissionRecord) => {
    setBusy(true);
    try {
      const res = await onMutate({
        action: 'GRADE_ASSIGNMENT',
        submissionId: sub.id,
        score: gradeScores[sub.id] ?? sub.score ?? 90,
        feedback: gradeFeedbacks[sub.id] ?? sub.feedback ?? 'Well structured scholarship.',
      });
      if (res.ok) {
        showToast(`Graded ${sub.studentName}'s submission.`, 'success');
      } else {
        showToast(res.error || 'Grading failed.', 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="admin-academic-modules-view">
      <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#0A7C7E] dark:text-[#14B8A6]">
            <GraduationCap className="w-4 h-4 text-[#F58B00]" /> DHBC – 11th Batch Academic Control
          </div>
          <h2 className="text-2xl font-bold text-[#0A2240] dark:text-white mt-1">
            Courses, Study Materials &amp; Assignments
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
            Publish curriculum modules, upload study notes, manage coursework deadlines, and grade submissions in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {courses.length === 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={handleSeedDefaults}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F58B00] hover:bg-[#EA580C] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Publish Default DHBC Curriculum
            </button>
          )}
          <button
            type="button"
            onClick={() => setSubTab('courses')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              subTab === 'courses'
                ? 'bg-[#0A2240] text-white'
                : 'bg-[#F8FAFC] dark:bg-[#061325] text-[#475569] dark:text-[#94A3B8] border border-[#E2E8F0] dark:border-[#1E3A5F]'
            }`}
          >
            Courses ({courses.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('materials')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              subTab === 'materials'
                ? 'bg-[#0A2240] text-white'
                : 'bg-[#F8FAFC] dark:bg-[#061325] text-[#475569] dark:text-[#94A3B8] border border-[#E2E8F0] dark:border-[#1E3A5F]'
            }`}
          >
            Study Materials ({resources.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('assignments')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              subTab === 'assignments'
                ? 'bg-[#0A2240] text-white'
                : 'bg-[#F8FAFC] dark:bg-[#061325] text-[#475569] dark:text-[#94A3B8] border border-[#E2E8F0] dark:border-[#1E3A5F]'
            }`}
          >
            Assignments ({assignments.length})
          </button>
        </div>
      </div>

      {subTab === 'courses' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleSaveCourse}
            className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-5 space-y-3.5"
          >
            <h3 className="text-sm font-bold text-[#0A2240] dark:text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#0A7C7E]" />
              {editingCourseId ? 'Edit Course' : 'Publish New Course'}
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="Code (e.g. DHBC-101)"
                className="px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
              />
              <input
                type="number"
                min={1}
                max={12}
                value={courseCredits}
                onChange={(e) => setCourseCredits(Number(e.target.value) || 3)}
                placeholder="Credits"
                className="px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
              />
            </div>
            <input
              type="text"
              required
              value={courseTitle}
              onChange={(e) => setCourseTitle(e.target.value)}
              placeholder="Course Title"
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
            />
            <input
              type="text"
              value={courseDept}
              onChange={(e) => setCourseDept(e.target.value)}
              placeholder="Department"
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
            />
            <input
              type="text"
              value={courseInstructor}
              onChange={(e) => setCourseInstructor(e.target.value)}
              placeholder="Faculty Instructor Name"
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={courseSemester}
                onChange={(e) => setCourseSemester(e.target.value)}
                placeholder="Semester"
                className="px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
              />
              <input
                type="number"
                min={0}
                max={100}
                value={courseProgress}
                onChange={(e) => setCourseProgress(Number(e.target.value) || 0)}
                placeholder="Progress %"
                className="px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
              />
            </div>
            <input
              type="text"
              value={courseSchedule}
              onChange={(e) => setCourseSchedule(e.target.value)}
              placeholder="Class Schedule (e.g. Mon & Wed · 9:00 AM)"
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
            />
            <textarea
              rows={3}
              value={courseDesc}
              onChange={(e) => setCourseDesc(e.target.value)}
              placeholder="Course description and syllabus overview..."
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-[#0A7C7E] hover:bg-[#0A2240] text-white text-xs font-bold cursor-pointer transition-colors"
            >
              {editingCourseId ? 'Save Course Changes' : 'Publish Course'}
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {courses.length === 0 ? (
              <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-8 text-center text-xs text-[#64748B]">
                No custom courses added yet. Students currently see the standard DHBC 11th Batch framework, or click &ldquo;Publish Default DHBC Curriculum&rdquo; above.
              </div>
            ) : (
              courses.map((c) => (
                <div
                  key={c.id}
                  className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-[11px] font-mono font-bold text-[#0A7C7E]">{c.code} · {c.credits} Credits</div>
                    <h4 className="text-sm font-bold text-[#0A2240] dark:text-white">{c.title}</h4>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {c.instructorName} · {c.schedule}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCourseId(c.id);
                        setCourseCode(c.code);
                        setCourseTitle(c.title);
                        setCourseDept(c.department);
                        setCourseInstructor(c.instructorName);
                        setCourseSemester(c.semester);
                        setCourseCredits(c.credits);
                        setCourseSchedule(c.schedule);
                        setCourseDesc(c.description);
                        setCourseProgress(c.progressPercent || 0);
                      }}
                      className="p-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] text-[#0A2240] dark:text-white hover:bg-[#F8FAFC] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onMutate({ action: 'DELETE_COURSE', courseId: c.id })}
                      className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'materials' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleSaveResource}
            className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-5 space-y-3.5"
          >
            <h3 className="text-sm font-bold text-[#0A2240] dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#0A7C7E]" />
              {editingResId ? 'Edit Study Material' : 'Publish Study Material'}
            </h3>
            <input
              type="text"
              required
              value={resTitle}
              onChange={(e) => setResTitle(e.target.value)}
              placeholder="Title (e.g. Usool Lecture Notes)"
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
            />
            <input
              type="text"
              value={resSubject}
              onChange={(e) => setResSubject(e.target.value)}
              placeholder="Subject / Course"
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
            />
            <input
              type="text"
              value={resType}
              onChange={(e) => setResType(e.target.value)}
              placeholder="Format (PDF Study Guide, Slides)"
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
            />
            <input
              type="text"
              value={resUrl}
              onChange={(e) => setResUrl(e.target.value)}
              placeholder="Resource URL (optional)"
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
            />
            <textarea
              rows={3}
              value={resDesc}
              onChange={(e) => setResDesc(e.target.value)}
              placeholder="Material summary & key chapters..."
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-[#0A7C7E] hover:bg-[#0A2240] text-white text-xs font-bold cursor-pointer transition-colors"
            >
              {editingResId ? 'Save Study Material' : 'Publish Study Material'}
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {resources.length === 0 ? (
              <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-8 text-center text-xs text-[#64748B]">
                No custom study materials published yet.
              </div>
            ) : (
              resources.map((r) => (
                <div
                  key={r.id}
                  className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-[11px] font-bold text-[#0A7C7E]">{r.subject} · {r.fileType}</div>
                    <h4 className="text-sm font-bold text-[#0A2240] dark:text-white">{r.title}</h4>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] line-clamp-1">{r.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingResId(r.id);
                        setResTitle(r.title);
                        setResSubject(r.subject);
                        setResType(r.fileType);
                        setResUrl(r.fileUrl);
                        setResDesc(r.description);
                      }}
                      className="p-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] text-[#0A2240] dark:text-white cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onMutate({ action: 'DELETE_RESOURCE', resourceId: r.id })}
                      className="p-2 rounded-lg border border-red-200 text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'assignments' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleSaveAssignment}
              className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-5 space-y-3.5"
            >
              <h3 className="text-sm font-bold text-[#0A2240] dark:text-white flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-[#0A7C7E]" />
                {editingAssignId ? 'Edit Assignment' : 'Create Assignment'}
              </h3>
              <input
                type="text"
                required
                value={assignTitle}
                onChange={(e) => setAssignTitle(e.target.value)}
                placeholder="Assignment Title"
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
              />
              <input
                type="text"
                value={assignSubject}
                onChange={(e) => setAssignSubject(e.target.value)}
                placeholder="Subject"
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="date"
                  value={assignDueDate}
                  onChange={(e) => setAssignDueDate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
                />
                <input
                  type="number"
                  min={5}
                  max={500}
                  value={assignMaxMarks}
                  onChange={(e) => setAssignMaxMarks(Number(e.target.value) || 100)}
                  placeholder="Max Marks"
                  className="px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
                />
              </div>
              <textarea
                rows={3}
                required
                value={assignDesc}
                onChange={(e) => setAssignDesc(e.target.value)}
                placeholder="Instructions and rubric..."
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-[#0A7C7E] hover:bg-[#0A2240] text-white text-xs font-bold cursor-pointer transition-colors"
              >
                {editingAssignId ? 'Save Assignment' : 'Publish Assignment'}
              </button>
            </form>

            <div className="lg:col-span-2 space-y-3">
              {assignments.map((a) => (
                <div
                  key={a.id}
                  className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-[11px] font-bold text-[#0A7C7E]">
                      {a.subject} · Due {a.dueDate} · {a.maxMarks} Marks
                    </div>
                    <h4 className="text-sm font-bold text-[#0A2240] dark:text-white">{a.title}</h4>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] line-clamp-1">{a.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAssignId(a.id);
                        setAssignTitle(a.title);
                        setAssignSubject(a.subject);
                        setAssignDueDate(a.dueDate);
                        setAssignMaxMarks(a.maxMarks);
                        setAssignDesc(a.description);
                      }}
                      className="p-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] text-[#0A2240] dark:text-white cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onMutate({ action: 'DELETE_ASSIGNMENT', assignmentId: a.id })}
                      className="p-2 rounded-lg border border-red-200 text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {submissions.length > 0 && (
            <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-[#0A2240] dark:text-white">
                Student Assignment Submissions ({submissions.length})
              </h3>
              <div className="space-y-3">
                {submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-[#0A2240] dark:text-white">
                        {sub.studentName} ({sub.studentId}) ·{' '}
                        <span className="text-[#0A7C7E]">{sub.status.toUpperCase()}</span>
                      </div>
                      <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">{sub.submissionText}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <input
                        type="number"
                        min={0}
                        max={sub.maxMarks || 100}
                        value={gradeScores[sub.id] ?? sub.score ?? 90}
                        onChange={(e) =>
                          setGradeScores((p) => ({ ...p, [sub.id]: Number(e.target.value) || 0 }))
                        }
                        className="w-20 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1F38] text-xs tabular-nums"
                      />
                      <input
                        type="text"
                        value={gradeFeedbacks[sub.id] ?? sub.feedback ?? ''}
                        onChange={(e) =>
                          setGradeFeedbacks((p) => ({ ...p, [sub.id]: e.target.value }))
                        }
                        placeholder="Feedback comment..."
                        className="w-48 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1F38] text-xs"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleGrade(sub)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A7C7E] hover:bg-[#0A2240] text-white text-xs font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Grade
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
