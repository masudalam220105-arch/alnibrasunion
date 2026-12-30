'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Edit3,
  FileSpreadsheet,
  IndianRupee,
  Plus,
  Printer,
  Receipt,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import {
  computeFinancialSummary,
  formatINR,
  formatIndiaDateTime,
  getIndiaDateISO,
  getStudentFinancialProfile,
} from '@/lib/portal-logic';
import type {
  BrandingConfig,
  CustomTypeRecord,
  ExpenseRecord,
  FinancialReceiptRecord,
  IncomeRecord,
  PaymentMethodType,
  PortalDatabaseState,
  StudentContributionRecord,
  StudentDueRecord,
  UserProfile,
} from '@/lib/types';
import CustomTypeSelector from './CustomTypeSelector';
import SelectWithCustom from './SelectWithCustom';
import StudentMultiSelectChecklist from './StudentMultiSelectChecklist';
import { OFFICIAL_ALNIBRAS_LOGO_PATH } from './OfficialBrandingView';

export type FinancialSubTab =
  | 'dashboard'
  | 'income'
  | 'expenses'
  | 'contributions'
  | 'dues'
  | 'reports';

const DEFAULT_INCOME_CATEGORIES = [
  'Student Contribution',
  'Event Fee',
  'Program Registration Fee',
  'Donation',
  'Sponsorship',
  'Union Membership Fee',
  'Special Collection',
  'Other Income',
];

const DEFAULT_EXPENSE_CATEGORIES = [
  'Event Expense',
  'Program Expense',
  'Decoration',
  'Printing',
  'Food & Refreshments',
  'Sound System',
  'Stage Arrangement',
  'Guest Honorarium',
  'Certificates & Prizes',
  'Stationery',
  'Transportation',
  'Other Expense',
];

const DEFAULT_DUE_CATEGORIES = [
  'Monthly Union Fee',
  'Annual Union Fee',
  'Event Contribution',
  'Program Fee',
  'Special Collection',
  'Fine',
  'Other Due',
];

const PAYMENT_METHODS: PaymentMethodType[] = [
  'UPI',
  'Cash',
  'Bank Transfer',
  'Online Payment',
  'Other',
];

interface OfficialReceiptModalProps {
  receipt: FinancialReceiptRecord | null;
  branding?: BrandingConfig;
  onClose: () => void;
}

export function OfficialReceiptModal({
  receipt,
  branding,
  onClose,
}: OfficialReceiptModalProps) {
  if (!receipt) return null;
  const logoSrc = branding?.logoUrl || OFFICIAL_ALNIBRAS_LOGO_PATH;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#061325]/80 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl my-auto">
        <div className="bg-[#0A2240] text-white px-6 py-4 flex items-center justify-between border-b border-[#14B8A6]/40">
          <div className="flex items-center gap-2.5">
            <Receipt className="w-5 h-5 text-[#F58B00]" />
            <h3 className="font-serif text-lg font-bold">
              Official AL-NIBRAS Financial Receipt ({receipt.receiptNumber})
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#F58B00] hover:bg-[#EA580C] text-[#0A2240] hover:text-white text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Official Receipt Sheet */}
        <div className="p-6 sm:p-8 bg-[#F8FAFC]" data-testid="official-receipt-sheet">
          <div className="border-2 border-[#0A2240] p-6 bg-white rounded-xl relative">
            {/* Header with Official Union Logo */}
            <div className="flex items-center justify-between border-b-2 border-[#0A7C7E] pb-4 mb-5">
              <div className="flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-xl bg-white border border-[#E2E8F0] p-1.5 shrink-0">
                  <img
                    src={logoSrc}
                    alt="AL-NIBRAS Official Logo"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <h2 className="font-serif text-xl font-bold text-[#0A2240]">
                    {branding?.unionTitle || 'AL-NIBRAS CLASS UNION'}
                  </h2>
                  <p className="text-xs font-semibold text-[#0A7C7E]">
                    11th Batch of DHBC · Official Treasury Secretariat
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    secretariat@alnibras-union.edu · Official INR Payment Voucher
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="inline-block px-3 py-1 rounded-md bg-[#0A2240] text-[#F58B00] font-mono text-xs font-bold">
                  {receipt.receiptNumber}
                </span>
                <p className="text-xs text-[#475569] mt-1 font-mono tabular-nums">Date: {receipt.date}</p>
              </div>
            </div>

            {/* Receipt Details Table */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs mb-6">
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                  Received From / Payer
                </div>
                <div className="font-serif text-base font-bold text-[#0A2240] mt-0.5">
                  {receipt.studentName || receipt.payerOrPayeeName}
                </div>
                {receipt.studentId && (
                  <div className="font-mono text-[11px] text-[#0A7C7E]">
                    Student ID: {receipt.studentId}
                  </div>
                )}
              </div>

              <div className="p-3 rounded-lg bg-[#F0FDFA] border border-[#14B8A6]/40">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#0A7C7E]">
                  Amount Paid (INR)
                </div>
                <div className="font-serif text-2xl font-extrabold text-[#0A2240] tabular-nums mt-0.5">
                  {formatINR(receipt.amount)}
                </div>
                <div className="text-[11px] font-semibold text-emerald-700">
                  Method: {receipt.paymentMethod}
                  {receipt.referenceNumber ? ` · Ref: ${receipt.referenceNumber}` : ''}
                </div>
              </div>
            </div>

            <div className="space-y-2 text-xs border-t border-b border-[#E2E8F0] py-4 mb-6">
              <div className="flex justify-between">
                <span className="font-semibold text-[#64748B]">Payment Purpose / Title:</span>
                <span className="font-bold text-[#0A2240]">{receipt.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-[#64748B]">Financial Category:</span>
                <span className="font-semibold text-[#0A7C7E]">{receipt.category}</span>
              </div>
              {receipt.remarks && (
                <div className="flex justify-between">
                  <span className="font-semibold text-[#64748B]">Remarks / Notes:</span>
                  <span className="text-[#334155]">{receipt.remarks}</span>
                </div>
              )}
            </div>

            {/* Signature Footer */}
            <div className="flex items-end justify-between pt-2">
              <div className="text-[11px] text-[#64748B]">
                <div className="inline-flex items-center gap-1 font-bold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verified Official Treasury Receipt
                </div>
                <p className="mt-0.5">All currency values denominated in Indian Rupees (₹ INR).</p>
              </div>

              <div className="text-center">
                <div className="font-serif italic text-lg text-[#0A2240]">
                  {receipt.authorizedBy || 'SUPER ADMIN'}
                </div>
                <div className="border-t border-[#0A2240] pt-1 text-[10px] font-bold uppercase tracking-wider text-[#0A2240]">
                  Authorized Signatory · AL-NIBRAS
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface StudentFinancialStatementViewProps {
  student: UserProfile;
  state: PortalDatabaseState;
}

export function StudentFinancialStatementView({
  student,
  state,
}: StudentFinancialStatementViewProps) {
  const [selectedReceipt, setSelectedReceipt] = useState<FinancialReceiptRecord | null>(null);
  const profile = useMemo(
    () => getStudentFinancialProfile(student.uid, state),
    [student.uid, state]
  );

  return (
    <div className="space-y-6" data-testid="student-financial-statement-view">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-5 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
            Total Contributions Paid
          </div>
          <div className="font-serif text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
            {formatINR(profile.totalContributionsPaid)}
          </div>
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
            {profile.contributions.length} verified contribution(s)
          </div>
        </div>

        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-5 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
            Total Dues Paid
          </div>
          <div className="font-serif text-2xl font-bold text-[#0A2240] dark:text-white tabular-nums mt-1">
            {formatINR(profile.totalDuesPaid)}
          </div>
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
            Assigned: {formatINR(profile.totalDuesAssigned)}
          </div>
        </div>

        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-5 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
            Remaining Pending Dues
          </div>
          <div className="font-serif text-2xl font-bold text-[#EA580C] dark:text-[#F58B00] tabular-nums mt-1">
            {formatINR(profile.totalDuesRemaining)}
          </div>
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
            {profile.dues.filter((d) => (d.remainingAmount ?? d.remainingDue ?? 0) > 0).length} open due item(s)
          </div>
        </div>

        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-5 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
            Unpaid Fines Balance
          </div>
          <div className="font-serif text-2xl font-bold text-rose-700 dark:text-rose-400 tabular-nums mt-1">
            {formatINR(profile.totalFinesUnpaid)}
          </div>
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
            Settled Fines: {formatINR(profile.totalFinesPaid)}
          </div>
        </div>
      </div>

      {/* Assigned Dues Table */}
      <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs">
        <h3 className="font-serif text-lg font-bold text-[#0A2240] dark:text-white mb-4">
          Assigned Union Dues &amp; Installment Status
        </h3>
        {profile.dues.length === 0 ? (
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] italic">No union dues assigned to this account.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-[#1E3A5F] text-[#64748B] dark:text-[#94A3B8] uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-3">Due Title</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Total (₹)</th>
                  <th className="py-3 px-3">Paid (₹)</th>
                  <th className="py-3 px-3">Remaining (₹)</th>
                  <th className="py-3 px-3">Due Date</th>
                  <th className="py-3 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E3A5F]">
                {profile.dues.map((due) => (
                  <tr key={due.id}>
                    <td className="py-3 px-3 font-bold text-[#0A2240] dark:text-white">{due.dueTitle}</td>
                    <td className="py-3 px-3 text-[#334155] dark:text-[#CBD5E1]">{due.dueCategory}</td>
                    <td className="py-3 px-3 font-mono font-semibold text-[#0A2240] dark:text-white tabular-nums">
                      {formatINR(due.totalAmount)}
                    </td>
                    <td className="py-3 px-3 font-mono text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
                      {formatINR(due.paidAmount ?? due.amountPaid ?? 0)}
                    </td>
                    <td className="py-3 px-3 font-mono text-rose-700 dark:text-rose-400 font-bold tabular-nums">
                      {formatINR(due.remainingAmount ?? due.remainingDue ?? 0)}
                    </td>
                    <td className="py-3 px-3 font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">{due.dueDate}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                          due.status === 'paid'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : due.status === 'partial'
                            ? 'bg-[#FFF7ED] text-[#EA580C] border border-[#FED7AA] dark:bg-orange-950/50 dark:text-[#F58B00] dark:border-orange-900/50'
                            : due.status === 'overdue'
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {due.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Official Receipts List */}
      <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs">
        <h3 className="font-serif text-lg font-bold text-[#0A2240] dark:text-white mb-4">
          Official Payment Receipts &amp; Contributions
        </h3>
        {profile.receipts.length === 0 ? (
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] italic">No payment receipts recorded yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {profile.receipts.map((rcp) => (
              <div
                key={rcp.id}
                className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] flex items-center justify-between gap-3"
              >
                <div>
                  <span className="font-mono text-[11px] font-bold text-[#0A7C7E] dark:text-[#14B8A6]">
                    {rcp.receiptNumber} · {rcp.date}
                  </span>
                  <h4 className="font-serif text-sm font-bold text-[#0A2240] dark:text-white mt-0.5">
                    {rcp.title}
                  </h4>
                  <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
                    {formatINR(rcp.amount)} ({rcp.paymentMethod})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedReceipt(rcp)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0A7C7E] hover:bg-[#086365] text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  Receipt
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <OfficialReceiptModal
        receipt={selectedReceipt}
        branding={state.branding}
        onClose={() => setSelectedReceipt(null)}
      />
    </div>
  );
}

interface UnionFinancialManagementProps {
  state: PortalDatabaseState;
  initialSubTab?: FinancialSubTab;
  initialTab?: FinancialSubTab;
  onSaveIncome?: (payload: Record<string, unknown>) => Promise<void>;
  onDeleteIncome?: (inc: IncomeRecord) => void;
  onSaveExpense?: (payload: Record<string, unknown>) => Promise<void>;
  onDeleteExpense?: (exp: ExpenseRecord) => void;
  onSaveContribution?: (payload: Record<string, unknown>) => Promise<void>;
  onDeleteContribution?: (c: StudentContributionRecord) => void;
  onSaveStudentDue?: (payload: Record<string, unknown>) => Promise<void>;
  onRecordDuePayment?: (payload: Record<string, unknown>) => Promise<void>;
  onDeleteStudentDue?: (d: StudentDueRecord) => void;
  onAddCustomType?: (module: string, name: string) => Promise<void>;
  onDeleteCustomType?: (id: string, name: string) => void;
  onMutate?: (payload: Record<string, unknown>) => Promise<{ ok: boolean; error?: string }>;
  showToast?: (msg: string, type?: 'success' | 'error') => void;
}

export function UnionFinancialManagement({
  state,
  initialSubTab,
  initialTab,
  onSaveIncome,
  onDeleteIncome,
  onSaveExpense,
  onDeleteExpense,
  onSaveContribution,
  onDeleteContribution,
  onSaveStudentDue,
  onRecordDuePayment,
  onDeleteStudentDue,
  onAddCustomType,
  onDeleteCustomType,
  onMutate,
  showToast,
}: UnionFinancialManagementProps) {
  const [activeTab, setActiveTab] = useState<FinancialSubTab>(
    initialTab || initialSubTab || 'dashboard'
  );
  const [selectedReceipt, setSelectedReceipt] = useState<FinancialReceiptRecord | null>(null);
  const [pendingDeleteConfirm, setPendingDeleteConfirm] = useState<{
    title: string;
    label: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const students = useMemo(
    () => state.users.filter((u) => u.role === 'student'),
    [state.users]
  );

  const summary = useMemo(
    () =>
      computeFinancialSummary(
        state.income || [],
        state.expenses || [],
        state.studentContributions || [],
        state.studentDues || [],
        getIndiaDateISO().slice(0, 7)
      ),
    [state.income, state.expenses, state.studentContributions, state.studentDues]
  );

  const activeStudents = useMemo(
    () => students.filter((s) => s.status === 'active'),
    [students]
  );

  // Income Form State
  const [editingIncomeId, setEditingIncomeId] = useState<string | null>(null);
  const [incTitle, setIncTitle] = useState('');
  const [incCategory, setIncCategory] = useState('Sponsorship');
  const [incAmount, setIncAmount] = useState('');
  const [incDate, setIncDate] = useState(() => getIndiaDateISO());
  const [incReceivedFrom, setIncReceivedFrom] = useState('');
  const [incPaymentMethod, setIncPaymentMethod] = useState<PaymentMethodType>('UPI');
  const [incRef, setIncRef] = useState('');
  const [incDesc, setIncDesc] = useState('');

  // Expense Form State
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState('Program Expense');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(() => getIndiaDateISO());
  const [expPaidTo, setExpPaidTo] = useState('');
  const [expPaymentMethod, setExpPaymentMethod] = useState<PaymentMethodType>('UPI');
  const [expApprovedBy, setExpApprovedBy] = useState('SUPER ADMIN');
  const [expDesc, setExpDesc] = useState('');
  const [expBillName, setExpBillName] = useState('');
  const [expBillUrl, setExpBillUrl] = useState('');

  // Student Contribution Form State (Batch Multi-Select + Single-Record Edit)
  const [editingContributionId, setEditingContributionId] = useState<string | null>(null);
  const [cntSelectedUids, setCntSelectedUids] = useState<string[]>([]);
  const [cntEditStudentUid, setCntEditStudentUid] = useState(students[0]?.uid || '');
  const [cntPurpose, setCntPurpose] = useState('');
  const [cntCategory, setCntCategory] = useState('Union Membership Fee');
  const [cntAmount, setCntAmount] = useState('');
  const [cntDate, setCntDate] = useState(() => getIndiaDateISO());
  const [cntMethod, setCntMethod] = useState<PaymentMethodType>('UPI');
  const [cntRemarks, setCntRemarks] = useState('');

  // Student Due Form State (Batch Multi-Select + Single-Record Edit)
  const [editingDueId, setEditingDueId] = useState<string | null>(null);
  const [dueSelectedUids, setDueSelectedUids] = useState<string[]>([]);
  const [dueTitle, setDueTitle] = useState('');
  const [dueCategory, setDueCategory] = useState('Monthly Union Fee');
  const [dueTotalAmount, setDueTotalAmount] = useState('');
  const [dueDate, setDueDate] = useState(() => getIndiaDateISO(new Date(Date.now() + 14 * 86400000)));
  const [dueRemarks, setDueRemarks] = useState('');

  // Partial/Full Due Payment Modal State
  const [payingDue, setPayingDue] = useState<StudentDueRecord | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethodType>('UPI');
  const [payRemarks, setPayRemarks] = useState('');

  const resetIncomeForm = () => {
    setEditingIncomeId(null);
    setIncTitle('');
    setIncCategory('Sponsorship');
    setIncAmount('');
    setIncDate(getIndiaDateISO());
    setIncReceivedFrom('');
    setIncPaymentMethod('UPI');
    setIncRef('');
    setIncDesc('');
  };

  const startEditIncome = (inc: IncomeRecord) => {
    setEditingIncomeId(inc.id);
    setIncTitle(inc.title || '');
    setIncCategory(inc.category || 'Sponsorship');
    setIncAmount(String(inc.amount || ''));
    setIncDate(inc.date || getIndiaDateISO());
    setIncReceivedFrom(inc.receivedFrom || '');
    setIncPaymentMethod((inc.paymentMethod || 'UPI') as PaymentMethodType);
    setIncRef(inc.referenceNumber || '');
    setIncDesc(inc.description || '');
  };

  const resetExpenseForm = () => {
    setEditingExpenseId(null);
    setExpTitle('');
    setExpCategory('Program Expense');
    setExpAmount('');
    setExpDate(getIndiaDateISO());
    setExpPaidTo('');
    setExpPaymentMethod('UPI');
    setExpApprovedBy('SUPER ADMIN');
    setExpDesc('');
    setExpBillName('');
    setExpBillUrl('');
  };

  const startEditExpense = (exp: ExpenseRecord) => {
    setEditingExpenseId(exp.id);
    setExpTitle(exp.title || '');
    setExpCategory(exp.category || 'Program Expense');
    setExpAmount(String(exp.amount || ''));
    setExpDate(exp.date || getIndiaDateISO());
    setExpPaidTo(exp.paidTo || '');
    setExpPaymentMethod((exp.paymentMethod || 'UPI') as PaymentMethodType);
    setExpApprovedBy(exp.approvedBy || 'SUPER ADMIN');
    setExpDesc(exp.description || '');
    setExpBillName(exp.billName || '');
    setExpBillUrl(exp.billUrl || '');
  };

  const resetContributionForm = () => {
    setEditingContributionId(null);
    setCntSelectedUids([]);
    setCntEditStudentUid(students[0]?.uid || '');
    setCntPurpose('');
    setCntCategory('Union Membership Fee');
    setCntAmount('');
    setCntDate(getIndiaDateISO());
    setCntMethod('UPI');
    setCntRemarks('');
  };

  const startEditContribution = (cnt: StudentContributionRecord) => {
    setEditingContributionId(cnt.id);
    setCntEditStudentUid(cnt.studentUid || students[0]?.uid || '');
    setCntPurpose(cnt.purpose || '');
    setCntCategory(cnt.category || 'Union Membership Fee');
    setCntAmount(String(cnt.amount || ''));
    setCntDate(cnt.date || getIndiaDateISO());
    setCntMethod((cnt.paymentMethod || 'UPI') as PaymentMethodType);
    setCntRemarks(cnt.remarks || '');
  };

  const resetDueForm = () => {
    setEditingDueId(null);
    setDueSelectedUids([]);
    setDueTitle('');
    setDueCategory('Monthly Union Fee');
    setDueTotalAmount('');
    setDueDate(getIndiaDateISO(new Date(Date.now() + 14 * 86400000)));
    setDueRemarks('');
  };

  const startEditDue = (due: StudentDueRecord) => {
    setEditingDueId(due.id);
    setDueTitle(due.dueTitle || due.feeTitle || due.title || '');
    setDueCategory(due.dueCategory || due.category || 'Monthly Union Fee');
    setDueTotalAmount(String(due.totalAmount || ''));
    setDueDate(due.dueDate || getIndiaDateISO());
    setDueRemarks(due.remarks || '');
  };

  const handleCreateIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEditing = Boolean(editingIncomeId);
    const payload = {
      ...(editingIncomeId ? { id: editingIncomeId } : {}),
      title: incTitle,
      category: incCategory,
      amount: Number(incAmount),
      date: incDate,
      receivedFrom: incReceivedFrom,
      paymentMethod: incPaymentMethod,
      referenceNumber: incRef,
      description: incDesc,
    };
    if (onSaveIncome) {
      await onSaveIncome(payload);
    } else if (onMutate) {
      const res = await onMutate({ action: 'SAVE_INCOME', ...payload });
      if (res.ok) {
        showToast?.(isEditing ? 'Income record updated.' : 'Income recorded in INR ledger.', 'success');
      } else {
        showToast?.(res.error || 'Could not save income.', 'error');
        return;
      }
    }
    resetIncomeForm();
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEditing = Boolean(editingExpenseId);
    const payload = {
      ...(editingExpenseId ? { id: editingExpenseId } : {}),
      title: expTitle,
      category: expCategory,
      amount: Number(expAmount),
      date: expDate,
      paidTo: expPaidTo,
      paymentMethod: expPaymentMethod,
      approvedBy: expApprovedBy,
      description: expDesc,
      billName: expBillName || undefined,
      billUrl: expBillUrl || undefined,
    };
    if (onSaveExpense) {
      await onSaveExpense(payload);
    } else if (onMutate) {
      const res = await onMutate({ action: 'SAVE_EXPENSE', ...payload });
      if (res.ok) {
        showToast?.(
          isEditing ? 'Expense voucher updated.' : 'Expense voucher recorded in INR ledger.',
          'success'
        );
      } else {
        showToast?.(res.error || 'Could not save expense.', 'error');
        return;
      }
    }
    resetExpenseForm();
  };

  const handleCreateContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEditing = Boolean(editingContributionId);
    if (!isEditing && cntSelectedUids.length === 0) {
      showToast?.('Please select at least one student to record contribution.', 'error');
      return;
    }
    const payload = isEditing
      ? {
          id: editingContributionId,
          studentUid: cntEditStudentUid,
          purpose: cntPurpose,
          category: cntCategory,
          amount: Number(cntAmount),
          date: cntDate,
          paymentMethod: cntMethod,
          remarks: cntRemarks,
        }
      : {
          targetStudentUids: cntSelectedUids,
          studentUid: cntSelectedUids[0],
          purpose: cntPurpose,
          category: cntCategory,
          amount: Number(cntAmount),
          date: cntDate,
          paymentMethod: cntMethod,
          remarks: cntRemarks,
        };
    if (onSaveContribution) {
      await onSaveContribution(payload);
    } else if (onMutate) {
      const res = await onMutate({ action: 'SAVE_STUDENT_CONTRIBUTION', ...payload });
      if (res.ok) {
        showToast?.(
          isEditing
            ? 'Student contribution updated.'
            : `Recorded contribution & issued receipt(s) for ${cntSelectedUids.length} student(s).`,
          'success'
        );
      } else {
        showToast?.(res.error || 'Could not save contribution.', 'error');
        return;
      }
    }
    resetContributionForm();
  };

  const handleCreateDue = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEditing = Boolean(editingDueId);
    if (!isEditing && dueSelectedUids.length === 0) {
      showToast?.('Please select at least one student for this union due.', 'error');
      return;
    }
    const payload = isEditing
      ? {
          id: editingDueId,
          dueTitle,
          dueCategory,
          totalAmount: Number(dueTotalAmount),
          dueDate,
          remarks: dueRemarks,
        }
      : {
          targetStudentUids: dueSelectedUids,
          dueTitle,
          dueCategory,
          totalAmount: Number(dueTotalAmount),
          dueDate,
          remarks: dueRemarks,
        };
    if (onSaveStudentDue) {
      await onSaveStudentDue(payload);
    } else if (onMutate) {
      const res = await onMutate({ action: 'SAVE_STUDENT_DUE', ...payload });
      if (res.ok) {
        showToast?.(
          isEditing
            ? 'Student due updated.'
            : `Assigned union due to ${dueSelectedUids.length} student(s).`,
          'success'
        );
      } else {
        showToast?.(res.error || 'Could not save student due.', 'error');
        return;
      }
    }
    resetDueForm();
  };

  const handleConfirmDuePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingDue) return;
    const payload = {
      dueId: payingDue.id,
      amount: Number(payAmount),
      date: getIndiaDateISO(),
      paymentMethod: payMethod,
      remarks: payRemarks,
    };
    if (onRecordDuePayment) {
      await onRecordDuePayment(payload);
    } else if (onMutate) {
      const res = await onMutate({ action: 'RECORD_DUE_PAYMENT', ...payload });
      if (res.ok) showToast?.('Due payment recorded & INR receipt issued.', 'success');
      else showToast?.(res.error || 'Could not record payment.', 'error');
    }
    setPayingDue(null);
    setPayAmount('');
    setPayRemarks('');
  };

  const handleAddFinCustomType = async (mod: string, name: string) => {
    if (onAddCustomType) {
      await onAddCustomType(mod, name);
    } else if (onMutate) {
      const res = await onMutate({ action: 'ADD_CUSTOM_TYPE', module: mod, name });
      if (res.ok) showToast?.(`Category "${name}" added.`, 'success');
    }
  };

  const handleDeleteFinCustomType = (id: string, name: string) => {
    if (onDeleteCustomType) {
      onDeleteCustomType(id, name);
    } else if (onMutate) {
      void onMutate({ action: 'DELETE_CUSTOM_TYPE', customTypeId: id }).then((res) => {
        if (res.ok) showToast?.(`Category "${name}" removed.`, 'success');
      });
    }
  };

  const handleExportFinancialCsv = () => {
    const rows = [
      ['Type', 'Ref/Voucher', 'Date', 'Title', 'Category', 'Party', 'Method', 'Amount (INR)'],
      ...(state.income || []).map((inc) => [
        'INCOME',
        inc.receiptNumber,
        inc.date,
        inc.title,
        inc.category,
        inc.receivedFrom,
        inc.paymentMethod,
        String(inc.amount),
      ]),
      ...(state.expenses || []).map((exp) => [
        'EXPENSE',
        exp.voucherNumber,
        exp.date,
        exp.title,
        exp.category,
        exp.paidTo,
        exp.paymentMethod,
        `-${exp.amount}`,
      ]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ALNIBRAS_Financial_Ledger_INR_${getIndiaDateISO()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  return (
    <div className="space-y-6" data-testid="union-financial-management">
      {/* Top Header & Navigation Tabs */}
      <div className="bg-gradient-to-r from-[#0A2240] via-[#0F2D52] to-[#0A7C7E] rounded-2xl p-6 text-white border border-[#14B8A6]/30 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#F58B00]/20 border border-[#F58B00]/40 text-[#F58B00] text-[11px] font-bold uppercase tracking-widest mb-1">
              <IndianRupee className="w-3.5 h-3.5" /> Official AL-NIBRAS Treasury (₹ INR)
            </div>
            <h2 className="font-serif text-2xl font-bold text-white">
              Union Financial Management System
            </h2>
            <p className="text-xs text-slate-200 mt-0.5">
              Real-time INR accounting for Union Income, Expenses, Student Contributions, Pending
              Dues, and Official Receipts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'dashboard', label: 'Financial Dashboard' },
                { id: 'income', label: 'Income Management' },
                { id: 'expenses', label: 'Expense Management' },
                { id: 'contributions', label: 'Student Contributions' },
                { id: 'dues', label: 'Student Dues' },
                { id: 'reports', label: 'Financial Reports' },
              ] as { id: FinancialSubTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                data-testid={`fin-tab-${tab.id}`}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#F58B00] text-[#0A2240] shadow-sm'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Summary Strip (Always Visible) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div
          data-testid="fin-kpi-income"
          className="hover-lift hover-shine bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-5 shadow-xs"
        >
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
            <span>Total Union Income</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="font-serif text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1.5">
            {formatINR(summary.totalIncome)}
          </div>
          <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
            {(state.income || []).length} verified credit entries
          </div>
        </div>

        <div
          data-testid="fin-kpi-expenses"
          className="hover-lift hover-shine bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-5 shadow-xs"
        >
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
            <span>Total Union Expenses</span>
            <ArrowDownRight className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          </div>
          <div className="font-serif text-2xl font-extrabold text-rose-700 dark:text-rose-400 tabular-nums mt-1.5">
            {formatINR(summary.totalExpenses)}
          </div>
          <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
            {(state.expenses || []).length} verified voucher entries
          </div>
        </div>

        <div
          data-testid="fin-kpi-balance"
          className="hover-lift hover-shine bg-[#0A2240] dark:bg-gradient-to-br dark:from-[#0A2240] dark:to-[#0A7C7E] text-white border border-[#F58B00]/50 rounded-2xl p-5 shadow-md"
        >
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#F58B00]">
            <span>Current Union Balance</span>
            <Wallet className="w-4 h-4 text-[#F58B00]" />
          </div>
          <div className="font-serif text-2xl font-extrabold text-white tabular-nums mt-1.5">
            {formatINR(summary.currentBalance)}
          </div>
          <div className="text-[11px] text-slate-300 mt-1">
            Net Verified Treasury Reserve (INR)
          </div>
        </div>

        <div className="hover-lift hover-shine bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
            <span>Student Contributions</span>
            <TrendingUp className="w-4 h-4 text-[#0A7C7E] dark:text-[#14B8A6]" />
          </div>
          <div className="font-serif text-2xl font-extrabold text-[#0A2240] dark:text-white tabular-nums mt-1.5">
            {formatINR(summary.totalStudentContributions)}
          </div>
          <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
            {(state.studentContributions || []).length} member receipts
          </div>
        </div>

        <div className="hover-lift hover-shine bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
            <span>Pending Student Dues</span>
            <Clock className="w-4 h-4 text-[#F58B00]" />
          </div>
          <div className="font-serif text-2xl font-extrabold text-[#EA580C] dark:text-[#F58B00] tabular-nums mt-1.5">
            {formatINR(summary.pendingStudentDues)}
          </div>
          <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-1">
            Excluded from cash balance until paid
          </div>
        </div>
      </div>

      {/* TAB 1: FINANCIAL DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Category Breakdown */}
          <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs space-y-5">
            <h3 className="font-serif text-lg font-bold text-[#0A2240] dark:text-white">
              Income &amp; Expense Breakdown by Category (₹ INR)
            </h3>

            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Income Sources
              </div>
              {Object.entries(summary.incomeByCategory).map(([cat, val]) => (
                <div key={cat} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-[#0A2240] dark:text-[#CBD5E1]">
                    <span>{cat}</span>
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {formatINR(val)}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-[#061325] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.round((val / Math.max(1, summary.totalIncome)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3 pt-4 border-t border-[#E2E8F0] dark:border-[#1E3A5F]">
              <div className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                Expense Allocations
              </div>
              {Object.entries(summary.expenseByCategory).map(([cat, val]) => (
                <div key={cat} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-[#0A2240] dark:text-[#CBD5E1]">
                    <span>{cat}</span>
                    <span className="font-mono font-bold text-rose-700 dark:text-rose-400 tabular-nums">
                      {formatINR(val)}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-[#061325] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-rose-600 rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.round((val / Math.max(1, summary.totalExpenses)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Official Receipts & Audit Trail */}
          <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-[#0A2240] dark:text-white">
                Recent Official Receipts &amp; Treasury Vouchers
              </h3>
              <button
                type="button"
                onClick={handleExportFinancialCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A7C7E] hover:bg-[#086365] text-white text-xs font-bold cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>

            <div className="space-y-2.5">
              {(state.financialReceipts || []).slice(0, 6).map((rcp) => (
                <div
                  key={rcp.id}
                  className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#0A7C7E] dark:text-[#14B8A6]">
                        {rcp.receiptNumber}
                      </span>
                      <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">· {rcp.date}</span>
                    </div>
                    <div className="font-semibold text-xs text-[#0A2240] dark:text-white mt-0.5 truncate">{rcp.title}</div>
                    <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                      Payer: {rcp.payerOrPayeeName} ({rcp.paymentMethod})
                    </div>
                  </div>

                  <div className="text-right flex items-center gap-2 shrink-0">
                    <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {formatINR(rcp.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedReceipt(rcp)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0A2240] hover:bg-[#0F2D52] text-[#F58B00] text-[11px] font-bold cursor-pointer transition-colors"
                    >
                      Receipt
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INCOME MANAGEMENT */}
      {activeTab === 'income' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateIncome}
            className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs space-y-4 h-fit"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1E3A5F] pb-3">
              <h3 className="font-serif text-lg font-bold text-[#0A2240] dark:text-white">
                {editingIncomeId ? 'Edit Union Income Entry' : 'Record Union Income (₹ INR)'}
              </h3>
              {editingIncomeId && (
                <button
                  type="button"
                  onClick={resetIncomeForm}
                  className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                Income Title *
              </label>
              <input
                type="text"
                value={incTitle}
                onChange={(e) => setIncTitle(e.target.value)}
                required
                placeholder="e.g., Symposium Sponsorship Grant"
                data-testid="income-title-input"
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm"
              />
            </div>

            <CustomTypeSelector
              label="Income Category *"
              module="income"
              defaultOptions={DEFAULT_INCOME_CATEGORIES}
              customTypes={state.customTypes || []}
              value={incCategory}
              onChange={setIncCategory}
              onAddCustomType={(name) => handleAddFinCustomType('income', name)}
              onDeleteCustomType={handleDeleteFinCustomType}
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                  Amount (₹ INR) *
                </label>
                <input
                  type="number"
                  min={1}
                  value={incAmount}
                  onChange={(e) => setIncAmount(e.target.value)}
                  required
                  placeholder="5000"
                  data-testid="income-amount-input"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                  Date *
                </label>
                <input
                  type="date"
                  value={incDate}
                  onChange={(e) => setIncDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                Received From (Payer / Sponsor) *
              </label>
              <input
                type="text"
                value={incReceivedFrom}
                onChange={(e) => setIncReceivedFrom(e.target.value)}
                required
                placeholder="e.g., Alumni Patronage Committee"
                data-testid="income-payer-input"
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                  Payment Method
                </label>
                <SelectWithCustom
                  aria-label="Income Payment Method"
                  value={incPaymentMethod}
                  onChange={(val) => setIncPaymentMethod(val as PaymentMethodType)}
                  options={PAYMENT_METHODS}
                  savedCustomOptions={(state.customTypes || [])
                    .filter((ct) => ct.module === 'paymentMethods')
                    .map((ct) => ct.name)}
                  onCustomValueCommit={(val) => handleAddFinCustomType('paymentMethods', val)}
                  customPlaceholder="Type payment method..."
                  selectClassName="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] text-sm bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                  Reference / UTR No.
                </label>
                <input
                  type="text"
                  value={incRef}
                  onChange={(e) => setIncRef(e.target.value)}
                  placeholder="UPI / NEFT Ref"
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                Description / Notes
              </label>
              <textarea
                rows={2}
                value={incDesc}
                onChange={(e) => setIncDesc(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm"
              />
            </div>

            <button
              type="submit"
              data-testid="submit-income-btn"
              className="w-full py-2.5 rounded-xl bg-[#0A7C7E] hover:bg-[#086365] text-white text-xs font-bold uppercase tracking-wider shadow-sm cursor-pointer"
            >
              {editingIncomeId ? 'Save Changes to Income Entry' : 'Record Income & Generate Receipt'}
            </button>
          </form>

          {/* Income Table */}
          <div className="lg:col-span-2 bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="font-serif text-lg font-bold text-[#0A2240] dark:text-white tabular-nums">
              Verified Union Income Ledger ({formatINR(summary.totalIncome)})
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] dark:border-[#1E3A5F] text-[#64748B] dark:text-[#94A3B8] uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-3">Receipt No.</th>
                    <th className="py-3 px-3">Title &amp; Payer</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Method</th>
                    <th className="py-3 px-3">Amount (₹)</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E3A5F]">
                  {(state.income || []).map((inc) => {
                    const matchingRcp = (state.financialReceipts || []).find(
                      (r) => r.sourceRecordId === inc.id || r.receiptNumber === inc.receiptNumber
                    );
                    return (
                      <tr key={inc.id} className="hover:bg-slate-50/60 dark:hover:bg-white/5">
                        <td className="py-3 px-3 font-mono font-bold text-[#0A7C7E] dark:text-[#14B8A6]">
                          {inc.receiptNumber}
                          <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">{inc.date}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-[#0A2240] dark:text-white">{inc.title}</div>
                          <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">{inc.receivedFrom}</div>
                        </td>
                        <td className="py-3 px-3 text-[#334155] dark:text-[#CBD5E1]">{inc.category}</td>
                        <td className="py-3 px-3 text-[#334155] dark:text-[#CBD5E1]">{inc.paymentMethod}</td>
                        <td className="py-3 px-3 font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {formatINR(inc.amount)}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {matchingRcp && (
                              <button
                                type="button"
                                onClick={() => setSelectedReceipt(matchingRcp)}
                                className="px-2.5 py-1 rounded-lg bg-[#0A2240] hover:bg-[#0F2D52] text-[#F58B00] text-[11px] font-bold cursor-pointer"
                              >
                                Receipt
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => startEditIncome(inc)}
                              data-testid={`edit-income-${inc.id}`}
                              title="Edit Income Entry"
                              aria-label={`Edit ${inc.title}`}
                              className="p-1.5 rounded-lg text-[#0A7C7E] dark:text-[#14B8A6] hover:bg-emerald-50 dark:hover:bg-white/10 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (onDeleteIncome) onDeleteIncome(inc);
                                else if (onMutate) {
                                  setPendingDeleteConfirm({
                                    title: 'Delete Income Record',
                                    label: `${inc.title} (${formatINR(inc.amount)})`,
                                    onConfirm: async () => {
                                      const res = await onMutate({ action: 'DELETE_INCOME', id: inc.id });
                                      if (res.ok) showToast?.('Income entry deleted.', 'success');
                                    },
                                  });
                                }
                              }}
                              className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              title="Delete Income"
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
          </div>
        </div>
      )}

      {/* TAB 3: EXPENSE MANAGEMENT */}
      {activeTab === 'expenses' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateExpense}
            className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs space-y-4 h-fit"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1E3A5F] pb-3">
              <h3 className="font-serif text-lg font-bold text-[#0A2240] dark:text-white">
                {editingExpenseId ? 'Edit Union Expense Voucher' : 'Record Union Expense (₹ INR)'}
              </h3>
              {editingExpenseId && (
                <button
                  type="button"
                  onClick={resetExpenseForm}
                  className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                Expense Title *
              </label>
              <input
                type="text"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                required
                placeholder="e.g., Stage & Audio Arrangement"
                data-testid="expense-title-input"
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm"
              />
            </div>

            <CustomTypeSelector
              label="Expense Category *"
              module="expenses"
              defaultOptions={DEFAULT_EXPENSE_CATEGORIES}
              customTypes={state.customTypes || []}
              value={expCategory}
              onChange={setExpCategory}
              onAddCustomType={(name) => handleAddFinCustomType('expenses', name)}
              onDeleteCustomType={handleDeleteFinCustomType}
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                  Amount (₹ INR) *
                </label>
                <input
                  type="number"
                  min={1}
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  required
                  placeholder="2500"
                  data-testid="expense-amount-input"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                  Date *
                </label>
                <input
                  type="date"
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                Paid To (Vendor / Recipient) *
              </label>
              <input
                type="text"
                value={expPaidTo}
                onChange={(e) => setExpPaidTo(e.target.value)}
                required
                placeholder="e.g., Malabar Sound & Stage Crafts"
                data-testid="expense-paidto-input"
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                  Payment Method
                </label>
                <SelectWithCustom
                  aria-label="Expense Payment Method"
                  value={expPaymentMethod}
                  onChange={(val) => setExpPaymentMethod(val as PaymentMethodType)}
                  options={PAYMENT_METHODS}
                  savedCustomOptions={(state.customTypes || [])
                    .filter((ct) => ct.module === 'paymentMethods')
                    .map((ct) => ct.name)}
                  onCustomValueCommit={(val) => handleAddFinCustomType('paymentMethods', val)}
                  customPlaceholder="Type payment method..."
                  selectClassName="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] text-sm bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                  Approved By
                </label>
                <input
                  type="text"
                  value={expApprovedBy}
                  onChange={(e) => setExpApprovedBy(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                Description / Voucher Details
              </label>
              <textarea
                rows={2}
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm"
              />
            </div>

            <button
              type="submit"
              data-testid="submit-expense-btn"
              className="w-full py-2.5 rounded-xl bg-[#0A2240] hover:bg-[#0F2D52] text-white text-xs font-bold uppercase tracking-wider shadow-sm cursor-pointer"
            >
              {editingExpenseId ? 'Save Changes to Expense Voucher' : 'Record Expense Voucher'}
            </button>
          </form>

          {/* Expenses Table */}
          <div className="lg:col-span-2 bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="font-serif text-lg font-bold text-[#0A2240] dark:text-white tabular-nums">
              Verified Union Expense Ledger ({formatINR(summary.totalExpenses)})
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] dark:border-[#1E3A5F] text-[#64748B] dark:text-[#94A3B8] uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-3">Voucher No.</th>
                    <th className="py-3 px-3">Expense Title &amp; Vendor</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Approved By</th>
                    <th className="py-3 px-3">Amount (₹)</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E3A5F]">
                  {(state.expenses || []).map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50/60 dark:hover:bg-white/5">
                      <td className="py-3 px-3 font-mono font-bold text-[#0A2240] dark:text-[#14B8A6]">
                        {exp.voucherNumber}
                        <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">{exp.date}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-[#0A2240] dark:text-white">{exp.title}</div>
                        <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Paid to: {exp.paidTo}</div>
                      </td>
                      <td className="py-3 px-3 text-[#334155] dark:text-[#CBD5E1]">{exp.category}</td>
                      <td className="py-3 px-3 text-[#334155] dark:text-[#CBD5E1]">{exp.approvedBy}</td>
                      <td className="py-3 px-3 font-mono font-bold text-rose-700 dark:text-rose-400 tabular-nums">
                        {formatINR(exp.amount)}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditExpense(exp)}
                            data-testid={`edit-expense-${exp.id}`}
                            title="Edit Expense Voucher"
                            aria-label={`Edit ${exp.title}`}
                            className="p-1.5 rounded-lg text-[#0A7C7E] dark:text-[#14B8A6] hover:bg-emerald-50 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (onDeleteExpense) onDeleteExpense(exp);
                              else if (onMutate) {
                                setPendingDeleteConfirm({
                                  title: 'Delete Expense Voucher',
                                  label: `${exp.title} (${formatINR(exp.amount)})`,
                                  onConfirm: async () => {
                                    const res = await onMutate({ action: 'DELETE_EXPENSE', id: exp.id });
                                    if (res.ok) showToast?.('Expense voucher deleted.', 'success');
                                  },
                                });
                              }
                            }}
                            className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                            title="Delete Expense"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STUDENT CONTRIBUTIONS */}
      {activeTab === 'contributions' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateContribution}
            className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs space-y-4 h-fit"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1E3A5F] pb-3">
              <h3 className="font-serif text-lg font-bold text-[#0A2240] dark:text-white">
                {editingContributionId ? 'Edit Student Contribution' : 'Record Student Contribution (₹ INR)'}
              </h3>
              {editingContributionId && (
                <button
                  type="button"
                  onClick={resetContributionForm}
                  className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            {editingContributionId ? (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                  Student Member *
                </label>
                <SelectWithCustom
                  aria-label="Select Student Member"
                  value={cntEditStudentUid}
                  onChange={setCntEditStudentUid}
                  options={students.map((st) => ({
                    value: st.uid,
                    label: `${st.fullName} (${st.studentId})`,
                  }))}
                  customPlaceholder="Type student UID..."
                  selectClassName="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] text-sm bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC]"
                  required
                />
              </div>
            ) : (
              <StudentMultiSelectChecklist
                students={activeStudents}
                selectedUids={cntSelectedUids}
                onChange={setCntSelectedUids}
                label="Select Contributing Students *"
                testIdPrefix="contrib-students"
                maxHeightClass="max-h-48"
              />
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                Contribution Purpose *
              </label>
              <input
                type="text"
                value={cntPurpose}
                onChange={(e) => setCntPurpose(e.target.value)}
                required
                placeholder="e.g., Annual Symposium & Union Membership"
                data-testid="contrib-purpose-input"
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                  Amount (₹ INR) *
                </label>
                <input
                  type="number"
                  min={1}
                  value={cntAmount}
                  onChange={(e) => setCntAmount(e.target.value)}
                  required
                  placeholder="1500"
                  data-testid="contrib-amount-input"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                  Payment Method
                </label>
                <SelectWithCustom
                  aria-label="Contribution Payment Method"
                  value={cntMethod}
                  onChange={(val) => setCntMethod(val as PaymentMethodType)}
                  options={PAYMENT_METHODS}
                  savedCustomOptions={(state.customTypes || [])
                    .filter((ct) => ct.module === 'paymentMethods')
                    .map((ct) => ct.name)}
                  onCustomValueCommit={(val) => handleAddFinCustomType('paymentMethods', val)}
                  customPlaceholder="Type payment method..."
                  selectClassName="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] text-sm bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                Remarks
              </label>
              <input
                type="text"
                value={cntRemarks}
                onChange={(e) => setCntRemarks(e.target.value)}
                placeholder="Optional receipt note..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm"
              />
            </div>

            <button
              type="submit"
              data-testid="submit-contribution-btn"
              className="w-full py-2.5 rounded-xl bg-[#0A7C7E] hover:bg-[#086365] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              {editingContributionId
                ? 'Save Changes to Contribution'
                : cntSelectedUids.length > 1
                ? `Record Contribution (${cntSelectedUids.length} Students)`
                : 'Record Contribution & Issue Receipt'}
            </button>
          </form>

          <div className="lg:col-span-2 bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="font-serif text-lg font-bold text-[#0A2240] dark:text-white tabular-nums">
              Student Contributions Register ({formatINR(summary.totalStudentContributions)})
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] dark:border-[#1E3A5F] text-[#64748B] dark:text-[#94A3B8] uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-3">Receipt No.</th>
                    <th className="py-3 px-3">Student</th>
                    <th className="py-3 px-3">Purpose</th>
                    <th className="py-3 px-3">Amount (₹)</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E3A5F]">
                  {(state.studentContributions || []).map((cnt) => {
                    const matchingRcp = (state.financialReceipts || []).find(
                      (r) => r.sourceRecordId === cnt.id || r.receiptNumber === cnt.receiptNumber
                    );
                    return (
                      <tr key={cnt.id} className="hover:bg-slate-50/60 dark:hover:bg-white/5">
                        <td className="py-3 px-3 font-mono font-bold text-[#0A7C7E] dark:text-[#14B8A6]">
                          {cnt.receiptNumber}
                          <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">{cnt.date}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-[#0A2240] dark:text-white">{cnt.studentName}</div>
                          <div className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8]">{cnt.studentId}</div>
                        </td>
                        <td className="py-3 px-3 text-[#334155] dark:text-[#CBD5E1]">{cnt.purpose}</td>
                        <td className="py-3 px-3 font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {formatINR(cnt.amount)}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {matchingRcp && (
                              <button
                                type="button"
                                onClick={() => setSelectedReceipt(matchingRcp)}
                                className="px-2.5 py-1 rounded-lg bg-[#0A2240] hover:bg-[#0F2D52] text-[#F58B00] text-[11px] font-bold cursor-pointer"
                              >
                                Receipt
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => startEditContribution(cnt)}
                              data-testid={`edit-contrib-${cnt.id}`}
                              title="Edit Contribution"
                              aria-label={`Edit ${cnt.purpose}`}
                              className="p-1.5 rounded-lg text-[#0A7C7E] dark:text-[#14B8A6] hover:bg-emerald-50 dark:hover:bg-white/10 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (onDeleteContribution) onDeleteContribution(cnt);
                                else if (onMutate) {
                                  setPendingDeleteConfirm({
                                    title: 'Delete Student Contribution',
                                    label: `${cnt.studentName} · ${cnt.purpose}`,
                                    onConfirm: async () => {
                                      const res = await onMutate({
                                        action: 'DELETE_STUDENT_CONTRIBUTION',
                                        id: cnt.id,
                                      });
                                      if (res.ok) showToast?.('Contribution deleted.', 'success');
                                    },
                                  });
                                }
                              }}
                              className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              title="Delete Contribution"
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
          </div>
        </div>
      )}

      {/* TAB 5: STUDENT DUES */}
      {activeTab === 'dues' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateDue}
            className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs space-y-4 h-fit"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1E3A5F] pb-3">
              <h3 className="font-serif text-lg font-bold text-[#0A2240] dark:text-white">
                {editingDueId ? 'Edit Student Union Due' : 'Assign Student Union Due (₹ INR)'}
              </h3>
              {editingDueId && (
                <button
                  type="button"
                  onClick={resetDueForm}
                  className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            {!editingDueId && (
              <StudentMultiSelectChecklist
                students={activeStudents}
                selectedUids={dueSelectedUids}
                onChange={setDueSelectedUids}
                label="Select Students for Due *"
                testIdPrefix="due-students"
                maxHeightClass="max-h-48"
              />
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                Due Title *
              </label>
              <input
                type="text"
                value={dueTitle}
                onChange={(e) => setDueTitle(e.target.value)}
                required
                placeholder="e.g., Monthly Union Subscription — Dec 2026"
                data-testid="due-title-input"
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm"
              />
            </div>

            <CustomTypeSelector
              label="Due Category *"
              module="dues"
              defaultOptions={DEFAULT_DUE_CATEGORIES}
              customTypes={state.customTypes || []}
              value={dueCategory}
              onChange={setDueCategory}
              onAddCustomType={(name) => handleAddFinCustomType('dues', name)}
              onDeleteCustomType={handleDeleteFinCustomType}
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                  Total Due (₹ INR) *
                </label>
                <input
                  type="number"
                  min={1}
                  value={dueTotalAmount}
                  onChange={(e) => setDueTotalAmount(e.target.value)}
                  required
                  placeholder="500"
                  data-testid="due-amount-input"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                  Due Date *
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                Remarks
              </label>
              <input
                type="text"
                value={dueRemarks}
                onChange={(e) => setDueRemarks(e.target.value)}
                placeholder="Optional due note..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm"
              />
            </div>

            <button
              type="submit"
              data-testid="submit-student-due-btn"
              className="w-full py-2.5 rounded-xl bg-[#0A7C7E] hover:bg-[#086365] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              {editingDueId
                ? 'Save Changes to Student Due'
                : dueSelectedUids.length > 1
                ? `Assign Union Due (${dueSelectedUids.length} Students)`
                : 'Assign Student Due'}
            </button>
          </form>

          {/* Student Dues Table */}
          <div className="lg:col-span-2 bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="font-serif text-lg font-bold text-[#0A2240] dark:text-white">
              Student Dues &amp; Partial / Full Settlement Ledger
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] dark:border-[#1E3A5F] text-[#64748B] dark:text-[#94A3B8] uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-3">Student</th>
                    <th className="py-3 px-3">Due Title</th>
                    <th className="py-3 px-3">Total (₹)</th>
                    <th className="py-3 px-3">Paid (₹)</th>
                    <th className="py-3 px-3">Remaining (₹)</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E3A5F]">
                  {(state.studentDues || []).map((due) => (
                    <tr key={due.id} className="hover:bg-slate-50/60 dark:hover:bg-white/5">
                      <td className="py-3 px-3">
                        <div className="font-bold text-[#0A2240] dark:text-white">{due.studentName}</div>
                        <div className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8]">{due.studentId}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-[#0A2240] dark:text-white">{due.dueTitle}</div>
                        <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">Due: {due.dueDate}</div>
                      </td>
                      <td className="py-3 px-3 font-mono font-semibold tabular-nums">
                        {formatINR(due.totalAmount)}
                      </td>
                      <td className="py-3 px-3 font-mono text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
                        {formatINR(due.paidAmount ?? due.amountPaid ?? 0)}
                      </td>
                      <td className="py-3 px-3 font-mono text-rose-700 dark:text-rose-400 font-bold tabular-nums">
                        {formatINR(due.remainingAmount ?? due.remainingDue ?? 0)}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                            due.status === 'paid'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : due.status === 'partial'
                              ? 'bg-[#FFF7ED] text-[#EA580C] border border-[#FED7AA] dark:bg-orange-950/50 dark:text-[#F58B00] dark:border-orange-900/50'
                              : due.status === 'overdue'
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {due.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {(due.remainingAmount ?? due.remainingDue ?? 0) > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayingDue(due);
                                setPayAmount(String(due.remainingAmount ?? due.remainingDue ?? 0));
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold cursor-pointer"
                            >
                              Record Payment
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => startEditDue(due)}
                            data-testid={`edit-due-${due.id}`}
                            title="Edit Student Due"
                            aria-label={`Edit ${due.dueTitle}`}
                            className="p-1.5 rounded-lg text-[#0A7C7E] dark:text-[#14B8A6] hover:bg-emerald-50 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (onDeleteStudentDue) onDeleteStudentDue(due);
                              else if (onMutate) {
                                setPendingDeleteConfirm({
                                  title: 'Delete Student Due',
                                  label: `${due.studentName} · ${due.dueTitle}`,
                                  onConfirm: async () => {
                                    const res = await onMutate({ action: 'DELETE_STUDENT_DUE', id: due.id });
                                    if (res.ok) showToast?.('Student due removed.', 'success');
                                  },
                                });
                              }
                            }}
                            className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                            title="Delete Due"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: FINANCIAL REPORTS */}
      {activeTab === 'reports' && (
        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#1E3A5F] pb-4">
            <div>
              <h3 className="font-serif text-xl font-bold text-[#0A2240] dark:text-white">
                Official AL-NIBRAS Financial Statement &amp; Audit Report (₹ INR)
              </h3>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Complete summary of Income, Expenses, Student Contributions, and Pending Dues.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleExportFinancialCsv}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A2240] hover:bg-[#0F2D52] text-[#F58B00] text-xs font-bold cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" /> Download CSV Report
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F58B00] hover:bg-[#EA580C] text-[#0A2240] text-xs font-bold cursor-pointer"
              >
                <Printer className="w-4 h-4" /> Print Financial Report
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60">
              <div className="text-xs font-bold text-emerald-900 dark:text-emerald-300">Verified Total Income</div>
              <div className="font-serif text-2xl font-extrabold text-emerald-800 dark:text-emerald-400 tabular-nums mt-1">
                {formatINR(summary.totalIncome)}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/60">
              <div className="text-xs font-bold text-rose-900 dark:text-rose-300">Verified Total Expenses</div>
              <div className="font-serif text-2xl font-extrabold text-rose-800 dark:text-rose-400 tabular-nums mt-1">
                {formatINR(summary.totalExpenses)}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1F38] border border-[#0A7C7E]/40 dark:border-[#14B8A6]/40">
              <div className="text-xs font-bold text-[#0A2240] dark:text-[#14B8A6]">Net Closing Treasury Balance</div>
              <div className="font-serif text-2xl font-extrabold text-[#0A2240] dark:text-white tabular-nums mt-1">
                {formatINR(summary.currentBalance)}
              </div>
            </div>
          </div>

          {/* Financial Audit Log */}
          <div>
            <h4 className="font-serif text-base font-bold text-[#0A2240] dark:text-white mb-3">
              Financial Audit Trail
            </h4>
            <div className="space-y-2">
              {(state.financialAuditLogs || []).map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-mono font-bold text-[#0A2240] dark:text-[#14B8A6] mr-2">[{log.action}]</span>
                    <span className="text-[#334155] dark:text-[#CBD5E1]">{log.details}</span>
                    <span className="ml-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      · {log.actorName} · {formatIndiaDateTime(log.createdAt)}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-[#0A7C7E] dark:text-[#14B8A6] tabular-nums shrink-0">
                    {formatINR(log.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Record Partial / Full Due Payment Modal */}
      {payingDue && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#061325]/80 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmDuePayment}
            className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1E3A5F] pb-3">
              <h3 className="font-serif text-lg font-bold text-[#0A2240] dark:text-white">
                Record Due Payment (₹ INR)
              </h3>
              <button
                type="button"
                onClick={() => setPayingDue(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] text-xs space-y-1">
              <div className="font-bold text-[#0A2240] dark:text-white">{payingDue.studentName}</div>
              <div className="text-[#475569] dark:text-[#94A3B8]">{payingDue.dueTitle}</div>
              <div className="font-mono font-bold text-rose-700 dark:text-rose-400 tabular-nums">
                Remaining Balance: {formatINR(payingDue.remainingAmount ?? payingDue.remainingDue ?? 0)} (of{' '}
                {formatINR(payingDue.totalAmount)})
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                Payment Amount (₹ INR) *
              </label>
              <input
                type="number"
                min={1}
                max={payingDue.remainingAmount ?? payingDue.remainingDue ?? 0}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                Payment Method
              </label>
              <SelectWithCustom
                aria-label="Due Settlement Payment Method"
                value={payMethod}
                onChange={(val) => setPayMethod(val as PaymentMethodType)}
                options={PAYMENT_METHODS}
                savedCustomOptions={(state.customTypes || [])
                  .filter((ct) => ct.module === 'paymentMethods')
                  .map((ct) => ct.name)}
                onCustomValueCommit={(val) => handleAddFinCustomType('paymentMethods', val)}
                customPlaceholder="Type payment method..."
                selectClassName="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] text-sm bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
                Remarks
              </label>
              <input
                type="text"
                value={payRemarks}
                onChange={(e) => setPayRemarks(e.target.value)}
                placeholder="Installment or full settlement note..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPayingDue(null)}
                className="px-4 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] text-xs font-bold dark:text-[#CBD5E1] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Confirm Payment &amp; Issue Receipt
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Financial Record Confirmation Modal */}
      {pendingDeleteConfirm && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[#061325]/80 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-serif text-lg font-bold text-[#0A2240] dark:text-white">
              {pendingDeleteConfirm.title}
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Are you sure you want to permanently remove{' '}
              <span className="font-bold text-[#0A2240] dark:text-white">{pendingDeleteConfirm.label}</span> from the
              AL-NIBRAS Treasury Ledger?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingDeleteConfirm(null)}
                className="px-4 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await pendingDeleteConfirm.onConfirm();
                  setPendingDeleteConfirm(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}

      <OfficialReceiptModal
        receipt={selectedReceipt}
        branding={state.branding}
        onClose={() => setSelectedReceipt(null)}
      />
    </div>
  );
}

export default UnionFinancialManagement;
