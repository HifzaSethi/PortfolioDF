import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

export interface ConsentPreferences {
  necessary: true;
  analytics: boolean;
  advertising: boolean;
  functional: boolean;
  updatedAt: string;
}

const CONSENT_COOKIE_NAME = 'df_consent';
const CONSENT_COOKIE_MAX_AGE = 365 * 86400; // 12 months

const DEFAULT_CONSENT: ConsentPreferences = {
  necessary: true,
  analytics: false,
  advertising: false,
  functional: false,
  updatedAt: '',
};

interface ConsentContextValue {
  consent: ConsentPreferences;
  hasDecided: boolean;
  preferencesOpen: boolean;
  openPreferences: () => void;
  closePreferences: () => void;
  acceptAll: () => void;
  denyAll: () => void;
  savePreferences: (next: Pick<ConsentPreferences, 'analytics' | 'advertising' | 'functional'>) => void;
}

const ConsentContext = createContext<ConsentContextValue | null>(null);

function readConsentCookie(): ConsentPreferences | null {
  if (typeof document === 'undefined') return null;
  try {
    const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${CONSENT_COOKIE_NAME}=([^;]+)`));
    if (!match || !match[1]) return null;
    const parsed = JSON.parse(decodeURIComponent(match[1])) as Partial<ConsentPreferences>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      necessary: true,
      analytics: Boolean(parsed.analytics),
      advertising: Boolean(parsed.advertising),
      functional: Boolean(parsed.functional),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return null;
  }
}

function writeConsentCookie(prefs: ConsentPreferences): void {
  if (typeof document === 'undefined') return;
  const encoded = encodeURIComponent(JSON.stringify(prefs));
  const secure =
    typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${CONSENT_COOKIE_NAME}=${encoded}; Max-Age=${CONSENT_COOKIE_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
}

function pushGtagConsentUpdate(prefs: ConsentPreferences): void {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  const gtagFn =
    typeof window.gtag === 'function'
      ? window.gtag
      : (...args: unknown[]) => {
          window.dataLayer?.push(args);
        };

  gtagFn('consent', 'update', {
    ad_storage: prefs.advertising ? 'granted' : 'denied',
    ad_user_data: prefs.advertising ? 'granted' : 'denied',
    ad_personalization: prefs.advertising ? 'granted' : 'denied',
    analytics_storage: prefs.analytics ? 'granted' : 'denied',
    functionality_storage: prefs.functional ? 'granted' : 'denied',
    personalization_storage: prefs.functional ? 'granted' : 'denied',
  });
}

export function hasFunctionalConsentCookie(): boolean {
  return Boolean(readConsentCookie()?.functional);
}

export function ConsentProvider({ children }: { children: ReactNode }) {
  const [stored] = useState<ConsentPreferences | null>(() => readConsentCookie());
  const [consent, setConsent] = useState<ConsentPreferences>(stored ?? DEFAULT_CONSENT);
  const [hasDecided, setHasDecided] = useState<boolean>(Boolean(stored));
  const [preferencesOpen, setPreferencesOpen] = useState(false);

  useEffect(() => {
    if (stored) {
      pushGtagConsentUpdate(stored);
    }
  }, [stored]);

  const commitPreferences = useCallback(
    (next: Pick<ConsentPreferences, 'analytics' | 'advertising' | 'functional'>) => {
      const full: ConsentPreferences = {
        necessary: true,
        analytics: next.analytics,
        advertising: next.advertising,
        functional: next.functional,
        updatedAt: new Date().toISOString(),
      };
      writeConsentCookie(full);
      pushGtagConsentUpdate(full);
      setConsent(full);
      setHasDecided(true);
      setPreferencesOpen(false);
    },
    []
  );

  const acceptAll = useCallback(() => {
    commitPreferences({ analytics: true, advertising: true, functional: true });
  }, [commitPreferences]);

  const denyAll = useCallback(() => {
    commitPreferences({ analytics: false, advertising: false, functional: false });
  }, [commitPreferences]);

  return (
    <ConsentContext.Provider
      value={{
        consent,
        hasDecided,
        preferencesOpen,
        openPreferences: () => setPreferencesOpen(true),
        closePreferences: () => setPreferencesOpen(false),
        acceptAll,
        denyAll,
        savePreferences: commitPreferences,
      }}
    >
      {children}
    </ConsentContext.Provider>
  );
}

export function useConsent(): ConsentContextValue {
  const ctx = useContext(ConsentContext);
  if (!ctx) {
    throw new Error('useConsent must be used within a ConsentProvider');
  }
  return ctx;
}
