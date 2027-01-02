'use client';

import React, { useMemo, useState } from 'react';
import {
  Award,
  Crown,
  Download,
  Eye,
  History,
  Medal,
  Search,
  Sparkles,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import type {
  CertificateRecord,
  PortalDatabaseState,
  StudentPointSummary,
  StudentResultRecord,
} from '@/lib/types';
import {
  computeStudentLeaderboard,
  getIndiaDateISO,
  recomputeStudentPointSummaries,
} from '@/lib/portal-logic';
import { resolveCertificateCandidateAvatar } from '@/lib/certificate-layout';
import CertificatePreviewModal, { downloadCertificateAsPdf } from './CertificateModalAndPdf';
import SelectWithCustom from './SelectWithCustom';

export interface AdminPointManagementProps {
  state: PortalDatabaseState;
}

export function AdminPointManagement({ state }: AdminPointManagementProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'points' | 'achievements' | 'name'>('points');
  const [selectedStudent, setSelectedStudent] = useState<
    (StudentPointSummary & { rank: number }) | null
  >(null);
  const [previewCert, setPreviewCert] = useState<CertificateRecord | null>(null);

  const summaries = useMemo(() => {
    if (state.studentPoints && state.studentPoints.length > 0) {
      return state.studentPoints;
    }
    return recomputeStudentPointSummaries(state.users || [], state.studentResults || []);
  }, [state.studentPoints, state.users, state.studentResults]);

  const leaderboard = useMemo(() => computeStudentLeaderboard(summaries), [summaries]);

  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const s of summaries) {
      if (s.studentDepartment) set.add(s.studentDepartment);
    }
    return Array.from(set);
  }, [summaries]);

  const filteredLeaderboard = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = leaderboard.filter((item) => {
      if (departmentFilter !== 'all' && item.studentDepartment !== departmentFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.studentName.toLowerCase().includes(q) ||
        item.studentId.toLowerCase().includes(q) ||
        item.studentDepartment.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'achievements') {
      return [...list].sort(
        (a, b) => b.totalAchievements - a.totalAchievements || b.totalPoints - a.totalPoints
      );
    }
    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.studentName.localeCompare(b.studentName));
    }
    return list;
  }, [leaderboard, searchQuery, departmentFilter, sortBy]);

  const aggregateStats = useMemo(() => {
    let totalPointsAwarded = 0;
    let totalFirstPlaces = 0;
    let totalSecondPlaces = 0;
    let totalThirdPlaces = 0;
    let totalGradeA = 0;
    let totalGradeB = 0;
    for (const s of summaries) {
      totalPointsAwarded += s.totalPoints;
      totalFirstPlaces += s.firstPlaceCount;
      totalSecondPlaces += s.secondPlaceCount;
      totalThirdPlaces += s.thirdPlaceCount;
      totalGradeA += s.gradeACount;
      totalGradeB += s.gradeBCount;
    }
    return {
      totalPointsAwarded,
      totalFirstPlaces,
      totalSecondPlaces,
      totalThirdPlaces,
      totalGradeA,
      totalGradeB,
    };
  }, [summaries]);

  const handleExportCsv = () => {
    const headers = [
      'Rank',
      'Student Name',
      'Student ID',
      'Roll Number',
      'Department',
      'Total Points',
      '1st Positions',
      '2nd Positions',
      '3rd Positions',
      'A Grades',
      'B Grades',
      'Total Achievements',
    ];
    const rows = filteredLeaderboard.map((s) => [
      s.rank,
      `"${s.studentName.replace(/"/g, '""')}"`,
      s.studentId,
      s.rollNumber,
      `"${s.studentDepartment.replace(/"/g, '""')}"`,
      s.totalPoints,
      s.firstPlaceCount,
      s.secondPlaceCount,
      s.thirdPlaceCount,
      s.gradeACount,
      s.gradeBCount,
      s.totalAchievements,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ALNIBRAS_Student_Points_Leaderboard_${getIndiaDateISO()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const selectedStudentResults: StudentResultRecord[] = useMemo(() => {
    if (!selectedStudent) return [];
    return (state.studentResults || []).filter(
      (r) => r.studentUid === selectedStudent.studentUid && r.status === 'published'
    );
  }, [selectedStudent, state.studentResults]);

  const selectedStudentTransactions = useMemo(() => {
    if (!selectedStudent) return [];
    return (state.pointTransactions || []).filter(
      (t) => t.studentUid === selectedStudent.studentUid
    );
  }, [selectedStudent, state.pointTransactions]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#0A2240] via-[#0F2D52] to-[#0A7C7E] text-white rounded-2xl p-6 border border-[#14B8A6]/30 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[#F58B00] text-xs font-bold uppercase tracking-widest mb-1">
            <Crown className="w-4 h-4" /> Official Merit Ledger & Leaderboard
          </div>
          <h2 className="font-serif text-2xl font-bold">
            Student Point Management & Institutional Leaderboard
          </h2>
          <p className="text-slate-200 text-sm mt-1">
            Real-time cumulative point standings, position & grade breakdowns, transaction audit history, and CSV reporting.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          data-testid="export-points-csv"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F58B00] hover:bg-[#EA580C] text-[#0A2240] hover:text-white text-xs font-bold uppercase tracking-wider transition-all shadow-md shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" /> Export Point Report (CSV)
        </button>
      </div>

      {/* Position & Grade Statistics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
            Total Points Awarded
          </div>
          <div className="font-serif text-2xl font-bold text-[#0A2240] dark:text-white tabular-nums mt-1">
            {aggregateStats.totalPointsAwarded} <span className="text-xs font-mono text-[#0A7C7E] dark:text-[#14B8A6]">pts</span>
          </div>
        </div>
        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#EA580C] dark:text-[#F58B00]">
            1st Place Finishes
          </div>
          <div className="font-serif text-2xl font-bold text-[#0A2240] dark:text-white tabular-nums mt-1">
            {aggregateStats.totalFirstPlaces} <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">(3 pts ea)</span>
          </div>
        </div>
        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-[#CBD5E1]">
            2nd Place Finishes
          </div>
          <div className="font-serif text-2xl font-bold text-[#0A2240] dark:text-white tabular-nums mt-1">
            {aggregateStats.totalSecondPlaces} <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">(2 pts ea)</span>
          </div>
        </div>
        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-orange-700 dark:text-orange-400">
            3rd Place Finishes
          </div>
          <div className="font-serif text-2xl font-bold text-[#0A2240] dark:text-white tabular-nums mt-1">
            {aggregateStats.totalThirdPlaces} <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">(1 pt ea)</span>
          </div>
        </div>
        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            A Grade Honors
          </div>
          <div className="font-serif text-2xl font-bold text-[#0A2240] dark:text-white tabular-nums mt-1">
            {aggregateStats.totalGradeA} <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">(5 pts ea)</span>
          </div>
        </div>
        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#0A7C7E] dark:text-[#14B8A6]">
            B Grade Honors
          </div>
          <div className="font-serif text-2xl font-bold text-[#0A2240] dark:text-white tabular-nums mt-1">
            {aggregateStats.totalGradeB} <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">(3 pts ea)</span>
          </div>
        </div>
      </div>

      {/* Top Laureates Podium */}
      {leaderboard.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {leaderboard.slice(0, 3).map((stu) => (
            <div
              key={stu.studentUid}
              className={`rounded-xl p-5 border shadow-xs flex items-center justify-between ${
                stu.rank === 1
                  ? 'bg-gradient-to-br from-[#0A2240] to-[#0A7C7E] text-white border-[#F58B00]/70'
                  : 'bg-white dark:bg-[#0D1F38] text-[#0A2240] dark:text-white border-[#E2E8F0] dark:border-[#1E3A5F]'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center font-serif font-bold text-lg shrink-0 ${
                    stu.rank === 1
                      ? 'bg-[#F58B00] text-[#0A2240]'
                      : 'bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#14B8A6] border border-[#E2E8F0] dark:border-[#1E3A5F]'
                  }`}
                >
                  #{stu.rank}
                </div>
                <div className="min-w-0">
                  <div className={`text-[10px] font-bold uppercase tracking-widest ${stu.rank === 1 ? 'text-[#F58B00]' : 'text-[#0A7C7E] dark:text-[#14B8A6]'}`}>
                    {stu.rank === 1 ? 'Leaderboard Laureate' : `Rank #${stu.rank} Scholar`}
                  </div>
                  <div className="font-serif text-base font-bold truncate">{stu.studentName}</div>
                  <div
                    className={`text-xs font-mono truncate ${
                      stu.rank === 1 ? 'text-slate-200' : 'text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    {stu.studentId} · {stu.totalAchievements} Program(s)
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0 pl-2">
                <div
                  className={`font-mono text-2xl font-bold tabular-nums ${
                    stu.rank === 1 ? 'text-[#F58B00]' : 'text-[#0A2240] dark:text-white'
                  }`}
                >
                  {stu.totalPoints}
                </div>
                <div
                  className={`text-[10px] uppercase tracking-wider font-bold ${
                    stu.rank === 1 ? 'text-slate-200' : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  Total Points
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Search & Sort Controls */}
      <div className="bg-white dark:bg-[#0D1F38] rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] p-4 flex flex-col md:flex-row gap-3 items-center justify-between shadow-xs">
        <div className="relative w-full md:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student by name, Student ID, or department..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0A7C7E]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <SelectWithCustom
            aria-label="Filter by Department"
            value={departmentFilter}
            onChange={setDepartmentFilter}
            options={[
              { value: 'all', label: 'All Departments' },
              ...departments.map((d) => ({ value: d, label: d })),
            ]}
            customPlaceholder="Type department..."
            selectClassName="px-3 py-2 text-xs font-semibold rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC]"
          />

          <SelectWithCustom
            aria-label="Sort Leaderboard"
            value={sortBy}
            onChange={(val) => setSortBy(val as 'points' | 'achievements' | 'name')}
            options={[
              { value: 'points', label: 'Sort by: Highest Points (Leaderboard)' },
              { value: 'achievements', label: 'Sort by: Total Achievements' },
              { value: 'name', label: 'Sort by: Student Name (A–Z)' },
            ]}
            customPlaceholder="Custom sort key..."
            selectClassName="px-3 py-2 text-xs font-semibold rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC]"
          />
        </div>
      </div>

      {/* Leaderboard Table */}
      <div className="bg-white dark:bg-[#0D1F38] rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0A2240] text-white text-[11px] font-bold uppercase tracking-wider">
                <th className="py-3.5 px-4">Rank</th>
                <th className="py-3.5 px-4">Student Name</th>
                <th className="py-3.5 px-3">Student ID</th>
                <th className="py-3.5 px-3 text-center">1st / 2nd / 3rd</th>
                <th className="py-3.5 px-3 text-center">A / B Grades</th>
                <th className="py-3.5 px-3 text-center">Achievements</th>
                <th className="py-3.5 px-4 text-right">Total Points</th>
                <th className="py-3.5 px-4 text-right">Point History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E3A5F] text-sm">
              {filteredLeaderboard.map((stu) => (
                <tr
                  key={stu.studentUid}
                  data-testid={`leaderboard-row-${stu.studentUid}`}
                  className="hover:bg-[#F8FAFC] dark:hover:bg-[#061325]/70 transition-colors"
                >
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center justify-center w-7 h-7 rounded-lg font-mono text-xs font-bold tabular-nums ${
                        stu.rank === 1
                          ? 'bg-[#F58B00] text-[#0A2240]'
                          : stu.rank === 2
                          ? 'bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-white'
                          : stu.rank === 3
                          ? 'bg-[#FFF7ED] text-[#EA580C] border border-[#FED7AA] dark:bg-orange-950/60 dark:text-[#F58B00] dark:border-orange-900/50'
                          : 'bg-[#F8FAFC] dark:bg-[#061325] text-[#475569] dark:text-[#94A3B8]'
                      }`}
                    >
                      #{stu.rank}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-[#0A2240] text-[#F58B00] flex items-center justify-center font-serif font-bold text-xs shrink-0">
                        {stu.studentName.charAt(0)}
                      </div>
                      <div>
                        <div className="font-semibold text-[#0A2240] dark:text-white">{stu.studentName}</div>
                        <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{stu.studentDepartment}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-3 font-mono text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                    {stu.studentId}
                  </td>
                  <td className="py-3.5 px-3 text-center font-mono text-xs tabular-nums">
                    <span className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-300 font-bold">
                      {stu.firstPlaceCount}
                    </span>{' '}
                    /{' '}
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold">
                      {stu.secondPlaceCount}
                    </span>{' '}
                    /{' '}
                    <span className="px-2 py-0.5 rounded bg-[#FFF7ED] dark:bg-orange-950/50 text-[#EA580C] dark:text-[#F58B00] font-bold">
                      {stu.thirdPlaceCount}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-center font-mono text-xs tabular-nums">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-300 font-bold">
                      {stu.gradeACount} A
                    </span>{' '}
                    ·{' '}
                    <span className="px-2 py-0.5 rounded bg-[#F0FDFA] dark:bg-teal-950/50 text-[#0A7C7E] dark:text-[#14B8A6] font-bold">
                      {stu.gradeBCount} B
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-center font-mono text-xs font-bold text-[#0A2240] dark:text-white tabular-nums">
                    {stu.totalAchievements}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <span className="inline-flex items-center px-3 py-1 rounded-lg bg-[#0A2240] text-[#F58B00] font-mono text-sm font-bold tabular-nums">
                      {stu.totalPoints} pts
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedStudent(stu)}
                      data-testid={`inspect-student-points-${stu.studentUid}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-white dark:bg-[#061325] hover:bg-[#F8FAFC] dark:hover:bg-[#0F2D52] text-xs font-semibold text-[#0A2240] dark:text-white transition-colors cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5 text-[#0A7C7E] dark:text-[#14B8A6]" /> Point History
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Individual Student Point History & Certificates Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061325]/75 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-[#0D1F38] rounded-2xl border border-[#E2E8F0] dark:border-[#1E3A5F] max-w-3xl w-full overflow-hidden shadow-2xl my-8">
            <div className="bg-[#0A2240] text-white px-6 py-4 flex items-center justify-between border-b border-[#14B8A6]/30">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#F58B00]">
                  RANK #{selectedStudent.rank} · {selectedStudent.studentId}
                </span>
                <h3 className="font-serif text-lg font-bold">
                  {selectedStudent.studentName} — Point & Achievement Ledger
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="text-slate-300 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-[#F8FAFC] dark:bg-[#061325] p-3 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F]">
                  <div className="text-[10px] font-bold uppercase text-[#64748B] dark:text-[#94A3B8]">Total Points</div>
                  <div className="font-mono text-xl font-bold text-[#0A2240] dark:text-white tabular-nums">
                    {selectedStudent.totalPoints} pts
                  </div>
                </div>
                <div className="bg-[#F8FAFC] dark:bg-[#061325] p-3 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F]">
                  <div className="text-[10px] font-bold uppercase text-[#64748B] dark:text-[#94A3B8]">
                    1st / 2nd / 3rd
                  </div>
                  <div className="font-mono text-base font-bold text-[#0A2240] dark:text-white tabular-nums">
                    {selectedStudent.firstPlaceCount} / {selectedStudent.secondPlaceCount} /{' '}
                    {selectedStudent.thirdPlaceCount}
                  </div>
                </div>
                <div className="bg-[#F8FAFC] dark:bg-[#061325] p-3 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F]">
                  <div className="text-[10px] font-bold uppercase text-[#64748B] dark:text-[#94A3B8]">A / B Grades</div>
                  <div className="font-mono text-base font-bold text-[#0A2240] dark:text-white tabular-nums">
                    {selectedStudent.gradeACount} A · {selectedStudent.gradeBCount} B
                  </div>
                </div>
                <div className="bg-[#F8FAFC] dark:bg-[#061325] p-3 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F]">
                  <div className="text-[10px] font-bold uppercase text-[#64748B] dark:text-[#94A3B8]">Programs</div>
                  <div className="font-mono text-xl font-bold text-[#0A2240] dark:text-white tabular-nums">
                    {selectedStudent.totalAchievements}
                  </div>
                </div>
              </div>

              {/* Program-wise Results */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#0A2240] dark:text-[#14B8A6] mb-2.5">
                  Published Program Results & Certificates ({selectedStudentResults.length})
                </h4>
                {selectedStudentResults.length === 0 ? (
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] bg-[#F8FAFC] dark:bg-[#061325] p-4 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F]">
                    No published results recorded for this student yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {selectedStudentResults.map((sr) => {
                      const cert = (state.certificates || []).find(
                        (c) => c.id === sr.certificateId || c.resultId === sr.id
                      );
                      return (
                        <div
                          key={sr.id}
                          className="border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <div className="font-semibold text-sm text-[#0A2240] dark:text-white">
                              {sr.programName}
                            </div>
                            <div className="text-xs text-[#64748B] dark:text-[#94A3B8] font-mono">
                              Date: {sr.programDate} · Position: {sr.position} ({sr.positionPoints}
                              p) · Grade: {sr.grade} ({sr.gradePoints}p)
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-1 rounded bg-[#0A2240] text-[#F58B00] font-mono text-xs font-bold tabular-nums">
                              +{sr.totalPoints} pts
                            </span>
                            {cert && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setPreviewCert(cert)}
                                  className="px-2.5 py-1 rounded border border-[#E2E8F0] dark:border-[#1E3A5F] text-xs font-semibold text-[#0A2240] dark:text-white hover:bg-[#F8FAFC] dark:hover:bg-[#061325] cursor-pointer"
                                >
                                  Preview Cert
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const matchedProg = (state.programResults || []).find(
                                      (pr) => pr.id === cert.programId
                                    );
                                    void downloadCertificateAsPdf(
                                      cert,
                                      state.certificateSettings,
                                      state.branding,
                                      {
                                        fallbackVenue: matchedProg?.programVenue || matchedProg?.venue,
                                        candidateAvatar: resolveCertificateCandidateAvatar(cert, state),
                                      }
                                    );
                                  }}
                                  className="px-2.5 py-1 rounded bg-[#0A7C7E] text-white text-xs font-bold cursor-pointer"
                                >
                                  PDF
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Point Transactions Audit Log */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#0A2240] dark:text-[#14B8A6] mb-2.5">
                  Point Transaction Audit Log ({selectedStudentTransactions.length})
                </h4>
                {selectedStudentTransactions.length === 0 ? (
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">No point transactions logged.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedStudentTransactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg px-3.5 py-2.5 flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-bold text-[#0A2240] dark:text-white">{tx.programName}</span>
                          <span className="text-[#64748B] dark:text-[#94A3B8] ml-2 font-mono">
                            ({tx.reason} · {tx.position} / {tx.grade})
                          </span>
                        </div>
                        <div className="font-mono font-bold tabular-nums">
                          <span
                            className={
                              tx.deltaPoints >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
                            }
                          >
                            {tx.deltaPoints >= 0 ? `+${tx.deltaPoints}` : tx.deltaPoints} pts
                          </span>
                          <span className="text-[#64748B] dark:text-[#94A3B8] ml-2">
                            (Bal: {tx.previousBalance} → {tx.newBalance})
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <CertificatePreviewModal
        certificate={previewCert}
        candidateAvatar={
          previewCert ? resolveCertificateCandidateAvatar(previewCert, state) : undefined
        }
        settings={state.certificateSettings}
        branding={state.branding}
        fallbackVenue={
          previewCert
            ? (state.programResults || []).find((pr) => pr.id === previewCert.programId)
                ?.programVenue ||
              (state.programResults || []).find((pr) => pr.id === previewCert.programId)?.venue
            : undefined
        }
        onClose={() => setPreviewCert(null)}
      />
    </div>
  );
}

export default AdminPointManagement;

