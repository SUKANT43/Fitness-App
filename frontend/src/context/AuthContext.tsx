import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { ENV } from "../constants/env";
import { localEnsureDefaultUser } from "../local/auth.local";
import {
  fetchMeRequest,
  loginRequest,
  registerRequest,
} from "../services/auth.service";
import type { User, WeightUnit } from "../types";
import {
  getStoredToken,
  removeStoredToken,
  setStoredToken,
} from "../utils/storage";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    fitnessGoal?: string;
    weightUnit?: WeightUnit;
  }) => Promise<void>;
  setSession: (token: string, user: User) => Promise<void>;
  logout: () => Promise<void>;
  forceSignOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (ENV.isLocalMode) {
          const { token, user: localUser } = await localEnsureDefaultUser();
          await setStoredToken(token);
          if (active) setUser(localUser);
          return;
        }
        const token = await getStoredToken();
        if (!token) return;
        const me = await fetchMeRequest();
        if (active) setUser(me);
      } catch {
        await removeStoredToken();
        if (active) setUser(null);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = async (email: string, password: string) => {
    const res = await loginRequest(email, password);
    await setStoredToken(res.token);
    setUser(res.user);
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    fitnessGoal?: string;
    weightUnit?: WeightUnit;
  }) => {
    const res = await registerRequest(payload);
    await setStoredToken(res.token);
    setUser(res.user);
  };

  const setSession = async (token: string, nextUser: User) => {
    await setStoredToken(token);
    setUser(nextUser);
  };

  const logout = async () => {
    if (ENV.isLocalMode) {
      return;
    }
    await removeStoredToken();
    setUser(null);
  };

  const forceSignOut = async () => {
    await removeStoredToken();
    setUser(null);
  };

  const refreshUser = async () => {
    const me = await fetchMeRequest();
    setUser(me);
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      login,
      register,
      setSession,
      logout,
      forceSignOut,
      refreshUser,
      setUser,
    }),
    [user, isLoading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
