import { useEffect, useState } from 'react';
import type { ThemeMode } from '../types/transaction';

const STORAGE_KEY = 'komisiku-theme';

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'system';
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [systemDark, setSystemDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const resolvedDark = theme === 'dark' || (theme === 'system' && systemDark);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }

    const root = document.documentElement;
    root.classList.toggle('dark', resolvedDark);

    const themeColorMeta = document.getElementById('meta-theme-color');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', resolvedDark ? '#000000' : '#F2F2F7');
    }
    const statusBarMeta = document.getElementById('meta-ios-status-bar');
    if (statusBarMeta) {
      statusBarMeta.setAttribute('content', resolvedDark ? 'black-translucent' : 'default');
    }
  }, [theme, resolvedDark]);

  return {
    theme,
    setTheme,
    isDark: resolvedDark,
  };
}
