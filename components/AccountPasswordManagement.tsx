'use client';

import React, { useMemo, useState } from 'react';
import {
  KeyRound,
  ShieldCheck,
  Search,
  CheckCircle,
  Clock,
  Lock,
  User,
  AlertCircle,
  RotateCcw,
  History,
} from 'lucide-react';
import type { PasswordResetLog, UserProfile } from '@/lib/types';
import { formatIndiaDateTime } from '@/lib/portal-logic';
import SelectWithCustom from './SelectWithCustom';

export interface AccountPasswordManagementProps {
  users: UserProfile[];
  passwordResetLogs: PasswordResetLog[];
  onInitiateReset: (payload: {
    targetUid: string;
    newPassword?: string;
    notes?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  showToast: (message: string, type: 'success' | 'error') => void;
  onViewActivityHistory?: (user: UserProfile) => void;
}

export function AccountPasswordManagement({
  users = [],
  passwordResetLogs = [],
  onInitiateReset,
  showToast,
  onViewActivityHistory,
}: AccountPasswordManagementProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'student'>('all');

  const [selectedUserForReset, setSelectedUserForReset] = useState<UserProfile | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetNotes, setResetNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const managedUsers = useMemo(() => {
    return users.filter((u) => u.role !== 'admin');
  }, [users]);

  const filteredUsers = useMemo(() => {
    return managedUsers.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          u.fullName.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q) ||
          u.studentId.toLowerCase().includes(q) ||
          u.department.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [managedUsers, roleFilter, searchQuery]);

  const handleOpenResetModal = (user: UserProfile) => {
    setSelectedUserForReset(user);
    setNewPassword('');
    setConfirmPassword('');
    setResetNotes(`Administrative credential reset authorized by Super Admin for ${user.fullName}.`);
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForReset) return;

    if (newPassword.length < 6) {
      showToast('New password must contain at least 6 characters.', 'error');
      return;
    }

    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await onInitiateReset({
        targetUid: selectedUserForReset.uid,
        newPassword,
        notes: resetNotes,
      });

      if (res.ok) {
        showToast(
          `Security password reset successfully applied for @${selectedUserForReset.username}.`,
          'success'
        );
        setSelectedUserForReset(null);
        setNewPassword('');
        setConfirmPassword('');
      } else {
        showToast(res.error || 'Failed to apply password reset.', 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-serif-display font-bold text-[#0A2240] dark:text-white">
          Account Security &amp; Password Management
        </h1>
        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
          Dedicated administrative console for student scholar password resets and security audit verification
        </p>
      </div>

      {/* Security Best Practices Banner */}
      <div className="bg-[#F8FAFC] dark:bg-[#0D1F38] p-4 rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-[#0A7C7E]/10 text-[#0A7C7E] dark:text-[#14B8A6] flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="space-y-0.5 text-xs">
          <h4 className="font-semibold text-[#0A2240] dark:text-white">
            Zero-Plaintext Security Enforcement
          </h4>
          <p className="text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
            Passwords are never displayed in plaintext or returned in network payloads. Resetting an account immediately invalidates prior credentials, writes an immutable audit record, and updates the cryptographic hash.
          </p>
        </div>
      </div>

      {/* Account Directory for Password Reset */}
      <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl overflow-hidden shadow-xs space-y-4 p-5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative grow max-w-md">
            <Search className="w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search scholar by name, username, or ID..."
              className="w-full pl-9 pr-3.5 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0A7C7E] dark:focus:border-[#14B8A6]"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">Role:</span>
            <SelectWithCustom
              aria-label="Filter accounts by role"
              value={roleFilter}
              onChange={(val) => setRoleFilter(val as 'all' | 'student')}
              options={[
                { value: 'all', label: 'All Managed Accounts' },
                { value: 'student', label: 'Student Scholars Only' },
              ]}
              customPlaceholder="Type role..."
              selectClassName="px-3 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0A7C7E]"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] dark:bg-[#061325] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] border-b border-[#E2E8F0] dark:border-[#1E3A5F]">
                <th className="py-3 px-4">Account Holder</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Username</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Security Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E3A5F]">
              {filteredUsers.map((user) => (
                <tr key={user.uid} className="hover:bg-[#F8FAFC] dark:hover:bg-[#1E3A5F]/30 transition-colors">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-[#0A2240] dark:text-white">{user.fullName}</p>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono-tabular">
                      ID: {user.studentId} · {user.department}
                    </p>
                  </td>

                  <td className="py-3 px-4 capitalize font-medium">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                        user.role === 'teacher'
                          ? 'bg-[#0A2240]/10 dark:bg-[#14B8A6]/15 text-[#0A2240] dark:text-[#14B8A6]'
                          : 'bg-[#0A7C7E]/10 dark:bg-[#14B8A6]/15 text-[#0A7C7E] dark:text-[#14B8A6]'
                      }`}
                    >
                      {user.role}
                    </span>
                  </td>

                  <td className="py-3 px-4 font-mono-tabular text-[#334155] dark:text-[#CBD5E1]">
                    @{user.username}
                  </td>

                  <td className="py-3 px-4">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                        user.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {user.status}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-right space-x-2">
                    {onViewActivityHistory && (
                      <button
                        type="button"
                        onClick={() => onViewActivityHistory(user)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[#334155] dark:text-[#CBD5E1] bg-white dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:bg-[#F8FAFC] dark:hover:bg-[#1E3A5F]/40 rounded text-xs cursor-pointer transition-colors"
                        title="View Account-Specific Activity History"
                      >
                        <History className="w-3.5 h-3.5 text-[#0A7C7E] dark:text-[#14B8A6]" />
                        Activity
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleOpenResetModal(user)}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-[#0A2240] hover:bg-[#0F2D52] text-white rounded text-xs font-semibold cursor-pointer shadow-xs transition-colors"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#F58B00]" />
                      Reset Password
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Password Reset Audit Logs */}
      <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325]">
          <h3 className="font-semibold text-xs text-[#0A2240] dark:text-white uppercase tracking-wider">
            Administrative Password Reset Audit Trail
          </h3>
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
            Chronological verification of administrative password resets initiated across the portal
          </p>
        </div>

        <div className="overflow-x-auto text-xs">
          {passwordResetLogs.length === 0 ? (
            <div className="p-8 text-center text-[#64748B] dark:text-[#94A3B8]">
              No administrative password resets recorded yet.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] dark:bg-[#061325] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] border-b border-[#E2E8F0] dark:border-[#1E3A5F]">
                  <th className="py-2.5 px-4">Target User</th>
                  <th className="py-2.5 px-4">Initiated By</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Administrative Notes</th>
                  <th className="py-2.5 px-4 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E3A5F]">
                {passwordResetLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#1E3A5F]/30 font-mono-tabular transition-colors">
                    <td className="py-2.5 px-4 font-semibold text-[#0A2240] dark:text-white">
                      {log.targetName} (@{log.targetUsername})
                    </td>
                    <td className="py-2.5 px-4 text-[#334155] dark:text-[#CBD5E1]">{log.initiatedByName}</td>
                    <td className="py-2.5 px-4">
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold text-[10px] uppercase">
                        <CheckCircle className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        {log.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-[#334155] dark:text-[#CBD5E1] font-sans max-w-xs truncate">
                      {log.notes || 'Secretariat verification completed'}
                    </td>
                    <td className="py-2.5 px-4 text-right text-[#64748B] dark:text-[#94A3B8]">
                      {formatIndiaDateTime(log.initiatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Reset Password Modal */}
      {selectedUserForReset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#061325]/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#0D1F38] rounded-xl border border-[#E2E8F0] dark:border-[#1E3A5F] shadow-xl max-w-md w-full overflow-hidden">
            <div className="bg-[#0A2240] px-6 py-4 text-white flex items-center justify-between border-b border-[#14B8A6]/30">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#F58B00]" />
                <h3 className="font-serif-display font-bold text-base text-white">
                  Reset Password for @{selectedUserForReset.username}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close password reset dialog"
                onClick={() => setSelectedUserForReset(null)}
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleResetSubmit} className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-[#FFF7ED] dark:bg-[#061325] border border-[#FED7AA] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-[#F8FAFC] space-y-1">
                <p className="font-semibold">{selectedUserForReset.fullName}</p>
                <p className="text-[11px] font-mono-tabular text-[#EA580C] dark:text-[#F58B00]">
                  Role: {selectedUserForReset.role.toUpperCase()} · ID: {selectedUserForReset.studentId}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] mb-1">
                  New Secure Password
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter at least 6 characters..."
                  className="w-full px-3.5 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-white focus:outline-none focus:border-[#0A7C7E]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password to confirm..."
                  className="w-full px-3.5 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-white focus:outline-none focus:border-[#0A7C7E]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] mb-1">
                  Audit Notes / Reason
                </label>
                <textarea
                  rows={2}
                  value={resetNotes}
                  onChange={(e) => setResetNotes(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0A2240] dark:text-white focus:outline-none focus:border-[#0A7C7E]"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E2E8F0] dark:border-[#1E3A5F]">
                <button
                  type="button"
                  onClick={() => setSelectedUserForReset(null)}
                  className="px-4 py-2 border border-[#E2E8F0] dark:border-[#1E3A5F] text-[#334155] dark:text-[#CBD5E1] rounded-lg hover:bg-slate-50 dark:hover:bg-[#1E3A5F]/40 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#0A7C7E] hover:bg-[#086365] text-white font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Updating...' : 'Set New Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
