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
        className={`bg-[#581C2D] dark:bg-[#12070B] text-white border-b border-white/10 ${className}`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
          <div className="flex items-center gap-2 text-[#FFF7ED] font-medium">
            <Calendar className="w-3.5 h-3.5 text-[#D4A72C] shrink-0" />
            <span className="font-bold text-white" data-testid="live-day">
              {parts ? parts.day : '---'}
            </span>
            <span aria-hidden="true" className="text-white/50">
              ·
            </span>
            <span className="font-medium text-[#FFF7ED]/95" data-testid="live-date">
              {parts ? parts.date : '---'}
            </span>
            {portalLabel && (
              <>
                <span aria-hidden="true" className="hidden md:inline text-white/40">
                  |
                </span>
                <span className="hidden md:inline text-[#FFF7ED]/85 font-medium">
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
        <Calendar className="w-3.5 h-3.5 text-[#D4A72C] shrink-0" />
        <span className="font-bold text-white" data-testid="live-day">
          {parts ? parts.day : '---'}
        </span>
        <span className="text-white/60">·</span>
        <span className="font-medium text-[#FFF7ED]" data-testid="live-date">
          {parts ? parts.date : '---'}
        </span>
      </div>
    );
  }

  return (
    <div
      data-testid="live-datetime-header"
      className={`hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFF7ED] dark:bg-[#1E293B] border border-[#EAD8C8] dark:border-[#4A1D2D] text-[11px] text-[#1E293B] dark:text-[#FFF7ED] whitespace-nowrap shrink-0 ${className}`}
    >
      <Calendar className="w-3.5 h-3.5 text-[#9F1239] dark:text-[#D4A72C] shrink-0" />
      <span className="font-bold text-[#581C2D] dark:text-[#D4A72C]" data-testid="live-day">
        {parts ? parts.day : '---'}
      </span>
      <span className="text-[#64748B] dark:text-[#CBD5E1]">·</span>
      <span className="font-medium text-[#1E293B] dark:text-[#FFF7ED]" data-testid="live-date">
        {parts ? parts.date : '---'}
      </span>
    </div>
  );
}

export default LiveDateTimeClock;
