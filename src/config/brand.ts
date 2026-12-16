export const BRAND_DOT = '#E23389' as const;

export const IDENTITY_PALETTE = {
  black: '#010102',
  white: '#F4F1EA',
  gray: '#A8A39A',
  blue: '#0057FF',
  blueHi: '#2970FF',
  purple: '#B34FFF',
  purpleSoft: '#C478FF',
  pink: '#E23389',
  pinkHi: '#EC56A0',
} as const;

export const POSITIONING_LINE = 'digital & intelligence consultancy' as const;
export const FOUNDING_YEAR = '2021' as const;
export const SHOW_TM = false as const;
export const INTRO_REQUIRES_CLICK = false as const;
export const SHOW_ALL_INDUSTRIES = true as const;
export const SHOW_MARQUEE_DIVIDERS = true as const;
export const ARABIC_CONTENT_PROMISE_ENABLED = false as const;
export const INTERNAL_TRAFFIC_COOKIE = {
  name: 'df_internal',
  value: '1',
  days: 365,
} as const;

/**
 * Reads a resolved CSS custom property from documentElement at runtime so
 * Canvas/SVG/WebGL code stays 100% theme-driven with zero hard-coded hex values.
 */
export function getCssToken(name: string, fallback = ''): string {
  if (typeof document === 'undefined') return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return val || fallback;
}
