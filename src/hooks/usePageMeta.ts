import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ROUTE_META } from '../config/seo';
import { SITE_CONFIG } from '../config/site';
import { useContent } from '../context/ContentContext';
import { isArabicPathname, isArabicRouteComplete, stripArPrefix } from '../i18n/status';
import {
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
  buildProfessionalServiceJsonLd,
  buildServiceJsonLd,
} from '../lib/seo';

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function removeMetaTag(attr: 'name' | 'property', key: string): void {
  document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)?.remove();
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function syncHreflangTags(origin: string, basePath: string, enabled: boolean): void {
  document.head
    .querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]')
    .forEach((node) => node.remove());

  if (!enabled) return;

  const enHref = `${origin}${basePath === '/' ? '/' : basePath}`;
  const arHref = `${origin}/ar${basePath === '/' ? '' : basePath}`;
  const pairs: Array<[string, string]> = [
    ['en', enHref],
    ['ar', arHref],
    ['x-default', enHref],
  ];

  for (const [hreflang, href] of pairs) {
    const link = document.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('hreflang', hreflang);
    link.setAttribute('href', href);
    document.head.appendChild(link);
  }
}

function upsertJsonLd(id: string, data: Record<string, unknown> | null): void {
  const existing = document.head.querySelector<HTMLScriptElement>(`script#${id}`);
  if (!data) {
    existing?.remove();
    return;
  }
  let script = existing;
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = id;
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

export function usePageMeta(routePath: string, extraJsonLd?: Record<string, unknown>): void {
  const { pathname } = useLocation();
  const { content } = useContent();
  const { siteSettings } = content;

  useEffect(() => {
    const activePathname = pathname || routePath;
    const isAr = isArabicPathname(activePathname);
    const basePath = stripArPrefix(routePath);
    const meta =
      ROUTE_META[activePathname] ?? ROUTE_META[routePath] ?? ROUTE_META[basePath] ?? ROUTE_META['/404'];

    document.title = meta.title;

    upsertMetaTag('name', 'description', meta.description);
    upsertMetaTag('property', 'og:title', meta.title);
    upsertMetaTag('property', 'og:description', meta.description);
    upsertMetaTag('property', 'og:type', meta.ogType ?? 'website');
    upsertMetaTag('property', 'og:image', SITE_CONFIG.ogImage);
    upsertMetaTag('name', 'twitter:title', meta.title);
    upsertMetaTag('name', 'twitter:description', meta.description);
    upsertMetaTag('name', 'twitter:image', SITE_CONFIG.ogImage);

    const arComplete = isArabicRouteComplete(basePath);
    const shouldNoIndex = Boolean(meta.noIndex) || (isAr && !arComplete);

    if (shouldNoIndex) {
      upsertMetaTag('name', 'robots', 'noindex, nofollow, noarchive');
    } else {
      removeMetaTag('name', 'robots');
    }

    const origin = (siteSettings.baseUrl || SITE_CONFIG.siteUrl).replace(/\/$/, '');
    const canonicalPath = isAr
      ? basePath === '/'
        ? '/ar'
        : `/ar${basePath}`
      : meta.canonicalPath;
    const canonicalUrl = `${origin}${canonicalPath}`;
    upsertCanonical(canonicalUrl);
    upsertMetaTag('property', 'og:url', canonicalUrl);

    syncHreflangTags(origin, basePath, !meta.noIndex && arComplete);

    const lang = isAr ? 'ar' : 'en';
    const serviceLookupPath =
      ROUTE_META[activePathname] && isAr ? activePathname : basePath;

    upsertJsonLd('df-jsonld-org', buildOrganizationJsonLd(siteSettings, lang));
    upsertJsonLd('df-jsonld-firm', buildProfessionalServiceJsonLd(siteSettings, lang));
    upsertJsonLd(
      'df-jsonld-breadcrumbs',
      buildBreadcrumbJsonLd(meta.breadcrumbs, siteSettings.baseUrl)
    );
    upsertJsonLd('df-jsonld-service', buildServiceJsonLd(serviceLookupPath, siteSettings));
    upsertJsonLd('df-jsonld-extra', extraJsonLd ?? null);
  }, [pathname, routePath, extraJsonLd, siteSettings]);
}
