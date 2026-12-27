import type { CertificateRecord } from './types';

export const EXACT_CERTIFICATE_TEMPLATE_URL =
  '/assets/aistudio/Gemini_Generated_Image_2b57e423f868f34f_28c72c1b.png';

export const CERTIFICATE_CANVAS_DIMENSIONS = {
  width: 3508,
  height: 2480,
} as const;

/**
 * Exact normalized anchor ratios measured against the 2350x1664 certificate template image:
 * - Centered dotted line (`...` only): Candidate Name at y = 53.00%
 * - `Program: ...` dotted line: label ends at 34.47%, dots at y = 64.54%
 * - `Position: ...` dotted line: label ends at 34.21%, dots at y = 67.91%
 * - `Grade: ...` dotted line: label ends at 33.06%, dots at y = 71.27%
 */
export const CERT_FIELD_LAYOUT = {
  candidateName: {
    leftPct: 28.0,
    widthPct: 44.0,
    bottomPct: 47.15,
    canvasBaselineYRatio: 0.521,
    canvasMaxWidthRatio: 0.39,
    canvasBaseFontPx: 88,
    canvasMinFontPx: 44,
  },
  programName: {
    leftPct: 35.4,
    widthPct: 34.8,
    bottomPct: 35.46,
    canvasXRatio: 0.354,
    canvasBaselineYRatio: 0.6425,
    canvasMaxWidthRatio: 0.346,
    canvasBaseFontPx: 40,
    canvasMinFontPx: 24,
  },
  position: {
    leftPct: 35.2,
    widthPct: 35.0,
    bottomPct: 32.09,
    canvasXRatio: 0.352,
    canvasBaselineYRatio: 0.6762,
    canvasMaxWidthRatio: 0.348,
    canvasBaseFontPx: 40,
    canvasMinFontPx: 24,
  },
  grade: {
    leftPct: 34.0,
    widthPct: 36.2,
    bottomPct: 28.73,
    canvasXRatio: 0.34,
    canvasBaselineYRatio: 0.7098,
    canvasMaxWidthRatio: 0.36,
    canvasBaseFontPx: 40,
    canvasMinFontPx: 24,
  },
} as const;

export function formatExactCertificateFields(cert: Pick<CertificateRecord, 'studentName' | 'programName' | 'position' | 'grade'>) {
  const candidateName = (cert.studentName || '').trim() || 'Candidate';
  const programName = (cert.programName || '').trim() || 'Union Program';
  const rawPosition = (cert.position || '').trim();
  const positionLabel =
    rawPosition && rawPosition.toLowerCase() !== 'none' ? rawPosition : 'None';
  const rawGrade = (cert.grade || '').trim();
  const gradeLabel =
    rawGrade && rawGrade.toLowerCase() !== 'none' ? rawGrade : 'None';

  return {
    candidateName,
    programName,
    positionLabel,
    gradeLabel,
  };
}

/**
 * Computes a clean readable font size for preview overlays so long names/programs
 * fit comfortably inside their exact dotted-line span without wrapping or clipping.
 */
export function computePreviewFieldFontSizePx(
  text: string,
  basePx: number,
  minPx: number,
  thresholdChars: number,
  stepPerExtraChar = 0.45
): number {
  const len = (text || '').trim().length;
  if (len <= thresholdChars) return basePx;
  const reduced = basePx - (len - thresholdChars) * stepPerExtraChar;
  return Math.max(minPx, Math.round(reduced * 10) / 10);
}
