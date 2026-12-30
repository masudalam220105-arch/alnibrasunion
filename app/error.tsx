'use client';

import React, { useEffect } from 'react';

export default function GlobalAppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    const msg = error?.message || '';
    const isChunkOrSyntaxError =
      msg.includes('ChunkLoadError') ||
      msg.includes('Loading chunk') ||
      msg.includes("Unexpected token '<'");
    if (isChunkOrSyntaxError && typeof window !== 'undefined') {
      try {
        const retried = window.sessionStorage.getItem('alnibras_chunk_reload_once');
        if (!retried) {
          window.sessionStorage.setItem('alnibras_chunk_reload_once', '1');
          window.location.reload();
        }
      } catch {
        // Ignore sessionStorage restriction
      }
    }
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#061325] p-6">
      <div className="max-w-md w-full rounded-2xl border border-[#E2E8F0] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1F38] p-6 shadow-xl text-center space-y-4">
        <h2 className="text-lg font-bold text-[#0A2240] dark:text-[#F58B00]">
          Al-Nibras Portal Update Detected
        </h2>
        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
          A fresh version of the portal was loaded. Click below to refresh and continue cleanly.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] text-xs font-semibold text-[#0A2240] dark:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-[#13294B] cursor-pointer"
          >
            Try Again
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-[#0A7C7E] text-white text-xs font-semibold hover:bg-[#0A2240] cursor-pointer"
          >
            Reload Portal
          </button>
        </div>
      </div>
    </div>
  );
}
