'use client';

import React, { useMemo } from 'react';
import {
  History,
  X,
  User,
  Shield,
  Clock,
  Calendar,
  CheckCircle,
  KeyRound,
  FileEdit,
  LogIn,
  AlertTriangle,
} from 'lucide-react';
import type { ActivityActionType, ActivityLog, UserProfile } from '@/lib/types';
import {
  formatIndiaDate,
  formatIndiaDateTime,
  getAccountActivityLogs,
} from '@/lib/portal-logic';

export interface AccountActivityHistoryModalProps {
  user: UserProfile | null;
  activityLogs: ActivityLog[];
  onClose: () => void;
}

export function AccountActivityHistoryModal({
  user,
  activityLogs = [],
  onClose,
}: AccountActivityHistoryModalProps) {
  const targetUid = user?.uid;
  const logs = useMemo(() => {
    if (!targetUid) return [];
    return getAccountActivityLogs(activityLogs, targetUid);
  }, [activityLogs, targetUid]);

  if (!user) return null;

  const actionIcon = (type: ActivityActionType) => {
    switch (type) {
      case 'LOGIN':
        return <LogIn className="w-3.5 h-3.5 text-[#0A7C7E] dark:text-[#14B8A6]" />;
      case 'PASSWORD_CHANGE':
      case 'PASSWORD_RESET_INITIATED':
        return <KeyRound className="w-3.5 h-3.5 text-[#F58B00]" />;
      case 'ACCOUNT_CREATION':
      case 'TEACHER_CREATION':
        return <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />;
      case 'PROFILE_UPDATE':
      case 'USERNAME_CHANGE':
        return <FileEdit className="w-3.5 h-3.5 text-[#0A7C7E] dark:text-[#14B8A6]" />;
      case 'ACCOUNT_DELETED':
        return <AlertTriangle className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />;
      default:
        return <Shield className="w-3.5 h-3.5 text-[#0A2240] dark:text-[#14B8A6]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061325]/75 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-2xl bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl shadow-xl overflow-hidden my-8">
        {/* Header */}
        <div className="bg-[#0A2240] px-6 py-4 text-white flex items-center justify-between border-b border-[#14B8A6]/30">
          <div className="flex items-center gap-2.5">
            <History className="w-5 h-5 text-[#F58B00]" />
            <div>
              <h3 className="font-serif-display font-bold text-base text-white">
                Account Activity History &amp; Audit Trail
              </h3>
              <p className="text-[11px] text-slate-300">
                {user.fullName} (@{user.username}) · {user.role.toUpperCase()}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="p-1 text-slate-300 hover:text-white rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Card */}
        <div className="p-5 border-b border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono-tabular tabular-nums">
          <div>
            <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] block uppercase">Identifier</span>
            <span className="font-semibold text-[#0A2240] dark:text-white">{user.studentId}</span>
          </div>
          <div>
            <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] block uppercase">Status</span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400 uppercase">{user.status}</span>
          </div>
          <div>
            <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] block uppercase">Member Since</span>
            <span className="font-semibold text-[#334155] dark:text-[#CBD5E1]">
              {formatIndiaDate(user.createdAt)}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] block uppercase">Total Logs</span>
            <span className="font-semibold text-[#0A2240] dark:text-white">{logs.length} entries</span>
          </div>
        </div>

        {/* Timeline Stream */}
        <div className="p-6 max-h-96 overflow-y-auto space-y-4 text-xs">
          {logs.length === 0 ? (
            <div className="py-12 text-center text-[#64748B] dark:text-[#94A3B8]">
              No historical activity records found for this account.
            </div>
          ) : (
            <div className="relative pl-6 space-y-5 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#E2E8F0] dark:before:bg-[#1E3A5F]">
              {logs.map((log) => {
                const dateObj = new Date(log.createdAt);
                return (
                  <div key={log.id} className="relative group">
                    <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-white dark:bg-[#0D1F38] border-2 border-[#0A7C7E] dark:border-[#14B8A6] flex items-center justify-center shadow-xs">
                      {actionIcon(log.actionType)}
                    </div>

                    <div className="bg-white dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg p-3 space-y-1 shadow-2xs hover:border-[#0A7C7E] transition-colors">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tabular text-[11px] font-semibold text-[#0A7C7E] dark:text-[#14B8A6]">
                          {log.actionType}
                        </span>
                        <span className="text-[11px] font-mono-tabular text-[#64748B] dark:text-[#94A3B8]">
                          {formatIndiaDateTime(dateObj)}
                        </span>
                      </div>

                      <p className="text-[#334155] dark:text-[#CBD5E1]">{log.details}</p>

                      <div className="flex items-center justify-between text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono-tabular pt-1 border-t border-[#E2E8F0] dark:border-[#1E3A5F]">
                        <span>Performed By: {log.actorName}</span>
                        <span>Record ID: {log.targetId}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-6 py-3 bg-[#F8FAFC] dark:bg-[#061325] border-t border-[#E2E8F0] dark:border-[#1E3A5F] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-[#0A2240] hover:bg-[#0F2D52] text-white rounded-lg text-xs font-semibold cursor-pointer transition-colors"
          >
            Close Activity Log
          </button>
        </div>
      </div>
    </div>
  );
}
