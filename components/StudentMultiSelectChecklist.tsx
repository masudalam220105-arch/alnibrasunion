'use client';

import React, { useMemo, useState } from 'react';
import { CheckSquare, Search, Square, Users } from 'lucide-react';
import type { UserProfile } from '@/lib/types';

export interface StudentMultiSelectChecklistProps {
  students: UserProfile[];
  selectedUids: string[];
  onChange: (nextUids: string[]) => void;
  label?: string;
  testIdPrefix?: string;
  maxHeightClass?: string;
}

export function StudentMultiSelectChecklist({
  students,
  selectedUids,
  onChange,
  label = 'Select Students',
  testIdPrefix = 'student-checklist',
  maxHeightClass = 'max-h-52',
}: StudentMultiSelectChecklistProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) => {
      const name = (s.fullName || '').toLowerCase();
      const sid = (s.studentId || '').toLowerCase();
      const roll = String(s.rollNumber || '').toLowerCase();
      const dept = (s.department || '').toLowerCase();
      return name.includes(q) || sid.includes(q) || roll.includes(q) || dept.includes(q);
    });
  }, [students, searchQuery]);

  const selectedSet = useMemo(() => new Set(selectedUids), [selectedUids]);

  const handleSelectAll = () => {
    if (!searchQuery.trim()) {
      onChange(students.map((s) => s.uid));
      return;
    }
    const merged = new Set(selectedUids);
    for (const s of filteredStudents) merged.add(s.uid);
    onChange(Array.from(merged));
  };

  const handleUnselectAll = () => {
    if (!searchQuery.trim()) {
      onChange([]);
      return;
    }
    const hiddenToKeep = selectedUids.filter(
      (uid) => !filteredStudents.some((s) => s.uid === uid)
    );
    onChange(hiddenToKeep);
  };

  const toggleStudent = (uid: string) => {
    if (selectedSet.has(uid)) {
      onChange(selectedUids.filter((id) => id !== uid));
    } else {
      onChange([...selectedUids, uid]);
    }
  };

  return (
    <div className="space-y-2" data-testid={testIdPrefix}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] inline-flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-[#0A7C7E] dark:text-[#14B8A6]" />
          <span>{label}</span>
          <span
            data-testid={`${testIdPrefix}-count`}
            className="ml-1 px-2 py-0.5 rounded-full bg-[#0A7C7E]/10 dark:bg-[#14B8A6]/15 text-[#0A7C7E] dark:text-[#14B8A6] font-mono text-[10px] font-bold tabular-nums"
          >
            {selectedUids.length} / {students.length} Selected
          </span>
        </label>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid={`${testIdPrefix}-select-all`}
            onClick={handleSelectAll}
            disabled={students.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0A2240] hover:bg-[#0F2D52] text-white text-[11px] font-bold transition-colors disabled:opacity-50 cursor-pointer"
          >
            <CheckSquare className="w-3 h-3 text-[#F58B00]" />
            <span>Select All</span>
          </button>
          <button
            type="button"
            data-testid={`${testIdPrefix}-unselect-all`}
            onClick={handleUnselectAll}
            disabled={selectedUids.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F8FAFC] dark:bg-[#061325] hover:bg-slate-200 dark:hover:bg-[#1E3A5F] text-[#334155] dark:text-[#CBD5E1] border border-[#E2E8F0] dark:border-[#1E3A5F] text-[11px] font-bold transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Square className="w-3 h-3" />
            <span>Unselect All</span>
          </button>
        </div>
      </div>

      <div className="relative">
        <Search className="w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          data-testid={`${testIdPrefix}-search`}
          placeholder="Search student by name, ID, roll #..."
          className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-white dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0A7C7E] dark:focus:border-[#14B8A6]"
        />
      </div>

      <div
        className={`${maxHeightClass} overflow-y-auto border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-1.5 space-y-1 bg-[#F8FAFC] dark:bg-[#061325]`}
      >
        {filteredStudents.length === 0 ? (
          <div className="py-5 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
            {students.length === 0 ? 'No active student members found.' : 'No matching students.'}
          </div>
        ) : (
          filteredStudents.map((s) => {
            const checked = selectedSet.has(s.uid);
            return (
              <label
                key={s.uid}
                className={`flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                  checked
                    ? 'bg-[#0A7C7E]/10 dark:bg-[#14B8A6]/15 border border-[#0A7C7E]/25 dark:border-[#14B8A6]/35 text-[#0A2240] dark:text-white font-semibold'
                    : 'hover:bg-white dark:hover:bg-[#0D1F38] text-[#334155] dark:text-[#CBD5E1] border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleStudent(s.uid)}
                    data-testid={`${testIdPrefix}-checkbox-${s.uid}`}
                    className="w-4 h-4 accent-[#0A7C7E] dark:accent-[#14B8A6] rounded shrink-0 cursor-pointer"
                  />
                  <div className="truncate">
                    <span className="font-semibold">{s.fullName}</span>
                    <span className="ml-1.5 font-mono text-[10px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      ({s.studentId || `Roll #${s.rollNumber}`})
                    </span>
                  </div>
                </div>
                {s.department && (
                  <span className="text-[10px] text-[#64748B] dark:text-[#94A3B8] truncate max-w-[110px] shrink-0">
                    {s.department}
                  </span>
                )}
              </label>
            );
          })
        )}
      </div>
    </div>
  );
}

export default StudentMultiSelectChecklist;
