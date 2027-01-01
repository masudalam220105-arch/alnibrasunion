'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  LayoutDashboard,
  User,
  Receipt,
  MessageSquareCode,
  Trophy,
  CalendarDays,
  Megaphone,
  FileText,
  Image as ImageIcon,
  KeyRound,
  LogOut,
  Bell,
  CheckCheck,
  Globe,
  Menu,
  X,
  Award,
  FileBadge,
  IndianRupee,
  ShieldCheck,
  Phone,
  Mail,
  Home,
  Users,
  ThumbsUp,
  AtSign,
  TrendingUp,
  TrendingDown,
  Wallet,
  AlertCircle,
  Send,
  Star,
  Camera,
  Upload,
  Search,
  History,
  Coins,
  FolderOpen,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ALNIBRAS_EASE,
  AnimatedCounter,
  InteractiveCard,
  RippleButton,
  StaggerGrid,
  StaggerItem,
  TabTransitionView,
} from './MotionPrimitives';
import { LiveDateTimeClock } from './LiveDateTimeClock';
import { SafeImage } from './SafeImage';
import { OfficialLogo } from './OfficialBrandingView';
import PhotoLightboxModal from './PhotoLightboxModal';
import PortalHeaderSearch from './PortalHeaderSearch';
import { FloatingThemeToggle } from './ThemeToggle';
import type { PortalTopSearchResult } from '@/lib/portal-search';

const StudentFinesView = dynamic(
  () => import('./StudentFinesView').then((m) => m.StudentFinesView),
  { ssr: false, loading: () => <div className="p-6 text-xs text-slate-500">Loading fines...</div> }
);
const ChatWindow = dynamic(
  () => import('./ChatWindow').then((m) => m.ChatWindow),
  { ssr: false, loading: () => <div className="p-6 text-xs text-slate-500">Loading chat...</div> }
);
const ProgramResultsView = dynamic(
  () => import('./ProgramResultsView').then((m) => m.ProgramResultsView),
  { ssr: false, loading: () => <div className="p-6 text-xs text-slate-500">Loading results...</div> }
);
const AdvancedCalendarView = dynamic(
  () => import('./AdvancedCalendarView').then((m) => m.AdvancedCalendarView),
  { ssr: false, loading: () => <div className="p-6 text-xs text-slate-500">Loading calendar...</div> }
);
const StudentResultsAndPointsView = dynamic(
  () => import('./StudentResultsAndPointsView').then((m) => m.StudentResultsAndPointsView),
  { ssr: false, loading: () => <div className="p-6 text-xs text-slate-500">Loading points...</div> }
);
const StudentFinancialStatementView = dynamic(
  () => import('./UnionFinancialManagement').then((m) => m.StudentFinancialStatementView),
  { ssr: false, loading: () => <div className="p-6 text-xs text-slate-500">Loading financial statement...</div> }
);
const StudentStudyMaterialsSection = dynamic(
  () => import('./StudentAcademicModules').then((m) => m.StudentStudyMaterialsSection),
  { ssr: false, loading: () => <div className="p-6 text-xs text-slate-500">Loading study materials...</div> }
);
import {
  calculateResultPoints,
  computeFinancialSummary,
  filterVisibleContent,
  formatIndiaDate,
  formatIndiaDateTime,
  formatINR,
  getFineAmounts,
  isNotificationUnreadForUser,
} from '@/lib/portal-logic';
import { SelectWithCustom } from './SelectWithCustom';
import { uploadImageAsset } from '@/lib/supabase-storage';
import type { FinancialReceiptRecord, PortalDatabaseState, UserProfile } from '@/lib/types';

export type StudentTab =
  | 'dashboard'
  | 'notices'
  | 'announcements'
  | 'studyMaterials'
  | 'calendar'
  | 'gallery'
  | 'committee'
  | 'programResults'
  | 'myResults'
  | 'myCertificates'
  | 'financialSummary'
  | 'fines'
  | 'feedback'
  | 'notifications'
  | 'messages'
  | 'profile'
  | 'changeUsername'
  | 'changePassword';

interface StudentPanelProps {
  currentUser: UserProfile;
  state: PortalDatabaseState;
  onMutate: (
    payload: Record<string, unknown>
  ) => Promise<{ ok: boolean; error?: string; receipt?: FinancialReceiptRecord }>;
  onLogout: () => Promise<void>;
  onSwitchToPublic: () => void;
  onRealtimeSync?: () => void;
  showToast: (message: string, type?: 'success' | 'error') => void;
}

export function StudentPanel({
  currentUser,
  state,
  onMutate,
  onLogout,
  onSwitchToPublic,
  onRealtimeSync,
  showToast,
}: StudentPanelProps) {
  const [activeTab, setActiveTabState] = useState<StudentTab>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = window.localStorage.getItem('alnibras_student_active_tab_v1') as StudentTab | null;
        if (saved && (saved as string) !== 'courses' && (saved as string) !== 'assignments') {
          return saved;
        }
      } catch {
        // Ignore storage error
      }
    }
    return 'dashboard';
  });
  const setActiveTab = (tab: StudentTab) => {
    setActiveTabState(tab);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('alnibras_student_active_tab_v1', tab);
      } catch {
        // Ignore storage error
      }
    }
  };
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem('alnibras_student_active_tab_v1', activeTab);
    } catch {
      // Ignore storage error
    }
  }, [activeTab]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const notifDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!notifDropdownOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(event.target as Node)) {
        setNotifDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotifDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [notifDropdownOpen]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [galleryTabFilter, setGalleryTabFilter] = useState<'user' | 'all'>('user');
  const [committeeTypeFilter, setCommitteeTypeFilter] = useState<'all' | 'core' | 'sub'>('all');
  const [txSearch, setTxSearch] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState<'all' | 'INCOME' | 'EXPENSE'>('all');
  const [searchedMemberPreview, setSearchedMemberPreview] = useState<PortalTopSearchResult | null>(
    null
  );

  // Strictly filter published content for students
  const publishedAnnouncements = filterVisibleContent(state.announcements, 'student');
  const publishedNotices = filterVisibleContent(state.notices, 'student');
  const allPublishedGallery = filterVisibleContent(state.gallery, 'student');

  // User Panel Gallery photos (prioritizing destination === 'user', with toggle for all published)
  const userPanelGallery = useMemo(() => {
    const userOnly = allPublishedGallery.filter((g) => g.destination === 'user');
    if (galleryTabFilter === 'user' && userOnly.length > 0) return userOnly;
    if (galleryTabFilter === 'user' && userOnly.length === 0) return allPublishedGallery;
    return allPublishedGallery;
  }, [allPublishedGallery, galleryTabFilter]);

  const [optimisticReadNotifIds, setOptimisticReadNotifIds] = useState<string[]>([]);

  const unreadNotifications = useMemo(
    () =>
      (state.notifications || []).filter(
        (n) =>
          isNotificationUnreadForUser(n, currentUser.uid) &&
          !optimisticReadNotifIds.includes(n.id)
      ),
    [state.notifications, currentUser.uid, optimisticReadNotifIds]
  );

  const unreadNotifCount = unreadNotifications.length;

  const markNotificationsReadOptimistically = () => {
    const idsToMark = (state.notifications || [])
      .filter((n) => isNotificationUnreadForUser(n, currentUser.uid))
      .map((n) => n.id);
    if (idsToMark.length > 0) {
      setOptimisticReadNotifIds((prev) => Array.from(new Set([...prev, ...idsToMark])));
      void onMutate({ action: 'MARK_ALL_NOTIFICATIONS_READ' });
    }
  };

  // Private student fines & union dues (accounting for partial payments on both pathways)
  const myFines = useMemo(
    () => (state.fines || []).filter((f) => f.studentUid === currentUser.uid),
    [state.fines, currentUser.uid]
  );
  const myDues = useMemo(
    () => (state.studentDues || []).filter((d) => d.studentUid === currentUser.uid),
    [state.studentDues, currentUser.uid]
  );
  const myActiveFines = myFines.filter((f) => f.status !== 'cancelled');
  const myActiveDues = myDues.filter((d) => d.status !== 'cancelled');
  const myUnpaidFines = myActiveFines.filter((f) => getFineAmounts(f).remaining > 0);
  const myOpenDues = myActiveDues.filter(
    (d) =>
      Math.max(
        0,
        Number(d.remainingAmount ?? d.remainingDue ?? d.totalAmount - (d.paidAmount ?? d.amountPaid ?? 0)) || 0
      ) > 0
  );
  const myFinesAssigned = myActiveFines.reduce((sum, f) => sum + getFineAmounts(f).total, 0);
  const myFinesPaid = myActiveFines.reduce((sum, f) => sum + getFineAmounts(f).paid, 0);
  const myFinesRemaining = myActiveFines.reduce((sum, f) => sum + getFineAmounts(f).remaining, 0);
  const myDuesAssigned = myActiveDues.reduce((sum, d) => sum + (Number(d.totalAmount) || 0), 0);
  const myDuesPaid = myActiveDues.reduce(
    (sum, d) => sum + (Number(d.paidAmount ?? d.amountPaid) || 0),
    0
  );
  const myDuesRemaining = myActiveDues.reduce(
    (sum, d) =>
      sum +
      Math.max(
        0,
        Number(d.remainingAmount ?? d.remainingDue ?? d.totalAmount - (d.paidAmount ?? d.amountPaid ?? 0)) || 0
      ),
    0
  );
  const myTotalAssignedFine = myFinesAssigned + myDuesAssigned;
  const myTotalPaidFine = myFinesPaid + myDuesPaid;
  const myRemainingFine = myFinesRemaining + myDuesRemaining;
  const myOpenFinesAndDuesCount = myUnpaidFines.length + myOpenDues.length;
  const hasPersonalDuesOrReceipts =
    myDues.length > 0 ||
    (state.studentContributions || []).some((c) => c.studentUid === currentUser.uid) ||
    (state.financialReceipts || []).some((r) => r.studentUid === currentUser.uid);

  const myUnreadChats = (state.chatMessages || []).filter(
    (m) => m.recipientId === currentUser.uid && !m.read
  ).length;
  const myPublishedResultsCount = (state.studentResults || []).filter(
    (r) => r.studentUid === currentUser.uid && r.status === 'published'
  ).length;
  const myTotalPoints = useMemo(() => {
    const pointRecord = (state.studentPoints || []).find(
      (p) => p.studentUid === currentUser.uid
    );
    if (pointRecord) return Number(pointRecord.totalPoints) || 0;
    return (state.studentResults || [])
      .filter((r) => r.studentUid === currentUser.uid && r.status === 'published')
      .reduce((sum, r) => {
        const calc = calculateResultPoints(r.position, r.grade);
        return sum + (Number.isFinite(Number(r.totalPoints)) ? Number(r.totalPoints) : calc.totalPoints);
      }, 0);
  }, [state.studentPoints, state.studentResults, currentUser.uid]);

  const effectiveResources = useMemo(
    () => (state.resources || []).filter((r) => r.status === 'published'),
    [state.resources]
  );

  const upcomingCalendarDates = useMemo(
    () =>
      [...(state.calendarEvents || [])]
        .sort((a, b) => String(a.startDate || '').localeCompare(String(b.startDate || '')))
        .slice(0, 4),
    [state.calendarEvents]
  );

  // Union Financial Calculations (preferring authoritative server unionFinancialSummary)
  const unionSummary = useMemo(
    () => state.unionFinancialSummary || computeFinancialSummary(state),
    [state]
  );
  const totalUnionIncome = unionSummary.totalIncome;
  const totalUnionExpenses = unionSummary.totalExpenses;
  const currentUnionBalance = unionSummary.currentUnionBalance;
  const totalStudentContributions = unionSummary.totalStudentContributions;
  const totalOutstandingDues = unionSummary.totalOutstandingDues;

  // Consolidated Union Financial Transaction History (Part 8)
  const unionTransactions = useMemo(() => {
    const incList = (state.income || []).map((inc) => ({
      id: inc.id,
      date: inc.date,
      type: 'INCOME' as const,
      title: inc.title,
      category: inc.category,
      amount: inc.amount,
      description: inc.description || `Received from ${inc.receivedFrom}`,
      recordedBy: inc.createdBy === 'admin_super' ? 'SUPER ADMIN' : inc.createdBy,
    }));
    const expList = (state.expenses || []).map((exp) => ({
      id: exp.id,
      date: exp.date,
      type: 'EXPENSE' as const,
      title: exp.title,
      category: exp.category,
      amount: exp.amount,
      description: exp.description || `Paid to ${exp.paidTo}`,
      recordedBy: exp.approvedBy || 'SUPER ADMIN',
    }));
    return [...incList, ...expList].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }, [state.income, state.expenses]);

  const filteredUnionTransactions = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return unionTransactions.filter((tx) => {
      if (txTypeFilter !== 'all' && tx.type !== txTypeFilter) return false;
      if (!q) return true;
      return (
        String(tx.title || '').toLowerCase().includes(q) ||
        String(tx.category || '').toLowerCase().includes(q) ||
        String(tx.description || '').toLowerCase().includes(q) ||
        String(tx.recordedBy || '').toLowerCase().includes(q)
      );
    });
  }, [unionTransactions, txSearch, txTypeFilter]);

  // Change Username State
  const [newUsernameInput, setNewUsernameInput] = useState(currentUser.username);
  const [savingUsername, setSavingUsername] = useState(false);

  // Change Password State
  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');

  // Profile Avatar Personalization State
  const [draftAvatarUrl, setDraftAvatarUrl] = useState<string | null>(null);
  const selectedAvatarUrl =
    draftAvatarUrl ?? (currentUser.avatarUrl || '/images/avatar_admin_portrait.jpg');
  const setSelectedAvatarUrl = (next: string) => setDraftAvatarUrl(next);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);

  // Feedback Form State
  const [fbCategory, setFbCategory] = useState('Academic');
  const [fbSubject, setFbSubject] = useState('');
  const [fbMessage, setFbMessage] = useState('');
  const [fbRating, setFbRating] = useState(5);
  const [submittingFb, setSubmittingFb] = useState(false);

  const myFeedbackList = useMemo(
    () => (state.feedback || []).filter((fb) => fb.studentUid === currentUser.uid),
    [state.feedback, currentUser.uid]
  );

  // Student Panel Navigation — Scholarly Educational Portal Sections
  const navItems: {
    id: StudentTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'notices', label: 'Notices', icon: FileText },
    { id: 'announcements', label: 'Announcements', icon: Megaphone },
    { id: 'studyMaterials', label: 'Study Materials', icon: FolderOpen, badge: effectiveResources.length },
    { id: 'calendar', label: 'Calendar', icon: CalendarDays },
    { id: 'gallery', label: 'Photo Gallery', icon: ImageIcon },
    { id: 'committee', label: 'Committee Members', icon: Users },
    { id: 'programResults', label: 'Program Results', icon: Trophy },
    { id: 'myResults', label: 'My Results & Points', icon: Award },
    { id: 'myCertificates', label: 'My Certificates', icon: FileBadge },
    { id: 'financialSummary', label: 'Union Financial Summary', icon: IndianRupee },
    { id: 'fines', label: 'My Fines', icon: Receipt, badge: myOpenFinesAndDuesCount },
    { id: 'feedback', label: 'Feedback', icon: ThumbsUp },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifCount },
    { id: 'messages', label: 'Messages', icon: MessageSquareCode, badge: myUnreadChats },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'changeUsername', label: 'Change Username', icon: AtSign },
    { id: 'changePassword', label: 'Change Password', icon: KeyRound },
  ];

  const handleUsernameSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newUsernameInput.trim().toLowerCase();
    if (cleaned.length < 3 || /\s/.test(cleaned)) {
      showToast('Username must be at least 3 characters with no spaces.', 'error');
      return;
    }
    setSavingUsername(true);
    try {
      const res = await onMutate({
        action: 'CHANGE_USERNAME',
        newUsername: cleaned,
      });
      if (res.ok) {
        showToast(`Username updated to @${cleaned}`, 'success');
      } else {
        showToast(res.error || 'Could not change username', 'error');
      }
    } finally {
      setSavingUsername(false);
    }
  };

  const handlePasswordSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPasswordInput !== confirmPasswordInput) {
      showToast('New password and confirmation do not match', 'error');
      return;
    }
    const res = await onMutate({
      action: 'CHANGE_PASSWORD',
      currentPassword: currentPasswordInput,
      newPassword: newPasswordInput,
    });
    if (res.ok) {
      showToast('Your password has been updated securely', 'success');
      setCurrentPasswordInput('');
      setNewPasswordInput('');
      setConfirmPasswordInput('');
    } else {
      showToast(res.error || 'Could not change password', 'error');
    }
  };

  const handleSaveAvatar = async (nextUrl?: string) => {
    const targetUrl = (nextUrl ?? selectedAvatarUrl).trim();
    if (!targetUrl) {
      showToast('Please select or upload an avatar image.', 'error');
      return;
    }
    setSavingAvatar(true);
    try {
      const res = await onMutate({
        action: 'UPDATE_AVATAR',
        avatarUrl: targetUrl,
      });
      if (res.ok) {
        setDraftAvatarUrl(null);
        showToast('Profile avatar updated', 'success');
      } else {
        showToast(res.error || 'Could not update profile avatar', 'error');
      }
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleAvatarFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const uploaded = await uploadImageAsset(file, {
        folder: 'avatars',
        destination: 'user',
        maxSizeMb: 15,
        maxDimension: 900,
      });
      setSelectedAvatarUrl(uploaded.url);
      await handleSaveAvatar(uploaded.url);
    } catch (err) {
      showToast(
        err instanceof Error && err.message ? err.message : 'Failed to upload avatar image.',
        'error'
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fbSubject.trim().length < 3 || fbMessage.trim().length < 5) {
      showToast('Please provide a subject and feedback message.', 'error');
      return;
    }
    setSubmittingFb(true);
    try {
      const res = await onMutate({
        action: 'SUBMIT_FEEDBACK',
        category: fbCategory,
        subject: fbSubject.trim(),
        message: fbMessage.trim(),
        rating: fbRating,
      });
      if (res.ok) {
        showToast('Feedback submitted to the Union Administration', 'success');
        setFbSubject('');
        setFbMessage('');
        setFbRating(5);
      } else {
        showToast(res.error || 'Could not submit feedback', 'error');
      }
    } finally {
      setSubmittingFb(false);
    }
  };

  // Part 7: Address without House Name / Building Number or Street / Road / Locality
  const addr = currentUser.address || {
    villageArea: '',
    postOffice: '',
    policeStation: '',
    district: '',
    state: '',
    pinCode: '',
    country: 'India',
  };

  return (
    <div className="h-screen w-full flex overflow-hidden bg-[#F8FAFC] dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC]">
      {/* Mobile Drawer Backdrop */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            key="student-mobile-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Student Sidebar */}
      <aside
        aria-label="Student sidebar navigation"
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0A2240] dark:bg-[#040D1B] text-white flex flex-col border-r border-[#14B8A6]/25 transition-transform duration-300 lg:static lg:h-full lg:shrink-0 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between shrink-0">
          <OfficialLogo
            branding={state.branding}
            placement="sidebar"
            size="sm"
            showText={true}
            lightText={true}
          />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden p-1 text-white/70 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="grow px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`student-nav-${item.id}`}
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id === 'notifications') {
                    markNotificationsReadOptimistically();
                  }
                  setMobileMenuOpen(false);
                }}
                className={`relative w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-[#0A2240] font-bold'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="student-sidebar-active"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-[#F58B00] shadow-xs"
                    aria-hidden="true"
                  />
                )}
                <div className="relative z-10 flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </div>
                {item.badge && item.badge > 0 ? (
                  <span
                    className={`relative z-10 px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-full tabular-nums ${
                      isActive ? 'bg-[#0A2240] text-[#F58B00]' : 'bg-[#F58B00] text-[#0A2240]'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1 shrink-0">
          <button
            type="button"
            onClick={onSwitchToPublic}
            className="w-full flex items-center gap-3 px-3.5 py-2 text-xs font-medium text-white/85 hover:bg-white/10 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <Globe className="w-4 h-4 shrink-0 text-[#F58B00]" />
            <span>Public Homepage</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2 text-xs font-medium text-red-300 hover:bg-red-950/50 hover:text-red-200 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="grow flex flex-col min-w-0 h-screen overflow-y-auto">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white dark:bg-[#0D1F38] border-b border-[#E2E8F0] dark:border-[#1E3A5F] px-4 lg:px-5 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 shrink">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 text-[#0A2240] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
              <span className="hidden 2xl:inline">Student Portal</span>
              <span className="2xl:hidden">Portal</span>
              <span aria-hidden="true" className="mx-1.5">
                /
              </span>
              <span className="font-bold text-[#0A7C7E] dark:text-[#14B8A6]">
                {navItems.find((i) => i.id === activeTab)?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LiveDateTimeClock variant="header" />
            <PortalHeaderSearch
              viewerRole="student"
              state={state}
              onSelectResult={(result) => {
                if (result.kind === 'announcement') {
                  setActiveTab('announcements');
                } else if (result.kind === 'notice') {
                  setActiveTab('notices');
                } else if (result.kind === 'user') {
                  setSearchedMemberPreview(result);
                }
              }}
            />

            <FloatingThemeToggle className="!py-1.5 !px-2.5 !rounded-lg" />

            {/* Notifications Dropdown */}
            <div ref={notifDropdownRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  const nextOpen = !notifDropdownOpen;
                  setNotifDropdownOpen(nextOpen);
                  if (nextOpen) {
                    markNotificationsReadOptimistically();
                  }
                }}
                aria-label="Student notifications"
                aria-expanded={notifDropdownOpen}
                data-testid="student-notif-bell-btn"
                className="group press-scale p-2 text-[#64748B] dark:text-[#94A3B8] hover:text-[#0A7C7E] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 rounded-lg transition-colors inline-flex items-center cursor-pointer"
              >
                <Bell className="w-4 h-4 group-hover-bounce" />
                {unreadNotifCount > 0 && (
                  <span
                    data-testid="student-notif-bell-count"
                    className="ml-1 text-[11px] font-mono font-bold text-[#0A7C7E] dark:text-[#14B8A6]"
                  >
                    ({unreadNotifCount})
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifDropdownOpen && (
                  <motion.div
                    data-testid="student-notifications-popover"
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: ALNIBRAS_EASE }}
                    className="fixed inset-x-3 top-[60px] sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-96 max-h-[min(28rem,calc(100vh-5rem))] flex flex-col bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl shadow-2xl z-50 overflow-hidden"
                  >
                    <div className="shrink-0 px-4 py-3 bg-[#0A2240] text-white flex items-center justify-between gap-3">
                      <span className="text-xs font-semibold truncate">
                        Notifications ({unreadNotifCount} unread)
                      </span>
                      {unreadNotifCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            void onMutate({ action: 'MARK_ALL_NOTIFICATIONS_READ' });
                          }}
                          className="text-[11px] text-[#F58B00] hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>Mark all read</span>
                        </button>
                      )}
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-[#E2E8F0] dark:divide-[#1E3A5F]">
                      {state.notifications.length === 0 ? (
                        <div className="p-5 text-xs text-[#64748B] dark:text-[#94A3B8] text-center">
                          No notifications yet.
                        </div>
                      ) : (
                        state.notifications.map((n) => {
                          const isUnread = isNotificationUnreadForUser(n, currentUser.uid);
                          return (
                            <div
                              key={n.id}
                              className={`p-3.5 text-xs space-y-1.5 ${
                                isUnread
                                  ? 'bg-[#F8FAFC] dark:bg-[#061325]'
                                  : 'bg-white dark:bg-[#0D1F38]'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveTab('notifications');
                                    setNotifDropdownOpen(false);
                                  }}
                                  className="min-w-0 flex-1 text-left font-semibold text-[#0A2240] dark:text-white hover:text-[#0A7C7E] dark:hover:text-[#14B8A6] break-words leading-snug cursor-pointer"
                                >
                                  {n.title}
                                </button>
                                {isUnread && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      void onMutate({
                                        action: 'MARK_NOTIFICATION_READ',
                                        notificationId: n.id,
                                      });
                                    }}
                                    className="text-[11px] font-medium text-[#0A7C7E] dark:text-[#14B8A6] hover:underline whitespace-nowrap shrink-0 pt-0.5 cursor-pointer"
                                  >
                                    Mark read
                                  </button>
                                )}
                              </div>
                              <p className="text-[#64748B] dark:text-[#CBD5E1] break-words whitespace-pre-wrap leading-relaxed">
                                {n.message}
                              </p>
                            </div>
                          );
                        })
                      )}
                    </div>
                    <div className="shrink-0 border-t border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('notifications');
                          setNotifDropdownOpen(false);
                        }}
                        className="w-full text-center text-xs font-semibold text-[#0A7C7E] dark:text-[#14B8A6] hover:underline cursor-pointer"
                      >
                        View all notifications ({state.notifications.length})
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="flex items-center gap-2.5 pl-3 border-l border-[#E2E8F0] dark:border-[#1E3A5F]">
              <div className="w-8 h-8 rounded-full overflow-hidden border border-[#F58B00]">
                <SafeImage
                  src={currentUser.avatarUrl}
                  alt={currentUser.fullName}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-bold text-[#0A2240] dark:text-white leading-none">
                  {currentUser.fullName}
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono mt-0.5">
                  {currentUser.studentId}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Student Viewport */}
        <main className="p-6 lg:p-8 space-y-8 max-w-7xl w-full mx-auto">
          <TabTransitionView tabKey={activeTab} className="space-y-8">
          {/* 1. STUDENT DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Scholar Command Hero Banner */}
              <div className="p-6 lg:p-7 bg-gradient-to-br from-[#0A2240] via-[#0F2D52] to-[#0A7C7E] text-white rounded-2xl border border-[#14B8A6]/30 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-md">
                <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                  <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#F58B00] shrink-0">
                    <SafeImage
                      src={currentUser.avatarUrl}
                      alt={currentUser.fullName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <p className="text-[11px] uppercase tracking-widest text-[#F58B00] font-bold">
                      Al-Nibras Educational Portal · {currentUser.classInfo || 'DHBC – 11th Batch'}
                    </p>
                    <h1 className="text-2xl lg:text-3xl font-serif-display font-bold text-white truncate">
                      Welcome, {currentUser.fullName}
                    </h1>
                    <p className="text-xs text-white/80 font-mono tabular-nums truncate">
                      ID: {currentUser.studentId} · Roll #{currentUser.rollNumber} · @{currentUser.username}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col lg:items-end gap-3 shrink-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div
                      data-testid="student-dashboard-total-points"
                      className="px-3.5 py-1.5 rounded-xl bg-[#F58B00]/20 border border-[#F58B00]/60 text-xs font-bold text-white flex items-center gap-2 tabular-nums"
                    >
                      <Award className="w-4 h-4 text-[#F58B00]" />
                      <span className="text-[#FED7AA] uppercase tracking-wider text-[10px]">Total Points:</span>
                      <span className="font-mono text-sm font-extrabold text-white">{myTotalPoints} pts</span>
                    </div>
                    <LiveDateTimeClock variant="banner" />
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <RippleButton
                      type="button"
                      onClick={() => setActiveTab('myResults')}
                      className="px-4 py-2 bg-[#F58B00] hover:bg-[#EA580C] text-[#0A2240] text-xs font-bold rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shadow-xs"
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>My Results ({myTotalPoints} pts)</span>
                    </RippleButton>
                    <RippleButton
                      type="button"
                      onClick={() => setActiveTab('programResults')}
                      className="px-4 py-2 bg-white/15 hover:bg-white/25 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Trophy className="w-3.5 h-3.5 text-[#F58B00]" />
                      <span>Program Results</span>
                    </RippleButton>
                    <RippleButton
                      type="button"
                      onClick={() => setActiveTab('studyMaterials')}
                      className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-[#14B8A6]" />
                      <span>Study Materials ({effectiveResources.length})</span>
                    </RippleButton>
                  </div>
                </div>
              </div>

              {/* 3-Card Academic Workspace Launch Strip */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('myResults')}
                  className="hover-lift p-5 bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#F58B00] rounded-2xl text-left transition-all cursor-pointer flex items-center justify-between gap-4"
                >
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#F58B00]">
                      My Results &amp; Points
                    </span>
                    <div className="text-xl font-bold text-[#0A2240] dark:text-white mt-1 tabular-nums">
                      {myTotalPoints} pts · {myPublishedResultsCount} Results
                    </div>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                      Positions, grades, awards &amp; certificates
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-[#F58B00]/12 flex items-center justify-center shrink-0">
                    <Award className="w-5 h-5 text-[#F58B00]" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('studyMaterials')}
                  className="hover-lift p-5 bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#0A7C7E] rounded-2xl text-left transition-all cursor-pointer flex items-center justify-between gap-4"
                >
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#0A7C7E] dark:text-[#14B8A6]">
                      Study Materials
                    </span>
                    <div className="text-xl font-bold text-[#0A2240] dark:text-white mt-1 tabular-nums">
                      {effectiveResources.length} Guides &amp; Notes
                    </div>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                      Lecture compendiums &amp; manuals
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-[#0A7C7E]/10 dark:bg-[#14B8A6]/15 flex items-center justify-center shrink-0">
                    <FolderOpen className="w-5 h-5 text-[#0A7C7E] dark:text-[#14B8A6]" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('notices')}
                  className="hover-lift p-5 bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#0A7C7E] rounded-2xl text-left transition-all cursor-pointer flex items-center justify-between gap-4"
                >
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#0A7C7E] dark:text-[#14B8A6]">
                      Notices &amp; Circulars
                    </span>
                    <div className="text-xl font-bold text-[#0A2240] dark:text-white mt-1 tabular-nums">
                      {publishedNotices.length} Official Notices
                    </div>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                      Circulars &amp; academy directives
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-[#0A2240]/8 dark:bg-[#14B8A6]/15 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-[#0A7C7E] dark:text-[#14B8A6]" />
                  </div>
                </button>
              </div>

              {/* Balanced 4-Column Financial & Academic KPI Strip */}
              <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StaggerItem>
                  <button
                    type="button"
                    onClick={() => setActiveTab('financialSummary')}
                    className="w-full h-full hover-lift hover-shine hover-glow p-5 bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#0A7C7E] dark:hover:border-[#14B8A6] rounded-xl text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                        Union Treasury
                      </span>
                      <Wallet className="w-4 h-4 text-[#0A7C7E] dark:text-[#14B8A6]" />
                    </div>
                    <div className="text-2xl font-serif-display font-bold text-[#0A2240] dark:text-white tabular-nums mt-2">
                      <AnimatedCounter value={currentUnionBalance} formatter={formatINR} />
                    </div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
                      In {formatINR(totalUnionIncome)} · Out {formatINR(totalUnionExpenses)}
                    </div>
                  </button>
                </StaggerItem>

                <StaggerItem>
                  <button
                    type="button"
                    onClick={() => setActiveTab('fines')}
                    className="w-full h-full hover-lift hover-shine hover-glow p-5 bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#F58B00]/70 rounded-xl text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                        Personal Fines
                      </span>
                      <Receipt className="w-4 h-4 text-[#F58B00]" />
                    </div>
                    <div className="text-2xl font-serif-display font-bold text-[#0A2240] dark:text-white tabular-nums mt-2">
                      <AnimatedCounter value={myRemainingFine} formatter={formatINR} />
                    </div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                      {myOpenFinesAndDuesCount === 0
                        ? 'All clear — no pending fines'
                        : myTotalPaidFine > 0
                        ? `${myOpenFinesAndDuesCount} open · Paid ${formatINR(myTotalPaidFine)} of ${formatINR(myTotalAssignedFine)}`
                        : `${myOpenFinesAndDuesCount} pending fine / due record(s)`}
                    </div>
                  </button>
                </StaggerItem>

                <StaggerItem>
                  <button
                    type="button"
                    onClick={() => setActiveTab('myResults')}
                    className="w-full h-full hover-lift hover-shine hover-glow p-5 bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#0A7C7E] dark:hover:border-[#14B8A6] rounded-xl text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                        Merit &amp; Results
                      </span>
                      <Award className="w-4 h-4 text-[#0A7C7E] dark:text-[#14B8A6]" />
                    </div>
                    <div className="text-2xl font-serif-display font-bold text-[#0A2240] dark:text-white tabular-nums mt-2">
                      <AnimatedCounter value={myTotalPoints} /> pts
                    </div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
                      {myPublishedResultsCount} Published competition results
                    </div>
                  </button>
                </StaggerItem>

                <StaggerItem>
                  <button
                    type="button"
                    onClick={() => {
                      const nextTab = myUnreadChats > 0 ? 'messages' : 'notifications';
                      setActiveTab(nextTab);
                      if (nextTab === 'notifications') {
                        markNotificationsReadOptimistically();
                      }
                    }}
                    className="w-full h-full hover-lift hover-shine hover-glow p-5 bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#0A7C7E] dark:hover:border-[#14B8A6] rounded-xl text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                        Inbox &amp; Alerts
                      </span>
                      <Bell className="w-4 h-4 text-[#0A7C7E] dark:text-[#14B8A6]" />
                    </div>
                    <div className="text-2xl font-serif-display font-bold text-[#0A2240] dark:text-white tabular-nums mt-2">
                      <AnimatedCounter value={myUnreadChats + unreadNotifCount} /> Unread
                    </div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
                      {myUnreadChats} Chat · {unreadNotifCount} Notifications
                    </div>
                  </button>
                </StaggerItem>
              </StaggerGrid>

              {/* 3-Panel Organized Stream: Upcoming Calendar, Latest Notices & Announcements */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1E3A5F] pb-3">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-[#0A2240] dark:text-white flex items-center gap-2">
                      <CalendarDays className="w-4 h-4 text-[#0A7C7E] dark:text-[#14B8A6]" />
                      <span>Upcoming Calendar</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('calendar')}
                      className="text-xs font-bold text-[#0A7C7E] dark:text-[#14B8A6] hover:underline cursor-pointer"
                    >
                      View Calendar
                    </button>
                  </div>
                  {upcomingCalendarDates.length === 0 ? (
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] py-6 text-center">
                      No upcoming calendar dates scheduled.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E3A5F]">
                      {upcomingCalendarDates.map((evt) => (
                        <button
                          key={evt.id}
                          type="button"
                          onClick={() => setActiveTab('calendar')}
                          className="w-full py-3 first:pt-1 last:pb-1 text-left hover:opacity-85 transition-opacity cursor-pointer block"
                        >
                          <div className="text-[11px] font-semibold text-[#0A7C7E] dark:text-[#14B8A6] tabular-nums">
                            {evt.startDate} · {evt.category || 'Union'}
                          </div>
                          <div className="text-sm font-bold text-[#0A2240] dark:text-white mt-0.5 truncate">
                            {evt.title}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1E3A5F] pb-3">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-[#0A2240] dark:text-white flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#0A7C7E] dark:text-[#14B8A6]" />
                      <span>Latest Notices</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('notices')}
                      className="text-xs font-bold text-[#0A7C7E] dark:text-[#14B8A6] hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  {publishedNotices.length === 0 ? (
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] py-6 text-center">
                      No notices available at the moment.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E3A5F]">
                      {publishedNotices.slice(0, 4).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => setActiveTab('notices')}
                          className="w-full py-3 first:pt-1 last:pb-1 text-left hover:opacity-85 transition-opacity cursor-pointer block"
                        >
                          <div className="text-[11px] font-semibold text-[#0A7C7E] dark:text-[#14B8A6] tabular-nums">
                            {n.referenceCode} · {n.effectiveDate}
                          </div>
                          <div className="text-sm font-bold text-[#0A2240] dark:text-white mt-0.5 truncate">
                            {n.title}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1E3A5F] pb-3">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-[#0A2240] dark:text-white flex items-center gap-2">
                      <Megaphone className="w-4 h-4 text-[#F58B00]" />
                      <span>Announcements</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('announcements')}
                      className="text-xs font-bold text-[#0A7C7E] dark:text-[#14B8A6] hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  {publishedAnnouncements.length === 0 ? (
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] py-6 text-center">
                      No announcements published yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E3A5F]">
                      {publishedAnnouncements.slice(0, 4).map((ann) => (
                        <button
                          key={ann.id}
                          type="button"
                          onClick={() => setActiveTab('announcements')}
                          className="w-full py-3 first:pt-1 last:pb-1 text-left hover:opacity-85 transition-opacity cursor-pointer block"
                        >
                          <div className="text-[11px] font-semibold text-[#F58B00] tabular-nums">
                            {ann.category} · {formatIndiaDate(ann.createdAt)}
                          </div>
                          <div className="text-sm font-bold text-[#0A2240] dark:text-white mt-0.5 truncate">
                            {ann.title}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 1B. STUDY MATERIALS */}
          {activeTab === 'studyMaterials' && (
            <StudentStudyMaterialsSection resources={state.resources || []} />
          )}

          {/* 2. NOTICES */}
          {activeTab === 'notices' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-[#0A2240] dark:text-white">Notices</h1>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Official circulars and union notifications
                </p>
              </div>
              {publishedNotices.length === 0 ? (
                <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-10 text-center text-sm text-[#64748B]">
                  No notices available at the moment.
                </div>
              ) : (
                <div className="space-y-4">
                  {publishedNotices.map((notice) => (
                    <div
                      key={notice.id}
                      className="hover-lift p-6 bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#0A7C7E]/50 dark:hover:border-[#14B8A6]/60 rounded-xl space-y-2 transition-colors"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-[#0A7C7E] dark:text-[#14B8A6]">
                        <span>{notice.referenceCode}</span>
                        <span>Effective: {notice.effectiveDate}</span>
                      </div>
                      <h2 className="text-base font-bold text-[#0A2240] dark:text-white">
                        {notice.title}
                      </h2>
                      <p className="text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                        {notice.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. ANNOUNCEMENTS */}
          {activeTab === 'announcements' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-[#0A2240] dark:text-white">Announcements</h1>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Official updates from the Al-Nibras Executive Council
                </p>
              </div>
              {publishedAnnouncements.length === 0 ? (
                <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-10 text-center text-sm text-[#64748B]">
                  No notices available at the moment.
                </div>
              ) : (
                <div className="space-y-4">
                  {publishedAnnouncements.map((ann) => (
                    <article
                      key={ann.id}
                      className="hover-lift p-6 bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#0A7C7E]/50 dark:hover:border-[#14B8A6]/60 rounded-xl space-y-2 transition-colors"
                    >
                      <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        <span className="font-bold text-[#0A7C7E] dark:text-[#14B8A6]">
                          {ann.category}
                        </span>
                        <span>·</span>
                        <span>{formatIndiaDate(ann.createdAt)}</span>
                      </div>
                      <h2 className="text-base font-bold text-[#0A2240] dark:text-white">
                        {ann.title}
                      </h2>
                      <p className="text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                        {ann.content}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4. CALENDAR */}
          {activeTab === 'calendar' && (
            <AdvancedCalendarView
              currentUser={currentUser}
              calendarEvents={state.calendarEvents || []}
              customTypes={state.customTypes || []}
              onMutate={onMutate}
              showToast={showToast}
            />
          )}

          {/* 6. PHOTO GALLERY WITH LIGHTBOX VIEWER (Parts 5 & 10) */}
          {activeTab === 'gallery' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-[#0A2240] dark:text-white">
                    Photo Gallery
                  </h1>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Click any photograph to open the full-screen Lightbox viewer with Next and Previous controls.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setGalleryTabFilter('user')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      galleryTabFilter === 'user'
                        ? 'bg-[#0A7C7E] text-white'
                        : 'bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F]'
                    }`}
                  >
                    User Panel Photos
                  </button>
                  <button
                    type="button"
                    onClick={() => setGalleryTabFilter('all')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      galleryTabFilter === 'all'
                        ? 'bg-[#0A7C7E] text-white'
                        : 'bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F]'
                    }`}
                  >
                    All Union Photos ({allPublishedGallery.length})
                  </button>
                </div>
              </div>

              {userPanelGallery.length === 0 ? (
                <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-12 text-center">
                  <ImageIcon className="w-8 h-8 text-[#64748B] mx-auto mb-2 opacity-60" />
                  <p className="text-sm font-bold text-[#0A2240] dark:text-white">
                    No photos uploaded yet.
                  </p>
                </div>
              ) : (
                <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {userPanelGallery.map((item, idx) => (
                    <StaggerItem key={item.id}>
                      <InteractiveCard
                        tilt
                        spotlight
                        shine
                        onClick={() => setLightboxIndex(idx)}
                        className="group bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl overflow-hidden cursor-pointer hover:border-[#0A7C7E] dark:hover:border-[#14B8A6] transition-colors h-full"
                      >
                        <div className="aspect-4/3 bg-[#061325] overflow-hidden relative">
                          <SafeImage
                            src={item.imageUrl}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                          <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-md bg-[#0A2240]/85 text-white text-[10px] font-bold uppercase">
                            {item.category}
                          </span>
                        </div>
                        <div className="p-4 space-y-1">
                          <h2 className="text-sm font-bold text-[#0A2240] dark:text-white">
                            {item.title}
                          </h2>
                          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                            {item.caption}
                          </p>
                        </div>
                      </InteractiveCard>
                    </StaggerItem>
                  ))}
                </StaggerGrid>
              )}

              <PhotoLightboxModal
                items={userPanelGallery}
                currentIndex={lightboxIndex}
                onClose={() => setLightboxIndex(null)}
                onNavigate={(nextIdx) => setLightboxIndex(nextIdx)}
              />
            </div>
          )}

          {/* 6. COMMITTEE MEMBERS */}
          {activeTab === 'committee' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-[#0A2240] dark:text-white">
                    Committee Members
                  </h1>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Core Committee office bearers and Sub Committee wings of Al-Nibras Class Union
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {(['all', 'core', 'sub'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setCommitteeTypeFilter(tab)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        committeeTypeFilter === tab
                          ? 'bg-[#0A7C7E] text-white'
                          : 'bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] text-[#64748B] dark:text-[#94A3B8]'
                      }`}
                    >
                      {tab === 'all' ? 'All Members' : tab === 'core' ? 'Core Committee' : 'Sub Committee'}
                    </button>
                  ))}
                </div>
              </div>

              {(state.committeeMembers || []).filter((m) =>
                committeeTypeFilter === 'all'
                  ? true
                  : (m.committeeType === 'sub' ? 'sub' : 'core') === committeeTypeFilter
              ).length === 0 ? (
                <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-10 text-center text-sm text-[#64748B]">
                  No committee members found for the selected view.
                </div>
              ) : (
                <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {(state.committeeMembers || [])
                    .filter((m) =>
                      committeeTypeFilter === 'all'
                        ? true
                        : (m.committeeType === 'sub' ? 'sub' : 'core') === committeeTypeFilter
                    )
                    .map((member) => {
                      const isSub = member.committeeType === 'sub';
                      return (
                        <StaggerItem key={member.id}>
                          <InteractiveCard
                            spotlight
                            shine
                            className="group bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#0A7C7E]/60 dark:hover:border-[#14B8A6]/60 rounded-xl p-5 flex items-start gap-4 h-full transition-colors"
                          >
                            <div className="flex items-start gap-4">
                              <SafeImage
                                src={member.avatarUrl || '/images/avatar_admin_portrait.jpg'}
                                alt={member.fullName}
                                className="w-14 h-14 rounded-full object-cover border-2 border-[#F58B00] shrink-0 transition-transform duration-300 group-hover:scale-105"
                              />
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                                      isSub
                                        ? 'bg-[#FFF7ED] dark:bg-[#F58B00]/15 text-[#EA580C] dark:text-[#F58B00] border border-[#FED7AA] dark:border-[#F58B00]/30'
                                        : 'bg-[#0A7C7E]/10 dark:bg-[#14B8A6]/15 text-[#0A7C7E] dark:text-[#14B8A6]'
                                    }`}
                                  >
                                    {isSub ? 'Sub Committee' : 'Core Committee'}
                                  </span>
                                </div>
                                <h3 className="text-sm font-bold text-[#0A2240] dark:text-white mt-1">
                                  {member.fullName}
                                </h3>
                                <p className="text-xs font-semibold text-[#0A7C7E] dark:text-[#14B8A6]">
                                  {isSub
                                    ? `${member.wingName || member.department || 'Sub Wing'} · ${
                                        member.subRole || member.position || member.designation
                                      }`
                                    : member.designation || member.position}
                                </p>
                                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                                  {isSub
                                    ? `Wing Lead (${member.subRole || member.position || 'Convener'})`
                                    : member.department}
                                </p>
                              </div>
                            </div>
                          </InteractiveCard>
                        </StaggerItem>
                      );
                    })}
                </StaggerGrid>
              )}
            </div>
          )}

          {/* 9. PROGRAM RESULTS */}
          {activeTab === 'programResults' && (
            <ProgramResultsView
              currentUser={currentUser}
              state={state}
              programResults={state.programResults || []}
              customTypes={state.customTypes || []}
              onMutate={onMutate}
              showToast={showToast}
            />
          )}

          {/* 10. MY RESULTS & POINTS */}
          {activeTab === 'myResults' && (
            <StudentResultsAndPointsView
              currentUser={currentUser}
              state={state}
              mode="myResults"
            />
          )}

          {/* 11. MY CERTIFICATES */}
          {activeTab === 'myCertificates' && (
            <StudentResultsAndPointsView
              currentUser={currentUser}
              state={state}
              mode="myCertificates"
            />
          )}

          {/* 12. OFFICIAL UNION FINANCIAL SUMMARY (Part 8: Complete Read-Only Treasury & Audit History) */}
          {activeTab === 'financialSummary' && (
            <div data-testid="student-union-financial-summary" className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-serif-display font-bold text-[#0A2240] dark:text-white">
                    Union Financial Summary
                  </h1>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Live transparent accounts, treasury breakdown, and complete union financial audit history
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 self-start sm:self-auto">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Live Treasury Ledger
                </span>
              </div>

              <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <StaggerItem>
                  <InteractiveCard spotlight shine className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-5 h-full">
                    <div className="flex items-center justify-between text-xs font-bold uppercase text-[#64748B] dark:text-[#94A3B8] mb-1">
                      <span>Total Union Income</span>
                      <TrendingUp className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      <AnimatedCounter value={totalUnionIncome} formatter={formatINR} />
                    </div>
                  </InteractiveCard>
                </StaggerItem>

                <StaggerItem>
                  <InteractiveCard spotlight shine className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-5 h-full">
                    <div className="flex items-center justify-between text-xs font-bold uppercase text-[#64748B] dark:text-[#94A3B8] mb-1">
                      <span>Total Union Expenses</span>
                      <TrendingDown className="w-4 h-4 text-rose-600" />
                    </div>
                    <div className="text-2xl font-extrabold text-rose-700 dark:text-rose-400 tabular-nums">
                      <AnimatedCounter value={totalUnionExpenses} formatter={formatINR} />
                    </div>
                  </InteractiveCard>
                </StaggerItem>

                <StaggerItem>
                  <InteractiveCard spotlight shine className="bg-gradient-to-br from-[#0A2240] to-[#0A7C7E] text-white border border-[#14B8A6]/40 rounded-xl p-5 h-full">
                    <div className="flex items-center justify-between text-xs font-bold uppercase text-[#F58B00] mb-1">
                      <span>Current Union Balance</span>
                      <Wallet className="w-4 h-4 text-[#F58B00]" />
                    </div>
                    <div className="text-2xl font-extrabold text-white tabular-nums">
                      <AnimatedCounter value={currentUnionBalance} formatter={formatINR} />
                    </div>
                  </InteractiveCard>
                </StaggerItem>

                <StaggerItem>
                  <InteractiveCard spotlight shine className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-5 h-full">
                    <div className="flex items-center justify-between text-xs font-bold uppercase text-[#64748B] dark:text-[#94A3B8] mb-1">
                      <span>Student Contributions</span>
                      <Coins className="w-4 h-4 text-[#0A7C7E] dark:text-[#14B8A6]" />
                    </div>
                    <div className="text-2xl font-extrabold text-[#0A2240] dark:text-white tabular-nums">
                      <AnimatedCounter value={totalStudentContributions} formatter={formatINR} />
                    </div>
                  </InteractiveCard>
                </StaggerItem>

                <StaggerItem>
                  <InteractiveCard spotlight shine className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-5 h-full">
                    <div className="flex items-center justify-between text-xs font-bold uppercase text-[#64748B] dark:text-[#94A3B8] mb-1">
                      <span>Outstanding Dues</span>
                      <AlertCircle className="w-4 h-4 text-[#F58B00]" />
                    </div>
                    <div className="text-2xl font-extrabold text-[#EA580C] dark:text-[#F58B00] tabular-nums">
                      <AnimatedCounter value={totalOutstandingDues} formatter={formatINR} />
                    </div>
                  </InteractiveCard>
                </StaggerItem>
              </StaggerGrid>

              {/* Category Breakdown */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-5 space-y-3">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-[#0A2240] dark:text-white">
                    Income Breakdown by Category
                  </h2>
                  {Object.keys(unionSummary.incomeByCategory || {}).length === 0 ? (
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">No categorized income recorded yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {Object.entries(unionSummary.incomeByCategory || {}).map(([cat, amt]) => {
                        const pct = totalUnionIncome > 0 ? Math.min(100, Math.round((amt / totalUnionIncome) * 100)) : 0;
                        return (
                          <div key={cat} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-semibold text-[#0A2240] dark:text-white">{cat}</span>
                              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                                {formatINR(amt)} ({pct}%)
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100 dark:bg-[#061325] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-5 space-y-3">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-[#0A2240] dark:text-white">
                    Expense Breakdown by Category
                  </h2>
                  {Object.keys(unionSummary.expenseByCategory || {}).length === 0 ? (
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">No categorized expenses recorded yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {Object.entries(unionSummary.expenseByCategory || {}).map(([cat, amt]) => {
                        const pct = totalUnionExpenses > 0 ? Math.min(100, Math.round((amt / totalUnionExpenses) * 100)) : 0;
                        return (
                          <div key={cat} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-semibold text-[#0A2240] dark:text-white">{cat}</span>
                              <span className="font-mono font-bold text-rose-700 dark:text-rose-400 tabular-nums">
                                {formatINR(amt)} ({pct}%)
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100 dark:bg-[#061325] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-rose-500 transition-all duration-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Complete Financial Transaction History */}
              <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-[#1E3A5F] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#0A2240] dark:text-white">
                      Complete Financial Transaction History ({filteredUnionTransactions.length})
                    </h2>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      All published union income &amp; expenditure entries
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={txSearch}
                        onChange={(e) => setTxSearch(e.target.value)}
                        placeholder="Search ledger..."
                        aria-label="Search union financial transactions"
                        className="pl-8 pr-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-xs text-[#0A2240] dark:text-white focus:outline-none focus:border-[#0A7C7E] dark:focus:border-[#14B8A6]"
                      />
                    </div>
                    <div className="inline-flex rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] p-0.5 bg-[#F8FAFC] dark:bg-[#061325]">
                      {(['all', 'INCOME', 'EXPENSE'] as const).map((tp) => (
                        <button
                          key={tp}
                          type="button"
                          onClick={() => setTxTypeFilter(tp)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                            txTypeFilter === tp
                              ? 'bg-[#0A7C7E] text-white'
                              : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0A2240] dark:hover:text-white'
                          }`}
                        >
                          {tp === 'all' ? 'All' : tp}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {filteredUnionTransactions.length === 0 ? (
                  <div className="p-10 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                    No financial transactions match your current filter.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#F8FAFC] dark:bg-[#061325] border-b border-[#E2E8F0] dark:border-[#1E3A5F] text-[#64748B] dark:text-[#94A3B8] uppercase">
                          <th className="py-3 px-4 font-bold">Date</th>
                          <th className="py-3 px-4 font-bold">Transaction Type</th>
                          <th className="py-3 px-4 font-bold">Category</th>
                          <th className="py-3 px-4 font-bold">Description</th>
                          <th className="py-3 px-4 font-bold">Amount</th>
                          <th className="py-3 px-4 font-bold">Recorded By</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E3A5F]">
                        {filteredUnionTransactions.map((tx) => (
                          <tr key={tx.id} className="hover:bg-[#F8FAFC]/80 dark:hover:bg-white/5 transition-colors">
                            <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">{tx.date}</td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  tx.type === 'INCOME'
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                    : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                }`}
                              >
                                {tx.type}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-semibold">{tx.category}</td>
                            <td className="py-3 px-4">
                              <div className="font-semibold text-[#0A2240] dark:text-white">
                                {tx.title}
                              </div>
                              <div className="text-[#64748B] dark:text-[#94A3B8]">
                                {tx.description}
                              </div>
                            </td>
                            <td
                              className={`py-3 px-4 font-mono tabular-nums font-bold whitespace-nowrap ${
                                tx.type === 'INCOME'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-rose-700 dark:text-rose-400'
                              }`}
                            >
                              {tx.type === 'INCOME' ? '+' : '-'}
                              {formatINR(tx.amount)}
                            </td>
                            <td className="py-3 px-4">{tx.recordedBy}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Union Financial Audit History */}
              <div
                data-testid="student-union-audit-history"
                className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl overflow-hidden"
              >
                <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-[#1E3A5F] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-[#0A7C7E] dark:text-[#14B8A6]" />
                    <h2 className="text-base font-bold text-[#0A2240] dark:text-white">
                      Union Financial Audit History ({(state.financialAuditLogs || []).length})
                    </h2>
                  </div>
                </div>
                {(state.financialAuditLogs || []).length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                    No financial audit events recorded yet.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E3A5F] max-h-96 overflow-y-auto">
                    {(state.financialAuditLogs || []).map((log) => (
                      <div
                        key={log.id}
                        className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-[#F8FAFC] dark:hover:bg-white/5 transition-colors"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-bold text-[#0A7C7E] dark:text-[#14B8A6]">
                              [{log.action}]
                            </span>
                            <span className="text-[#0A2240] dark:text-white font-medium">
                              {log.details}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums">
                            {log.actorName} · {formatIndiaDateTime(log.createdAt)}
                          </div>
                        </div>
                        {typeof log.amount === 'number' && log.amount > 0 && (
                          <span className="font-mono font-bold text-[#0A2240] dark:text-[#F58B00] tabular-nums shrink-0">
                            {formatINR(log.amount)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 13. MY FINES & UNION DUES (Part 9: Strictly Private Student Fine & Due Management) */}
          {activeTab === 'fines' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-5">
                  <span className="text-xs font-bold uppercase text-[#64748B] dark:text-[#94A3B8]">
                    Total Assigned (Fines &amp; Dues)
                  </span>
                  <div className="text-2xl font-extrabold text-[#0A2240] dark:text-white tabular-nums mt-1">
                    {formatINR(myTotalAssignedFine)}
                  </div>
                </div>
                <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-5">
                  <span className="text-xs font-bold uppercase text-[#64748B] dark:text-[#94A3B8]">
                    Paid So Far
                  </span>
                  <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
                    {formatINR(myTotalPaidFine)}
                  </div>
                </div>
                <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-5">
                  <span className="text-xs font-bold uppercase text-[#64748B] dark:text-[#94A3B8]">
                    Remaining Balance
                  </span>
                  <div className="text-2xl font-extrabold text-rose-700 dark:text-rose-400 tabular-nums mt-1">
                    {formatINR(myRemainingFine)}
                  </div>
                </div>
              </div>

              <StudentFinesView
                currentUser={currentUser}
                fines={myFines}
                showToast={showToast}
              />

              {hasPersonalDuesOrReceipts && (
                <div className="pt-2 space-y-3">
                  <h2 className="text-lg font-serif-display font-bold text-[#0A2240] dark:text-white">
                    Union Dues, Installments &amp; Official Receipts
                  </h2>
                  <StudentFinancialStatementView student={currentUser} state={state} />
                </div>
              )}
            </div>
          )}

          {/* 14. FEEDBACK */}
          {activeTab === 'feedback' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-6 space-y-4 self-start">
                <h2 className="text-lg font-bold text-[#0A2240] dark:text-white">
                  Submit Feedback
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Share suggestions or academic feedback with the Al-Nibras Union Administration.
                </p>

                <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                  <div>
                    <SelectWithCustom
                      id="student-feedback-category"
                      label="Category"
                      value={fbCategory}
                      onChange={(val) => setFbCategory(val)}
                      options={[
                        { value: 'Academic', label: 'Academic Programs' },
                        { value: 'Programs', label: 'Cultural & Academic Programs' },
                        { value: 'Welfare', label: 'Student Welfare' },
                        { value: 'Portal', label: 'Website & Portal' },
                      ]}
                      savedCustomOptions={(state.customTypes || [])
                        .filter((ct) => ct.module === 'feedback')
                        .map((ct) => ct.name)}
                      onCustomValueCommit={(name) => {
                        void onMutate({ action: 'ADD_CUSTOM_TYPE', module: 'feedback', name });
                      }}
                      customPlaceholder="Type custom feedback category..."
                      selectClassName="focus-glow w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-sm text-[#0A2240] dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Rating (1 to 5)</label>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setFbRating(num)}
                          className={`press-scale hover-scale p-2 rounded-lg border cursor-pointer transition-colors ${
                            fbRating >= num
                              ? 'bg-[#F58B00]/15 border-[#F58B00] text-[#F58B00]'
                              : 'border-[#E2E8F0] dark:border-[#1E3A5F] text-[#64748B]'
                          }`}
                        >
                          <Star className="w-4 h-4 fill-current" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Subject *</label>
                    <input
                      type="text"
                      value={fbSubject}
                      onChange={(e) => setFbSubject(e.target.value)}
                      placeholder="Brief summary"
                      className="focus-glow w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-sm text-[#0A2240] dark:text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Feedback Details *</label>
                    <textarea
                      rows={4}
                      value={fbMessage}
                      onChange={(e) => setFbMessage(e.target.value)}
                      placeholder="Write your feedback or suggestion..."
                      className="focus-glow w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-sm text-[#0A2240] dark:text-white"
                      required
                    />
                  </div>

                  <RippleButton
                    type="submit"
                    loading={submittingFb}
                    disabled={submittingFb}
                    className="w-full py-2.5 rounded-lg bg-[#0A7C7E] hover:bg-[#0A2240] text-white text-xs font-bold uppercase tracking-wider cursor-pointer inline-flex items-center justify-center gap-2"
                  >
                    {!submittingFb && <Send className="w-3.5 h-3.5 text-[#F58B00]" />}
                    <span>{submittingFb ? 'Submitting...' : 'Submit Feedback'}</span>
                  </RippleButton>
                </form>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <h2 className="text-lg font-bold text-[#0A2240] dark:text-white">
                  My Submitted Feedback ({myFeedbackList.length})
                </h2>
                {myFeedbackList.length === 0 ? (
                  <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-10 text-center text-xs text-[#64748B]">
                    You have not submitted any feedback yet.
                  </div>
                ) : (
                  myFeedbackList.map((fb) => (
                    <div
                      key={fb.id}
                      className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-5 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#0A7C7E] dark:text-[#14B8A6]">
                          {fb.category} · {fb.rating}/5 Stars
                        </span>
                        <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          {fb.status}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-[#0A2240] dark:text-white">
                        {fb.subject}
                      </h3>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{fb.message}</p>
                      {fb.adminResponse && (
                        <div className="mt-2 p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#061325] border border-[#0A7C7E]/30 dark:border-[#14B8A6]/30 text-xs">
                          <span className="font-bold text-[#0A7C7E] dark:text-[#14B8A6]">
                            Admin Response:{' '}
                          </span>
                          <span>{fb.adminResponse}</span>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 15. NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="space-y-6 max-w-3xl">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-[#0A2240] dark:text-white">
                    Notifications
                  </h1>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Official Union alerts, result updates, and fine notices
                  </p>
                </div>
                {unreadNotifCount > 0 && (
                  <RippleButton
                    type="button"
                    onClick={() => void onMutate({ action: 'MARK_ALL_NOTIFICATIONS_READ' })}
                    className="px-3.5 py-2 bg-[#0A7C7E] hover:bg-[#0A2240] text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5 text-[#F58B00]" />
                    <span>Mark All Read</span>
                  </RippleButton>
                )}
              </div>

              {state.notifications.length === 0 ? (
                <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-10 text-center text-xs text-[#64748B]">
                  No notifications available.
                </div>
              ) : (
                <div className="space-y-3">
                  {state.notifications.map((n) => {
                    const isUnread = isNotificationUnreadForUser(n, currentUser.uid);
                    return (
                      <div
                        key={n.id}
                        className={`hover-lift p-5 rounded-xl border flex items-start justify-between gap-4 transition-colors ${
                          isUnread
                            ? 'bg-white dark:bg-[#0D1F38] border-[#0A7C7E] dark:border-[#14B8A6]'
                            : 'bg-white/75 dark:bg-[#0D1F38]/75 border-[#E2E8F0] dark:border-[#1E3A5F]'
                        }`}
                      >
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[#0A2240] dark:text-white break-words">
                              {n.title}
                            </span>
                            {isUnread && (
                              <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-[#FFF7ED] border border-[#FED7AA] text-[#EA580C] dark:bg-[#F58B00]/15 dark:border-[#F58B00]/40 dark:text-[#F58B00] rounded-full shrink-0">
                                New
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#64748B] dark:text-[#CBD5E1] break-words whitespace-pre-wrap leading-relaxed">
                            {n.message}
                          </p>
                          <p className="text-[11px] font-mono text-slate-400 dark:text-[#94A3B8]">
                            {formatIndiaDateTime(n.createdAt)}
                          </p>
                        </div>
                        {isUnread && (
                          <button
                            type="button"
                            onClick={() =>
                              void onMutate({
                                action: 'MARK_NOTIFICATION_READ',
                                notificationId: n.id,
                              })
                            }
                            className="text-xs font-bold text-[#0A7C7E] dark:text-[#14B8A6] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 16. MESSAGES */}
          {activeTab === 'messages' && (
            <ChatWindow
              currentUser={currentUser}
              users={state.users}
              chatMessages={state.chatMessages || []}
              onSendMessage={(payload) =>
                onMutate({
                  action: 'SEND_CHAT_MESSAGE',
                  ...payload,
                })
              }
              onDeleteMessage={(id) =>
                onMutate({
                  action: 'DELETE_CHAT_MESSAGE',
                  id,
                })
              }
              onMarkRead={(peerId) => {
                void onMutate({
                  action: 'MARK_CHAT_READ',
                  peerId,
                });
              }}
              onRealtimeSync={onRealtimeSync}
              showToast={showToast}
            />
          )}

          {/* 17. MY PROFILE (Part 7: House Name & Street Removed) */}
          {activeTab === 'profile' && (
            <div className="space-y-6 max-w-3xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-[#0A2240] dark:text-white">
                    My Profile
                  </h1>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Official Student Union Identity & Residential Record
                  </p>
                </div>
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0A2240] text-white text-xs font-semibold">
                  <ShieldCheck className="w-4 h-4 text-[#F58B00] shrink-0" />
                  <span>Verified Union Member</span>
                </div>
              </div>

              <div className="p-6 lg:p-8 bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl space-y-6 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-6 border-b border-[#E2E8F0] dark:border-[#1E3A5F]">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                    <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-[#F58B00] shrink-0 group">
                      <SafeImage
                        src={selectedAvatarUrl || currentUser.avatarUrl}
                        alt={currentUser.fullName}
                        className="w-full h-full object-cover"
                      />
                      <label
                        title="Upload custom avatar photo"
                        className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white cursor-pointer"
                      >
                        <Camera className="w-5 h-5 text-[#F58B00]" />
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingAvatar || savingAvatar}
                          onChange={handleAvatarFileUpload}
                          className="hidden"
                          data-testid="student-avatar-file-input"
                        />
                      </label>
                    </div>
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 uppercase">
                        Active Student Member
                      </div>
                      <h2 className="text-xl font-bold text-[#0A2240] dark:text-white">
                        {currentUser.fullName}
                      </h2>
                      <p className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                        @{currentUser.username} · ID: {currentUser.studentId} · Roll #{currentUser.rollNumber}
                      </p>
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A7C7E] hover:bg-[#0A2240] text-white text-xs font-bold uppercase tracking-wider cursor-pointer shrink-0 self-start sm:self-center">
                    <Upload className="w-3.5 h-3.5 text-[#F58B00]" />
                    <span>{uploadingAvatar ? 'Uploading...' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingAvatar || savingAvatar}
                      onChange={handleAvatarFileUpload}
                      className="hidden"
                      data-testid="student-avatar-upload-btn-input"
                    />
                  </label>
                </div>

                {/* Personal & Academic Details */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#0A7C7E] dark:text-[#14B8A6] mb-3">
                    Personal & Academic Details
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="p-3.5 bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl">
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Full Name</p>
                      <p className="text-xs font-bold text-[#0A2240] dark:text-white mt-0.5">
                        {currentUser.fullName}
                      </p>
                    </div>
                    <div className="p-3.5 bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl">
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Student ID</p>
                      <p className="text-xs font-mono font-bold text-[#0A2240] dark:text-white mt-0.5">
                        {currentUser.studentId}
                      </p>
                    </div>
                    <div className="p-3.5 bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl">
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Roll Number</p>
                      <p className="text-xs font-mono font-bold text-[#0A2240] dark:text-white mt-0.5">
                        #{currentUser.rollNumber}
                      </p>
                    </div>
                    <div className="p-3.5 bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl">
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Class / Batch</p>
                      <p className="text-xs font-bold text-[#0A2240] dark:text-white mt-0.5">
                        {currentUser.classInfo || '11th Batch of DHBC'}
                      </p>
                    </div>
                    <div className="p-3.5 bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl">
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1">
                        <Phone className="w-3 h-3 text-[#0A7C7E] dark:text-[#14B8A6]" /> Phone Number
                      </p>
                      <p className="text-xs font-mono font-bold text-[#0A2240] dark:text-white mt-0.5">
                        {currentUser.contactPhone || 'Not provided'}
                      </p>
                    </div>
                    <div className="p-3.5 bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl">
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1">
                        <Mail className="w-3 h-3 text-[#0A7C7E] dark:text-[#14B8A6]" /> Email Address
                      </p>
                      <p className="text-xs font-mono font-bold text-[#0A2240] dark:text-white mt-0.5">
                        {currentUser.contactEmail || 'Not provided'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Residential Address Section (Part 7: Only the 7 required address fields) */}
                <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#1E3A5F]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#0A7C7E] dark:text-[#14B8A6] mb-3 flex items-center gap-1.5">
                    <Home className="w-3.5 h-3.5" /> Residential Address
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="p-3.5 bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl">
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        Village / Area / Town
                      </p>
                      <p className="text-xs font-bold text-[#0A2240] dark:text-white mt-0.5">
                        {addr.villageArea || '—'}
                      </p>
                    </div>
                    <div className="p-3.5 bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl">
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Post Office</p>
                      <p className="text-xs font-bold text-[#0A2240] dark:text-white mt-0.5">
                        {addr.postOffice || '—'}
                      </p>
                    </div>
                    <div className="p-3.5 bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl">
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        Police Station / Taluk
                      </p>
                      <p className="text-xs font-bold text-[#0A2240] dark:text-white mt-0.5">
                        {addr.policeStation || '—'}
                      </p>
                    </div>
                    <div className="p-3.5 bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl">
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">District</p>
                      <p className="text-xs font-bold text-[#0A2240] dark:text-white mt-0.5">
                        {addr.district || '—'}
                      </p>
                    </div>
                    <div className="p-3.5 bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl">
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">State</p>
                      <p className="text-xs font-bold text-[#0A2240] dark:text-white mt-0.5">
                        {addr.state || '—'}
                      </p>
                    </div>
                    <div className="p-3.5 bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl">
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">PIN Code</p>
                      <p className="text-xs font-mono font-bold text-[#0A2240] dark:text-white mt-0.5">
                        {addr.pinCode || '—'}
                      </p>
                    </div>
                    <div className="p-3.5 bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl">
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Country</p>
                      <p className="text-xs font-bold text-[#0A2240] dark:text-white mt-0.5">
                        {addr.country || 'India'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 18. CHANGE USERNAME */}
          {activeTab === 'changeUsername' && (
            <div className="max-w-md space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-[#0A2240] dark:text-white">
                  Change Username
                </h1>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Update your unique Al-Nibras portal sign-in username
                </p>
              </div>

              <form
                onSubmit={handleUsernameSave}
                className="p-6 bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl space-y-4"
              >
                <div>
                  <label className="block text-xs font-semibold mb-1">Current Username</label>
                  <input
                    type="text"
                    disabled
                    value={currentUser.username}
                    className="w-full px-3.5 py-2 text-sm bg-slate-100 dark:bg-white/5 border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#64748B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">New Username *</label>
                  <input
                    type="text"
                    value={newUsernameInput}
                    onChange={(e) => setNewUsernameInput(e.target.value)}
                    placeholder="Enter new username"
                    className="focus-glow w-full px-3.5 py-2 text-sm bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-white"
                    required
                  />
                </div>
                <RippleButton
                  type="submit"
                  loading={savingUsername}
                  disabled={savingUsername}
                  className="px-5 py-2.5 bg-[#0A7C7E] hover:bg-[#0A2240] text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  {savingUsername ? 'Updating...' : 'Save New Username'}
                </RippleButton>
              </form>
            </div>
          )}

          {/* 19. CHANGE PASSWORD */}
          {activeTab === 'changePassword' && (
            <div className="max-w-md space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-[#0A2240] dark:text-white">
                  Change Password
                </h1>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Update your account password securely
                </p>
              </div>

              <form
                onSubmit={handlePasswordSave}
                className="p-6 bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl space-y-4"
              >
                <div>
                  <label
                    htmlFor="stu-curr-pass"
                    className="block text-xs font-semibold mb-1"
                  >
                    Current Password
                  </label>
                  <input
                    id="stu-curr-pass"
                    type="password"
                    value={currentPasswordInput}
                    onChange={(e) => setCurrentPasswordInput(e.target.value)}
                    className="focus-glow w-full px-3.5 py-2 text-sm bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="stu-new-pass"
                    className="block text-xs font-semibold mb-1"
                  >
                    New Password
                  </label>
                  <input
                    id="stu-new-pass"
                    type="password"
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    className="focus-glow w-full px-3.5 py-2 text-sm bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="stu-conf-pass"
                    className="block text-xs font-semibold mb-1"
                  >
                    Confirm New Password
                  </label>
                  <input
                    id="stu-conf-pass"
                    type="password"
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    className="focus-glow w-full px-3.5 py-2 text-sm bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-white"
                    required
                  />
                </div>
                <RippleButton
                  type="submit"
                  className="px-5 py-2.5 bg-[#0A7C7E] hover:bg-[#0A2240] text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  Update Password
                </RippleButton>
              </form>
            </div>
          )}
          </TabTransitionView>
        </main>
      </div>

      {/* Safe Non-PII Member Directory Preview Modal (from Top Search Bar) */}
      <AnimatePresence>
        {searchedMemberPreview && (
          <motion.div
            key="member-preview-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setSearchedMemberPreview(null)}
            className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="searched-member-title"
          >
            <motion.div
              key="member-preview-card"
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.2, ease: ALNIBRAS_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="bg-gradient-to-r from-[#0A2240] via-[#0F2D52] to-[#0A7C7E] px-6 py-4 text-white flex items-center justify-between border-b border-[#14B8A6]/30">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-[#F58B00] bg-white/10 shrink-0">
                    <SafeImage
                      src={searchedMemberPreview.avatarUrl || '/images/avatar_admin_portrait.jpg'}
                      alt={searchedMemberPreview.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <h3 id="searched-member-title" className="text-base font-bold text-white">
                      {searchedMemberPreview.title}
                    </h3>
                    <p className="text-xs text-[#F58B00] font-semibold">
                      {searchedMemberPreview.category}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSearchedMemberPreview(null)}
                  aria-label="Close directory card"
                  className="p-1.5 text-white/80 hover:text-white rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-3 text-xs">
                <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] space-y-1.5">
                  <p className="text-[#64748B] dark:text-[#94A3B8] font-semibold uppercase tracking-wider text-[10px]">
                    Department / Batch
                  </p>
                  <p className="text-sm font-bold text-[#0A2240] dark:text-white">
                    {searchedMemberPreview.department || '11th Batch of DHBC'}
                  </p>
                </div>
                {searchedMemberPreview.designation && (
                  <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] space-y-1.5">
                    <p className="text-[#64748B] dark:text-[#94A3B8] font-semibold uppercase tracking-wider text-[10px]">
                      Designation / Position
                    </p>
                    <p className="text-sm font-semibold text-[#0A7C7E] dark:text-[#14B8A6]">
                      {searchedMemberPreview.designation}
                    </p>
                  </div>
                )}
                {searchedMemberPreview.classInfo && (
                  <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] space-y-1.5">
                    <p className="text-[#64748B] dark:text-[#94A3B8] font-semibold uppercase tracking-wider text-[10px]">
                      Class / Session
                    </p>
                    <p className="text-xs font-medium text-[#0A2240] dark:text-[#F8FAFC]">
                      {searchedMemberPreview.classInfo}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
