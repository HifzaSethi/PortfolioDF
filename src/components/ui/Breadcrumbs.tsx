import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { ROUTE_META } from '../../config/seo';
import { stripArPrefix } from '../../i18n/status';
import { useLanguage, useT } from '../../i18n/useLanguage';

interface BreadcrumbsProps {
  routePath: string;
  tone?: 'light' | 'dark' | 'auto';
}

export function Breadcrumbs({ routePath, tone = 'auto' }: BreadcrumbsProps) {
  const { localePath } = useLanguage();
  const t = useT();
  const baseRoute = stripArPrefix(routePath);
  const crumbs = ROUTE_META[routePath]?.breadcrumbs ?? ROUTE_META[baseRoute]?.breadcrumbs;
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
          return (
            <li key={crumb.path} className="inline-flex items-center gap-2">
              {index > 0 && <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 opacity-60 rtl:rotate-180" />}
              {isLast ? (
                <span aria-current="page" className={currentClass}>
                  {crumb.name}
                </span>
              ) : (
                <Link
                  to={localePath(crumb.path)}
                  className="df-link-sweep inline-flex min-h-[44px] min-w-[44px] items-center hover:text-[var(--link-accent)] transition-colors"
                >
                  {crumb.name}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
