import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Moon, Sun, X } from 'lucide-react';
import { HEADER_CTA, PRIMARY_NAV } from '../../config/nav';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { stripArPrefix, withLangPrefix } from '../../i18n/status';
import { useLanguage, useT } from '../../i18n/useLanguage';
import { Logo } from '../brand/Logo';
import { LinkButton } from '../ui/Button';

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
}

type DrawerPhase = 'opening' | 'open' | 'closing';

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
  const reducedMotion = useReducedMotion();
  const [rendered, setRendered] = useState(isOpen);
  const [phase, setPhase] = useState<DrawerPhase>(isOpen ? 'open' : 'opening');
  const [servicesExpanded, setServicesExpanded] = useState(false);

  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  const location = useLocation();
  const { theme, setTheme } = useTheme();
  const { lang, basePath, localePath, setLanguagePreference } = useLanguage();
  const isAr = lang === 'ar';
  const t = useT();

  // Manage reversible open -> open -> closing -> unmount lifecycle
  useEffect(() => {
    let rafId = 0;
    let timerId = 0;

    if (isOpen) {
      setRendered(true);
      if (reducedMotion) {
        setPhase('open');
      } else {
        setPhase('opening');
        rafId = window.requestAnimationFrame(() => {
          rafId = window.requestAnimationFrame(() => {
            setPhase('open');
          });
        });
      }
    } else if (rendered) {
      if (reducedMotion) {
        setRendered(false);
        setServicesExpanded(false);
      } else {
        setPhase('closing');
        timerId = window.setTimeout(() => {
          setRendered(false);
          setServicesExpanded(false);
        }, 300);
      }
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (timerId) window.clearTimeout(timerId);
    };
  }, [isOpen, rendered, reducedMotion]);

  // Lock background page scroll and manage focus trap / Escape
  useEffect(() => {
    if (!rendered) return;

    if (isOpen && !prevFocusRef.current) {
      prevFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      window.requestAnimationFrame(() => {
        closeButtonRef.current?.focus({ preventScroll: true });
      });
    }

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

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
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [rendered, isOpen, onClose]);

  // Restore focus cleanly once drawer finishes closing/unmounting
  useEffect(() => {
    if (rendered) return;
    const returnTarget = prevFocusRef.current;
    prevFocusRef.current = null;
    if (returnTarget && document.contains(returnTarget)) {
      window.requestAnimationFrame(() => returnTarget.focus({ preventScroll: true }));
    }
  }, [rendered]);

  if (!rendered) return null;

  const triggerTheme = (next: 'day' | 'night', target: HTMLButtonElement) => {
    const rect = target.getBoundingClientRect();
    setTheme(next, {
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    });
  };

  const normalizedPath = stripArPrefix(location.pathname);

  const getEditorialNote = (path: string): string | null => {
    if (path === '/industries') {
      return isAr ? 'تسعة قطاعات · نموذج متصل' : '9 sectors · Connected lens';
    }
    if (path === '/hospitality') {
      return isAr ? 'تخصص الضيافة الرائد' : 'Flagship sector · Direct ADR & RevPAR';
    }
    return null;
  };

  return (
    <div
      id="df-mobile-drawer"
      ref={drawerRef}
      role="dialog"
      aria-modal="true"
      aria-label={t.nav.mobileNavAriaLabel}
      data-lenis-prevent
      data-state={phase}
      className={`df-mobile-drawer fixed inset-0 z-[var(--z-drawer)] flex flex-col overflow-y-auto overscroll-contain backdrop-blur-2xl ${
        theme === 'night'
          ? 'bg-[#07070A]/96 text-[var(--white)]'
          : 'bg-[#F4F2EE]/97 text-[var(--text-primary)]'
      }`}
    >
      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between border-b border-[var(--border-subtle)] px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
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
          className="inline-flex h-11 w-11 items-center justify-center rounded-[11px] border border-[var(--border-strong)] bg-transparent text-current hover:border-[var(--link-accent)] cursor-pointer transition-colors"
        >
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>

      {/* Editorial Navigation Index */}
      <nav aria-label={t.nav.mobileNavAriaLabel} className="relative z-10 flex-1 px-5 py-4">
        <ul className="divide-y divide-[var(--border-subtle)]">
          {PRIMARY_NAV.map((item, idx) => {
            const isServices = Boolean(item.children);
            const isActive =
              normalizedPath === item.path ||
              (isServices && normalizedPath.startsWith('/services'));
            const itemStyle = { '--item-delay': `${45 + idx * 35}ms` } as CSSProperties;
            const note = getEditorialNote(item.path);

            if (isServices && item.children) {
              return (
                <li key={item.path} style={itemStyle} className="df-mobile-nav-item py-1.5">
                  <button
                    type="button"
                    aria-expanded={servicesExpanded}
                    onClick={() => setServicesExpanded((v) => !v)}
                    className={`flex min-h-[52px] w-full items-center justify-between text-start text-[1.35rem] font-extrabold tracking-tight cursor-pointer transition-colors ${
                      isActive ? 'text-[var(--link-accent)]' : 'text-current'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={`h-4 w-[2px] rounded-full transition-colors ${
                          isActive ? 'bg-[var(--pink)]' : 'bg-transparent'
                        }`}
                      />
                      <span>{t.nav.services}</span>
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`h-5 w-5 text-[var(--text-muted)] transition-transform duration-[var(--dur-base)] ease-[var(--ease-out)] ${
                        servicesExpanded ? 'rotate-180 text-[var(--link-accent)]' : ''
                      }`}
                    />
                  </button>

                  <div
                    data-expanded={servicesExpanded ? 'true' : 'false'}
                    className="df-mobile-accordion"
                  >
                    <div className="df-mobile-accordion-inner">
                      <ul className="mt-1 mb-3 space-y-0.5 border-s border-[var(--border-strong)] ms-3 ps-4">
                        {item.children.map((child) => {
                          const childActive = normalizedPath === child.path;
                          return (
                            <li key={child.path}>
                              <Link
                                to={localePath(child.path)}
                                onClick={onClose}
                                className={`flex min-h-[44px] items-center justify-between text-sm font-semibold transition-colors ${
                                  childActive
                                    ? 'text-[var(--link-accent)]'
                                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                }`}
                              >
                                <span>{getMobileNavLabel(child.path, child.label, t)}</span>
                                {childActive && (
                                  <span
                                    aria-hidden="true"
                                    className="h-1.5 w-1.5 rounded-full bg-[var(--pink)] shrink-0"
                                  />
                                )}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </li>
              );
            }

            return (
              <li key={item.path} style={itemStyle} className="df-mobile-nav-item py-1.5">
                <Link
                  to={localePath(item.path)}
                  onClick={onClose}
                  className={`flex min-h-[52px] items-center justify-between gap-3 py-2 text-[1.35rem] font-extrabold tracking-tight transition-colors ${
                    isActive ? 'text-[var(--link-accent)]' : 'text-current hover:text-[var(--link-accent)]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      aria-hidden="true"
                      className={`h-4 w-[2px] rounded-full shrink-0 transition-colors ${
                        isActive ? 'bg-[var(--pink)]' : 'bg-transparent'
                      }`}
                    />
                    <span className="flex flex-col">
                      <span>{getMobileNavLabel(item.path, item.label, t)}</span>
                      {note && (
                        <span className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                          {note}
                        </span>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom Controls & Primary CTA */}
      <div className="relative z-10 border-t border-[var(--border-subtle)] px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">
            {t.actions.language}
          </span>
          <div className="grid grid-cols-2 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-tint)] p-0.5">
            <Link
              to={withLangPrefix(basePath, 'en')}
              onClick={() => {
                setLanguagePreference('en');
                onClose();
              }}
              hrefLang="en"
              className={`inline-flex min-h-[40px] items-center justify-center rounded-[10px] px-3 text-xs font-semibold transition-colors ${
                lang === 'en'
                  ? 'bg-[var(--text-primary)] text-[var(--bg-page)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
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
              className={`inline-flex min-h-[40px] items-center justify-center rounded-[10px] px-3 text-xs font-semibold transition-colors ${
                lang === 'ar'
                  ? 'bg-[var(--text-primary)] text-[var(--bg-page)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.actions.switchToAr}
            </Link>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
            {t.actions.appearance}
          </span>
          <div
            role="group"
            aria-label={t.actions.themeModeAriaLabel}
            className="relative grid grid-cols-2 items-center rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-tint)] p-0.5 shrink-0"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-0.5 bottom-0.5 start-0.5 w-[calc(50%-2px)] rounded-[10px] transition-transform duration-[var(--dur-base)] ease-[var(--ease-out)] ${
                theme === 'night'
                  ? 'ltr:translate-x-full rtl:-translate-x-full bg-[#F4F4F6]'
                  : 'translate-x-0 bg-[#0B0B0F]'
              }`}
            />

            <button
              type="button"
              aria-pressed={theme === 'day'}
              onClick={(e) => triggerTheme('day', e.currentTarget)}
              className={`relative z-10 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[10px] px-3 text-xs font-semibold cursor-pointer transition-colors ${
                theme === 'day' ? 'text-[#F4F4F6]' : 'text-[var(--text-muted)]'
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
              className={`relative z-10 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[10px] px-3 text-xs font-semibold cursor-pointer transition-colors ${
                theme === 'night' ? 'text-[#07070A]' : 'text-[var(--text-muted)]'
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
          className="w-full min-h-[48px] justify-center"
        >
          {t.actions.startConversation}
        </LinkButton>

        <p className="pt-0.5 text-center text-[11px] font-semibold tracking-[0.16em] uppercase text-[var(--text-subtle)]">
          {t.footer.badgePerformance}
        </p>
      </div>
    </div>
  );
}
