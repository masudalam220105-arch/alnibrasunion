'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  Edit3,
  Trash2,
} from 'lucide-react';
import type {
  AssignmentRecord,
  AssignmentSubmissionRecord,
  CourseRecord,
  StudyResource,
} from '@/lib/types';

interface AdminAcademicProps {
  courses?: CourseRecord[];
  resources: StudyResource[];
  assignments?: AssignmentRecord[];
  submissions?: AssignmentSubmissionRecord[];
  onMutate: (payload: Record<string, unknown>) => Promise<{ ok: boolean; error?: string }>;
  showToast: (text: string, type?: 'success' | 'error') => void;
}

export function AdminAcademicModulesView({
  resources,
  onMutate,
  showToast,
}: AdminAcademicProps) {
  // Study Material Form
  const [editingResId, setEditingResId] = useState<string>('');
  const [resTitle, setResTitle] = useState('');
  const [resSubject, setResSubject] = useState('');
  const [resType, setResType] = useState('PDF Study Guide');
  const [resUrl, setResUrl] = useState('');
  const [resDesc, setResDesc] = useState('');
  const [busy, setBusy] = useState(false);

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
        setResSubject('');
        setResUrl('');
        setResDesc('');
      } else {
        showToast(res.error || 'Could not save study material.', 'error');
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
            <BookOpen className="w-4 h-4 text-[#F58B00]" /> DHBC – 11th Batch Library Control
          </div>
          <h2 className="text-2xl font-bold text-[#0A2240] dark:text-white mt-1">
            Study Materials Management
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
            Publish, edit, or delete study notes and reference guides for students in real time.
          </p>
        </div>

        <div className="px-4 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] text-xs font-bold text-[#0A2240] dark:text-white tabular-nums shrink-0">
          Published Materials: {resources.length}
        </div>
      </div>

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
            placeholder="Title (e.g. Lecture Notes or Reference PDF)"
            className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs text-[#0A2240] dark:text-white"
          />
          <input
            type="text"
            value={resSubject}
            onChange={(e) => setResSubject(e.target.value)}
            placeholder="Subject / Topic"
            className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs text-[#0A2240] dark:text-white"
          />
          <input
            type="text"
            value={resType}
            onChange={(e) => setResType(e.target.value)}
            placeholder="Format (PDF Study Guide, Slides)"
            className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs text-[#0A2240] dark:text-white"
          />
          <input
            type="text"
            value={resUrl}
            onChange={(e) => setResUrl(e.target.value)}
            placeholder="Resource URL (optional)"
            className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs text-[#0A2240] dark:text-white"
          />
          <textarea
            rows={3}
            value={resDesc}
            onChange={(e) => setResDesc(e.target.value)}
            placeholder="Material summary & key chapters..."
            className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs text-[#0A2240] dark:text-white"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={busy}
              className="flex-1 py-2.5 rounded-xl bg-[#0A7C7E] hover:bg-[#0A2240] text-white text-xs font-bold cursor-pointer transition-colors"
            >
              {editingResId ? 'Save Study Material' : 'Publish Study Material'}
            </button>
            {editingResId && (
              <button
                type="button"
                onClick={() => {
                  setEditingResId('');
                  setResTitle('');
                  setResSubject('');
                  setResUrl('');
                  setResDesc('');
                }}
                className="px-3 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] text-xs font-semibold text-[#64748B] cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2 space-y-3">
          {resources.length === 0 ? (
            <div
              data-testid="admin-study-materials-empty"
              className="bg-white dark:bg-[#0D1F38] border border-dashed border-[#CBD5E1] dark:border-[#1E3A5F] rounded-2xl p-8 text-center text-xs text-[#64748B] dark:text-[#94A3B8]"
            >
              No study materials published yet. Add materials using the form to notify students.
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
                <div className="flex items-center gap-2 shrink-0">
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
    </div>
  );
}
