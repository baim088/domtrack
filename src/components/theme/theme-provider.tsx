"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import type { ThemePreference } from "@/types/database.types";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "domtrack-theme";

interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: "light" | "dark";
  setTheme: (next: ThemePreference) => void;
}

const ThemeContext = React.createContext<ThemeContextValue | null>(null);

function resolveTheme(pref: ThemePreference): "light" | "dark" {
  if (pref === "dark") return "dark";
  if (pref === "light") return "light";
  if (typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
}

function applyThemeToDOM(pref: ThemePreference): "light" | "dark" {
  const resolved = resolveTheme(pref);
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = resolved;
  }
  return resolved;
}

export function ThemeProvider({
  initialTheme,
  children,
}: {
  initialTheme?: ThemePreference;
  children: React.ReactNode;
}) {
  const [theme, setThemeState] = React.useState<ThemePreference>(initialTheme ?? "light");
  const [resolvedTheme, setResolvedTheme] = React.useState<"light" | "dark">(
    initialTheme === "dark" ? "dark" : "light"
  );

  React.useEffect(() => {
    let activePref: ThemePreference = initialTheme ?? "light";
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === "light" || stored === "dark" || stored === "system") {
        activePref = stored;
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }

    setThemeState(activePref);
    setResolvedTheme(applyThemeToDOM(activePref));
  }, [initialTheme]);

  React.useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setResolvedTheme(applyThemeToDOM("system"));
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [theme]);

  const setTheme = React.useCallback((next: ThemePreference) => {
    setThemeState(next);
    setResolvedTheme(applyThemeToDOM(next));
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const value = React.useMemo(
    () => ({ theme, resolvedTheme, setTheme }),
    [theme, resolvedTheme, setTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = React.useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme harus dipanggil di dalam ThemeProvider.");
  }
  return ctx;
}

export function ThemeSync({ serverTheme }: { serverTheme?: ThemePreference | null }) {
  const { setTheme } = useTheme();
  const syncedRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!serverTheme || syncedRef.current === serverTheme) return;
    syncedRef.current = serverTheme;
    setTheme(serverTheme);
  }, [serverTheme, setTheme]);

  return null;
}

export function ThemeToggleButton({
  className,
  onThemeChange,
}: {
  className?: string;
  onThemeChange?: (next: "light" | "dark") => void;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  const handleToggle = () => {
    const next: "light" | "dark" = isDark ? "light" : "dark";
    setTheme(next);
    onThemeChange?.(next);
  };

  return (
    <button
      type="button"
      suppressHydrationWarning
      onClick={handleToggle}
      title={isDark ? "Pindah ke Mode Terang" : "Pindah ke Mode Gelap"}
      aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
      className={cn(
        "flex h-11 w-11 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--surface)] text-[var(--ink)] shadow-[3px_3px_0_var(--shadow-ink)] transition-[transform,box-shadow,background-color] duration-150 ease-out hover:translate-x-[1.5px] hover:translate-y-[1.5px] hover:bg-[var(--primary-soft)] hover:shadow-[1px_1px_0_var(--shadow-ink)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:h-9 lg:w-9",
        className
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
