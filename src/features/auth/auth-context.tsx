import { createContext, useContext, useEffect, useMemo, useState } from "react";

import { apiClient } from "@/lib/api/client";
import type { TokenPair, User } from "@/lib/api/types";

const AUTH_STORAGE_KEY = "endpoint-tracker-auth";

interface AuthState {
  accessToken: string;
  refreshToken: string;
  user: User;
}

interface AuthContextValue {
  auth: AuthState | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function normalizeAuth(tokens: TokenPair): AuthState {
  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    user: tokens.user
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }): JSX.Element {
  const [auth, setAuth] = useState<AuthState | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return;
    }
    try {
      const parsed = JSON.parse(raw) as AuthState;
      setAuth(parsed);
      apiClient.setAccessToken(parsed.accessToken);
    } catch {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  }, []);

  const persist = (nextAuth: AuthState | null): void => {
    setAuth(nextAuth);
    if (nextAuth) {
      apiClient.setAccessToken(nextAuth.accessToken);
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextAuth));
      return;
    }

    apiClient.setAccessToken(null);
    localStorage.removeItem(AUTH_STORAGE_KEY);
  };

  const login = async (email: string, password: string): Promise<void> => {
    const tokens = await apiClient.login({ email, password });
    persist(normalizeAuth(tokens));
  };

  const register = async (email: string, password: string, fullName?: string): Promise<void> => {
    const tokens = await apiClient.register({ email, password, full_name: fullName });
    persist(normalizeAuth(tokens));
  };

  const refreshSession = async (): Promise<boolean> => {
    if (!auth?.refreshToken) {
      return false;
    }

    try {
      const tokens = await apiClient.refresh(auth.refreshToken);
      persist(normalizeAuth(tokens));
      return true;
    } catch {
      persist(null);
      return false;
    }
  };

  const logout = async (): Promise<void> => {
    if (auth?.refreshToken) {
      try {
        await apiClient.logout(auth.refreshToken);
      } catch {
        // Ignore logout failures and clear local session regardless.
      }
    }
    persist(null);
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      auth,
      isAuthenticated: Boolean(auth),
      login,
      register,
      logout,
      refreshSession
    }),
    [auth]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
