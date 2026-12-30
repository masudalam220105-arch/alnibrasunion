'use client';

import React, { useEffect, useState } from 'react';
import { Calendar } from 'lucide-react';
import { motion } from 'motion/react';
import { formatLiveDateTime } from '@/lib/portal-logic';
import { ALNIBRAS_EASE } from './MotionPrimitives';

interface LiveDateTimeClockProps {
  variant?: 'public' | 'header' | 'banner';
  className?: string;
  rightSlot?: React.ReactNode;
  portalLabel?: string;
}

export function LiveDateTimeClock({
  variant = 'header',
  className = '',
  rightSlot,
  portalLabel,
}: LiveDateTimeClockProps) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const initTimer = setTimeout(() => {
      setNow(new Date());
    }, 0);
    const timer = setInterval(() => {
      setNow(new Date());
    }, 60_000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(timer);
    };
  }, []);

  const parts = now ? formatLiveDateTime(now, 'en-IN', 'Asia/Kolkata') : null;

  if (variant === 'public') {
    return (
      <motion.div
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: ALNIBRAS_EASE }}
        data-testid="live-datetime-public"
        className={`bg-[#0A2240] dark:bg-[#040D1B] text-white border-b border-white/10 ${className}`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
          <div className="flex items-center gap-2 text-[#F8FAFC] font-medium">
            <Calendar className="w-3.5 h-3.5 text-[#F58B00] shrink-0" />
            <span className="font-bold text-white" data-testid="live-day">
              {parts ? parts.day : '---'}
            </span>
            <span aria-hidden="true" className="text-white/50">
              ·
            </span>
            <span className="font-medium text-[#E2E8F0]" data-testid="live-date">
              {parts ? parts.date : '---'}
            </span>
            {portalLabel && (
              <>
                <span aria-hidden="true" className="hidden md:inline text-white/40">
                  |
                </span>
                <span className="hidden md:inline text-[#14B8A6] font-semibold">
                  {portalLabel}
                </span>
              </>
            )}
          </div>
          {rightSlot && <div className="flex items-center gap-2.5">{rightSlot}</div>}
        </div>
      </motion.div>
    );
  }

  if (variant === 'banner') {
    return (
      <div
        data-testid="live-datetime-banner"
        className={`inline-flex flex-wrap items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 border border-white/25 text-xs text-white backdrop-blur-xs ${className}`}
      >
        <Calendar className="w-3.5 h-3.5 text-[#F58B00] shrink-0" />
        <span className="font-bold text-white" data-testid="live-day">
          {parts ? parts.day : '---'}
        </span>
        <span className="text-white/60">·</span>
        <span className="font-medium text-[#E2E8F0]" data-testid="live-date">
          {parts ? parts.date : '---'}
        </span>
      </div>
    );
  }

  return (
    <div
      data-testid="live-datetime-header"
      className={`hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] text-[11px] text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap shrink-0 ${className}`}
    >
      <Calendar className="w-3.5 h-3.5 text-[#0A7C7E] dark:text-[#14B8A6] shrink-0" />
      <span className="font-bold text-[#0A2240] dark:text-[#14B8A6]" data-testid="live-day">
        {parts ? parts.day : '---'}
      </span>
      <span className="text-[#64748B] dark:text-[#CBD5E1]">·</span>
      <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]" data-testid="live-date">
        {parts ? parts.date : '---'}
      </span>
    </div>
  );
}

export default LiveDateTimeClock;
