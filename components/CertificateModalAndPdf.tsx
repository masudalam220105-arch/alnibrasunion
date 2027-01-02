'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Award, Download, Printer, X } from 'lucide-react';
import type { BrandingConfig, CertificateRecord, CertificateSettings } from '@/lib/types';
import {
  CERT_AWARD_SEAL_MASK,
  CERT_CANDIDATE_PHOTO_LAYOUT,
  CERT_FIELD_LAYOUT,
  CERTIFICATE_CANVAS_DIMENSIONS,
  computePortraitCoverCrop,
  computePreviewFieldFontSizePx,
  EXACT_CERTIFICATE_TEMPLATE_URL,
  formatExactCertificateFields,
  getCandidateInitials,
} from '@/lib/certificate-layout';

export const DEFAULT_OFFICIAL_LOGO_URL = '/assets/aistudio/al-nibras_logo_3b0dfbfe.png';
export { CERT_AWARD_SEAL_MASK, CERT_CANDIDATE_PHOTO_LAYOUT, CERT_FIELD_LAYOUT, EXACT_CERTIFICATE_TEMPLATE_URL };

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
      primaryColor: '#581C2D',
      secondaryColor: '#D4A72C',
      bgTint: '#FFF7ED',
      borderHex: '#9F1239',
      textHex: '#1E293B',
    };
  }
  if (position === '2nd Place') {
    return {
      badgeTitle: '2ND POSITION',
      ribbonLabel: 'SECOND PLACE LAUREATE',
      tierLabel: 'DISTINGUISHED RUNNER-UP',
      primaryColor: '#9F1239',
      secondaryColor: '#581C2D',
      bgTint: '#FFF7ED',
      borderHex: '#9F1239',
      textHex: '#1E293B',
    };
  }
  if (position === '3rd Place') {
    return {
      badgeTitle: '3RD POSITION',
      ribbonLabel: 'THIRD PLACE LAUREATE',
      tierLabel: 'HONORABLE PODIUM LAUREATE',
      primaryColor: '#B45309',
      secondaryColor: '#581C2D',
      bgTint: '#FFF7ED',
      borderHex: '#D4A72C',
      textHex: '#1E293B',
    };
  }
  return {
    badgeTitle: grade !== 'None' ? `GRADE ${grade}` : 'NONE',
    ribbonLabel: 'OFFICIAL CONFERMENT',
    tierLabel: 'SCHOLAR',
    primaryColor: '#581C2D',
    secondaryColor: '#D4A72C',
    bgTint: '#FFF7ED',
    borderHex: '#9F1239',
    textHex: '#1E293B',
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
    const cleanSrc = (src || '').trim();
    if (!cleanSrc) {
      resolve(null);
      return;
    }
    const img = new window.Image();
    if (!/^data:/i.test(cleanSrc)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img.naturalWidth > 0 ? img : null);
    img.onerror = () => resolve(null);
    img.src = cleanSrc;
  });
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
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
  ctx.fillText(text, x, y, maxWidth);
}

/**
 * Draws a minimal clean backdrop ONLY when the template asset is unavailable.
 */
function drawResilientFallbackBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
) {
  ctx.fillStyle = '#FFF7ED';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#581C2D';
  ctx.lineWidth = 12;
  ctx.strokeRect(72, 72, width - 144, height - 144);
}

/**
 * Generates an exact 300 DPI A4 Landscape (3508 x 2480 px) print-ready PDF
 * using the exact certificate template image and placing ONLY the 4 dynamic text fields
 * onto the exact pre-printed dotted lines (`...`):
 * 1. Candidate Name (centered above top dotted line)
 * 2. Program Name (left-aligned on Program: ... line)
 * 3. Position (left-aligned on Position: ... line)
 * 4. Grade (left-aligned on Grade: ... line)
 */
export async function downloadCertificateAsPdf(
  cert: CertificateRecord,
  _settings?: CertificateSettings,
  _customLogoOrBranding?: BrandingConfig | string,
  options?: {
    certificateTitle?: CertificateTitleOption;
    fallbackVenue?: string;
    candidateAvatar?: string;
  }
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly with loaded fonts
    }
  }

  const { width, height } = CERTIFICATE_CANVAS_DIMENSIONS;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { candidateName, programName, positionLabel, gradeLabel } =
    formatExactCertificateFields(cert);
  const avatarSrc = (options?.candidateAvatar || cert.studentAvatar || '').trim();

  const [hasTemplate, avatarImg] = await Promise.all([
    checkCertificateTemplateAvailable(),
    avatarSrc ? loadImageElement(avatarSrc) : Promise.resolve(null),
  ]);
  const templateImg = hasTemplate
    ? await loadImageElement(EXACT_CERTIFICATE_TEMPLATE_URL)
    : null;
  if (templateImg) {
    ctx.drawImage(templateImg, 0, 0, width, height);
  } else {
    drawResilientFallbackBackdrop(ctx, width, height);
  }

  // Seamlessly mask out the printed "BEST AWARD" seal & ribbon
  ctx.fillStyle = CERT_AWARD_SEAL_MASK.fillHex;
  ctx.fillRect(
    Math.round(width * (CERT_AWARD_SEAL_MASK.leftPct / 100)),
    Math.round(height * (CERT_AWARD_SEAL_MASK.topPct / 100)),
    Math.round(width * (CERT_AWARD_SEAL_MASK.widthPct / 100)),
    Math.round(height * (CERT_AWARD_SEAL_MASK.heightPct / 100))
  );

  // Draw Candidate Portrait Medallion in place of the removed "BEST AWARD" seal
  const medCx = width * (CERT_CANDIDATE_PHOTO_LAYOUT.centerXPct / 100);
  const medCy = height * (CERT_CANDIDATE_PHOTO_LAYOUT.centerYPct / 100);
  const medDiameter = width * (CERT_CANDIDATE_PHOTO_LAYOUT.diameterWidthPct / 100);
  const outerRadius = medDiameter / 2;
  const goldThick = medDiameter * CERT_CANDIDATE_PHOTO_LAYOUT.outerRingThicknessRatio;
  const spacerThick = medDiameter * CERT_CANDIDATE_PHOTO_LAYOUT.spacerRingThicknessRatio;
  const innerRadius = outerRadius - goldThick - spacerThick;

  // Soft outer ambient elevation shadow + metallic gold ring
  ctx.save();
  ctx.shadowColor = 'rgba(10, 34, 64, 0.24)';
  ctx.shadowBlur = Math.round(medDiameter * 0.08);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.round(medDiameter * 0.025);
  const goldGrad = ctx.createLinearGradient(
    medCx - outerRadius,
    medCy - outerRadius,
    medCx + outerRadius,
    medCy + outerRadius
  );
  goldGrad.addColorStop(0, '#B45309');
  goldGrad.addColorStop(0.32, '#D4A72C');
  goldGrad.addColorStop(0.58, '#F59E0B');
  goldGrad.addColorStop(1, '#92400E');
  ctx.beginPath();
  ctx.arc(medCx, medCy, outerRadius, 0, Math.PI * 2);
  ctx.fillStyle = goldGrad;
  ctx.fill();
  ctx.restore();

  // White inner spacer ring
  ctx.beginPath();
  ctx.arc(medCx, medCy, outerRadius - goldThick, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  // Candidate photo (portrait-biased cover crop) or refined navy-to-teal initials medallion
  ctx.save();
  ctx.beginPath();
  ctx.arc(medCx, medCy, innerRadius, 0, Math.PI * 2);
  ctx.clip();
  if (avatarImg) {
    const { sx, sy, sSize } = computePortraitCoverCrop(avatarImg.naturalWidth, avatarImg.naturalHeight);
    ctx.drawImage(
      avatarImg,
      sx,
      sy,
      sSize,
      sSize,
      medCx - innerRadius,
      medCy - innerRadius,
      innerRadius * 2,
      innerRadius * 2
    );
  } else {
    const monoGrad = ctx.createLinearGradient(
      medCx - innerRadius,
      medCy - innerRadius,
      medCx + innerRadius,
      medCy + innerRadius
    );
    monoGrad.addColorStop(0, '#0A2240');
    monoGrad.addColorStop(1, '#0A7C7E');
    ctx.fillStyle = monoGrad;
    ctx.fillRect(medCx - innerRadius, medCy - innerRadius, innerRadius * 2, innerRadius * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(innerRadius * 0.72)}px "Playfair Display", Georgia, serif`;
    ctx.fillText(getCandidateInitials(candidateName), medCx, medCy + innerRadius * 0.04);
  }
  ctx.restore();

  // Subtle deep navy hairline framing the portrait edge
  ctx.beginPath();
  ctx.arc(medCx, medCy, innerRadius, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(3, Math.round(medDiameter * 0.008));
  ctx.strokeStyle = 'rgba(10, 34, 64, 0.35)';
  ctx.stroke();

  // 1. Candidate Name on centered top dotted line (`...` only)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#1E293B';
  drawFittedText(
    ctx,
    candidateName,
    width / 2,
    Math.round(height * CERT_FIELD_LAYOUT.candidateName.canvasBaselineYRatio),
    Math.round(width * CERT_FIELD_LAYOUT.candidateName.canvasMaxWidthRatio),
    (s) => `italic 700 ${s}px "Playfair Display", Georgia, serif`,
    CERT_FIELD_LAYOUT.candidateName.canvasBaseFontPx,
    CERT_FIELD_LAYOUT.candidateName.canvasMinFontPx
  );

  // 2. Program Name on `Program: ...` dotted line
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#1E293B';
  drawFittedText(
    ctx,
    programName,
    Math.round(width * CERT_FIELD_LAYOUT.programName.canvasXRatio),
    Math.round(height * CERT_FIELD_LAYOUT.programName.canvasBaselineYRatio),
    Math.round(width * CERT_FIELD_LAYOUT.programName.canvasMaxWidthRatio),
    (s) => `600 ${s}px "Plus Jakarta Sans", "Inter", "Noto Sans Bengali", sans-serif`,
    CERT_FIELD_LAYOUT.programName.canvasBaseFontPx,
    CERT_FIELD_LAYOUT.programName.canvasMinFontPx
  );

  // 3. Position on `Position: ...` dotted line
  drawFittedText(
    ctx,
    positionLabel,
    Math.round(width * CERT_FIELD_LAYOUT.position.canvasXRatio),
    Math.round(height * CERT_FIELD_LAYOUT.position.canvasBaselineYRatio),
    Math.round(width * CERT_FIELD_LAYOUT.position.canvasMaxWidthRatio),
    (s) => `600 ${s}px "Plus Jakarta Sans", "Inter", "Noto Sans Bengali", sans-serif`,
    CERT_FIELD_LAYOUT.position.canvasBaseFontPx,
    CERT_FIELD_LAYOUT.position.canvasMinFontPx
  );

  // 4. Grade on `Grade: ...` dotted line
  drawFittedText(
    ctx,
    gradeLabel,
    Math.round(width * CERT_FIELD_LAYOUT.grade.canvasXRatio),
    Math.round(height * CERT_FIELD_LAYOUT.grade.canvasBaselineYRatio),
    Math.round(width * CERT_FIELD_LAYOUT.grade.canvasMaxWidthRatio),
    (s) => `600 ${s}px "Plus Jakarta Sans", "Inter", "Noto Sans Bengali", sans-serif`,
    CERT_FIELD_LAYOUT.grade.canvasBaseFontPx,
    CERT_FIELD_LAYOUT.grade.canvasMinFontPx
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
  candidateAvatar?: string;
  settings?: CertificateSettings;
  branding?: BrandingConfig;
  logoUrl?: string;
  fallbackVenue?: string;
  onClose: () => void;
}

export function CertificatePreviewModal({
  certificate,
  candidateAvatar,
  settings,
  branding,
  logoUrl,
  fallbackVenue,
  onClose,
}: CertificatePreviewModalProps) {
  const [downloading, setDownloading] = useState(false);
  const [templateAvailable, setTemplateAvailable] = useState(true);
  const [failedTemplateSrc, setFailedTemplateSrc] = useState<string | null>(null);
  const [failedAvatarSrc, setFailedAvatarSrc] = useState<string | null>(null);
  const viewportWrapRef = useRef<HTMLDivElement | null>(null);
  const [previewScale, setPreviewScale] = useState(1);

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

  useEffect(() => {
    const el = viewportWrapRef.current;
    if (!el || !certificate) return;
    const updateScale = () => {
      const availWidth = el.clientWidth;
      if (availWidth > 0) {
        setPreviewScale(Math.min(1, availWidth / 960));
      }
    };
    updateScale();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, [certificate]);

  if (!certificate) return null;

  const { candidateName, programName, positionLabel, gradeLabel } =
    formatExactCertificateFields(certificate);
  const templateMissing = !templateAvailable || failedTemplateSrc === EXACT_CERTIFICATE_TEMPLATE_URL;
  const resolvedAvatarUrl = (candidateAvatar || certificate.studentAvatar || '').trim();
  const showPhotoImg = Boolean(resolvedAvatarUrl) && failedAvatarSrc !== resolvedAvatarUrl;
  const candidateInitials = getCandidateInitials(candidateName);

  const candidateFontPx = computePreviewFieldFontSizePx(candidateName, 26, 15, 22, 0.55);
  const programFontPx = computePreviewFieldFontSizePx(programName, 14.5, 10.5, 30, 0.22);
  const positionFontPx = computePreviewFieldFontSizePx(positionLabel, 14.5, 10.5, 28, 0.22);
  const gradeFontPx = computePreviewFieldFontSizePx(gradeLabel, 14.5, 10.5, 28, 0.22);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadCertificateAsPdf(certificate, settings, logoUrl || branding, {
        fallbackVenue,
        candidateAvatar: resolvedAvatarUrl || undefined,
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-[#061325]/85 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Program Certificate Preview"
    >
      <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl max-w-6xl w-full overflow-hidden shadow-2xl my-auto">
        {/* Top Modal Control Toolbar (Excluded when Printing) */}
        <div className="certificate-no-print bg-gradient-to-r from-[#0A2240] via-[#0F2D52] to-[#0A7C7E] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-white/15">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-white/10 border border-white/25 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-[#F58B00]" />
            </div>
            <div>
              <h3 className="font-sans text-base sm:text-lg font-bold tracking-tight text-white">
                Official Certificate Preview
              </h3>
              <p className="font-sans text-xs text-slate-200">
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
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F58B00] hover:bg-[#EA580C] text-[#0A2240] text-xs font-bold uppercase tracking-wider transition-all shadow-md cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {downloading ? 'Rendering 300 DPI PDF...' : 'Download 300 DPI PDF'}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close certificate preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Print-Ready A4 Landscape Sheet (297 : 210 exact aspect ratio, auto-scaled for mobile) */}
        <div className="p-3 sm:p-7 bg-[#F8FAFC] dark:bg-[#061325]">
          <div ref={viewportWrapRef} className="w-full flex justify-center overflow-hidden">
            <div
              style={{
                width: `${Math.round(960 * previewScale)}px`,
                height: `${Math.round((960 * 210) / 297 * previewScale)}px`,
              }}
              className="relative shrink-0"
            >
              <div
                data-testid="certificate-preview-surface"
                style={{
                  transform: previewScale < 1 ? `scale(${previewScale})` : undefined,
                  transformOrigin: 'top left',
                }}
                className="certificate-print-sheet relative w-[960px] aspect-[297/210] bg-white shadow-[0_24px_60px_-15px_rgba(88,28,45,0.32)] overflow-hidden select-none"
              >
            {/* Exact Certificate Template Artwork */}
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
                className="absolute inset-0 bg-[#FFF7ED] p-5 border-4 border-[#581C2D]"
              />
            )}

            {/* Seamless white mask removing the printed "BEST AWARD" seal & ribbon */}
            <div
              aria-hidden="true"
              data-testid="cert-award-seal-mask"
              style={{
                left: `${CERT_AWARD_SEAL_MASK.leftPct}%`,
                top: `${CERT_AWARD_SEAL_MASK.topPct}%`,
                width: `${CERT_AWARD_SEAL_MASK.widthPct}%`,
                height: `${CERT_AWARD_SEAL_MASK.heightPct}%`,
                backgroundColor: CERT_AWARD_SEAL_MASK.fillHex,
              }}
              className="absolute z-[5] pointer-events-none"
            />

            {/* Dynamic Candidate Portrait Medallion in place of the removed "BEST AWARD" badge */}
            <div
              style={{
                left: `${CERT_CANDIDATE_PHOTO_LAYOUT.centerXPct}%`,
                top: `${CERT_CANDIDATE_PHOTO_LAYOUT.centerYPct}%`,
                width: `${CERT_CANDIDATE_PHOTO_LAYOUT.diameterWidthPct}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="absolute z-[15] aspect-square rounded-full p-[4px] bg-gradient-to-br from-[#B45309] via-[#D4A72C] to-[#92400E] shadow-[0_6px_18px_rgba(10,34,64,0.24)] pointer-events-none"
            >
              <div className="w-full h-full rounded-full bg-white p-[2.5px]">
                <div className="w-full h-full rounded-full overflow-hidden border border-[#0A2240]/35 bg-gradient-to-br from-[#0A2240] to-[#0A7C7E] flex items-center justify-center">
                  {showPhotoImg ? (
                    <img
                      src={resolvedAvatarUrl}
                      alt={`${candidateName} Portrait`}
                      data-testid="cert-candidate-photo"
                      onError={() => setFailedAvatarSrc(resolvedAvatarUrl)}
                      className="w-full h-full object-cover object-[50%_20%]"
                    />
                  ) : (
                    <span
                      data-testid="cert-candidate-initials"
                      className="font-cert-display font-bold text-white text-3xl tracking-wide select-none"
                    >
                      {candidateInitials}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Dynamic Overlays positioned strictly on the 4 printed dotted lines */}
            <div className="relative z-10 w-full h-full">
              {/* 1. Candidate Name on top centered `...` dotted line */}
              <div
                style={{
                  left: `${CERT_FIELD_LAYOUT.candidateName.leftPct}%`,
                  width: `${CERT_FIELD_LAYOUT.candidateName.widthPct}%`,
                  bottom: `${CERT_FIELD_LAYOUT.candidateName.bottomPct}%`,
                }}
                className="absolute flex items-end justify-center text-center leading-none"
              >
                <span
                  data-testid="cert-candidate-name"
                  style={{ fontSize: `${candidateFontPx}px` }}
                  className="font-cert-display italic font-bold text-[#1E293B] leading-none whitespace-nowrap tracking-wide"
                >
                  {candidateName}
                </span>
              </div>

              {/* 2. Program Name on `Program: ...` dotted line */}
              <div
                style={{
                  left: `${CERT_FIELD_LAYOUT.programName.leftPct}%`,
                  width: `${CERT_FIELD_LAYOUT.programName.widthPct}%`,
                  bottom: `${CERT_FIELD_LAYOUT.programName.bottomPct}%`,
                }}
                className="absolute flex items-end text-left leading-none"
              >
                <span
                  data-testid="cert-program-name"
                  style={{ fontSize: `${programFontPx}px` }}
                  className="font-sans font-semibold text-[#1E293B] leading-none whitespace-nowrap truncate w-full"
                >
                  {programName}
                </span>
              </div>

              {/* 3. Position on `Position: ...` dotted line */}
              <div
                style={{
                  left: `${CERT_FIELD_LAYOUT.position.leftPct}%`,
                  width: `${CERT_FIELD_LAYOUT.position.widthPct}%`,
                  bottom: `${CERT_FIELD_LAYOUT.position.bottomPct}%`,
                }}
                className="absolute flex items-end text-left leading-none"
              >
                <span
                  data-testid="cert-position"
                  style={{ fontSize: `${positionFontPx}px` }}
                  className="font-sans font-semibold text-[#1E293B] leading-none whitespace-nowrap truncate w-full"
                >
                  {positionLabel}
                </span>
              </div>

              {/* 4. Grade on `Grade: ...` dotted line */}
              <div
                style={{
                  left: `${CERT_FIELD_LAYOUT.grade.leftPct}%`,
                  width: `${CERT_FIELD_LAYOUT.grade.widthPct}%`,
                  bottom: `${CERT_FIELD_LAYOUT.grade.bottomPct}%`,
                }}
                className="absolute flex items-end text-left leading-none"
              >
                <span
                  data-testid="cert-grade"
                  style={{ fontSize: `${gradeFontPx}px` }}
                  className="font-sans font-semibold text-[#1E293B] leading-none whitespace-nowrap truncate w-full"
                >
                  {gradeLabel}
                </span>
              </div>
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
