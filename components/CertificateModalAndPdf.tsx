'use client';

import React, { useEffect, useState } from 'react';
import { Award, Download, Printer, X } from 'lucide-react';
import type { BrandingConfig, CertificateRecord, CertificateSettings } from '@/lib/types';

export const DEFAULT_OFFICIAL_LOGO_URL = '/assets/aistudio/al-nibras_logo_3b0dfbfe.png';
export const EXACT_CERTIFICATE_TEMPLATE_URL =
  '/assets/aistudio/Gemini_Generated_Image_804098dbb7d59406_d2fb6b41.png';

async function checkCertificateTemplateAvailable(): Promise<boolean> {
  try {
    const res = await fetch('/api/certificate-template', { cache: 'no-store' });
    if (!res.ok) return false;
    const data = (await res.json()) as { available?: boolean };
    return Boolean(data.available);
  } catch {
    return false;
  }
}

export type CertificateTitleOption =
  | 'Certificate of Achievement'
  | 'Certificate of Participation';

export interface PositionBadgeStyle {
  badgeTitle: string;
  ribbonLabel: string;
  tierLabel: string;
  primaryColor: string;
  secondaryColor: string;
  bgTint: string;
  borderHex: string;
  textHex: string;
}

export function getPositionCertificateTheme(position: string, grade: string): PositionBadgeStyle {
  if (position === '1st Place') {
    return {
      badgeTitle: '1ST POSITION',
      ribbonLabel: 'FIRST PLACE LAUREATE · GOLD HONORS',
      tierLabel: 'CHAMPION LAUREATE',
      primaryColor: '#C59B27',
      secondaryColor: '#9A7515',
      bgTint: '#FEF9E7',
      borderHex: '#C59B27',
      textHex: '#0B1F3A',
    };
  }
  if (position === '2nd Place') {
    return {
      badgeTitle: '2ND POSITION',
      ribbonLabel: 'SECOND PLACE LAUREATE',
      tierLabel: 'DISTINGUISHED RUNNER-UP',
      primaryColor: '#64748B',
      secondaryColor: '#334155',
      bgTint: '#F1F5F9',
      borderHex: '#C59B27',
      textHex: '#0B1F3A',
    };
  }
  if (position === '3rd Place') {
    return {
      badgeTitle: '3RD POSITION',
      ribbonLabel: 'THIRD PLACE LAUREATE',
      tierLabel: 'HONORABLE PODIUM LAUREATE',
      primaryColor: '#B45309',
      secondaryColor: '#92400E',
      bgTint: '#FFFBEB',
      borderHex: '#C59B27',
      textHex: '#0B1F3A',
    };
  }
  return {
    badgeTitle: grade !== 'None' ? `GRADE ${grade}` : 'PARTICIPANT',
    ribbonLabel: 'OFFICIAL CONFERMENT',
    tierLabel: 'SCHOLAR',
    primaryColor: '#0B1F3A',
    secondaryColor: '#C59B27',
    bgTint: '#F8FAFC',
    borderHex: '#C59B27',
    textHex: '#0B1F3A',
  };
}

function formatCertificateFields(cert: CertificateRecord) {
  const candidateName = (cert.studentName || '').trim() || 'Candidate';
  const programName = (cert.programName || '').trim() || 'Union Program';
  const positionLabel =
    cert.position && cert.position !== 'None' ? cert.position.trim() : 'Participant';
  const gradeLabel =
    cert.grade && cert.grade !== 'None' ? `Grade ${cert.grade.trim()}` : 'Merit';

  return {
    candidateName,
    programName,
    positionLabel,
    gradeLabel,
  };
}

/**
 * Encapsulates a high-resolution 300 DPI JPEG Data URL into a valid single-page
 * A4 Landscape PDF 1.4 binary Uint8Array (841.89pt x 595.28pt = 297mm x 210mm).
 */
function buildPdfFromJpegDataUrl(
  jpegDataUrl: string,
  pixelWidth: number,
  pixelHeight: number
): Uint8Array {
  const base64 = jpegDataUrl.split(',')[1] || '';
  const binaryStr = atob(base64);
  const jpegBytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    jpegBytes[i] = binaryStr.charCodeAt(i);
  }

  const pageW = 841.89;
  const pageH = 595.28;
  const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let currentOffset = 0;

  const pushText = (str: string) => {
    const bytes = encoder.encode(str);
    chunks.push(bytes);
    currentOffset += bytes.length;
  };

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    currentOffset += bytes.length;
  };

  pushText('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  offsets[1] = currentOffset;
  pushText('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets[2] = currentOffset;
  pushText('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  offsets[3] = currentOffset;
  pushText(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  offsets[4] = currentOffset;
  pushText(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushText('\nendstream\nendobj\n');

  offsets[5] = currentOffset;
  pushText(
    `5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
  );

  const xrefOffset = currentOffset;
  pushText('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) {
    pushText(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushText(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  const totalLength = chunks.reduce((acc, c) => acc + c.length, 0);
  const result = new Uint8Array(totalLength);
  let pos = 0;
  for (const chunk of chunks) {
    result.set(chunk, pos);
    pos += chunk.length;
  }
  return result;
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img.naturalWidth > 0 ? img : null);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  maxWidth: number,
  fontTemplate: (size: number) => string,
  baseSize: number,
  minSize: number
) {
  let size = baseSize;
  ctx.font = fontTemplate(size);
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = fontTemplate(size);
  }
  ctx.fillText(text, cx, y);
}

/**
 * Draws the resilient parchment frame ONLY when the exact template asset is unavailable on disk.
 * Never adds invented titles, serial numbers, logos, dates, or signatures—only frames the 4 dynamic fields.
 */
function drawResilientParchmentBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
) {
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, '#FCFBF7');
  grad.addColorStop(0.5, '#F8F4EA');
  grad.addColorStop(1, '#FCFBF7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle navy + double-gold perimeter matching institutional print proportions
  ctx.strokeStyle = '#0B1F3A';
  ctx.lineWidth = 14;
  ctx.strokeRect(72, 72, width - 144, height - 144);

  ctx.strokeStyle = '#C59B27';
  ctx.lineWidth = 8;
  ctx.strokeRect(108, 108, width - 216, height - 216);

  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 3;
  ctx.strokeRect(128, 128, width - 256, height - 256);
}

/**
 * Generates an exact 300 DPI A4 Landscape (3508 x 2480 px) print-ready PDF
 * using the exact certificate template image and overlaying ONLY:
 * 1. Candidate Name
 * 2. Program Name
 * 3. Position
 * 4. Grade
 */
export async function downloadCertificateAsPdf(
  cert: CertificateRecord,
  _settings?: CertificateSettings,
  _customLogoOrBranding?: BrandingConfig | string,
  _options?: {
    certificateTitle?: CertificateTitleOption;
    fallbackVenue?: string;
  }
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly with loaded fonts
    }
  }

  // Exact A4 Landscape (297mm x 210mm) at 300 DPI = 3508 x 2480 px
  const width = 3508;
  const height = 2480;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { candidateName, programName, positionLabel, gradeLabel } = formatCertificateFields(cert);

  const hasTemplate = await checkCertificateTemplateAvailable();
  const templateImg = hasTemplate
    ? await loadImageElement(EXACT_CERTIFICATE_TEMPLATE_URL)
    : null;
  if (templateImg) {
    ctx.drawImage(templateImg, 0, 0, width, height);
  } else {
    drawResilientParchmentBackdrop(ctx, width, height);
  }

  // Zone 1: Candidate Name — centered elegant script overlay
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0F243C';
  drawFittedText(
    ctx,
    candidateName,
    width / 2,
    Math.round(height * 0.455),
    2350,
    (s) => `600 ${s}px "Great Vibes", "Alex Brush", "Playfair Display", Georgia, cursive`,
    176,
    92
  );

  // Subtle ornamental rule separating Candidate Name and Achievement line
  ctx.strokeStyle = 'rgba(197, 155, 39, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 580, Math.round(height * 0.525));
  ctx.lineTo(width / 2 + 580, Math.round(height * 0.525));
  ctx.stroke();

  // Zone 2: Program Name + Position + Grade — clean horizontal typographic overlay
  ctx.fillStyle = '#0B1F3A';
  drawFittedText(
    ctx,
    programName,
    width / 2,
    Math.round(height * 0.585),
    2200,
    (s) => `700 ${s}px "Playfair Display", "Cinzel", Georgia, serif`,
    72,
    40
  );

  ctx.fillStyle = '#7A5B12';
  drawFittedText(
    ctx,
    `${positionLabel}   •   ${gradeLabel}`,
    width / 2,
    Math.round(height * 0.655),
    1900,
    (s) => `700 ${s}px "Cinzel", "Montserrat", Georgia, serif`,
    48,
    28
  );

  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.96);
  const pdfBytes = buildPdfFromJpegDataUrl(jpegDataUrl, width, height);
  const blob = new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);

  const safeStudent = (candidateName || 'Candidate').replace(/[^a-zA-Z0-9]+/g, '_');
  const safeId = (cert.certificateNumber || cert.id || 'CERT').replace(/[^a-zA-Z0-9_-]+/g, '_');
  const a = document.createElement('a');
  a.href = url;
  a.download = `ALNIBRAS_Certificate_${safeStudent}_${safeId}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export interface CertificatePreviewModalProps {
  certificate: CertificateRecord | null;
  settings?: CertificateSettings;
  branding?: BrandingConfig;
  logoUrl?: string;
  fallbackVenue?: string;
  onClose: () => void;
}

export function CertificatePreviewModal({
  certificate,
  settings,
  branding,
  logoUrl,
  fallbackVenue,
  onClose,
}: CertificatePreviewModalProps) {
  const [downloading, setDownloading] = useState(false);
  const [templateAvailable, setTemplateAvailable] = useState(false);
  const [failedTemplateSrc, setFailedTemplateSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!certificate) return;
    void checkCertificateTemplateAvailable().then((avail) => {
      if (active) setTemplateAvailable(avail);
    });
    return () => {
      active = false;
    };
  }, [certificate]);

  if (!certificate) return null;

  const { candidateName, programName, positionLabel, gradeLabel } =
    formatCertificateFields(certificate);
  const templateMissing = !templateAvailable || failedTemplateSrc === EXACT_CERTIFICATE_TEMPLATE_URL;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadCertificateAsPdf(certificate, settings, logoUrl || branding, {
        fallbackVenue,
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-[#07111F]/85 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Program Certificate Preview"
    >
      <div className="bg-white dark:bg-[#0D231D] border border-[#D4AF37]/40 rounded-2xl max-w-6xl w-full overflow-hidden shadow-2xl my-auto">
        {/* Top Modal Control Toolbar (Excluded when Printing) */}
        <div className="certificate-no-print bg-[#0B1F3A] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#C59B27]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#C59B27]/15 border border-[#C59B27] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-[#E6C665]" />
            </div>
            <div>
              <h3 className="font-cert-heading text-base sm:text-lg font-bold tracking-wide text-white">
                Official Certificate Preview
              </h3>
              <p className="font-cert-body text-xs text-slate-300">
                A4 Landscape · 300 DPI Print-Ready · {candidateName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print A4
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              data-testid="modal-download-certificate-pdf"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C59B27] hover:bg-[#D4AF37] text-[#0B1F3A] text-xs font-bold uppercase tracking-wider transition-all shadow-md cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {downloading ? 'Rendering 300 DPI PDF...' : 'Download 300 DPI PDF'}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close certificate preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Print-Ready A4 Landscape Sheet (297 : 210 exact aspect ratio) */}
        <div className="p-4 sm:p-7 bg-[#EEF2F6] dark:bg-[#071713] overflow-x-auto">
          <div
            data-testid="certificate-preview-surface"
            className="certificate-print-sheet relative mx-auto w-full min-w-[780px] max-w-[1040px] aspect-[297/210] bg-[#FAF7EE] shadow-[0_24px_60px_-15px_rgba(11,31,58,0.3)] overflow-hidden select-none"
          >
            {/* Exact Certificate Template Artwork (falls back cleanly to institutional cream parchment if file is absent) */}
            {!templateMissing ? (
              <img
                src={EXACT_CERTIFICATE_TEMPLATE_URL}
                alt="Certificate Design Template"
                onError={() => setFailedTemplateSrc(EXACT_CERTIFICATE_TEMPLATE_URL)}
                className="absolute inset-0 w-full h-full object-fill pointer-events-none"
              />
            ) : (
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-br from-[#FCFBF7] via-[#F8F3E6] to-[#FAF7EE] p-5"
              >
                <div className="w-full h-full border-[6px] border-[#0B1F3A] p-2">
                  <div className="w-full h-full border-[3px] border-[#C59B27] p-1">
                    <div className="w-full h-full border border-[#D4AF37]/80" />
                  </div>
                </div>
              </div>
            )}

            {/* Dynamic Overlays: ONLY Candidate Name, Program Name, Position, Grade */}
            <div className="relative z-10 w-full h-full">
              {/* Zone 1: Candidate Name */}
              <div className="absolute inset-x-[12%] top-[41%] -translate-y-1/2 text-center">
                <h1
                  data-testid="cert-candidate-name"
                  className="font-cert-script text-4xl sm:text-6xl font-semibold text-[#0F243C] leading-tight tracking-wide drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]"
                >
                  {candidateName}
                </h1>
              </div>

              {/* Zone 2: Program Name, Position & Grade */}
              <div className="absolute inset-x-[14%] top-[55%] text-center space-y-2.5">
                <div
                  data-testid="cert-program-name"
                  className="font-cert-display text-xl sm:text-3xl font-bold text-[#0B1F3A] leading-snug drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]"
                >
                  {programName}
                </div>

                <div className="inline-flex flex-wrap items-center justify-center gap-3 text-xs sm:text-base font-cert-heading font-bold tracking-[0.12em] uppercase text-[#7A5B12]">
                  <span data-testid="cert-position">{positionLabel}</span>
                  <span aria-hidden="true" className="text-[#C59B27]">
                    •
                  </span>
                  <span data-testid="cert-grade">{gradeLabel}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CertificatePreviewModal;
