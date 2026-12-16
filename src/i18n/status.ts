import statusMap from './status.json';

export type ArabicRouteStatus = 'pending' | 'complete';

export const ARABIC_ROUTE_STATUS: Record<string, ArabicRouteStatus> = statusMap as Record<
  string,
  ArabicRouteStatus
>;

export function stripArPrefix(pathname: string): string {
  if (pathname === '/ar' || pathname === '/ar/') return '/';
  if (pathname.startsWith('/ar/')) {
    return pathname.slice(3) || '/';
  }
  return pathname || '/';
}

export function isArabicPathname(pathname: string): boolean {
  return pathname === '/ar' || pathname.startsWith('/ar/');
}

export function withLangPrefix(basePath: string, lang: 'en' | 'ar'): string {
  const normalized = stripArPrefix(basePath);
  if (lang === 'en') return normalized;
  return normalized === '/' ? '/ar' : `/ar${normalized}`;
}

export function isArabicRouteComplete(routePath: string): boolean {
  const base = stripArPrefix(routePath);
  return ARABIC_ROUTE_STATUS[base] === 'complete';
}
