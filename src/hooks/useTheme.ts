import { useCallback, useEffect, useState } from 'react';
import type { ThemeMode } from '../types/page';

const THEME_STORAGE_KEY = 'platen:theme';

function readInitialTheme(): ThemeMode {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'day' || attr === 'night') {
      return attr;
    }
  }
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'day' || saved === 'night') {
      return saved;
    }
  } catch {
    /* Storage disabled; fall back to system preference. */
  }
  if (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'night';
  }
  return 'day';
}

function applyThemeToDom(theme: ThemeMode): void {
  document.documentElement.setAttribute('data-theme', theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'night' ? '#0B080B' : '#F6EFE6');
  }
}

export function useTheme() {
  const [theme, setThemeState] = useState<ThemeMode>(readInitialTheme);

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      document.documentElement.setAttribute('data-theme-ready', 'true');
    });
    return () => cancelAnimationFrame(rafId);
  }, []);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      /* Ignore storage failure. */
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'day' ? 'night' : 'day');
  }, [theme, setTheme]);

  return { theme, setTheme, toggleTheme };
}
