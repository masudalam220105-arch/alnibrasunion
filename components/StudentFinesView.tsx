'use client';

import React, { useMemo, useState } from 'react';
import {
  IndianRupee,
  AlertTriangle,
  CheckCircle,
  Clock,
  Download,
  FileText,
  Receipt,
} from 'lucide-react';
import { formatIndiaDate, formatINR, getFineAmounts } from '@/lib/portal-logic';
import type { FineRecord, FineStatus, UserProfile } from '@/lib/types';

export interface StudentFinesViewProps {
  currentUser: UserProfile;
  fines: FineRecord[];
  showToast?: (message: string, type: 'success' | 'error') => void;
}

export function StudentFinesView({
  currentUser,
  fines = [],
  showToast,
}: StudentFinesViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | FineStatus>('all');

  const myFines = useMemo(() => {
    return fines.filter((f) => f.studentUid === currentUser.uid);
  }, [fines, currentUser.uid]);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return myFines;
    return myFines.filter((f) => f.status === statusFilter);
  }, [myFines, statusFilter]);

  const stats = useMemo(() => {
    let unpaidTotal = 0;
    let paidTotal = 0;
    let overdueCount = 0;
    let activeOpenCount = 0;

    for (const f of myFines) {
      if (f.status === 'cancelled') continue;
      const { paid, remaining } = getFineAmounts(f);
      unpaidTotal += remaining;
      paidTotal += paid;
      if (f.status === 'overdue' && remaining > 0) {
        overdueCount += 1;
      }
      if (remaining > 0) {
        activeOpenCount += 1;
      }
    }
    return { unpaidTotal, paidTotal, overdueCount, activeOpenCount };
  }, [myFines]);

  const handleDownloadNotice = (fine: FineRecord) => {
    const { total, paid, remaining } = getFineAmounts(fine);
    const paymentLines =
      fine.payments && fine.payments.length > 0
        ? fine.payments
            .map(
              (p) =>
                `  - ${p.date}: ${formatINR(p.amount)} (${p.paymentMethod}) · Receipt: ${p.receiptNumber}`
            )
            .join('\n')
        : '  No payments recorded yet.';

    const textContent = `
=====================================================
AL-NIBRAS CLASS UNION - OFFICIAL DUES & FINE NOTICE
=====================================================
Notice ID: ${fine.id}
Student: ${fine.studentName} (Roll: ${fine.studentRoll})
Date Issued: ${fine.issueDate}
Due Date: ${fine.dueDate}
Category: ${fine.category}
Status: ${fine.status.toUpperCase()}
Total Fine Amount: ${formatINR(total)} (INR)
Amount Paid: ${formatINR(paid)} (INR)
Remaining Balance: ${formatINR(remaining)} (INR)

Title: ${fine.title}
Details:
${fine.description}

Payment Installment History:
${paymentLines}

Payment Instructions:
Please present this official slip at the Union Secretariat Office
(Suite 204, Second Floor) during administrative working hours.
=====================================================
    `.trim();

    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `AL_NIBRAS_Fine_Notice_${fine.id}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast?.('Official fine notice downloaded.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-serif-display font-bold text-[#0A2240] dark:text-white flex items-center gap-2">
          <IndianRupee className="w-6 h-6 text-[#0A7C7E] dark:text-[#14B8A6]" />
          My Fines
        </h1>
        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
          Review your personal union fines, partial/full payments, and settlement receipts in Indian Rupees (₹ INR)
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[#64748B] dark:text-[#94A3B8] mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Remaining Fines (INR)</span>
            <AlertTriangle className="w-4 h-4 text-[#F58B00]" />
          </div>
          <p className="text-2xl font-bold text-[#0A2240] dark:text-white font-mono-tabular tabular-nums">
            {formatINR(stats.unpaidTotal)}
            <span className="text-xs font-normal text-[#64748B] dark:text-[#94A3B8] ml-1.5">
              ({stats.activeOpenCount} open)
            </span>
          </p>
        </div>

        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[#64748B] dark:text-[#94A3B8] mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Overdue Notices</span>
            <Clock className="w-4 h-4 text-red-600 dark:text-red-400" />
          </div>
          <p className="text-2xl font-bold text-red-600 dark:text-red-400 font-mono-tabular tabular-nums">
            {stats.overdueCount}
          </p>
        </div>

        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[#64748B] dark:text-[#94A3B8] mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Paid So Far (INR)</span>
            <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 font-mono-tabular tabular-nums">
            {formatINR(stats.paidTotal)}
          </p>
        </div>
      </div>

      {/* Filter by status */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#0D1F38] p-3.5 border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl">
        <span className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">Filter by Status:</span>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(['all', 'unpaid', 'partial', 'paid', 'overdue', 'cancelled'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-md capitalize font-medium transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#0A2240] dark:bg-[#0A7C7E] text-white shadow-xs'
                  : 'bg-[#F8FAFC] dark:bg-[#061325] text-[#64748B] dark:text-[#94A3B8] hover:bg-slate-200 dark:hover:bg-[#1E3A5F]'
              }`}
            >
              {st === 'partial' ? 'Partial' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Fines Cards / List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-12 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
            <CheckCircle className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto mb-2" />
            <p className="font-semibold text-[#0A2240] dark:text-white">No Fines or Pending Notices</p>
            <p className="text-[#64748B] dark:text-[#94A3B8] mt-0.5">Your union fine record is in perfect standing.</p>
          </div>
        ) : (
          filtered.map((fine) => {
            const { total, paid, remaining } = getFineAmounts(fine);
            const pctPaid = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
            return (
              <div
                key={fine.id}
                className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5 max-w-xl">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                          fine.status === 'paid'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : fine.status === 'partial'
                            ? 'bg-[#FFF7ED] text-[#EA580C] border border-[#FED7AA]'
                            : fine.status === 'overdue'
                            ? 'bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300'
                            : fine.status === 'cancelled'
                            ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                        }`}
                      >
                        {fine.status === 'partial' ? 'partially paid' : fine.status}
                      </span>
                      <span className="text-xs font-medium text-[#0A7C7E] dark:text-[#14B8A6]">
                        {fine.category}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#0A2240] dark:text-white">{fine.title}</h3>
                    {fine.description && <p className="text-xs text-[#334155] dark:text-[#CBD5E1]">{fine.description}</p>}
                    <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono-tabular tabular-nums pt-1">
                      <span>Issued: {fine.issueDate}</span>
                      <span>Due Date: {fine.dueDate}</span>
                      {fine.paidAt && (
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                          Settled: {formatIndiaDate(fine.paidAt)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col sm:items-end justify-between gap-2 shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-[#E2E8F0] dark:border-[#1E3A5F]">
                    <div className="sm:text-right font-mono-tabular tabular-nums">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                        {fine.status === 'cancelled'
                          ? 'Cancelled Amount'
                          : remaining === 0
                          ? 'Paid in Full'
                          : 'Remaining Balance'}
                      </div>
                      <div
                        className={`text-xl font-bold ${
                          fine.status === 'cancelled'
                            ? 'text-slate-400 line-through'
                            : remaining === 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {fine.status === 'cancelled' ? formatINR(total) : formatINR(remaining)}
                      </div>
                      <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5 flex sm:justify-end gap-2.5">
                        <span>Total: {formatINR(total)}</span>
                        {paid > 0 && (
                          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                            Paid: {formatINR(paid)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      {fine.documentUrl && (
                        <a
                          href={fine.documentUrl}
                          target="_blank"
                          rel="noreferrer"
                          download={fine.documentName || 'Supporting_Document'}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] text-[#334155] dark:text-[#CBD5E1] hover:text-[#0A2240] dark:hover:text-white rounded-lg text-xs font-medium transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#0A7C7E] dark:text-[#14B8A6]" />
                          Attachment
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDownloadNotice(fine)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0A2240] hover:bg-[#0F2D52] text-white rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-[#F58B00]" />
                        Download Notice
                      </button>
                    </div>
                  </div>
                </div>

                {/* Progress bar + installment history when partial or paid installments exist */}
                {fine.status !== 'cancelled' && paid > 0 && (
                  <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#1E3A5F] space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono-tabular tabular-nums">
                      <span>Payment Progress ({pctPaid}%)</span>
                      <span>
                        Paid {formatINR(paid)} of {formatINR(total)} · Remaining {formatINR(remaining)}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 dark:bg-[#061325] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          remaining === 0 ? 'bg-emerald-600' : 'bg-[#0A7C7E]'
                        }`}
                        style={{ width: `${pctPaid}%` }}
                      />
                    </div>
                    {fine.payments && fine.payments.length > 0 && (
                      <div className="bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg p-2.5 space-y-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1">
                          <Receipt className="w-3 h-3 text-[#0A7C7E] dark:text-[#14B8A6]" />
                          Installment Payment History
                        </div>
                        {fine.payments.map((pmt) => (
                          <div
                            key={pmt.id}
                            className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#334155] dark:text-[#CBD5E1] font-mono-tabular tabular-nums"
                          >
                            <span>
                              {pmt.date} · {pmt.receiptNumber} ({pmt.paymentMethod})
                              {pmt.remarks ? ` — ${pmt.remarks}` : ''}
                            </span>
                            <span className="font-bold text-emerald-700 dark:text-emerald-400">
                              +{formatINR(pmt.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
