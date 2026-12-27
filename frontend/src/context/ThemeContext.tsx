import { colorScheme as nativeWindColorScheme } from "nativewind";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import type { ThemeMode } from "../types";
import { getStoredTheme, setStoredTheme } from "../utils/storage";

export interface SemanticColors {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  primary: string;
  primarySoft: string;
  accent: string;
  danger: string;
  warning: string;
  chartGrid: string;
}

const LIGHT_COLORS: SemanticColors = {
  bg: "#f8fafc",
  surface: "#ffffff",
  surfaceAlt: "#f1f5f9",
  border: "#e2e8f0",
  text: "#0f172a",
  textMuted: "#475569",
  textSubtle: "#94a3b8",
  primary: "#10b981",
  primarySoft: "#d1fae5",
  accent: "#6366f1",
  danger: "#f43f5e",
  warning: "#f59e0b",
  chartGrid: "#e2e8f0",
};

const DARK_COLORS: SemanticColors = {
  bg: "#090e1a",
  surface: "#111827",
  surfaceAlt: "#1e293b",
  border: "#263244",
  text: "#f8fafc",
  textMuted: "#cbd5e1",
  textSubtle: "#64748b",
  primary: "#10b981",
  primarySoft: "#064e3b",
  accent: "#818cf8",
  danger: "#fb7185",
  warning: "#fbbf24",
  chartGrid: "#1e293b",
};

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: SemanticColors;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>(systemScheme === "light" ? "light" : "dark");

  useEffect(() => {
    let active = true;
    (async () => {
      const saved = await getStoredTheme();
      if (!active) return;
      const next = saved ?? (systemScheme === "light" ? "light" : "dark");
      setMode(next);
      nativeWindColorScheme.set(next);
    })();
    return () => {
      active = false;
    };
  }, [systemScheme]);

  const setThemeMode = (next: ThemeMode) => {
    setMode(next);
    nativeWindColorScheme.set(next);
    void setStoredTheme(next);
  };

  const toggleTheme = () => {
    setThemeMode(mode === "dark" ? "light" : "dark");
  };

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark: mode === "dark",
      colors: mode === "dark" ? DARK_COLORS : LIGHT_COLORS,
      toggleTheme,
      setThemeMode,
    }),
    [mode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return ctx;
}
