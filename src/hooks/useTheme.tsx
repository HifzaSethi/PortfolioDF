import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';

import { track } from '../lib/analytics';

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
    meta.content = theme === 'night' ? '#010102' : '#F4F1EA';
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
    (next: DfTheme, origin?: ThemeTransitionOrigin) => {
      if (next === theme) return;

      track('theme_toggle', { theme: next });

      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage access errors
      }

      if (typeof document === 'undefined' || typeof window === 'undefined') {
        setThemeState(next);
        return;
      }

      const prefersReduced =
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

      if (prefersReduced) {
        syncThemeMeta(next);
        setThemeState(next);
        return;
      }

      const rootStyle = document.documentElement.style;
      const vx = origin?.x ?? Math.round(window.innerWidth * 0.86);
      const vy = origin?.y ?? 36;
      const radius = Math.hypot(
        Math.max(vx, window.innerWidth - vx),
        Math.max(vy, window.innerHeight - vy)
      );

      rootStyle.setProperty('--theme-vt-x', `${vx}px`);
      rootStyle.setProperty('--theme-vt-y', `${vy}px`);
      rootStyle.setProperty('--theme-vt-r', `${Math.ceil(radius)}px`);

      const docWithVt = document as Document & {
        startViewTransition?: (cb: () => void) => { finished: Promise<void> };
      };

      if (typeof docWithVt.startViewTransition === 'function') {
        docWithVt.startViewTransition(() => {
          flushSync(() => {
            syncThemeMeta(next);
            setThemeState(next);
          });
        });
        return;
      }

      // Crossfade fallback (~250ms via html/body CSS transitions)
      document.documentElement.classList.add('df-theme-crossfade');
      syncThemeMeta(next);
      setThemeState(next);
      window.setTimeout(() => {
        document.documentElement.classList.remove('df-theme-crossfade');
      }, 280);
    },
    [theme]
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
