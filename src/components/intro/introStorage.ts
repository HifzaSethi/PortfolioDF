const INTRO_SEEN_KEY = 'df-intro-seen';

const AD_PARAM_EXACT = new Set([
  'gclid',
  'fbclid',
  'ttclid',
  'msclkid',
  'li_fat_id',
  'sccid',
]);

const SEARCH_ENGINE_HOST_RE =
  /(?:^|\.)(?:google|bing|duckduckgo|yahoo|yandex|baidu|ecosia)\./i;

export function isIntroSeen(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.sessionStorage.getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markIntroSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    // Ignore storage access errors in restricted privacy contexts
  }
}

export function clearIntroSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(INTRO_SEEN_KEY);
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Checks whether the browser landed directly on the root homepage path.
 */
export function isInitialRootUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const { pathname } = window.location;
  return pathname === '/' || pathname === '' || pathname === '/ar' || pathname === '/ar/';
}

export function hasSearchOrAdAttribution(): boolean {
  if (typeof window === 'undefined') return false;

  const search = window.location.search;
  if (search) {
    const params = new URLSearchParams(search);
    for (const key of params.keys()) {
      const lower = key.toLowerCase();
      if (lower.startsWith('utm_') || AD_PARAM_EXACT.has(lower)) {
        return true;
      }
    }
  }

  // Check search-engine referrer
  if (document.referrer) {
    try {
      const refUrl = new URL(document.referrer);
      if (SEARCH_ENGINE_HOST_RE.test(refUrl.hostname)) {
        return true;
      }
    } catch {
      // Ignore invalid referrer URLs
    }
  }

  return false;
}

export function shouldPlayIntro(): boolean {
  if (typeof window === 'undefined') return false;
  if (!isInitialRootUrl()) return false;
  if (isIntroSeen()) return false;
  if (hasSearchOrAdAttribution()) return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }
  return true;
}

let cachedWebGLSupported: boolean | null = null;

export function isWebGLSupported(): boolean {
  if (cachedWebGLSupported !== null) return cachedWebGLSupported;
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'));
    cachedWebGLSupported = Boolean(gl);
    return cachedWebGLSupported;
  } catch {
    cachedWebGLSupported = false;
    return false;
  }
}
