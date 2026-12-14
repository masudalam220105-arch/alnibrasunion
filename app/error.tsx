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
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAF7] dark:bg-[#071713] p-6">
      <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-[#1B3B31] bg-white dark:bg-[#0D231D] p-6 shadow-xl text-center space-y-4">
        <h2 className="text-lg font-bold text-[#064E3B] dark:text-[#D4AF37]">
          Al-Nibras Portal Update Detected
        </h2>
        <p className="text-xs text-slate-600 dark:text-[#9AB0A6]">
          A fresh version of the portal was loaded. Click below to refresh and continue cleanly.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-[#1B3B31] text-xs font-semibold text-slate-700 dark:text-[#F0F5F2] hover:bg-slate-50 dark:hover:bg-[#112A22] cursor-pointer"
          >
            Try Again
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#0B3D32] cursor-pointer"
          >
            Reload Portal
          </button>
        </div>
      </div>
    </div>
  );
}
