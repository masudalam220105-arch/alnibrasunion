'use client';

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  FileText,
  Search,
  X,
} from 'lucide-react';
import { filterStudyResources } from '@/lib/portal-logic';
import type { StudyResource } from '@/lib/types';

export function StudentStudyMaterialsSection({ resources }: { resources: StudyResource[] }) {
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [activeResource, setActiveResource] = useState<StudyResource | null>(null);

  const effectiveResources = useMemo(
    () => (resources || []).filter((r) => r.status === 'published'),
    [resources]
  );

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
            Access verified lecture notes, workbooks, and curriculum resources published for DHBC – 11th Batch.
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

      {effectiveResources.length === 0 ? (
        <div
          data-testid="student-study-materials-empty"
          className="bg-white dark:bg-[#0D1F38] border border-dashed border-[#CBD5E1] dark:border-[#1E3A5F] rounded-2xl p-12 text-center space-y-2"
        >
          <BookOpen className="w-8 h-8 text-[#0A7C7E] dark:text-[#14B8A6] mx-auto opacity-70" />
          <p className="text-sm font-bold text-[#0A2240] dark:text-white">
            No study materials published yet
          </p>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            Study materials uploaded and published by the Admin will appear here automatically.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-10 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
          No study materials match your current search filter.
        </div>
      ) : (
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
      )}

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
