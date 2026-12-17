import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { ROUTE_META } from '../../config/seo';
import { stripArPrefix } from '../../i18n/status';
import { useLanguage, useT } from '../../i18n/useLanguage';

interface BreadcrumbsProps {
  routePath: string;
  tone?: 'light' | 'dark' | 'auto';
}

function getLocalizedCrumbName(
  path: string,
  fallback: string,
  t: ReturnType<typeof useT>
): string {
  switch (stripArPrefix(path)) {
    case '/':
      return t.nav.home;
    case '/about':
      return t.nav.about;
    case '/services':
      return t.nav.services;
    case '/services/intelligence':
      return t.nav.intelligence;
    case '/services/performance-marketing':
      return t.nav.performanceMarketing;
    case '/services/search-intelligence':
      return t.nav.searchIntelligence;
    case '/services/growth-marketing':
      return t.nav.growthMarketing;
    case '/services/digital-transformation':
      return t.nav.digitalTransformation;
    case '/studio':
      return t.nav.studio;
    case '/industries':
      return t.nav.industries;
    case '/hospitality':
      return t.nav.hospitality;
    case '/contact':
      return t.nav.contact;
    case '/privacy':
      return t.footer.privacyPolicy;
    case '/cookies':
      return t.footer.cookiePolicy;
    default:
      return fallback;
  }
}

export function Breadcrumbs({ routePath, tone = 'auto' }: BreadcrumbsProps) {
  const { lang, localePath } = useLanguage();
  const t = useT();
  const baseRoute = stripArPrefix(routePath);
  const localizedPath = lang === 'ar' ? `/ar${baseRoute === '/' ? '' : baseRoute}` : baseRoute;
  const crumbs =
    ROUTE_META[localizedPath]?.breadcrumbs ??
    ROUTE_META[routePath]?.breadcrumbs ??
    ROUTE_META[baseRoute]?.breadcrumbs;
  if (!crumbs || crumbs.length <= 1) return null;

  const mutedClass =
    tone === 'dark' ? 'text-[var(--on-dark-muted)]' : 'text-[var(--text-muted)]';
  const currentClass =
    tone === 'dark' ? 'text-[var(--white)]' : 'text-[var(--text-primary)]';

  return (
    <nav aria-label={t.common.breadcrumbAria} className="mb-6">
      <ol className={`flex flex-wrap items-center gap-2 text-xs font-medium ${mutedClass}`}>
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          const crumbName =
            ROUTE_META[localizedPath]?.breadcrumbs
              ? crumb.name
              : getLocalizedCrumbName(crumb.path, crumb.name, t);
          return (
            <li key={crumb.path} className="inline-flex items-center gap-2">
              {index > 0 && <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 opacity-60 rtl:rotate-180" />}
              {isLast ? (
                <span aria-current="page" className={currentClass}>
                  {crumbName}
                </span>
              ) : (
                <Link
                  to={localePath(stripArPrefix(crumb.path))}
                  className="df-link-sweep inline-flex min-h-[44px] min-w-[44px] items-center hover:text-[var(--link-accent)] transition-colors"
                >
                  {crumbName}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
