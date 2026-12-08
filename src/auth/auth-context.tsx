import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { can, type Permission, type Role } from '@/auth/permissions';
import { clearToken, getToken, setToken } from '@/auth/token-storage';
import { api, ApiError } from '@/lib/api';

export type User = {
  id: string;
  username: string;
  email: string;
  role: Role;
  permissions: readonly Permission[];
  mustChangePassword: boolean;
  twoFactorEnabled: boolean;
};

type Session = { token: string; user: User };
type LoginResult = { mfaRequired: true; mfaToken: string } | { mfaRequired: false };

type AuthContextValue = {
  status: 'loading' | 'signedOut' | 'signedIn';
  user: User | null;
  /** Step 1. If 2FA is on, returns an mfaToken to pass to verifyTwoFactor. */
  signIn: (username: string, password: string) => Promise<LoginResult>;
  /** Step 2 (2FA only): authenticator code or recovery code. */
  verifyTwoFactor: (mfaToken: string, code: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Signed-in API call (GET without a body, POST with one, unless method is given); signs out on 401. */
  request: <T>(path: string, body?: unknown, method?: 'GET' | 'POST' | 'PUT' | 'DELETE') => Promise<T>;
  setUser: (user: User) => void;
  /** One-time message for the next screen (e.g. "Password changed"). */
  notice: string | null;
  showNotice: (message: string) => void;
  clearNotice: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthContextValue['status']>('loading');
  const [session, setSession] = useState<Session | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const clearNotice = useCallback(() => setNotice(null), []);

  const endSession = useCallback(async () => {
    await clearToken();
    setSession(null);
    setNotice(null);
    setStatus('signedOut');
  }, []);

  const startSession = useCallback(async (token: string, user: User) => {
    await setToken(token);
    setSession({ token, user });
    setStatus('signedIn');
  }, []);

  // Restore a saved session on launch.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const token = await getToken();
      if (!token) return setStatus('signedOut');
      try {
        const { user } = await api<{ user: User }>('/api/auth/me', { token });
        if (!cancelled) {
          setSession({ token, user });
          setStatus('signedIn');
        }
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) await clearToken();
        if (!cancelled) setStatus('signedOut');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback<AuthContextValue['signIn']>(
    async (username, password) => {
      const res = await api<{ mfaRequired?: boolean; mfaToken?: string; token?: string; user?: User }>(
        '/api/auth/login',
        { method: 'POST', body: { username, password } }
      );
      if (res.mfaRequired && res.mfaToken) return { mfaRequired: true, mfaToken: res.mfaToken };
      await startSession(res.token!, res.user!);
      return { mfaRequired: false };
    },
    [startSession]
  );

  const verifyTwoFactor = useCallback<AuthContextValue['verifyTwoFactor']>(
    async (mfaToken, code) => {
      const res = await api<Session>('/api/auth/verify-2fa', { method: 'POST', body: { mfaToken, code } });
      await startSession(res.token, res.user);
    },
    [startSession]
  );

  const signOut = useCallback(async () => {
    const token = session?.token;
    await endSession();
    if (token) await api('/api/auth/logout', { method: 'POST', token }).catch(() => {});
  }, [session, endSession]);

  const request = useCallback(
    async <T,>(path: string, body?: unknown, method?: 'GET' | 'POST' | 'PUT' | 'DELETE'): Promise<T> => {
      try {
        return await api<T>(path, {
          method: method ?? (body === undefined ? 'GET' : 'POST'),
          body,
          token: session?.token,
        });
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) await endSession();
        throw e;
      }
    },
    [session, endSession]
  );

  const setUser = useCallback((user: User) => {
    setSession((s) => (s ? { ...s, user } : s));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user: session?.user ?? null,
      signIn,
      verifyTwoFactor,
      signOut,
      request,
      setUser,
      notice,
      showNotice: setNotice,
      clearNotice,
    }),
    [status, session, signIn, verifyTwoFactor, signOut, request, setUser, notice, clearNotice]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

/** For screens that only render when signed in. */
export function useUser(): User {
  const { user } = useAuth();
  if (!user) throw new Error('useUser called while signed out');
  return user;
}

/** Whether the signed-in user's role grants a permission (for showing/hiding UI only). */
export function useCan(permission: Permission): boolean {
  const { user } = useAuth();
  return can(user?.role, permission);
}
