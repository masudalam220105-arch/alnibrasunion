'use client';

import React, { useMemo, useState } from 'react';
import {
  IndianRupee,
  Search,
  Plus,
  Download,
  AlertTriangle,
  CheckCircle,
  Clock,
  Ban,
  FileText,
  Trash2,
  Edit,
  X,
  Wallet,
} from 'lucide-react';
import type {
  BrandingConfig,
  CustomTypeRecord,
  FinancialReceiptRecord,
  FineRecord,
  FineStatus,
  PaymentMethodType,
  UserProfile,
} from '@/lib/types';
import { filterFines, formatINR, getFineAmounts, getIndiaDateISO } from '@/lib/portal-logic';
import { CustomTypeSelector } from './CustomTypeSelector';
import { DeviceFileUpload, type UploadedFileMeta } from './DeviceFileUpload';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import SelectWithCustom from './SelectWithCustom';
import { OfficialReceiptModal } from './UnionFinancialManagement';
import StudentMultiSelectChecklist from './StudentMultiSelectChecklist';

export interface AdminFineManagementProps {
  fines: FineRecord[];
  users: UserProfile[];
  customTypes: CustomTypeRecord[];
  branding?: BrandingConfig;
  onMutate: (
    payload: Record<string, unknown>
  ) => Promise<{ ok: boolean; error?: string; receipt?: FinancialReceiptRecord }>;
  showToast: (message: string, type: 'success' | 'error') => void;
  onAddNewCustomType?: (module: string, name: string) => void;
}

const DEFAULT_FINE_CATEGORIES = ['Library', 'Administrative', 'Academic', 'Disciplinary', 'Equipment', 'Program'];
const PAYMENT_METHODS: PaymentMethodType[] = ['Cash', 'UPI', 'Bank Transfer', 'Online Payment', 'Other'];

export function AdminFineManagement({
  fines = [],
  users = [],
  customTypes = [],
  branding,
  onMutate,
  showToast,
  onAddNewCustomType,
}: AdminFineManagementProps) {
  const students = useMemo(() => users.filter((u) => u.role === 'student'), [users]);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | FineStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedStudentFilter, setSelectedStudentFilter] = useState('all');

  // Create/Edit Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingFine, setEditingFine] = useState<FineRecord | null>(null);
  const [pendingDeleteFine, setPendingDeleteFine] = useState<FineRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Partial / Full Payment Modal State
  const [payingFine, setPayingFine] = useState<FineRecord | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [paymentDate, setPaymentDate] = useState<string>(getIndiaDateISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('Cash');
  const [paymentReference, setPaymentReference] = useState<string>('');
  const [paymentRemarks, setPaymentRemarks] = useState<string>('');
  const [isRecordingPayment, setIsRecordingPayment] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<FinancialReceiptRecord | null>(null);

  // Form State
  const [recipientMode, setRecipientMode] = useState<'single' | 'multiple' | 'class'>('single');
  const [selectedStudentUids, setSelectedStudentUids] = useState<string[]>([]);
  const [singleStudentUid, setSingleStudentUid] = useState<string>('');
  const [selectedDepartmentClass, setSelectedDepartmentClass] = useState<string>('all');

  const [fineForm, setFineForm] = useState(() => ({
    title: '',
    description: '',
    amount: 250,
    category: 'Library',
    issueDate: getIndiaDateISO(),
    dueDate: getIndiaDateISO(new Date(Date.now() + 14 * 86400000)),
    status: 'unpaid' as FineStatus,
    documentUrl: '',
    documentName: '',
  }));

  const filtered = useMemo(() => {
    return filterFines(fines, {
      query: searchQuery,
      status: statusFilter,
      studentUid: selectedStudentFilter === 'all' ? '' : selectedStudentFilter,
      category: categoryFilter,
    });
  }, [fines, searchQuery, statusFilter, selectedStudentFilter, categoryFilter]);

  // Summary Metrics accounting for partial payments accurately
  const stats = useMemo(() => {
    let unpaidTotal = 0;
    let paidTotal = 0;
    let overdueCount = 0;
    let unpaidCount = 0;
    let partialCount = 0;
    let paidCount = 0;

    for (const f of fines) {
      if (f.status === 'cancelled') continue;
      const { paid, remaining } = getFineAmounts(f);
      unpaidTotal += remaining;
      paidTotal += paid;
      if (f.status === 'paid' || remaining === 0) {
        paidCount += 1;
      } else if (f.status === 'partial' || paid > 0) {
        partialCount += 1;
      } else if (f.status === 'overdue') {
        overdueCount += 1;
      } else {
        unpaidCount += 1;
      }
    }
    return { unpaidTotal, paidTotal, overdueCount, unpaidCount, partialCount, paidCount };
  }, [fines]);

  const openCreateModal = () => {
    setEditingFine(null);
    setRecipientMode('single');
    setSingleStudentUid(students[0]?.uid || '');
    setSelectedStudentUids([]);
    setFineForm({
      title: '',
      description: '',
      amount: 250,
      category: 'Library',
      issueDate: getIndiaDateISO(),
      dueDate: getIndiaDateISO(new Date(Date.now() + 14 * 86400000)),
      status: 'unpaid',
      documentUrl: '',
      documentName: '',
    });
    setShowModal(true);
  };

  const openEditModal = (fine: FineRecord) => {
    setEditingFine(fine);
    setRecipientMode('single');
    setSingleStudentUid(fine.studentUid);
    setFineForm({
      title: fine.title,
      description: fine.description,
      amount: fine.amount,
      category: fine.category,
      issueDate: fine.issueDate,
      dueDate: fine.dueDate,
      status: fine.status,
      documentUrl: fine.documentUrl || '',
      documentName: fine.documentName || '',
    });
    setShowModal(true);
  };

  const openPaymentModal = (fine: FineRecord) => {
    const { remaining } = getFineAmounts(fine);
    setPayingFine(fine);
    setPaymentAmount(String(remaining));
    setPaymentDate(getIndiaDateISO());
    setPaymentMethod('Cash');
    setPaymentReference('');
    setPaymentRemarks('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fineForm.title.trim()) {
      showToast('Fine title is required.', 'error');
      return;
    }
    if (fineForm.amount <= 0) {
      showToast('Fine amount must be greater than zero.', 'error');
      return;
    }

    if (editingFine) {
      const res = await onMutate({
        action: 'UPDATE_FINE',
        fineId: editingFine.id,
        ...fineForm,
      });
      if (res.ok) {
        showToast('Fine record successfully updated.', 'success');
        setShowModal(false);
      } else {
        showToast(res.error || 'Failed to update fine record.', 'error');
      }
      return;
    }

    let targetStudents: UserProfile[] = [];
    if (recipientMode === 'single') {
      const found = students.find((s) => s.uid === singleStudentUid);
      if (found) targetStudents = [found];
    } else if (recipientMode === 'multiple') {
      targetStudents = students.filter((s) => selectedStudentUids.includes(s.uid));
    } else if (recipientMode === 'class') {
      targetStudents =
        selectedDepartmentClass === 'all'
          ? students
          : students.filter((s) => s.department === selectedDepartmentClass);
    }

    if (targetStudents.length === 0) {
      showToast('Please select at least one student recipient.', 'error');
      return;
    }

    const res = await onMutate({
      action: 'CREATE_FINE',
      targetStudentUids: targetStudents.map((s) => s.uid),
      ...fineForm,
    });

    if (res.ok) {
      showToast(`Fine record issued to ${targetStudents.length} student(s).`, 'success');
      setShowModal(false);
    } else {
      showToast(res.error || 'Failed to issue fine.', 'error');
    }
  };

  const handleRecordPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingFine) return;

    const { remaining } = getFineAmounts(payingFine);
    const amountVal = Number(paymentAmount);
    if (!Number.isFinite(amountVal) || amountVal <= 0 || amountVal > remaining + 0.001) {
      showToast(`Enter an amount between ₹1 and ${formatINR(remaining)}.`, 'error');
      return;
    }

    setIsRecordingPayment(true);
    try {
      const res = await onMutate({
        action: 'RECORD_FINE_PAYMENT',
        fineId: payingFine.id,
        amount: amountVal,
        date: paymentDate,
        paymentMethod,
        referenceNumber: paymentReference.trim() || undefined,
        remarks: paymentRemarks.trim() || undefined,
      });
      if (res.ok) {
        const paidNow = Math.min(remaining, Math.round(amountVal * 100) / 100);
        const leftAfter = Math.max(0, Math.round((remaining - paidNow) * 100) / 100);
        showToast(
          leftAfter === 0
            ? `Recorded ${formatINR(paidNow)} — fine settled in full.`
            : `Recorded ${formatINR(paidNow)} partial payment · ${formatINR(leftAfter)} remaining.`,
          'success'
        );
        setPayingFine(null);
        if (res.receipt) {
          setActiveReceipt(res.receipt);
        }
      } else {
        showToast(res.error || 'Failed to record fine payment.', 'error');
      }
    } finally {
      setIsRecordingPayment(false);
    }
  };

  const handleDelete = (fine: FineRecord) => {
    setPendingDeleteFine(fine);
  };

  const executeDeleteFine = async () => {
    if (!pendingDeleteFine) return;
    setIsDeleting(true);
    try {
      const res = await onMutate({
        action: 'DELETE_FINE',
        fineId: pendingDeleteFine.id,
      });
      if (res.ok) {
        showToast('Fine record deleted.', 'success');
        setPendingDeleteFine(null);
      } else {
        showToast(res.error || 'Failed to delete fine.', 'error');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUpdateStatus = async (fine: FineRecord, newStatus: FineStatus) => {
    const res = await onMutate({
      action: 'UPDATE_FINE_STATUS',
      fineId: fine.id,
      status: newStatus,
    });
    if (res.ok) {
      showToast(`Fine status changed to ${newStatus.toUpperCase()}.`, 'success');
    } else {
      showToast(res.error || 'Failed to update fine status.', 'error');
    }
  };

  const handleExportReport = () => {
    if (filtered.length === 0) {
      showToast('No fine records to export in current filter view.', 'error');
      return;
    }

    const headers = [
      'Fine ID',
      'Student Name',
      'Student Roll',
      'Department',
      'Title',
      'Category',
      'Total Amount (INR)',
      'Paid Amount (INR)',
      'Remaining Balance (INR)',
      'Status',
      'Issue Date',
      'Due Date',
      'Settled At',
    ];

    const rows = filtered.map((f) => {
      const { total, paid, remaining } = getFineAmounts(f);
      return [
        f.id,
        `"${f.studentName.replace(/"/g, '""')}"`,
        f.studentRoll,
        `"${f.studentDepartment.replace(/"/g, '""')}"`,
        `"${f.title.replace(/"/g, '""')}"`,
        `"${f.category.replace(/"/g, '""')}"`,
        total,
        paid,
        remaining,
        f.status,
        f.issueDate,
        f.dueDate,
        f.paidAt || 'N/A',
      ];
    });

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `alnibras-fines-report-${getIndiaDateISO()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast(`Exported ${filtered.length} fine records to CSV report.`, 'success');
  };

  const uniqueDepartments = Array.from(new Set(students.map((s) => s.department)));
  const activeOutstandingCount = stats.unpaidCount + stats.partialCount + stats.overdueCount;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif-display font-bold text-[#0A2240] dark:text-white">
            Fine &amp; Dues Management System
          </h1>
          <p className="text-xs text-slate-500 dark:text-[#94A3B8] mt-0.5">
            Administer institutional fines, partial/full installment payments, and official receipt issuance
          </p>
        </div>
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0A2240] dark:text-white bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5 text-[#0A7C7E] dark:text-[#14B8A6]" />
            Export Fine Report
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#0A2240] bg-[#F58B00] hover:bg-[#EA580C] rounded-lg transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            Issue New Fine
          </button>
        </div>
      </div>

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-[#94A3B8] mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Remaining Dues</span>
            <AlertTriangle className="w-4 h-4 text-[#F58B00]" />
          </div>
          <p className="text-2xl font-bold text-[#0A2240] dark:text-white font-mono-tabular tabular-nums">
            {formatINR(stats.unpaidTotal)}
            <span className="text-xs font-normal text-slate-400 ml-1.5">
              ({activeOutstandingCount} open)
            </span>
          </p>
        </div>

        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-[#94A3B8] mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Collected / Paid</span>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 font-mono-tabular tabular-nums">
            {formatINR(stats.paidTotal)}
            <span className="text-xs font-normal text-slate-400 ml-1.5">
              ({stats.paidCount} full{stats.partialCount > 0 ? `, ${stats.partialCount} partial` : ''})
            </span>
          </p>
        </div>

        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-[#94A3B8] mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Overdue Notices</span>
            <Clock className="w-4 h-4 text-red-600" />
          </div>
          <p className="text-2xl font-bold text-red-600 font-mono-tabular tabular-nums">
            {stats.overdueCount}
          </p>
        </div>

        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-[#94A3B8] mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Total Records</span>
            <IndianRupee className="w-4 h-4 text-[#0A7C7E] dark:text-[#14B8A6]" />
          </div>
          <p className="text-2xl font-bold text-[#0A2240] dark:text-white font-mono-tabular tabular-nums">
            {fines.length}
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-[#0D1F38] p-4 border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
        <div className="sm:col-span-4 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by student, title, description, or roll..."
            className="w-full pl-9 pr-3.5 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0A7C7E]"
          />
        </div>

        <div className="sm:col-span-3">
          <SelectWithCustom
            aria-label="Filter by fine status"
            value={statusFilter}
            onChange={(val) => setStatusFilter(val as 'all' | FineStatus)}
            options={[
              { value: 'all', label: 'All Fine Statuses' },
              { value: 'unpaid', label: 'Unpaid' },
              { value: 'partial', label: 'Partially Paid' },
              { value: 'paid', label: 'Paid' },
              { value: 'overdue', label: 'Overdue' },
              { value: 'cancelled', label: 'Cancelled' },
            ]}
            customPlaceholder="Type status..."
            selectClassName="w-full px-3 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0A7C7E]"
          />
        </div>

        <div className="sm:col-span-3">
          <SelectWithCustom
            aria-label="Filter by student"
            value={selectedStudentFilter}
            onChange={setSelectedStudentFilter}
            options={[
              { value: 'all', label: 'All Students' },
              ...students.map((s) => ({
                value: s.uid,
                label: `${s.fullName} (${s.rollNumber})`,
              })),
            ]}
            customPlaceholder="Type student UID..."
            selectClassName="w-full px-3 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0A7C7E]"
          />
        </div>

        <div className="sm:col-span-2">
          <SelectWithCustom
            aria-label="Filter by fine category"
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { value: 'all', label: 'All Categories' },
              ...DEFAULT_FINE_CATEGORIES.map((c) => ({ value: c, label: c })),
            ]}
            savedCustomOptions={customTypes
              .filter((ct) => ct.module === 'fines')
              .map((ct) => ct.name)}
            customPlaceholder="Type category..."
            selectClassName="w-full px-3 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0A7C7E]"
          />
        </div>
      </div>

      {/* Fines Table */}
      <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl overflow-hidden shadow-xs">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
            No fines match your search and filter criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                  <th className="py-3 px-4">Student Scholar</th>
                  <th className="py-3 px-4">Fine Title &amp; Details</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Amount &amp; Balance</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E3A5F]">
                {filtered.map((fine) => {
                  const { total, paid, remaining } = getFineAmounts(fine);
                  const canPay = fine.status !== 'cancelled' && remaining > 0;
                  return (
                    <tr key={fine.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#1E3A5F]/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#0A2240] dark:text-white">{fine.studentName}</p>
                        <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] font-mono-tabular">
                          Roll: {fine.studentRoll} · {fine.studentDepartment}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="font-medium text-slate-900 dark:text-white">{fine.title}</p>
                        <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] truncate">{fine.description}</p>
                        {fine.payments && fine.payments.length > 0 && (
                          <p className="text-[10px] text-[#0A7C7E] dark:text-[#14B8A6] font-medium mt-0.5">
                            {fine.payments.length} payment installment(s) recorded
                          </p>
                        )}
                        {fine.documentUrl && (
                          <a
                            href={fine.documentUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-[#F58B00] hover:underline mt-0.5"
                          >
                            <FileText className="w-3 h-3" />
                            {fine.documentName || 'Supporting Notice Attachment'}
                          </a>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-[#CBD5E1]">{fine.category}</td>

                      <td className="py-3.5 px-4 font-mono-tabular whitespace-nowrap">
                        <div className="font-bold text-[#0A2240] dark:text-white">{formatINR(total)}</div>
                        {(paid > 0 || fine.status === 'partial') && fine.status !== 'cancelled' && (
                          <div className="text-[11px] space-y-0.5 mt-0.5">
                            <div className="text-emerald-700 dark:text-emerald-400 font-semibold">
                              Paid: {formatINR(paid)}
                            </div>
                            <div className={remaining > 0 ? 'text-rose-700 dark:text-rose-400 font-semibold' : 'text-slate-400'}>
                              Left: {formatINR(remaining)}
                            </div>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-mono-tabular text-slate-600 dark:text-[#94A3B8]">
                        <div>{fine.dueDate}</div>
                        <div className="text-[11px] text-slate-400">Issued: {fine.issueDate}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider ${
                            fine.status === 'paid'
                              ? 'bg-emerald-100 text-emerald-800'
                              : fine.status === 'partial'
                              ? 'bg-[#FFF7ED] text-[#EA580C] border border-[#FED7AA]'
                              : fine.status === 'overdue'
                              ? 'bg-red-100 text-red-800'
                              : fine.status === 'cancelled'
                              ? 'bg-slate-100 text-slate-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {fine.status === 'partial' ? 'partial' : fine.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {canPay && (
                            <button
                              type="button"
                              onClick={() => openPaymentModal(fine)}
                              title="Record Partial or Full Payment"
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-[#0A7C7E] text-white hover:bg-[#086365] rounded-md cursor-pointer transition-colors"
                            >
                              <Wallet className="w-3 h-3" />
                              Record Payment
                            </button>
                          )}
                          {canPay && (
                            <button
                              type="button"
                              onClick={() =>
                                onMutate({
                                  action: 'RECORD_FINE_PAYMENT',
                                  fineId: fine.id,
                                  amount: remaining,
                                  date: getIndiaDateISO(),
                                  paymentMethod: 'Cash',
                                  remarks: 'Full settlement via quick-settle action',
                                }).then((r) => {
                                  if (r.ok) {
                                    showToast(`Settled ${formatINR(remaining)} in full.`, 'success');
                                  } else {
                                    showToast(r.error || 'Failed to settle fine.', 'error');
                                  }
                                })
                              }
                              title="Settle Full Remaining Balance"
                              className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                          )}
                          {fine.status === 'paid' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(fine, 'unpaid')}
                              title="Reset to Unpaid"
                              className="p-1 text-amber-600 hover:bg-amber-50 rounded cursor-pointer"
                            >
                              <Clock className="w-4 h-4" />
                            </button>
                          )}
                          {fine.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(fine, 'cancelled')}
                              title="Cancel Fine"
                              className="p-1 text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditModal(fine)}
                            title="Edit Fine"
                            className="p-1 text-slate-600 hover:bg-slate-100 rounded cursor-pointer"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(fine)}
                            title="Delete Fine"
                            className="p-1 text-red-500 hover:bg-red-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Partial / Full Payment Modal */}
      {payingFine && (() => {
        const { total, paid, remaining } = getFineAmounts(payingFine);
        const halfAmount = Math.max(1, Math.round((remaining / 2) * 100) / 100);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#061325]/75 backdrop-blur-xs p-4 overflow-y-auto"
            role="dialog"
            aria-modal="true"
          >
            <div className="relative w-full max-w-lg bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl shadow-xl overflow-hidden my-8">
              <div className="bg-[#0A2240] px-6 py-4 text-white flex items-center justify-between border-b border-[#14B8A6]/30">
                <div className="flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-[#F58B00]" />
                  <h3 className="font-serif-display font-bold text-lg text-white">
                    Record Fine Payment (Partial or Full)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPayingFine(null)}
                  className="p-1 text-slate-300 hover:text-white rounded cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleRecordPaymentSubmit} className="p-6 space-y-4 text-xs">
                <div className="bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg p-3.5 space-y-1.5">
                  <div className="font-bold text-[#0A2240] dark:text-white text-sm">{payingFine.title}</div>
                  <div className="text-slate-600 dark:text-[#94A3B8]">
                    Student: <span className="font-semibold text-[#0A2240] dark:text-white">{payingFine.studentName}</span> ({payingFine.studentRoll})
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E3A5F] font-mono-tabular">
                    <div>
                      <span className="block text-[10px] uppercase text-slate-500 dark:text-[#94A3B8]">Total Fine</span>
                      <span className="font-bold text-[#0A2240] dark:text-white">{formatINR(total)}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-slate-500 dark:text-[#94A3B8]">Already Paid</span>
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">{formatINR(paid)}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-slate-500 dark:text-[#94A3B8]">Remaining</span>
                      <span className="font-bold text-rose-700 dark:text-rose-400">{formatINR(remaining)}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="fine-payment-amount" className="font-semibold text-slate-700 dark:text-[#CBD5E1]">
                      Payment Amount Received (₹ INR)
                    </label>
                    <div className="flex items-center gap-1.5">
                      {remaining > 1 && (
                        <button
                          type="button"
                          onClick={() => setPaymentAmount(String(halfAmount))}
                          className="px-2 py-0.5 rounded border border-[#E2E8F0] dark:border-[#1E3A5F] text-[10px] font-semibold text-slate-700 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-[#1E3A5F]/40 cursor-pointer"
                        >
                          50% ({formatINR(halfAmount)})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setPaymentAmount(String(remaining))}
                        className="px-2 py-0.5 rounded border border-[#0A7C7E] bg-[#0A7C7E]/10 text-[10px] font-semibold text-[#0A7C7E] dark:text-[#14B8A6] hover:bg-[#0A7C7E]/20 cursor-pointer"
                      >
                        Full ({formatINR(remaining)})
                      </button>
                    </div>
                  </div>
                  <input
                    id="fine-payment-amount"
                    type="number"
                    min="0.01"
                    max={remaining}
                    step="any"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-bold bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-white font-mono-tabular focus:outline-none focus:border-[#0A7C7E]"
                    required
                  />
                  {Number(paymentAmount) > 0 && Number(paymentAmount) <= remaining && (
                    <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] mt-1 font-mono-tabular">
                      Balance after this payment:{' '}
                      <span className="font-bold text-[#0A2240] dark:text-white">
                        {formatINR(Math.max(0, Math.round((remaining - Number(paymentAmount)) * 100) / 100))}
                      </span>
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="fine-payment-date" className="block font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                      Payment Date
                    </label>
                    <input
                      id="fine-payment-date"
                      type="date"
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-white font-mono-tabular"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="fine-payment-method" className="block font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                      Payment Method
                    </label>
                    <select
                      id="fine-payment-method"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethodType)}
                      className="w-full px-3 py-2 bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-white"
                    >
                      {PAYMENT_METHODS.map((pm) => (
                        <option key={pm} value={pm}>
                          {pm}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="fine-payment-ref" className="block font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                    Reference / Transaction ID (Optional)
                  </label>
                  <input
                    id="fine-payment-ref"
                    type="text"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="Auto-generated if left blank"
                    className="w-full px-3 py-2 bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-white"
                  />
                </div>

                <div>
                  <label htmlFor="fine-payment-remarks" className="block font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                    Remarks (Optional)
                  </label>
                  <input
                    id="fine-payment-remarks"
                    type="text"
                    value={paymentRemarks}
                    onChange={(e) => setPaymentRemarks(e.target.value)}
                    placeholder="e.g. Paid ₹10 cash first installment"
                    className="w-full px-3 py-2 bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-white"
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E2E8F0] dark:border-[#1E3A5F]">
                  <button
                    type="button"
                    onClick={() => setPayingFine(null)}
                    className="px-4 py-2 border border-[#E2E8F0] dark:border-[#1E3A5F] text-slate-700 dark:text-[#CBD5E1] rounded-lg hover:bg-slate-50 dark:hover:bg-[#1E3A5F]/40 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isRecordingPayment}
                    className="px-5 py-2 bg-[#0A7C7E] text-white font-semibold rounded-lg hover:bg-[#086365] disabled:opacity-60 cursor-pointer"
                  >
                    {isRecordingPayment ? 'Saving Payment...' : 'Save Payment & Issue Receipt'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Create / Edit Fine Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061325]/75 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-xl bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl shadow-xl overflow-hidden my-8">
            <div className="bg-[#0A2240] px-6 py-4 text-white flex items-center justify-between border-b border-[#14B8A6]/30">
              <div className="flex items-center gap-2">
                <IndianRupee className="w-5 h-5 text-[#F58B00]" />
                <h3 className="font-serif-display font-bold text-lg text-white">
                  {editingFine ? 'Edit Fine Record' : 'Issue Institutional Fine Notice'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              {!editingFine && (
                <div className="space-y-2 pb-3 border-b border-slate-100 dark:border-[#1E3A5F]">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1]">
                    Recipient Mode
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setRecipientMode('single')}
                      className={`p-2 rounded-lg border font-medium text-center transition-colors cursor-pointer ${
                        recipientMode === 'single'
                          ? 'border-[#0A2240] bg-[#0A2240] text-white'
                          : 'border-slate-300 dark:border-[#1E3A5F] bg-white dark:bg-[#061325] text-slate-700 dark:text-[#CBD5E1] hover:bg-slate-50'
                      }`}
                    >
                      Single Student
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecipientMode('multiple')}
                      className={`p-2 rounded-lg border font-medium text-center transition-colors cursor-pointer ${
                        recipientMode === 'multiple'
                          ? 'border-[#0A2240] bg-[#0A2240] text-white'
                          : 'border-slate-300 dark:border-[#1E3A5F] bg-white dark:bg-[#061325] text-slate-700 dark:text-[#CBD5E1] hover:bg-slate-50'
                      }`}
                    >
                      Multiple Students
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecipientMode('class')}
                      className={`p-2 rounded-lg border font-medium text-center transition-colors cursor-pointer ${
                        recipientMode === 'class'
                          ? 'border-[#0A2240] bg-[#0A2240] text-white'
                          : 'border-slate-300 dark:border-[#1E3A5F] bg-white dark:bg-[#061325] text-slate-700 dark:text-[#CBD5E1] hover:bg-slate-50'
                      }`}
                    >
                      Entire Cohort / Class
                    </button>
                  </div>

                  {recipientMode === 'single' && (
                    <div className="pt-2">
                      <label className="block text-slate-600 mb-1">Select Student</label>
                      <SelectWithCustom
                        aria-label="Select Student"
                        value={singleStudentUid}
                        onChange={setSingleStudentUid}
                        options={students.map((s) => ({
                          value: s.uid,
                          label: `${s.fullName} (${s.rollNumber}) · ${s.department}`,
                        }))}
                        customPlaceholder="Type student UID..."
                        selectClassName="w-full px-3 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-slate-800"
                        required
                      />
                    </div>
                  )}

                  {recipientMode === 'multiple' && (
                    <div className="pt-2">
                      <StudentMultiSelectChecklist
                        students={students}
                        selectedUids={selectedStudentUids}
                        onChange={setSelectedStudentUids}
                        label="Select Students"
                        testIdPrefix="fine-students"
                        maxHeightClass="max-h-44"
                      />
                    </div>
                  )}

                  {recipientMode === 'class' && (
                    <div className="pt-2">
                      <label className="block text-slate-600 mb-1">
                        Select Academic Department / Cohort
                      </label>
                      <SelectWithCustom
                        aria-label="Select Academic Department or Cohort"
                        value={selectedDepartmentClass}
                        onChange={setSelectedDepartmentClass}
                        options={[
                          { value: 'all', label: 'All Enrolled Scholars (Entire Union)' },
                          ...uniqueDepartments.map((dept) => ({ value: dept, label: dept })),
                        ]}
                        customPlaceholder="Type department or cohort..."
                        selectClassName="w-full px-3 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-slate-800"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Fine Title
                </label>
                <input
                  type="text"
                  value={fineForm.title}
                  onChange={(e) => setFineForm({ ...fineForm, title: e.target.value })}
                  placeholder="e.g. Late Return of Archival Monograph, AV Equipment Retention..."
                  className="w-full px-3.5 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg focus:outline-none focus:border-[#0A7C7E]"
                  required
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description &amp; Violation Details
                </label>
                <textarea
                  rows={3}
                  value={fineForm.description}
                  onChange={(e) => setFineForm({ ...fineForm, description: e.target.value })}
                  placeholder="Provide precise details of the fee or infraction..."
                  className="w-full px-3.5 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg focus:outline-none focus:border-[#0A7C7E]"
                />
              </div>

              {/* Category (with Custom Type) & Amount */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <CustomTypeSelector
                  label="Fine Category"
                  module="fines"
                  defaultOptions={DEFAULT_FINE_CATEGORIES}
                  customTypes={customTypes}
                  value={fineForm.category}
                  onChange={(val) => setFineForm({ ...fineForm, category: val })}
                  onAddNewCustomType={onAddNewCustomType}
                  onDeleteCustomType={async (id, name) => {
                    const res = await onMutate({ action: 'DELETE_CUSTOM_TYPE', id });
                    if (res.ok) {
                      showToast(`Custom category "${name}" removed.`, 'success');
                    } else {
                      showToast(res.error || 'Failed to remove custom category.', 'error');
                    }
                  }}
                  required
                />

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fine Amount (₹ INR)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={fineForm.amount}
                    onChange={(e) =>
                      setFineForm({ ...fineForm, amount: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-3.5 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg font-mono-tabular"
                    required
                  />
                </div>
              </div>

              {/* Issue Date & Due Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Issue Date
                  </label>
                  <input
                    type="date"
                    value={fineForm.issueDate}
                    onChange={(e) => setFineForm({ ...fineForm, issueDate: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg font-mono-tabular"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={fineForm.dueDate}
                    onChange={(e) => setFineForm({ ...fineForm, dueDate: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg font-mono-tabular"
                    required
                  />
                </div>
              </div>

              {editingFine && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Settlement Status
                  </label>
                  <SelectWithCustom
                    aria-label="Settlement Status"
                    value={fineForm.status}
                    onChange={(val) => setFineForm({ ...fineForm, status: val as FineStatus })}
                    options={[
                      { value: 'unpaid', label: 'Unpaid' },
                      { value: 'partial', label: 'Partially Paid' },
                      { value: 'paid', label: 'Paid' },
                      { value: 'overdue', label: 'Overdue' },
                      { value: 'cancelled', label: 'Cancelled' },
                    ]}
                    customPlaceholder="Type settlement status..."
                    selectClassName="w-full px-3.5 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg"
                  />
                </div>
              )}

              {/* Upload Supporting Document from Device */}
              <div className="pt-2">
                <DeviceFileUpload
                  label="Upload Supporting Document (Optional)"
                  accept="application/pdf,.doc,.docx,image/*"
                  helpText="Attach official notice, citation slip, or receipt from your device"
                  currentUrl={fineForm.documentUrl}
                  currentName={fineForm.documentName}
                  onFileUploaded={(meta: UploadedFileMeta) => {
                    setFineForm({
                      ...fineForm,
                      documentUrl: meta.url,
                      documentName: meta.name,
                    });
                  }}
                  onClear={() => {
                    setFineForm({
                      ...fineForm,
                      documentUrl: '',
                      documentName: '',
                    });
                  }}
                  compact
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0A7C7E] text-white font-semibold rounded-lg hover:bg-[#086365] cursor-pointer"
                >
                  {editingFine ? 'Save Changes' : 'Issue Fine Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <OfficialReceiptModal
        receipt={activeReceipt}
        branding={branding}
        onClose={() => setActiveReceipt(null)}
      />

      <ConfirmDeleteModal
        open={Boolean(pendingDeleteFine)}
        title="Delete Fine Record"
        itemLabel={
          pendingDeleteFine
            ? `${pendingDeleteFine.title} (${pendingDeleteFine.studentName} · ${formatINR(pendingDeleteFine.amount)})`
            : undefined
        }
        description="This will permanently remove the fine notice from the student's dues ledger."
        isDeleting={isDeleting}
        onCancel={() => setPendingDeleteFine(null)}
        onConfirm={executeDeleteFine}
      />
    </div>
  );
}
