import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { AR_UI } from './ar';
import { EN_UI, type UiDictionary } from './en';
import { isArabicPathname, stripArPrefix, withLangPrefix } from './status';

export type SiteLanguage = 'en' | 'ar';
export type TextDirection = 'ltr' | 'rtl';

const LANG_STORAGE_KEY = 'df-lang';

interface LanguageContextValue {
  lang: SiteLanguage;
  dir: TextDirection;
  isRtl: boolean;
  isPseudoRtl: boolean;
  basePath: string;
  localePath: (path: string) => string;
  switchTargetPath: string;
  setLanguagePreference: (nextLang: SiteLanguage) => void;
  t: UiDictionary;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const { pathname, search } = useLocation();
  const isArabicRoute = isArabicPathname(pathname);
  const lang: SiteLanguage = isArabicRoute ? 'ar' : 'en';

  const isPseudoRtl = useMemo(() => {
    if (!import.meta.env.DEV) return false;
    try {
      return new URLSearchParams(search).get('lang') === 'ar-test';
    } catch {
      return false;
    }
  }, [search]);

  const dir: TextDirection = isArabicRoute || isPseudoRtl ? 'rtl' : 'ltr';
  const basePath = stripArPrefix(pathname);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage access errors
    }
  }, [lang, dir]);

  const setLanguagePreference = useCallback((nextLang: SiteLanguage) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const localePath = useCallback(
    (targetPath: string) => {
      if (targetPath.startsWith('/admin') || targetPath.startsWith('http') || targetPath.startsWith('#')) {
        return targetPath;
      }
      const [pathOnly, queryPart] = targetPath.split('?');
      const resolved = withLangPrefix(pathOnly, lang);
      if (queryPart) {
        return `${resolved}?${queryPart}${isPseudoRtl ? '&lang=ar-test' : ''}`;
      }
      return isPseudoRtl ? `${resolved}?lang=ar-test` : resolved;
    },
    [lang, isPseudoRtl]
  );

  const switchTargetPath = useMemo(() => {
    const nextLang: SiteLanguage = lang === 'ar' ? 'en' : 'ar';
    const nextPath = withLangPrefix(basePath, nextLang);
    if (!search) return nextPath;
    try {
      const params = new URLSearchParams(search);
      params.delete('lang');
      const qs = params.toString();
      return qs ? `${nextPath}?${qs}` : nextPath;
    } catch {
      return nextPath;
    }
  }, [basePath, lang, search]);

  const t = lang === 'ar' && !isPseudoRtl ? AR_UI : EN_UI;

  return (
    <LanguageContext.Provider
      value={{
        lang,
        dir,
        isRtl: dir === 'rtl',
        isPseudoRtl,
        basePath,
        localePath,
        switchTargetPath,
        setLanguagePreference,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}

export function useT(): UiDictionary {
  return useLanguage().t;
}
