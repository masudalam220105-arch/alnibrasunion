'use client';

import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackSrc?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  fallbackSrc,
}: SafeImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [fallbackFailed, setFallbackFailed] = useState(false);
  const hasError = failedSrc === src;

  if ((hasError || !src) && fallbackSrc && !fallbackFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={fallbackSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFallbackFailed(true)}
        className={className}
      />
    );
  }

  if (hasError || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0A2240] via-[#0F2D52] to-[#0A7C7E] text-white p-3 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <BookOpen className="w-6 h-6 text-[#F58B00] opacity-90" />
        {fallbackTitle !== '' && (
          <span className="text-[11px] font-medium tracking-wide text-[#F58B00] mt-1.5">
            {fallbackTitle || alt || 'AL-NIBRAS Academic Archive'}
          </span>
        )}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={className}
    />
  );
}
