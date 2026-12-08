'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api';
import { Role, User } from './types';

export interface RegisterPendingResponse {
  requiresVerification: boolean;
  email: string;
  message: string;
}

interface AuthCtx {
  user: User | null;
  loading: boolean;
  isLoggingOut: boolean;
  login: (email: string, password: string, portal?: 'public' | 'admin' | 'super_admin') => Promise<User>;
  registerCandidate: (b: { name: string; email: string; password: string }) => Promise<RegisterPendingResponse>;
  registerCompany: (b: Record<string, unknown>) => Promise<RegisterPendingResponse>;
  verifyEmailToken: (token: string) => Promise<User>;
  resendVerification: (email: string) => Promise<{ message: string }>;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

const Ctx = createContext<AuthCtx>(null as unknown as AuthCtx);
export const useAuth = () => useContext(Ctx);

export const homeFor = (r: Role) => {
  if (r === 'super_admin') return '/superadmin';
  if (r === 'admin') return '/admin';
  if (r === 'company') return '/dashboard';
  return '/';
};

function setSessionCookies(token: string, role: Role) {
  if (typeof document === 'undefined') return;
  const maxAge = 7 * 24 * 60 * 60;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `jt_token=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
  document.cookie = `jt_role=${encodeURIComponent(role)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

function clearSessionCookies() {
  if (typeof document === 'undefined') return;
  document.cookie = 'jt_token=; Path=/; Max-Age=0; SameSite=Lax';
  document.cookie = 'jt_role=; Path=/; Max-Age=0; SameSite=Lax';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      clearSessionCookies();
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const r = await api<{ user: User }>('/auth/me');
      setSessionCookies(token, r.user.role);
      setUser(r.user);
      setIsLoggingOut(false);
    } catch {
      localStorage.removeItem('token');
      clearSessionCookies();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const save = useCallback((r: { token: string; user: User }) => {
    localStorage.setItem('token', r.token);
    setSessionCookies(r.token, r.user.role);
    setIsLoggingOut(false);
    setUser(r.user);
    return r.user;
  }, []);

  const login = (email: string, password: string, portal?: 'public' | 'admin' | 'super_admin') =>
    api<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: { email, password, portal },
    }).then(save);

  const registerCandidate = (b: { name: string; email: string; password: string }) =>
    api<RegisterPendingResponse>('/auth/register', { method: 'POST', body: b });

  const registerCompany = (b: Record<string, unknown>) =>
    api<RegisterPendingResponse>('/auth/register-company', {
      method: 'POST',
      body: b,
    });

  const verifyEmailToken = (token: string) =>
    api<{ token: string; user: User }>('/auth/verify-email', {
      method: 'POST',
      body: { token },
    }).then(save);

  const resendVerification = (email: string) =>
    api<{ message: string }>('/auth/resend-verification', {
      method: 'POST',
      body: { email },
    });

  const logout = () => {
    setIsLoggingOut(true);
    localStorage.removeItem('token');
    clearSessionCookies();
    setUser(null);
  };

  return (
    <Ctx.Provider
      value={{
        user,
        loading,
        isLoggingOut,
        login,
        registerCandidate,
        registerCompany,
        verifyEmailToken,
        resendVerification,
        refreshUser,
        logout,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}