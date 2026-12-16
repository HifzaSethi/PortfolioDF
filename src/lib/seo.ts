import { ROUTE_CONFIG_BY_PATH } from '../config/routes';
import { SITE_CONFIG } from '../config/site';
import { PRACTICES } from '../data/practices';
import { SEARCH_DISCIPLINES } from '../data/searchIntelligence';
import { PRACTICES_AR, SEARCH_DISCIPLINES_AR } from '../i18n/data.ar';
import type { SiteSettingsContent } from '../types/cms';
import type { RouteMeta, SearchDiscipline } from '../types/content';

function getEffectiveOrgFields(siteSettings?: SiteSettingsContent) {
  const effectiveBaseUrl = (siteSettings?.baseUrl || SITE_CONFIG.siteUrl).replace(/\/$/, '');
  const rawEmail = siteSettings ? siteSettings.contact.email : SITE_CONFIG.contact.email;
  const effectiveEmail =
    rawEmail && !rawEmail.includes('gmail.com') ? rawEmail : SITE_CONFIG.contact.generalEmail;
  const effectivePhone = siteSettings ? siteSettings.contact.phone : SITE_CONFIG.contact.phone;
  const cmsSocials = siteSettings?.contact.socialLinks.map((item) => item.url) ?? [];
  const effectiveSocials =
    cmsSocials.length > 0 ? cmsSocials : SITE_CONFIG.socialProfiles;

  const addresses = SITE_CONFIG.offices.map((office) => ({
    '@type': 'PostalAddress',
    streetAddress: `${office.building}, ${office.district}`,
    addressLocality: office.city,
    addressCountry: office.countryCode,
  }));

  return {
    effectiveBaseUrl,
    effectiveEmail,
    effectivePhone,
    effectiveSocials,
    addresses,
  };
}

export function buildOrganizationJsonLd(
  siteSettings?: SiteSettingsContent,
  lang: 'en' | 'ar' = 'en'
): Record<string, unknown> {
  const { effectiveBaseUrl, effectiveEmail, effectivePhone, effectiveSocials, addresses } =
    getEffectiveOrgFields(siteSettings);

  const isAr = lang === 'ar';
  const org: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${effectiveBaseUrl}/#organization`,
    name: SITE_CONFIG.brandName,
    alternateName: SITE_CONFIG.abbreviation,
    description: isAr
      ? 'شركة استشارات رقمية وذكاء أعمال تربط العلامة التجارية والمحتوى والوسائط والبحث والتقنية وتجربة العملاء والبيانات بنمو تجاري قابل للقياس.'
      : `A ${SITE_CONFIG.positioningLine} connecting brand, content, media, search, technology, customer experience, and data into measurable commercial growth.`,
    foundingDate: SITE_CONFIG.foundingYear,
    founder: {
      '@type': 'Person',
      name: isAr ? 'إسلام هلال' : SITE_CONFIG.founder,
    },
    url: isAr ? `${effectiveBaseUrl}/ar` : effectiveBaseUrl,
    logo: `${effectiveBaseUrl}/og-df.jpg`,
    address: addresses,
  };

  if (effectiveEmail) {
    org.email = effectiveEmail;
  }
  if (effectivePhone) {
    org.telephone = effectivePhone;
  }
  if (effectiveSocials.length > 0) {
    org.sameAs = effectiveSocials;
  }

  return org;
}

export function buildProfessionalServiceJsonLd(
  siteSettings?: SiteSettingsContent,
  lang: 'en' | 'ar' = 'en'
): Record<string, unknown> {
  const { effectiveBaseUrl, effectiveEmail, effectivePhone, effectiveSocials, addresses } =
    getEffectiveOrgFields(siteSettings);

  const isAr = lang === 'ar';
  const prof: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': `${effectiveBaseUrl}/#service-firm`,
    name: SITE_CONFIG.brandName,
    alternateName: SITE_CONFIG.abbreviation,
    description: isAr
      ? 'شركة استشارات رقمية وذكاء أعمال تربط العلامة التجارية والمحتوى والوسائط والبحث والتقنية وتجربة العملاء والبيانات بنمو تجاري قابل للقياس.'
      : `A ${SITE_CONFIG.positioningLine} connecting brand, content, media, search, technology, customer experience, and data into measurable commercial growth.`,
    url: isAr ? `${effectiveBaseUrl}/ar` : effectiveBaseUrl,
    image: `${effectiveBaseUrl}/og-df.jpg`,
    foundingDate: SITE_CONFIG.foundingYear,
    founder: {
      '@type': 'Person',
      name: isAr ? 'إسلام هلال' : SITE_CONFIG.founder,
    },
    address: addresses,
    parentOrganization: {
      '@id': `${effectiveBaseUrl}/#organization`,
    },
  };

  if (effectiveEmail) prof.email = effectiveEmail;
  if (effectivePhone) prof.telephone = effectivePhone;
  if (effectiveSocials.length > 0) prof.sameAs = effectiveSocials;

  return prof;
}

export function buildServiceJsonLd(
  routePath: string,
  siteSettings?: SiteSettingsContent
): Record<string, unknown> | null {
  const entry = ROUTE_CONFIG_BY_PATH[routePath];
  if (!entry?.service) return null;
  const { effectiveBaseUrl } = getEffectiveOrgFields(siteSettings);

  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: entry.service.name,
    serviceType: entry.service.serviceType,
    description: entry.service.description,
    url: `${effectiveBaseUrl}${entry.path}`,
    provider: {
      '@type': 'Organization',
      '@id': `${effectiveBaseUrl}/#organization`,
      name: SITE_CONFIG.brandName,
    },
    areaServed: ['United Arab Emirates', 'Saudi Arabia'],
  };
}

export function buildPracticesItemListJsonLd(
  lang: 'en' | 'ar' = 'en'
): Record<string, unknown> {
  const list = lang === 'ar' ? PRACTICES_AR : PRACTICES;
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: lang === 'ar' ? 'ممارسات استشارات Digital Field.' : 'Digital Field. Consultancy Practices',
    itemListElement: list.map((practice, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Service',
        name: practice.name,
        description: practice.summary,
        serviceType: practice.roleLabel,
      },
    })),
  };
}

export function buildSearchDisciplinesJsonLd(
  disciplines?: SearchDiscipline[],
  lang: 'en' | 'ar' = 'en'
): Record<string, unknown> {
  const resolved = disciplines ?? (lang === 'ar' ? SEARCH_DISCIPLINES_AR : SEARCH_DISCIPLINES);
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name:
      lang === 'ar'
        ? 'تخصصات ذكاء البحث في Digital Field.'
        : 'Digital Field. Search Intelligence Disciplines',
    itemListElement: resolved.map((discipline, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Service',
        name: `${discipline.acronym} — ${discipline.fullName}`,
        description: discipline.explanation,
      },
    })),
  };
}

export function buildBreadcrumbJsonLd(
  breadcrumbs?: RouteMeta['breadcrumbs'],
  baseUrl?: string
): Record<string, unknown> | null {
  if (!breadcrumbs || breadcrumbs.length === 0) return null;
  const effectiveBaseUrl = (baseUrl || SITE_CONFIG.siteUrl).replace(/\/$/, '');

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: `${effectiveBaseUrl}${crumb.path}`,
    })),
  };
}
