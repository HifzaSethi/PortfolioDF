import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export type DfTheme = 'day' | 'night';

export const DEFAULT_THEME: DfTheme = 'night';

const STORAGE_KEY = 'df-theme';

export interface ThemeTransitionOrigin {
  x: number;
  y: number;
}

interface ThemeContextValue {
  theme: DfTheme;
  setTheme: (theme: DfTheme, origin?: ThemeTransitionOrigin) => void;
  toggleTheme: (origin?: ThemeTransitionOrigin) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function syncThemeMeta(theme: DfTheme) {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', theme);
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    meta.content = theme === 'night' ? '#050609' : '#F4F1EA';
  }
}

function readInitialTheme(): DfTheme {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'day' || attr === 'night') return attr;
  }
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'day' || saved === 'night') return saved;
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_THEME;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<DfTheme>(readInitialTheme);

  const setTheme = useCallback(
    (next: DfTheme, _origin?: ThemeTransitionOrigin) => {
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage access errors
      }

      syncThemeMeta(next);
      setThemeState(next);
    },
    []
  );

  const toggleTheme = useCallback(
    (origin?: ThemeTransitionOrigin) => {
      setTheme(theme === 'day' ? 'night' : 'day', origin);
    },
    [theme, setTheme]
  );

  useEffect(() => {
    syncThemeMeta(theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
