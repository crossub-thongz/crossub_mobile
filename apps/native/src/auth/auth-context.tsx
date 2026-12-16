import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Alert, AppState } from 'react-native';

import {
  fetchCurrentUser,
  loginWithPassword,
  loginWithToken,
  logoutRemote,
  registerInspectorAccount,
  tryRefreshSession,
} from '@/src/api/client';
import {
  clearSession,
  loadStoredUser,
  markSessionStarted,
  readAccessToken,
  readRefreshToken,
  saveUser,
} from '@/src/auth/session';
import type { AuthUser } from '@/src/auth/types';
import { OFFLINE_FLUSH_TIMEOUT_MS } from '@/src/constants/auth';
import { clearRegistrationDraft } from '@/src/account/registration-draft';
import { wipeLocalInspectorData } from '@/src/offline/db';
import { flushOfflineWork } from '@/src/offline/sync';
import { unregisterInspectorPush } from '@/src/push/register-push';

export type AuthStatus = 'loading' | 'authed' | 'guest';

type AuthContextValue = {
  user: AuthUser | null;
  status: AuthStatus;
  login: (email: string, password: string) => Promise<void>;
  loginWithMagicLink: (token: string) => Promise<void>;
  register: (body: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function withFlushTimeout<T>(work: Promise<T>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), OFFLINE_FLUSH_TIMEOUT_MS);
      }),
    ]);
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function flushLocalWork(): Promise<void> {
  await withFlushTimeout(flushOfflineWork());
}

async function dropLocalInspectorData(email?: string | null): Promise<void> {
  const owner = email ?? (await loadStoredUser())?.email;
  await clearRegistrationDraft(owner).catch(() => undefined);
  await wipeLocalInspectorData().catch(() => undefined);
}

function confirmSwitchAccount(email: string): Promise<boolean> {
  const who = email.trim() || 'the current inspector';
  return new Promise((resolve) => {
    Alert.alert(
      'Switch inspector?',
      `This phone is signed in as ${who}. Continuing signs them out and removes their saved jobs from this phone.`,
      [
        { text: 'Stay signed in', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Sign out and continue', style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

export class MagicLinkDeclinedError extends Error {
  constructor() {
    super('Stayed signed in.');
    this.name = 'MagicLinkDeclinedError';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const loggingOutRef = useRef(false);
  const userRef = useRef(user);
  userRef.current = user;

  const finishLogout = useCallback(async () => {
    if (loggingOutRef.current) return;
    loggingOutRef.current = true;
    try {
      await flushLocalWork();
      await unregisterInspectorPush().catch(() => undefined);
      await logoutRemote();
      await dropLocalInspectorData(userRef.current?.email);
      setUser(null);
      setStatus('guest');
    } finally {
      loggingOutRef.current = false;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        setTimeout(resolve, ms);
      });

    const keepStored = (stored: AuthUser | null) => {
      if (!stored || cancelled) return false;
      setUser(stored);
      setStatus('authed');
      void flushLocalWork();
      return true;
    };

    (async () => {
      for (let attempt = 0; attempt < 4; attempt += 1) {
        const access = await readAccessToken();
        const refresh = await readRefreshToken();
        const stored = await loadStoredUser();
        if (cancelled) return;

        const storeDown = access.state === 'unavailable' || refresh.state === 'unavailable';
        if (storeDown) {
          if (attempt < 3) {
            await wait(200 * (attempt + 1));
            continue;
          }
          if (keepStored(stored)) return;
          if (!cancelled) setStatus('guest');
          return;
        }

        if (access.state === 'empty' && refresh.state === 'empty') {
          if (attempt < 2) {
            await wait(200);
            continue;
          }
          if (!cancelled) {
            setUser(null);
            setStatus('guest');
          }
          return;
        }

        if (access.state === 'empty' && refresh.state === 'value') {
          const refreshed = await tryRefreshSession();
          if (cancelled) return;
          if (refreshed === 'rejected') {
            await clearSession();
            setUser(null);
            setStatus('guest');
            return;
          }
          if (refreshed !== 'ok') {
            if (keepStored(stored)) return;
            setStatus('guest');
            return;
          }
        }

        try {
          const live = await fetchCurrentUser();
          if (cancelled) return;
          await saveUser(live);
          setUser(live);
          setStatus('authed');
          void flushLocalWork();
          return;
        } catch (err) {
          if (cancelled) return;
          const message = err instanceof Error ? err.message : '';
          const rejected = /session expired|sign in again/i.test(message);
          if (!rejected) {
            if (keepStored(stored)) return;
            setStatus('guest');
            return;
          }
          const refreshed = await tryRefreshSession();
          if (cancelled) return;
          if (refreshed === 'ok') {
            const live = await fetchCurrentUser().catch(() => stored);
            if (live) {
              await saveUser(live);
              setUser(live);
              setStatus('authed');
              void flushLocalWork();
              return;
            }
          }
          if (refreshed !== 'rejected') {
            if (keepStored(stored)) return;
            setStatus('guest');
            return;
          }
          await clearSession();
          setUser(null);
          setStatus('guest');
          return;
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (status === 'loading') return;
    let cancelled = false;

    const recoverGuest = async () => {
      if (cancelled || loggingOutRef.current) return;
      const access = await readAccessToken();
      const refresh = await readRefreshToken();
      if (cancelled || loggingOutRef.current) return;
      if (access.state !== 'value' && refresh.state !== 'value') return;
      if (refresh.state === 'value' && access.state !== 'value') {
        const refreshed = await tryRefreshSession();
        if (cancelled || refreshed === 'rejected') return;
      }
      const stored = await loadStoredUser();
      const live = await fetchCurrentUser().catch(() => stored);
      if (cancelled || !live) return;
      await saveUser(live);
      setUser(live);
      setStatus('authed');
      void flushLocalWork();
    };

    if (status === 'authed') {
      const sub = AppState.addEventListener('change', (state) => {
        if (state === 'active') void flushLocalWork();
      });
      return () => {
        cancelled = true;
        sub.remove();
      };
    }

    const timer = setTimeout(() => {
      void recoverGuest();
    }, 350);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void recoverGuest();
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
      sub.remove();
    };
  }, [status]);

  const login = useCallback(async (email: string, password: string) => {
    const next = await loginWithPassword(email, password);
    const live = await fetchCurrentUser().catch(() => next);
    await saveUser(live);
    await markSessionStarted();
    setUser(live);
    setStatus('authed');
    await flushLocalWork();
  }, []);

  const loginWithMagicLink = useCallback(async (token: string) => {
    const current = userRef.current;
    if (current) {
      const proceed = await confirmSwitchAccount(current.email);
      if (!proceed) throw new MagicLinkDeclinedError();
      await finishLogout();
    }
    const next = await loginWithToken(token);
    const live = await fetchCurrentUser().catch(() => next);
    await saveUser(live);
    await markSessionStarted();
    setUser(live);
    setStatus('authed');
    await flushLocalWork();
  }, [finishLogout]);

  const register = useCallback(
    async (body: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
    }) => {
      const next = await registerInspectorAccount(body);
      const live = await fetchCurrentUser().catch(() => next);
      await saveUser(live);
      await markSessionStarted();
      setUser(live);
      setStatus('authed');
      await flushLocalWork();
    },
    [],
  );

  const logout = useCallback(async () => {
    await finishLogout();
  }, [finishLogout]);

  const refreshUser = useCallback(async () => {
    const live = await fetchCurrentUser();
    await saveUser(live);
    setUser(live);
    setStatus('authed');
  }, []);

  const value = useMemo(
    () => ({ user, status, login, loginWithMagicLink, register, logout, refreshUser }),
    [user, status, login, loginWithMagicLink, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
