'use client';

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import {
  formatSupabaseUiError,
  getCurrentSupabaseSession,
  getSupabaseAccessToken,
  onSupabaseAuthStateChange,
  provisionStudentSupabaseAccount,
  signInWithSupabaseEmail,
  signInWithSupabaseGoogle,
  signOutSupabaseUser,
  SUPER_ADMIN_EMAIL,
  type SupabaseUser,
} from '@/lib/supabase';
import {
  isSupabaseAdminUser,
  loadPortalStateFromSupabase,
  resolveMatchedPortalUser,
  submitPublicContactToSupabase,
} from '@/lib/supabase-db';
import {
  broadcastPortalUpdate,
  subscribeToSupabaseRealtime,
  syncPortalMutationToSupabase,
} from '@/lib/supabase-sync';
import { applyPortalMutation } from '@/lib/portal-mutations';
import { getInitialPortalState } from '@/lib/seed-data';
import { PublicHomePage } from '@/components/PublicHomePage';
import type { FinancialReceiptRecord, PortalDatabaseState, UserProfile } from '@/lib/types';
import { CheckCircle2, AlertCircle, X, Cloud, Loader2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ALNIBRAS_EASE } from '@/components/MotionPrimitives';

const LoginModal = dynamic(
  () => import('@/components/LoginModal').then((m) => m.LoginModal),
  { ssr: false, loading: () => null }
);

const AdminPanel = dynamic(
  () => import('@/components/AdminPanel').then((m) => m.AdminPanel),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-[#061325] text-xs font-semibold text-[#0A7C7E] dark:text-[#14B8A6]">
        Loading Administrator Workspace...
      </div>
    ),
  }
);

const StudentPanel = dynamic(
  () => import('@/components/StudentPanel').then((m) => m.StudentPanel),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-[#061325] text-xs font-semibold text-[#0A7C7E] dark:text-[#14B8A6]">
        Loading Student Portal...
      </div>
    ),
  }
);

interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'error';
}

interface StoredPortalSessionMeta {
  uid: string;
  sessionToken?: string;
  csrfToken?: string;
  authMode?: 'legacy' | 'supabase';
}

const PORTAL_SESSION_STORAGE_KEY = 'alnibras_portal_session_v1';
const LEGACY_UID_STORAGE_KEY = 'alnibras_active_session_uid_v1';
const PORTAL_VIEW_STORAGE_KEY = 'alnibras_portal_view_active';

function readStoredPortalSession(): StoredPortalSessionMeta | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PORTAL_SESSION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredPortalSessionMeta;
      if (parsed && typeof parsed.uid === 'string' && parsed.uid.trim()) {
        return parsed;
      }
    }
    const uid = window.localStorage.getItem(LEGACY_UID_STORAGE_KEY);
    if (uid && uid.trim()) {
      return { uid: uid.trim(), authMode: 'legacy' };
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function writeStoredPortalSession(meta: StoredPortalSessionMeta): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PORTAL_SESSION_STORAGE_KEY, JSON.stringify(meta));
    window.localStorage.setItem(LEGACY_UID_STORAGE_KEY, meta.uid);
    window.localStorage.setItem(PORTAL_VIEW_STORAGE_KEY, '1');
  } catch {
    // Ignore storage quota errors
  }
}

function clearStoredPortalSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PORTAL_SESSION_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_UID_STORAGE_KEY);
    window.localStorage.removeItem(PORTAL_VIEW_STORAGE_KEY);
    window.localStorage.removeItem('alnibras_admin_active_tab_v1');
    window.localStorage.removeItem('alnibras_student_active_tab_v1');
  } catch {
    // Ignore storage quota errors
  }
}

const emptySubscribe = () => () => {};

function getHasSavedPortalSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const storedMeta = readStoredPortalSession();
    return (
      Boolean(storedMeta?.uid) &&
      window.localStorage.getItem(PORTAL_VIEW_STORAGE_KEY) !== '0'
    );
  } catch {
    return false;
  }
}

function getServerPortalSnapshot(): boolean {
  return false;
}

export default function AlNibrasPortalApp() {
  const [portalState, setPortalState] = useState<PortalDatabaseState>(getInitialPortalState);
  const [publicTotals, setPublicTotals] = useState<{
    totalStudentsCount: number;
    publicTotalIncome: number;
    publicTotalExpenses: number;
  }>({
    totalStudentsCount: 0,
    publicTotalIncome: 0,
    publicTotalExpenses: 0,
  });
  const [currentUserUid, setCurrentUserUid] = useState<string | null>(null);
  const [legacyUser, setLegacyUser] = useState<UserProfile | null>(null);
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);
  const [authMode, setAuthMode] = useState<'none' | 'supabase' | 'legacy'>('none');
  const [viewMode, setViewMode] = useState<'public' | 'portal'>('public');
  const hasSavedPortalMeta = useSyncExternalStore(
    emptySubscribe,
    getHasSavedPortalSnapshot,
    getServerPortalSnapshot
  );
  const [sessionRestoredDone, setSessionRestoredDone] = useState<boolean>(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const authModeRef = useRef(authMode);
  const currentUserUidRef = useRef<string | null>(currentUserUid);
  const viewModeRef = useRef(viewMode);
  const supabaseUserRef = useRef<SupabaseUser | null>(null);
  const sessionMetaRef = useRef<StoredPortalSessionMeta | null>(null);
  const serverVersionRef = useRef<number>(1);
  const isRefreshingRef = useRef<boolean>(false);
  const pendingRefreshRef = useRef<boolean>(false);
  const lastLocalMutationAtRef = useRef<number>(0);

  useEffect(() => {
    authModeRef.current = authMode;
  }, [authMode]);

  useEffect(() => {
    currentUserUidRef.current = currentUserUid;
  }, [currentUserUid]);

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  const computeTotalsFromState = useCallback((st: PortalDatabaseState) => ({
    totalStudentsCount: (st.users || []).filter(
      (u) => u.role === 'student' && u.status === 'active'
    ).length,
    publicTotalIncome: (st.income || []).reduce(
      (sum, item) => sum + (Number(item.amount) || 0),
      0
    ),
    publicTotalExpenses: (st.expenses || []).reduce(
      (sum, item) => sum + (Number(item.amount) || 0),
      0
    ),
  }), []);

  const getAuthHeaders = useCallback(async (extra: Record<string, string> = {}) => {
    const headers: Record<string, string> = { ...extra };
    const storedMeta = sessionMetaRef.current || readStoredPortalSession();
    if (storedMeta?.sessionToken) {
      headers['x-portal-session'] = storedMeta.sessionToken;
    }
    if (storedMeta?.csrfToken) {
      headers['x-csrf-token'] = storedMeta.csrfToken;
    }
    if (supabaseUserRef.current) {
      const token = await getSupabaseAccessToken().catch(() => null);
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }
    return headers;
  }, []);

  const showToast = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-1), { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const hydrateFromSupabase = useCallback(
    async (supaUser: SupabaseUser | null, switchToPortalIfMatched = false) => {
      if (authModeRef.current === 'legacy' && !switchToPortalIfMatched) {
        return;
      }
      try {
        const result = await loadPortalStateFromSupabase(supaUser);

        if (supaUser) {
          const isAdmin = await isSupabaseAdminUser(supaUser);
          const isVerified = Boolean(supaUser.email_confirmed_at || supaUser.confirmed_at);

          if (!isAdmin && supaUser.email?.toLowerCase() === SUPER_ADMIN_EMAIL && !isVerified) {
            await signOutSupabaseUser();
            if (authModeRef.current !== 'legacy') {
              setCurrentUserUid(null);
              setAuthMode('none');
              setViewMode('public');
            }
            if (switchToPortalIfMatched) {
              showToast(
                'Admin email is not verified yet in Supabase Auth. Please use Google Sign-In or verify your email link.',
                'error'
              );
            }
            return;
          }

          const matched = await resolveMatchedPortalUser(supaUser, result.state.users, isAdmin);
          if (matched) {
            setPortalState(result.state);
            setPublicTotals(result.publicTotals);
            setCurrentUserUid(matched.uid);
            setLegacyUser(null);
            setAuthMode('supabase');
            writeStoredPortalSession({
              ...(sessionMetaRef.current || {}),
              uid: matched.uid,
              authMode: 'supabase',
            });
            sessionMetaRef.current = readStoredPortalSession();
            if (switchToPortalIfMatched) {
              setViewMode('portal');
              try {
                window.localStorage.setItem(PORTAL_VIEW_STORAGE_KEY, '1');
              } catch {
                // Ignore storage quota error
              }
            }
          } else if (authModeRef.current !== 'legacy' && !currentUserUidRef.current) {
            // Only apply public state if no active authenticated user exists; never wipe an active session
            setPortalState(result.state);
            setPublicTotals(result.publicTotals);
            setCurrentUserUid(null);
            setAuthMode('none');
          }
        } else if (authModeRef.current !== 'legacy' && !currentUserUidRef.current) {
          setPortalState(result.state);
          setPublicTotals(result.publicTotals);
          setCurrentUserUid(null);
          setAuthMode('none');
        }
      } catch (err) {
        console.error('Supabase hydration failed:', err);
      } finally {
        setSessionRestoredDone(true);
      }
    },
    [showToast]
  );

  const refreshPortalSilently = useCallback(
    async (forceFullFetch = true, bypassCooldown = false, isFreshSignal = false) => {
      if (isRefreshingRef.current) {
        if (forceFullFetch) {
          pendingRefreshRef.current = true;
        }
        return;
      }
      // Avoid redundant SSE/Realtime echo reloads immediately after this client's own mutation
      if (
        forceFullFetch &&
        !bypassCooldown &&
        Date.now() - lastLocalMutationAtRef.current < 1200
      ) {
        return;
      }

      isRefreshingRef.current = true;
      let nextForceFull = forceFullFetch;
      let nextFreshSignal = isFreshSignal;

      try {
        while (true) {
          try {
            let shouldFetchFull = true;
            let fetchFreshSignal = nextFreshSignal;

            if (!nextForceFull) {
              const verRes = await fetch('/api/portal?versionOnly=1', { cache: 'no-store' });
              if (verRes.ok) {
                const verData = (await verRes.json()) as { ok?: boolean; version?: number };
                if (verData.ok && typeof verData.version === 'number') {
                  if (verData.version === serverVersionRef.current) {
                    shouldFetchFull = false;
                  } else {
                    serverVersionRef.current = verData.version;
                    fetchFreshSignal = true;
                  }
                }
              }
            }

            if (shouldFetchFull) {
              const storedMeta = sessionMetaRef.current || readStoredPortalSession();
              const activeActorUid = currentUserUidRef.current || storedMeta?.uid || '';
              const queryParts: string[] = [];
              if (activeActorUid) {
                queryParts.push(`actorUid=${encodeURIComponent(activeActorUid)}`);
              }
              if (fetchFreshSignal) {
                queryParts.push('fresh=1');
              }
              const querySuffix = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';

              const headers = await getAuthHeaders();
              const res = await fetch(`/api/portal${querySuffix}`, {
                cache: 'no-store',
                headers,
              });
              if (res.ok) {
                const data = (await res.json()) as {
                  ok?: boolean;
                  version?: number;
                  user?: UserProfile | null;
                  state?: PortalDatabaseState;
                };
                if (data.ok && data.state) {
                  // If an active logged-in user is already mounted and server returned no user (e.g. transient miss),
                  // do not overwrite their authenticated portalState with public-scoped state.
                  if (!(currentUserUidRef.current && !data.user)) {
                    if (typeof data.version === 'number') {
                      serverVersionRef.current = data.version;
                    }
                    setPortalState(data.state);
                    setPublicTotals(computeTotalsFromState(data.state));

                    if (data.user) {
                      const effectiveAuthMode = storedMeta?.authMode || 'legacy';
                      if (authModeRef.current === 'legacy') {
                        setLegacyUser(data.user);
                      } else if (authModeRef.current === 'none') {
                        if (effectiveAuthMode === 'legacy' || !supabaseUserRef.current) {
                          setLegacyUser(data.user);
                          setAuthMode('legacy');
                        }
                        setCurrentUserUid(data.user.uid);
                      }
                      if (typeof window !== 'undefined') {
                        try {
                          const viewFlag = window.localStorage.getItem(PORTAL_VIEW_STORAGE_KEY);
                          if (viewFlag !== '0') {
                            window.localStorage.setItem(PORTAL_VIEW_STORAGE_KEY, '1');
                            setViewMode('portal');
                          }
                        } catch {
                          // Ignore storage error
                        }
                      }
                    }
                  }
                }
              }
            }
          } catch {
            // Silent background sync — keep current UI state intact
          }

          if (pendingRefreshRef.current) {
            pendingRefreshRef.current = false;
            nextForceFull = true;
            nextFreshSignal = true;
            continue;
          }
          break;
        }
      } finally {
        isRefreshingRef.current = false;
        setSessionRestoredDone(true);
      }
    },
    [computeTotalsFromState, getAuthHeaders]
  );

  useEffect(() => {
    const storedMeta = readStoredPortalSession();
    sessionMetaRef.current = storedMeta;

    void refreshPortalSilently(true, true, false);

    void getCurrentSupabaseSession().then((session) => {
      const user = session?.user ?? null;
      supabaseUserRef.current = user;
      setSupabaseUser(user);
      if (user && storedMeta?.authMode !== 'legacy' && authModeRef.current !== 'legacy') {
        void hydrateFromSupabase(user, true);
      }
    });

    const unsubAuth = onSupabaseAuthStateChange((event, session) => {
      const nextUser = session?.user ?? null;
      supabaseUserRef.current = nextUser;
      setSupabaseUser(nextUser);

      if (authModeRef.current === 'legacy' || sessionMetaRef.current?.authMode === 'legacy') {
        return;
      }

      if (nextUser && event === 'SIGNED_IN') {
        if (!currentUserUidRef.current) {
          void hydrateFromSupabase(nextUser, true);
        } else {
          void refreshPortalSilently(true, true, true);
        }
      } else if (nextUser && event === 'TOKEN_REFRESHED') {
        void refreshPortalSilently(true, true, true);
      } else if (!nextUser && event === 'SIGNED_OUT' && authModeRef.current === 'supabase') {
        clearStoredPortalSession();
        sessionMetaRef.current = null;
        setCurrentUserUid(null);
        setAuthMode('none');
        setViewMode('public');
        void refreshPortalSilently(true, true, false);
      }
    });

    const unsubRealtime = subscribeToSupabaseRealtime(() => {
      void refreshPortalSilently(true, false, true);
    });

    // Server-Sent Events (SSE) for zero-reload automatic updates across all clients
    let eventSource: EventSource | null = null;
    if (typeof window !== 'undefined' && 'EventSource' in window) {
      eventSource = new EventSource('/api/portal/events');
      const handleSseUpdate = (evt: MessageEvent) => {
        try {
          const parsed = JSON.parse(evt.data) as { type?: string; version?: number };
          if (
            typeof parsed.version === 'number' &&
            parsed.version === serverVersionRef.current
          ) {
            return;
          }
          void refreshPortalSilently(true, false, true);
        } catch {
          void refreshPortalSilently(true, false, true);
        }
      };
      const handleSseReady = (evt: MessageEvent) => {
        try {
          const parsed = JSON.parse(evt.data) as { version?: number };
          if (typeof parsed.version === 'number') {
            if (serverVersionRef.current > 1 && parsed.version !== serverVersionRef.current) {
              void refreshPortalSilently(true, false, true);
            }
            serverVersionRef.current = parsed.version;
          }
        } catch {
          // Ignore malformed ready frame
        }
      };
      eventSource.addEventListener('update', handleSseUpdate);
      eventSource.addEventListener('ready', handleSseReady);
      eventSource.onmessage = handleSseUpdate;
    }

    // Same-browser cross-tab BroadcastChannel listener
    let tabChannel: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      tabChannel = new BroadcastChannel('alnibras_portal_tab_sync');
      tabChannel.onmessage = () => {
        void refreshPortalSilently(true, false, true);
      };
    }

    const handleVisibilityOrFocus = () => {
      if (!document.hidden) {
        void refreshPortalSilently(false);
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    const versionPollTimer = window.setInterval(() => {
      if (!document.hidden) {
        void refreshPortalSilently(false);
      }
    }, 3000);

    const handlePageUnload = () => {
      eventSource?.close();
      tabChannel?.close();
    };
    window.addEventListener('pagehide', handlePageUnload);
    window.addEventListener('beforeunload', handlePageUnload);

    return () => {
      unsubAuth();
      unsubRealtime();
      eventSource?.close();
      tabChannel?.close();
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('pagehide', handlePageUnload);
      window.removeEventListener('beforeunload', handlePageUnload);
      window.clearInterval(versionPollTimer);
    };
  }, [hydrateFromSupabase, refreshPortalSilently]);

  const currentUser: UserProfile | null =
    authMode === 'legacy' && legacyUser
      ? portalState.users.find((u) => u.uid === legacyUser.uid) || legacyUser
      : currentUserUid
      ? portalState.users.find((u) => u.uid === currentUserUid) || legacyUser || null
      : null;

  const restoringSession = hasSavedPortalMeta && !sessionRestoredDone && !currentUser;

  const handleLoginSubmit = async (
    username: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'LOGIN',
          username,
          password,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        version?: number;
        sessionToken?: string;
        csrfToken?: string;
        user?: UserProfile;
        state?: PortalDatabaseState;
      };

      if (!data.ok || !data.user) {
        return { ok: false, error: data.error || 'Invalid username or password.' };
      }

      lastLocalMutationAtRef.current = Date.now();
      if (typeof data.version === 'number') {
        serverVersionRef.current = data.version;
      }
      if (data.state) {
        setPortalState(data.state);
        setPublicTotals(computeTotalsFromState(data.state));
      }
      const nextMeta: StoredPortalSessionMeta = {
        uid: data.user.uid,
        sessionToken: data.sessionToken,
        csrfToken: data.csrfToken,
        authMode: 'legacy',
      };
      sessionMetaRef.current = nextMeta;
      writeStoredPortalSession(nextMeta);
      setLegacyUser(data.user);
      setCurrentUserUid(data.user.uid);
      setAuthMode('legacy');
      setSessionRestoredDone(true);
      setLoginModalOpen(false);
      setViewMode('portal');
      showToast(`Signed in as ${data.user.fullName}`, 'success');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error during authentication.' };
    }
  };

  const handleGoogleLogin = async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await signInWithSupabaseGoogle();
      if (res.error) {
        return { ok: false, error: res.error };
      }
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: formatSupabaseUiError(err),
      };
    }
  };

  const handleEmailPasswordLogin = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const { user, session, error } = await signInWithSupabaseEmail(email, password);
      if (error || !user) {
        return { ok: false, error: error || 'Supabase Email/Password sign-in failed.' };
      }

      // Exchange verified Supabase token for a server portal session token/cookie as well
      let issuedToken: string | undefined;
      let issuedCsrf: string | undefined;
      let serverMatchedUser: UserProfile | undefined;
      let serverState: PortalDatabaseState | undefined;
      if (session?.access_token) {
        try {
          const exchangeRes = await fetch('/api/portal', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'GOOGLE_LOGIN',
              accessToken: session.access_token,
            }),
          });
          if (exchangeRes.ok) {
            const exchangeJson = (await exchangeRes.json()) as {
              ok?: boolean;
              user?: UserProfile;
              state?: PortalDatabaseState;
              sessionToken?: string;
              csrfToken?: string;
            };
            if (exchangeJson.ok && exchangeJson.user) {
              serverMatchedUser = exchangeJson.user;
              serverState = exchangeJson.state;
              issuedToken = exchangeJson.sessionToken;
              issuedCsrf = exchangeJson.csrfToken;
            }
          }
        } catch {
          // Non-fatal fallback to Supabase client hydration below
        }
      }

      const isAdmin = await isSupabaseAdminUser(user);
      const loaded = serverState ? null : await loadPortalStateFromSupabase(user);
      const activeState = serverState || loaded!.state;
      const matched =
        serverMatchedUser ||
        (await resolveMatchedPortalUser(user, activeState.users, isAdmin));

      if (!matched) {
        await signOutSupabaseUser();
        return {
          ok: false,
          error:
            'Account authenticated with Supabase, but no active Al-Nibras student or faculty profile is linked to this email.',
        };
      }

      const nextMeta: StoredPortalSessionMeta = {
        uid: matched.uid,
        sessionToken: issuedToken,
        csrfToken: issuedCsrf,
        authMode: 'supabase',
      };
      sessionMetaRef.current = nextMeta;
      writeStoredPortalSession(nextMeta);

      supabaseUserRef.current = user;
      setSupabaseUser(user);
      setPortalState(activeState);
      setPublicTotals(loaded ? loaded.publicTotals : computeTotalsFromState(activeState));
      setCurrentUserUid(matched.uid);
      setLegacyUser(matched);
      setAuthMode('supabase');
      setSessionRestoredDone(true);
      setLoginModalOpen(false);
      setViewMode('portal');
      showToast(`Signed in to Supabase as ${matched.fullName}`, 'success');
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: formatSupabaseUiError(err),
      };
    }
  };

  const handleLogout = async () => {
    const activeUid = currentUserUidRef.current;
    const authHeaders = await getAuthHeaders({ 'Content-Type': 'application/json' });
    clearStoredPortalSession();
    sessionMetaRef.current = null;
    supabaseUserRef.current = null;
    setSupabaseUser(null);
    setLegacyUser(null);
    setCurrentUserUid(null);
    setAuthMode('none');
    setSessionRestoredDone(true);
    setCloudSyncStatus('idle');
    setViewMode('public');
    showToast('You have been logged out securely', 'success');

    if (activeUid) {
      void fetch('/api/portal', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ action: 'LOGOUT', actorUid: activeUid }),
      }).catch(() => undefined);
    }
    await signOutSupabaseUser();
  };

  const handleMutate = async (
    payload: Record<string, unknown>
  ): Promise<{ ok: boolean; error?: string; receipt?: FinancialReceiptRecord }> => {
    if (!currentUser) {
      return { ok: false, error: 'Not authenticated' };
    }

    const previousState = portalState;
    lastLocalMutationAtRef.current = Date.now();
    setCloudSyncStatus('syncing');

    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/portal', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...payload,
          actorUid: currentUser.uid,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        version?: number;
        state?: PortalDatabaseState;
        receipt?: FinancialReceiptRecord;
        syncedToSupabase?: boolean;
        syncWarning?: string;
      };

      if (!data.ok) {
        setCloudSyncStatus('idle');
        return { ok: false, error: data.error || 'Operation failed' };
      }

      lastLocalMutationAtRef.current = Date.now();
      if (typeof data.version === 'number') {
        serverVersionRef.current = data.version;
      }

      if (data.state) {
        setPortalState(data.state);
        setPublicTotals(computeTotalsFromState(data.state));
      }

      if (
        payload.action === 'CREATE_STUDENT' &&
        typeof payload.contactEmail === 'string' &&
        payload.contactEmail.includes('@') &&
        typeof payload.password === 'string' &&
        payload.password.length >= 6
      ) {
        void provisionStudentSupabaseAccount({
          email: payload.contactEmail,
          password: payload.password,
          displayName: String(payload.fullName || ''),
        }).catch(() => undefined);
      }

      if (data.syncWarning) {
        setCloudSyncStatus('error');
        showToast(data.syncWarning, 'error');
      } else if (data.syncedToSupabase) {
        setCloudSyncStatus('synced');
      } else if (supabaseUser && data.state) {
        const clientSync = await syncPortalMutationToSupabase(previousState, data.state).catch(
          () => ({ syncedCount: 0, schemaMissing: false, warning: undefined })
        );
        if (clientSync.warning) {
          setCloudSyncStatus('error');
          showToast(clientSync.warning, 'error');
        } else {
          setCloudSyncStatus(clientSync.syncedCount > 0 ? 'synced' : 'idle');
        }
      } else {
        setCloudSyncStatus('idle');
      }

      const actionStr = String(payload.action || '');
      void broadcastPortalUpdate(actionStr.includes('CHAT') ? 'chat' : 'portal');

      return { ok: true, receipt: data.receipt };
    } catch (networkErr) {
      // Offline / API fallback when direct Supabase user session is active
      if (supabaseUser) {
        const mutationResult = applyPortalMutation(previousState, payload, currentUser);
        if (!mutationResult.ok || !mutationResult.state) {
          setCloudSyncStatus('idle');
          return { ok: false, error: mutationResult.error || 'Operation rejected' };
        }
        const nextState = mutationResult.state;
        setPortalState(nextState);
        try {
          const syncResult = await syncPortalMutationToSupabase(previousState, nextState);
          if (syncResult.warning) {
            setCloudSyncStatus('error');
            showToast(syncResult.warning, 'error');
          } else {
            setCloudSyncStatus('synced');
          }
          return { ok: true, receipt: mutationResult.receipt };
        } catch (err) {
          setPortalState(previousState);
          setCloudSyncStatus('error');
          const msg = formatSupabaseUiError(err);
          showToast(msg, 'error');
          return { ok: false, error: msg };
        }
      }
      setCloudSyncStatus('error');
      return {
        ok: false,
        error: networkErr instanceof Error ? networkErr.message : 'Network error while saving changes.',
      };
    }
  };

  const handlePublicContact = async (payload: {
    senderName: string;
    senderEmail: string;
    subject: string;
    body: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await submitPublicContactToSupabase(payload);
      if (!res.ok) {
        return { ok: false, error: res.error || 'Could not submit inquiry to Supabase.' };
      }
      showToast('Message delivered to the Al-Nibras Union Office (Supabase)', 'success');
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Could not submit inquiry to Supabase.',
      };
    }
  };

  const totalStudentsCount =
    publicTotals.totalStudentsCount ||
    portalState.users.filter((u) => u.role === 'student').length ||
    (portalState.studentPoints ? portalState.studentPoints.length : 0);

  return (
    <div className="min-h-screen relative bg-white dark:bg-[#061325] text-[#0F172A] dark:text-[#F8FAFC] transition-colors">
      {/* Subtle Supabase Sync Status Pill (when in Portal view) */}
      <AnimatePresence>
        {viewMode === 'portal' && cloudSyncStatus !== 'idle' && (
          <motion.div
            key="cloud-sync-pill"
            initial={{ opacity: 0, y: 12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.94 }}
            transition={{ duration: 0.22, ease: ALNIBRAS_EASE }}
            aria-live="polite"
            data-testid="cloud-sync-status"
            className={`fixed bottom-5 left-5 z-50 flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold border shadow-md backdrop-blur-md ${
              cloudSyncStatus === 'syncing'
                ? 'bg-white/95 dark:bg-[#0D1F38]/95 text-[#0A7C7E] dark:text-[#14B8A6] border-[#0A7C7E]/30'
                : cloudSyncStatus === 'synced'
                ? 'bg-[#0A2240] text-white border-[#0A7C7E]/60'
                : 'bg-[#DC2626] text-white border-red-200'
            }`}
          >
            {cloudSyncStatus === 'syncing' ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Saving to Supabase...</span>
              </>
            ) : cloudSyncStatus === 'synced' ? (
              <>
                <Cloud className="w-3.5 h-3.5 text-[#14B8A6]" />
                <span>Saved to Supabase</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-red-100" />
                <span>Supabase Sync Error</span>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast Notification Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-20 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, x: 24, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 20, scale: 0.95 }}
              transition={{ duration: 0.22, ease: ALNIBRAS_EASE }}
              className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-lg border text-xs font-medium ${
                toast.type === 'success'
                  ? 'bg-[#0A2240] text-white border-[#0A7C7E]'
                  : 'bg-[#DC2626] text-white border-red-200'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {toast.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-100 shrink-0" />
                )}
                <span>{toast.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                aria-label="Dismiss notification"
                className="text-white/70 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Main View Switcher (Instant Zero-Delay Switching & Session Restore Guard) */}
      {restoringSession && !currentUser ? (
        <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-white dark:bg-[#061325] text-xs font-semibold text-[#0A7C7E] dark:text-[#14B8A6]">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span>Restoring your Al-Nibras portal session...</span>
        </div>
      ) : viewMode === 'portal' && currentUser ? (
        currentUser.role === 'admin' ? (
          <AdminPanel
            currentUser={currentUser}
            state={portalState}
            onMutate={handleMutate}
            onLogout={handleLogout}
            onSwitchToPublic={() => {
              try {
                window.localStorage.setItem(PORTAL_VIEW_STORAGE_KEY, '0');
              } catch {
                // Ignore storage error
              }
              setViewMode('public');
            }}
            onRealtimeSync={() => void refreshPortalSilently(true, true, true)}
            showToast={showToast}
          />
        ) : (
          <StudentPanel
            currentUser={currentUser}
            state={portalState}
            onMutate={handleMutate}
            onLogout={handleLogout}
            onSwitchToPublic={() => {
              try {
                window.localStorage.setItem(PORTAL_VIEW_STORAGE_KEY, '0');
              } catch {
                // Ignore storage error
              }
              setViewMode('public');
            }}
            onRealtimeSync={() => void refreshPortalSilently(true, true, true)}
            showToast={showToast}
          />
        )
      ) : (
        <PublicHomePage
          settings={portalState.settings}
          branding={portalState.branding}
          homepageConfig={portalState.homepageConfig}
          slideshow={portalState.slideshow}
          committeeMembers={portalState.committeeMembers}
          programResults={portalState.programResults}
          studentResults={portalState.studentResults}
          courses={portalState.courses}
          income={portalState.income}
          expenses={portalState.expenses}
          publicTotalIncome={publicTotals.publicTotalIncome}
          publicTotalExpenses={publicTotals.publicTotalExpenses}
          announcements={portalState.announcements}
          notices={portalState.notices}
          gallery={portalState.gallery}
          totalStudentsCount={totalStudentsCount}
          currentUser={currentUser}
          onOpenLogin={() => setLoginModalOpen(true)}
          onEnterPortal={() => {
            try {
              window.localStorage.setItem('alnibras_portal_view_active', '1');
            } catch {
              // Ignore storage error
            }
            setViewMode('portal');
          }}
          onSubmitPublicContact={handlePublicContact}
        />
      )}

      {/* Login Modal */}
      <LoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onLoginSubmit={handleLoginSubmit}
        onGoogleLogin={handleGoogleLogin}
        onEmailPasswordLogin={handleEmailPasswordLogin}
        branding={portalState.branding}
      />
    </div>
  );
}
