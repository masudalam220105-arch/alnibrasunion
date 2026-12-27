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
    <div className="min-h-screen flex items-center justify-center bg-[#FFF7ED] dark:bg-[#14090E] p-6">
      <div className="max-w-md w-full rounded-2xl border border-[#EAD8C8] dark:border-[#4A1D2D] bg-white dark:bg-[#1E293B] p-6 shadow-xl text-center space-y-4">
        <h2 className="text-lg font-bold text-[#581C2D] dark:text-[#D4A72C]">
          Al-Nibras Portal Update Detected
        </h2>
        <p className="text-xs text-[#64748B] dark:text-[#CBD5E1]">
          A fresh version of the portal was loaded. Click below to refresh and continue cleanly.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="px-4 py-2 rounded-lg border border-[#EAD8C8] dark:border-[#4A1D2D] text-xs font-semibold text-[#1E293B] dark:text-[#FFF7ED] hover:bg-[#FFF7ED] dark:hover:bg-[#2A1019] cursor-pointer"
          >
            Try Again
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-[#9F1239] text-white text-xs font-semibold hover:bg-[#581C2D] cursor-pointer"
          >
            Reload Portal
          </button>
        </div>
      </div>
    </div>
  );
}
