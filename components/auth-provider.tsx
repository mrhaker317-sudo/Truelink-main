'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { UserProfile } from '@/lib/types';

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  isLoading: boolean;
  setSession: (user: UserProfile, token: string | null) => void;
  updateUser: (user: UserProfile) => void;
  logout: () => Promise<void>;
  authFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Check if a Supabase cookie-based session is already active on initial mount.
  useEffect(() => {
    let active = true;
    async function checkExistingSession() {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        if (active && res.ok) {
          const data = (await res.json()) as { user?: UserProfile };
          if (data.user) setUser(data.user);
        }
      } catch {
        // Unauthenticated
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void checkExistingSession();
    return () => {
      active = false;
    };
  }, []);

  const setSession = useCallback((nextUser: UserProfile, nextToken: string | null) => {
    setUser(nextUser);
    setToken(nextToken);
    setIsLoading(false);
  }, []);

  const updateUser = useCallback((nextUser: UserProfile) => {
    setUser(nextUser);
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network error on logout
    }
    setUser(null);
    setToken(null);
  }, []);

  const authFetch = useCallback(
    async (input: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      if (token && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (init?.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(input, {
        ...init,
        headers,
      });
    },
    [token]
  );

  const value = useMemo(
    () => ({
      user,
      token,
      isLoading,
      setSession,
      updateUser,
      logout,
      authFetch,
    }),
    [user, token, isLoading, setSession, updateUser, logout, authFetch]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
