import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Moon, Sun, X } from 'lucide-react';
import { HEADER_CTA, PRIMARY_NAV } from '../../config/nav';
import { useTheme } from '../../hooks/useTheme';
import { stripArPrefix, withLangPrefix } from '../../i18n/status';
import { useLanguage, useT } from '../../i18n/useLanguage';
import { Logo } from '../brand/Logo';
import { LinkButton } from '../ui/Button';

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
}

function getMobileNavLabel(path: string, fallback: string, t: ReturnType<typeof useT>): string {
  switch (path) {
    case '/about':
      return t.nav.about;
    case '/services':
      return t.nav.servicesOverview;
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
    default:
      return fallback;
  }
}

export function MobileNav({ isOpen, onClose }: MobileNavProps) {
  const [servicesExpanded, setServicesExpanded] = useState(false);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const location = useLocation();
  const { theme, setTheme } = useTheme();
  const { lang, basePath, localePath, setLanguagePreference } = useLanguage();
  const t = useT();

  useEffect(() => {
    if (!isOpen) return;
    prevFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }

      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      const returnTarget = prevFocusRef.current;
      prevFocusRef.current = null;
      if (returnTarget && document.contains(returnTarget)) {
        window.requestAnimationFrame(() => returnTarget.focus());
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const triggerTheme = (next: 'day' | 'night', target: HTMLButtonElement) => {
    const rect = target.getBoundingClientRect();
    setTheme(next, {
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    });
  };

  const normalizedPath = stripArPrefix(location.pathname);

  return (
    <div
      ref={drawerRef}
      role="dialog"
      aria-modal="true"
      aria-label={t.nav.mobileNavAriaLabel}
      data-lenis-prevent
      className={`fixed inset-0 z-[var(--z-drawer)] flex flex-col overflow-y-auto ${
        theme === 'night'
          ? 'df-mesh text-[var(--white)]'
          : 'bg-[var(--bg-page)] text-[var(--text-primary)]'
      }`}
    >
      <div className="relative z-10 flex items-center justify-between border-b border-[var(--border-subtle)] px-5 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3.5">
        <Link
          to={localePath('/')}
          onClick={onClose}
          aria-label={t.nav.homeAriaLabel}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center"
        >
          <Logo variant="icon" theme="auto" size="md" />
        </Link>
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label={t.actions.closeMenu}
          className="inline-flex h-11 w-11 items-center justify-center rounded-[11px] border border-[var(--border-strong)] text-current hover:border-[var(--link-accent)] cursor-pointer"
        >
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label={t.nav.mobileNavAriaLabel} className="relative z-10 flex-1 px-5 py-6">
        <ul className="divide-y divide-[var(--border-subtle)]">
          {PRIMARY_NAV.map((item) => {
            const isActive = normalizedPath === item.path;
            if (item.children) {
              return (
                <li key={item.path} className="py-1.5">
                  <button
                    type="button"
                    aria-expanded={servicesExpanded}
                    onClick={() => setServicesExpanded((v) => !v)}
                    className="flex min-h-[48px] w-full items-center justify-between text-start text-xl font-bold text-current cursor-pointer"
                  >
                    <span>{t.nav.services}</span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`h-5 w-5 transition-transform duration-[var(--dur-fast)] ease-[var(--ease-out)] ${
                        servicesExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {servicesExpanded && (
                    <ul className="mt-1.5 mb-2.5 space-y-1 border-s border-[var(--border-subtle)] ps-4">
                      {item.children.map((child) => (
                        <li key={child.path}>
                          <Link
                            to={localePath(child.path)}
                            onClick={onClose}
                            className={`flex min-h-[44px] items-center text-sm font-semibold ${
                              normalizedPath === child.path
                                ? 'text-[var(--link-accent)] underline underline-offset-4'
                                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {getMobileNavLabel(child.path, child.label, t)}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            }

            return (
              <li key={item.path} className="py-1.5">
                <Link
                  to={localePath(item.path)}
                  onClick={onClose}
                  className={`flex min-h-[48px] items-center text-xl font-bold ${
                    isActive ? 'text-[var(--link-accent)] underline underline-offset-4' : 'text-current'
                  }`}
                >
                  {getMobileNavLabel(item.path, item.label, t)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="relative z-10 border-t border-[var(--border-subtle)] px-5 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4">
        {/* Language switcher */}
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">
            {t.actions.language}
          </span>
          <div className="grid grid-cols-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-tint)] p-0.5">
            <Link
              to={withLangPrefix(basePath, 'en')}
              onClick={() => {
                setLanguagePreference('en');
                onClose();
              }}
              hrefLang="en"
              className={`inline-flex min-h-[44px] items-center justify-center rounded-full px-3.5 text-xs font-bold transition-colors ${
                lang === 'en' ? 'bg-[var(--blue)] text-[var(--white)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.actions.switchToEn}
            </Link>
            <Link
              to={withLangPrefix(basePath, 'ar')}
              onClick={() => {
                setLanguagePreference('ar');
                onClose();
              }}
              hrefLang="ar"
              className={`inline-flex min-h-[44px] items-center justify-center rounded-full px-3.5 text-xs font-bold transition-colors ${
                lang === 'ar' ? 'bg-[var(--blue)] text-[var(--white)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.actions.switchToAr}
            </Link>
          </div>
        </div>

        {/* Theme switcher */}
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">
            {t.actions.appearance}
          </span>
          <div
            role="group"
            aria-label={t.actions.themeModeAriaLabel}
            className="relative grid grid-cols-2 items-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-tint)] p-0.5 shrink-0"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-0.5 bottom-0.5 start-0.5 w-[calc(50%-2px)] rounded-full transition-transform duration-[var(--dur-base)] ease-[var(--ease-out)] ${
                theme === 'night'
                  ? 'ltr:translate-x-full rtl:-translate-x-full bg-[var(--blue)]'
                  : 'translate-x-0 bg-[var(--black)]'
              }`}
            />

            <button
              type="button"
              aria-pressed={theme === 'day'}
              onClick={(e) => triggerTheme('day', e.currentTarget)}
              className={`relative z-10 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-bold cursor-pointer transition-colors ${
                theme === 'day' ? 'text-[var(--white)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <span className="df-theme-icon-wrap" data-flipped={theme === 'day' ? 'false' : 'true'}>
                <Sun aria-hidden="true" className="df-theme-icon h-3.5 w-3.5 shrink-0" />
              </span>
              <span>{t.actions.day}</span>
            </button>

            <button
              type="button"
              aria-pressed={theme === 'night'}
              onClick={(e) => triggerTheme('night', e.currentTarget)}
              className={`relative z-10 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-bold cursor-pointer transition-colors ${
                theme === 'night' ? 'text-[var(--white)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <span className="df-theme-icon-wrap" data-flipped={theme === 'night' ? 'false' : 'true'}>
                <Moon aria-hidden="true" className="df-theme-icon h-3.5 w-3.5 shrink-0" />
              </span>
              <span>{t.actions.night}</span>
            </button>
          </div>
        </div>

        <LinkButton
          to={HEADER_CTA.path}
          variant="primary"
          onClick={onClose}
          className="w-full justify-center"
        >
          {t.actions.startConversation}
        </LinkButton>
        <p className="text-center text-xs tracking-[0.16em] uppercase text-[var(--text-muted)]">
          {t.footer.badgePerformance}
        </p>
      </div>
    </div>
  );
}
