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
/**
 * Seamless white mask covering the printed "BEST AWARD" scalloped seal, soft shadow,
 * and dark ribbon at the bottom center of the certificate template (measured on 2350x1664).
 */
export const CERT_AWARD_SEAL_MASK = {
  leftPct: 42.2,
  topPct: 72.8,
  widthPct: 15.6,
  heightPct: 21.8,
  fillHex: '#FFFFFF',
} as const;

/**
 * Circular candidate portrait medallion positioned directly where the "BEST AWARD"
 * seal sat, preserving generous clearance from Grade dots and both SIGNATURE lines.
 */
export const CERT_CANDIDATE_PHOTO_LAYOUT = {
  centerXPct: 50.0,
  centerYPct: 83.2,
  diameterWidthPct: 12.6,
  outerRingThicknessRatio: 0.036,
  spacerRingThicknessRatio: 0.022,
} as const;

/**
 * Computes square object-cover source crop biased slightly toward the top for tall portraits
 * so candidate faces remain centered cleanly inside the circular medallion.
 */
export function computePortraitCoverCrop(
  imgWidth: number,
  imgHeight: number
): { sx: number; sy: number; sSize: number } {
  const safeW = Math.max(1, imgWidth);
  const safeH = Math.max(1, imgHeight);
  const sSize = Math.min(safeW, safeH);
  const sx = (safeW - sSize) / 2;
  const sy = safeH > safeW ? (safeH - sSize) * 0.2 : (safeH - sSize) / 2;
  return { sx, sy, sSize };
}

export function getCandidateInitials(name: string): string {
  const parts = (name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'AN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function resolveCertificateCandidateAvatar(
  cert: Pick<CertificateRecord, 'studentAvatar' | 'studentUid' | 'resultId' | 'id' | 'programId'>,
  sources?: {
    users?: Array<{ uid: string; avatarUrl?: string }>;
    programResults?: Array<{
      id: string;
      participants?: Array<{
        id?: string;
        certificateId?: string;
        studentUid?: string;
        isCustomCandidate?: boolean;
        studentAvatar?: string;
      }>;
    }>;
    studentResults?: Array<{
      id: string;
      certificateId?: string;
      studentUid?: string;
      studentAvatar?: string;
    }>;
  }
): string {
  const cleanUrl = (u?: string | null) => {
    const t = (u || '').trim();
    return t.length > 0 ? t : '';
  };

  if (sources?.users && cert.studentUid) {
    const user = sources.users.find((u) => u.uid === cert.studentUid);
    const live = cleanUrl(user?.avatarUrl);
    if (live) return live;
  }

  if (sources?.programResults && cert.programId) {
    const prog = sources.programResults.find((pr) => pr.id === cert.programId);
    const matchedPart =
      (prog?.participants || []).find(
        (p) => (cert.resultId && p.id === cert.resultId) || (cert.id && p.certificateId === cert.id)
      ) ||
      (prog?.participants || []).find(
        (p) => !p.isCustomCandidate && cert.studentUid && p.studentUid === cert.studentUid
      );
    const partAvatar = cleanUrl(matchedPart?.studentAvatar);
    if (partAvatar) return partAvatar;
  }

  if (sources?.studentResults) {
    const matchedSr = sources.studentResults.find(
      (sr) =>
        (cert.resultId && sr.id === cert.resultId) ||
        (cert.id && sr.certificateId === cert.id)
    );
    const srAvatar = cleanUrl(matchedSr?.studentAvatar);
    if (srAvatar) return srAvatar;
  }

  return cleanUrl(cert.studentAvatar);
}
