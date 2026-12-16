import { INTERNAL_TRAFFIC_COOKIE } from '../config/brand';

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown> | unknown[]>;
    gtag?: (...args: unknown[]) => void;
  }
}

export type AnalyticsEventName =
  | 'generate_lead'
  | 'click_email'
  | 'click_whatsapp'
  | 'chat_open'
  | 'chat_handoff'
  | 'cta_click'
  | 'theme_toggle';

export function track(event: AnalyticsEventName, params: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event,
    ...params,
  });
}

export function applyInternalTrafficParam(): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    const param = url.searchParams.get(INTERNAL_TRAFFIC_COOKIE.name);
    if (param === INTERNAL_TRAFFIC_COOKIE.value) {
      const maxAge = INTERNAL_TRAFFIC_COOKIE.days * 86400;
      const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `${INTERNAL_TRAFFIC_COOKIE.name}=${INTERNAL_TRAFFIC_COOKIE.value}; Max-Age=${maxAge}; Path=/; SameSite=Lax${secureFlag}`;

      url.searchParams.delete(INTERNAL_TRAFFIC_COOKIE.name);
      const nextUrl = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  } catch {
    // Ignore invalid URL/cookie contexts safely
  }
}

/**
 * Installs a single delegated document click listener tracking:
 * - [data-cta] -> cta_click (cta_label, location)
 * - a[href^="mailto:"] -> click_email (email_address)
 * - a[href*="wa.me/"] -> click_whatsapp (url)
 */
export function initAnalyticsListeners(): () => void {
  if (typeof document === 'undefined') return () => {};

  const handleClick = (e: MouseEvent) => {
    const target = e.target;
    if (!(target instanceof Element)) return;

    const ctaEl = target.closest<HTMLElement>('[data-cta]');
    if (ctaEl) {
      const label = ctaEl.getAttribute('data-cta') || ctaEl.textContent?.trim() || 'CTA';
      const location = ctaEl.getAttribute('data-cta-location') || window.location.pathname;
      track('cta_click', { cta_label: label, location });
    }

    const link = target.closest<HTMLAnchorElement>('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') || '';

    if (href.startsWith('mailto:')) {
      const address = href.replace(/^mailto:/i, '').split('?')[0].trim();
      if (address) {
        track('click_email', { email_address: address });
      }
      return;
    }

    if (href.includes('wa.me/')) {
      track('click_whatsapp', { url: href });
    }
  };

  document.addEventListener('click', handleClick, { passive: true });
  return () => document.removeEventListener('click', handleClick);
}
