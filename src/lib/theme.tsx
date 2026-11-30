"use client";

import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useState } from "react";

type ThemeMode = "dark" | "light" | "system";

interface ThemeValue {
  theme: ThemeMode;
  resolved: "dark" | "light";
  setTheme: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

function resolveTheme(mode: ThemeMode): "dark" | "light" {
  return mode === "system"
    ? window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light"
    : mode;
}

function apply(mode: ThemeMode) {
  const resolved = resolveTheme(mode);
  const root = document.documentElement;
  const isDark = resolved === "dark";
  if (root.classList.contains("dark") !== isDark) {
    root.classList.toggle("dark", isDark);
  }
  if (root.dataset.theme !== resolved) {
    root.dataset.theme = resolved;
  }
  return resolved;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const [resolved, setResolved] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const stored = (window.localStorage.getItem("oqvian.theme") as ThemeMode | null) ?? "dark";
    const nextResolved = apply(stored);
    if (stored !== "dark" || nextResolved !== "dark") {
      startTransition(() => {
        setThemeState(stored);
        setResolved(nextResolved);
      });
    }
  }, []);

  useEffect(() => {
    if (theme !== "system") return;
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      const next = apply("system");
      startTransition(() => setResolved(next));
    };
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [theme]);

  const setTheme = useCallback((mode: ThemeMode) => {
    const nextResolved = apply(mode);
    setThemeState(mode);
    setResolved(nextResolved);
    try {
      window.localStorage.setItem("oqvian.theme", mode);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const value = useMemo(() => ({ theme, resolved, setTheme }), [theme, resolved, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
