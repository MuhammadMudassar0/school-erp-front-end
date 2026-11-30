'use client';

import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { authApi } from './api';
import { clearToken, getToken, setToken, subscribeToken } from './auth-token';
import type { LoginInput, RegisterInput, User } from './types';

const PUBLIC_PATHS = new Set(['/login', '/register']);

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function getServerSnapshot() {
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const token = useSyncExternalStore(subscribeToken, getToken, getServerSnapshot);
  const [user, setUser] = useState<User | null>(null);
  // Starts true so a page load with an existing token renders as "loading"
  // until /auth/me resolves; `effectiveLoading` below forces it to false
  // whenever there's no token, so a logged-out visit isn't stuck loading.
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  // No token -> nothing to fetch, so skip the effect entirely rather than
  // resetting state synchronously: `user`/`loading` below are derived to
  // null/false for that case without a setState call.
  useEffect(() => {
    if (!token) return;

    let active = true;

    authApi
      .me()
      .then((me) => {
        if (active) setUser(me);
      })
      .catch(() => {
        // request() already cleared the token on a 401; any other failure
        // (network, 500) just leaves the user signed out of this session.
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const effectiveUser = token ? user : null;
  const effectiveLoading = token ? loading : false;

  useEffect(() => {
    if (effectiveLoading) return;
    const isPublic = PUBLIC_PATHS.has(pathname);
    if (!token && !isPublic) {
      router.replace('/login');
    } else if (token && isPublic) {
      router.replace('/');
    }
  }, [token, effectiveLoading, pathname, router]);

  const login = useCallback(async (input: LoginInput) => {
    const tokens = await authApi.login(input);
    setToken(tokens.accessToken);
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    const tokens = await authApi.register(input);
    setToken(tokens.accessToken);
  }, []);

  const logout = useCallback(() => {
    clearToken();
  }, []);

  return (
    <AuthContext value={{ user: effectiveUser, loading: effectiveLoading, login, register, logout }}>
      {children}
    </AuthContext>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
