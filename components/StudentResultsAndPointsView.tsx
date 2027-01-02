'use client';

import React, { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  Download,
  Eye,
  FileBadge,
  Medal,
  Trophy,
} from 'lucide-react';
import type {
  CertificateRecord,
  PortalDatabaseState,
  StudentResultRecord,
  UserProfile,
} from '@/lib/types';
import { calculateResultPoints } from '@/lib/portal-logic';
import { resolveCertificateCandidateAvatar } from '@/lib/certificate-layout';
import CertificatePreviewModal, { downloadCertificateAsPdf } from './CertificateModalAndPdf';
import { OfficialLogo } from './OfficialBrandingView';

export interface StudentResultsAndPointsViewProps {
  currentUser: UserProfile;
  state: PortalDatabaseState;
  mode: 'myResults' | 'myCertificates';
}

export function StudentResultsAndPointsView({
  currentUser,
  state,
  mode,
}: StudentResultsAndPointsViewProps) {
  const [previewCertificate, setPreviewCertificate] = useState<CertificateRecord | null>(null);

  // Strictly filter to ONLY the logged-in student's published results
  const myPublishedResults: StudentResultRecord[] = useMemo(() => {
    return (state.studentResults || []).filter(
      (r) => r.studentUid === currentUser.uid && r.status === 'published'
    );
  }, [state.studentResults, currentUser.uid]);

  const myTotalPoints = useMemo(() => {
    const pointRecord = (state.studentPoints || []).find((p) => p.studentUid === currentUser.uid);
    if (pointRecord) return Number(pointRecord.totalPoints) || 0;
    return myPublishedResults.reduce((sum, sr) => {
      const calc = calculateResultPoints(sr.position, sr.grade);
      return sum + (Number.isFinite(Number(sr.totalPoints)) ? Number(sr.totalPoints) : calc.totalPoints);
    }, 0);
  }, [state.studentPoints, currentUser.uid, myPublishedResults]);

  const resolveAward = (sr: StudentResultRecord): string => {
    const direct = (sr.award || '').trim();
    if (direct && direct.toLowerCase() !== 'none') return direct;
    const prog = (state.programResults || []).find((p) => p.id === sr.programId);
    const part = (prog?.participants || []).find(
      (p) => p.id === sr.id || (p.studentUid && p.studentUid === sr.studentUid && !p.isCustomCandidate)
    );
    const fromPart = (part?.award || '').trim();
    return fromPart && fromPart.toLowerCase() !== 'none' ? fromPart : '';
  };

  const resolveCertificateForResult = (sr: StudentResultRecord): CertificateRecord => {
    const found = (state.certificates || []).find(
      (c) => c.id === sr.certificateId || c.resultId === sr.id
    );
    const baseCert: CertificateRecord = found
      ? found
      : {
          id: sr.certificateId || `cert_${sr.id}`,
          certificateNumber: `ALN-CERT-2026-${sr.id.slice(-4).toUpperCase()}`,
          resultId: sr.id,
          programId: sr.programId,
          programName: sr.programName,
          programCategory: sr.programCategory,
          programDate: sr.programDate,
          publicationDate: sr.publicationDate,
          studentUid: sr.studentUid,
          studentId: sr.studentId,
          studentName: sr.studentName,
          studentAvatar: sr.studentAvatar || currentUser.avatarUrl,
          studentDepartment: sr.studentDepartment,
          position: sr.position,
          grade: sr.grade,
          award: resolveAward(sr) || undefined,
          positionPoints: sr.positionPoints,
          gradePoints: sr.gradePoints,
          totalPoints: sr.totalPoints,
          authorizedByName: state.certificateSettings?.authorizedByName || 'SUPER ADMIN',
          authorizedByDesignation:
            state.certificateSettings?.authorizedByDesignation ||
            'Director General · AL-NIBRAS Class Union',
          unionName: state.certificateSettings?.unionName || 'AL-NIBRAS Class Union',
          qrVerificationCode: '',
          status: 'active',
          createdAt: sr.createdAt,
          updatedAt: sr.updatedAt,
        };
    const resolvedAvatar = resolveCertificateCandidateAvatar(
      { ...baseCert, studentAvatar: baseCert.studentAvatar || sr.studentAvatar || currentUser.avatarUrl },
      state
    );
    return {
      ...baseCert,
      studentAvatar: resolvedAvatar || undefined,
    };
  };

  if (mode === 'myCertificates') {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#0A2240] via-[#0F2D52] to-[#0A7C7E] text-white rounded-2xl p-6 sm:p-7 border border-[#14B8A6]/35 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <OfficialLogo
              branding={state.branding}
              placement="certificates"
              size="md"
              showText={false}
            />
            <div>
              <div className="inline-flex items-center gap-2 text-[#14B8A6] text-xs font-bold uppercase tracking-widest mb-1">
                <FileBadge className="w-4 h-4" /> Official Achievement Certificates
              </div>
              <h2 className="font-serif-display text-2xl font-bold">My Certificates</h2>
              <p className="text-slate-200 text-xs sm:text-sm mt-1">
                Preview and download your official A4 landscape AL-NIBRAS Class Union certificates with dynamic position badges.
              </p>
            </div>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-white/10 border border-[#14B8A6]/35 text-xs font-mono-tabular shrink-0">
            <span className="text-[#F58B00] font-bold">{myPublishedResults.length}</span> Certificate(s) Issued
          </div>
        </div>

        {myPublishedResults.length === 0 ? (
          <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-12 text-center">
            <Award className="w-10 h-10 text-[#0A7C7E] dark:text-[#14B8A6] mx-auto mb-3 opacity-75" />
            <h3 className="font-serif-display text-lg font-bold text-[#0A2240] dark:text-white">
              No Certificates Issued Yet
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
              When the Union Secretariat publishes program results for you, your official A4 certificates will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {myPublishedResults.map((sr) => {
              const cert = resolveCertificateForResult(sr);
              const badgeColor =
                sr.position === '1st Place'
                  ? 'bg-[#F58B00]/15 text-[#EA580C] border-[#F58B00] dark:text-[#F58B00]'
                  : sr.position === '2nd Place'
                  ? 'bg-slate-100 text-[#0A2240] border-slate-300 dark:bg-[#061325] dark:text-white dark:border-[#1E3A5F]'
                  : sr.position === '3rd Place'
                  ? 'bg-[#FFF7ED] text-[#EA580C] border-[#FED7AA] dark:bg-orange-950/30 dark:text-[#F58B00] dark:border-orange-800/50'
                  : 'bg-[#F8FAFC] text-[#334155] border-[#E2E8F0] dark:bg-[#061325] dark:text-[#CBD5E1] dark:border-[#1E3A5F]';
              const cleanPos = (sr.position || '').trim();
              const positionDisplay =
                cleanPos === '1st Place'
                  ? '1ST POSITION'
                  : cleanPos === '2nd Place'
                  ? '2ND POSITION'
                  : cleanPos === '3rd Place'
                  ? '3RD POSITION'
                  : !cleanPos || cleanPos.toLowerCase() === 'none'
                  ? 'NONE'
                  : cleanPos.toUpperCase();
              const cleanGrade = (sr.grade || '').trim();
              const gradeDisplay =
                !cleanGrade || cleanGrade.toLowerCase() === 'none'
                  ? 'None'
                  : `${cleanGrade} Grade`;

              const awardLabel = resolveAward(sr);

              return (
                <div
                  key={sr.id}
                  className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-[#0A7C7E] dark:hover:border-[#14B8A6] transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${badgeColor}`}
                      >
                        <Medal className="w-3.5 h-3.5" />
                        {positionDisplay}
                      </span>
                      <span className="text-[11px] font-mono-tabular text-[#64748B] dark:text-[#94A3B8]">
                        {cert.certificateNumber}
                      </span>
                    </div>

                    <h3 className="text-lg font-serif-display font-bold text-[#0A2240] dark:text-white">
                      {sr.programName}
                    </h3>

                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Category: <span className="font-semibold text-[#0A2240] dark:text-white">{sr.programCategory}</span> · Grade:{' '}
                      <span className="font-semibold text-[#0A2240] dark:text-white">
                        {gradeDisplay}
                      </span>
                    </p>

                    {awardLabel && (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FFF7ED] dark:bg-orange-950/30 border border-[#FED7AA] dark:border-orange-800/50 text-xs font-bold text-[#EA580C] dark:text-[#F58B00]">
                        <Award className="w-3.5 h-3.5 shrink-0" />
                        <span>Award: {awardLabel}</span>
                      </div>
                    )}

                    <p className="text-[11px] font-mono-tabular text-[#64748B] dark:text-[#94A3B8]">
                      Program Date: {sr.programDate} · Issued: {sr.publicationDate}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#1E3A5F] flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPreviewCertificate(cert)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] hover:bg-slate-100 dark:hover:bg-[#1E3A5F]/40 text-xs font-semibold text-[#0A2240] dark:text-white cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#0A7C7E] dark:text-[#14B8A6]" />
                      Preview Certificate
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const matchedProg = (state.programResults || []).find(
                          (pr) => pr.id === cert.programId
                        );
                        void downloadCertificateAsPdf(cert, state.certificateSettings, state.branding, {
                          fallbackVenue: matchedProg?.programVenue || matchedProg?.venue,
                          candidateAvatar: cert.studentAvatar,
                        });
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0A7C7E] hover:bg-[#086365] text-xs font-semibold text-white cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#F58B00]" />
                      Download PDF
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <CertificatePreviewModal
          certificate={previewCertificate}
          candidateAvatar={
            previewCertificate
              ? resolveCertificateCandidateAvatar(previewCertificate, state) || currentUser.avatarUrl
              : undefined
          }
          settings={state.certificateSettings}
          branding={state.branding}
          fallbackVenue={
            previewCertificate
              ? (state.programResults || []).find((pr) => pr.id === previewCertificate.programId)
                  ?.programVenue ||
                (state.programResults || []).find((pr) => pr.id === previewCertificate.programId)
                  ?.venue
              : undefined
          }
          onClose={() => setPreviewCertificate(null)}
        />
      </div>
    );
  }

  // Default mode: 'myResults' (MY RESULTS & ACHIEVEMENTS)
  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-[#0A2240] via-[#0F2D52] to-[#0A7C7E] text-white rounded-2xl p-6 sm:p-7 border border-[#14B8A6]/35 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <OfficialLogo
            branding={state.branding}
            placement="dashboard"
            size="md"
            showText={false}
          />
          <div>
            <div className="inline-flex items-center gap-2 text-[#14B8A6] text-xs font-bold uppercase tracking-widest mb-1">
              <Award className="w-4 h-4" /> Personal Scholastic Portfolio
            </div>
            <h2 className="font-serif text-2xl font-bold">My Results &amp; Achievement History</h2>
            <p className="text-slate-200 text-sm mt-1">
              View your individual program results, positions, grades, result points, and official certificates.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-3 bg-[#F58B00]/20 border border-[#F58B00]/60 rounded-xl px-4 py-3">
            <Award className="w-6 h-6 text-[#F58B00]" />
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#F58B00] font-bold">
                My Total Points
              </div>
              <div
                data-testid="student-results-total-points"
                className="font-mono text-xl font-extrabold text-white tabular-nums"
              >
                {myTotalPoints} pts
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-white/10 border border-[#14B8A6]/40 rounded-xl px-4 py-3">
            <Trophy className="w-6 h-6 text-[#14B8A6]" />
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-200">
                Published Achievements
              </div>
              <div className="font-mono text-xl font-bold text-white tabular-nums">
                {myPublishedResults.length} Program(s)
              </div>
            </div>
          </div>
        </div>
      </div>

      {myPublishedResults.length === 0 ? (
        <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-12 text-center">
          <Award className="w-10 h-10 text-[#0A7C7E] dark:text-[#14B8A6] mx-auto mb-3 opacity-75" />
          <h3 className="font-serif text-lg font-bold text-[#0A2240] dark:text-white">
            No Personal Results Published Yet
          </h3>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
            When the Union Secretariat publishes results for programs you participated in, your positions, grades, result points, and certificates will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5">
          {myPublishedResults.map((sr) => {
            const cert = resolveCertificateForResult(sr);
            const cleanPos = (sr.position || '').trim();
            const posDisplay =
              !cleanPos || cleanPos.toLowerCase() === 'none' ? 'None' : cleanPos;
            const cleanGrade = (sr.grade || '').trim();
            const gradeDisplay =
              !cleanGrade || cleanGrade.toLowerCase() === 'none'
                ? 'None'
                : `${cleanGrade} Grade`;
            const awardLabel = resolveAward(sr);
            return (
              <div
                key={sr.id}
                data-testid={`student-result-card-${sr.id}`}
                className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl p-6 shadow-xs hover:shadow-md transition-all"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-[#0A2240] text-[#F58B00] text-xs font-bold uppercase tracking-wider">
                        {sr.programCategory}
                      </span>
                      <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> Program Date: {sr.programDate}
                      </span>
                      <span className="text-xs font-mono text-[#0A7C7E] dark:text-[#14B8A6]">
                        · Published: {sr.publicationDate}
                      </span>
                    </div>

                    <h3 className="font-serif text-xl font-bold text-[#0A2240] dark:text-white">
                      {sr.programName}
                    </h3>

                    {sr.remarks && (
                      <p className="text-sm text-[#64748B] dark:text-[#94A3B8] italic">
                        &ldquo;{sr.remarks}&rdquo;
                      </p>
                    )}

                    {/* Individual Result Points Breakdown Pills */}
                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <div className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#061325] border border-[#14B8A6]/40 text-xs">
                        <span className="text-[#64748B] dark:text-[#94A3B8] font-semibold">Position: </span>
                        <span className="font-bold text-[#0A2240] dark:text-white">
                          {posDisplay}
                        </span>{' '}
                        <span className="font-mono font-bold text-[#0A7C7E] dark:text-[#14B8A6]">
                          ({sr.positionPoints} pts)
                        </span>
                      </div>

                      <div className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-xs">
                        <span className="text-[#64748B] dark:text-[#94A3B8] font-semibold">Grade: </span>
                        <span className="font-bold text-[#0A2240] dark:text-white">
                          {gradeDisplay}
                        </span>{' '}
                        <span className="font-mono font-bold text-emerald-800 dark:text-emerald-400">
                          ({sr.gradePoints} pts)
                        </span>
                      </div>

                      {awardLabel && (
                        <div className="px-3 py-1.5 rounded-lg bg-[#FFF7ED] dark:bg-orange-950/30 border border-[#FED7AA] dark:border-orange-800/60 text-xs inline-flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5 text-[#F58B00]" />
                          <span className="text-[#64748B] dark:text-[#94A3B8] font-semibold">Award:</span>
                          <span className="font-bold text-[#EA580C] dark:text-[#F58B00]">
                            {awardLabel}
                          </span>
                        </div>
                      )}

                      <div className="px-3.5 py-1.5 rounded-lg bg-[#0A2240] text-[#F58B00] text-xs font-mono font-bold tabular-nums">
                        Result Points: +{sr.totalPoints} pts
                      </div>
                    </div>
                  </div>

                  {/* Certificate Preview & Download Buttons */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#E2E8F0] dark:border-[#1E3A5F]">
                    <button
                      type="button"
                      onClick={() => setPreviewCertificate(cert)}
                      data-testid={`student-preview-cert-${sr.id}`}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] hover:bg-slate-100 dark:hover:bg-[#1E3A5F]/40 text-xs font-bold text-[#0A2240] dark:text-white uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4 text-[#0A7C7E] dark:text-[#14B8A6]" /> Preview Certificate
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const matchedProg = (state.programResults || []).find(
                          (pr) => pr.id === cert.programId
                        );
                        void downloadCertificateAsPdf(cert, state.certificateSettings, state.branding, {
                          fallbackVenue: matchedProg?.programVenue || matchedProg?.venue,
                          candidateAvatar: cert.studentAvatar,
                        });
                      }}
                      data-testid={`student-download-cert-${sr.id}`}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F58B00] hover:bg-[#EA580C] text-[#0A2240] text-xs font-bold uppercase tracking-wider transition-all shadow-sm cursor-pointer"
                    >
                      <Download className="w-4 h-4" /> Download Certificate
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CertificatePreviewModal
        certificate={previewCertificate}
        candidateAvatar={
          previewCertificate
            ? resolveCertificateCandidateAvatar(previewCertificate, state) || currentUser.avatarUrl
            : undefined
        }
        settings={state.certificateSettings}
        branding={state.branding}
        fallbackVenue={
          previewCertificate
            ? (state.programResults || []).find((pr) => pr.id === previewCertificate.programId)
                ?.programVenue ||
              (state.programResults || []).find((pr) => pr.id === previewCertificate.programId)
                ?.venue
            : undefined
        }
        onClose={() => setPreviewCertificate(null)}
      />
    </div>
  );
}

export default StudentResultsAndPointsView;
