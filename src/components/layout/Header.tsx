import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Moon, Sun } from 'lucide-react';
import { HEADER_CTA, PRIMARY_NAV } from '../../config/nav';
import { useTheme } from '../../hooks/useTheme';
import { stripArPrefix } from '../../i18n/status';
import { useLanguage, useT } from '../../i18n/useLanguage';
import { Logo } from '../brand/Logo';
import { LinkButton } from '../ui/Button';
import { MegaMenu } from './MegaMenu';
import { MobileNav } from './MobileNav';

function getNavLabel(path: string, fallback: string, t: ReturnType<typeof useT>): string {
  switch (path) {
    case '/about':
      return t.nav.about;
    case '/services':
      return t.nav.services;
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

export function Header() {
  const [condensed, setCondensed] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const closeTimeoutRef = useRef<number | null>(null);
  const hoverOpenedAtRef = useRef<number>(0);
  const location = useLocation();
  const { theme, setTheme } = useTheme();
  const { lang, localePath, switchTargetPath, setLanguagePreference } = useLanguage();
  const t = useT();

  useEffect(() => {
    const onScroll = () => setCondensed(window.scrollY > 80);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMegaOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  const condensedRef = useRef(condensed);
  condensedRef.current = condensed;

  useEffect(() => {
    const el = headerRef.current;
    if (!el || typeof document === 'undefined') return;
    let rafId = 0;
    let lastHeight = 0;
    let lastWidth = window.innerWidth;

    const applyHeight = (force = false) => {
      const nextWidth = window.innerWidth;
      const widthChanged = nextWidth !== lastWidth;
      if (!force && condensedRef.current && !widthChanged) return;
      const nextHeight = el.offsetHeight;
      if (!nextHeight || nextHeight === lastHeight) return;
      lastWidth = nextWidth;
      lastHeight = nextHeight;
      document.documentElement.style.setProperty('--header-height', `${nextHeight}px`);
    };

    applyHeight(true);
    if (typeof ResizeObserver === 'undefined') return;

    const ro = new ResizeObserver(() => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        applyHeight(false);
      });
    });
    ro.observe(el);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    const handleDocClick = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMegaOpen(false);
    };
    document.addEventListener('mousedown', handleDocClick);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleDocClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const openMega = () => {
    if (closeTimeoutRef.current) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    if (!megaOpen) {
      hoverOpenedAtRef.current = performance.now();
    }
    setMegaOpen(true);
  };

  const scheduleCloseMega = () => {
    closeTimeoutRef.current = window.setTimeout(() => {
      setMegaOpen(false);
    }, 150);
  };

  const triggerTheme = (next: 'day' | 'night', target: HTMLButtonElement) => {
    const rect = target.getBoundingClientRect();
    setTheme(next, {
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    });
  };

  return (
    <>
      <a
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          const main = document.getElementById('main-content');
          if (main) {
            main.focus({ preventScroll: true });
            main.scrollIntoView({ behavior: 'auto', block: 'start' });
          }
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[var(--z-skip)] focus:bg-[var(--text-primary)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-[var(--bg-page)]"
      >
        {t.actions.skipToContent}
      </a>

      <header
        ref={headerRef}
        onMouseLeave={scheduleCloseMega}
        className={`fixed top-0 inset-x-0 z-[var(--z-header)] pointer-events-none transition-[padding] duration-[var(--dur-base)] ease-[var(--ease-out)] ${
          condensed ? 'lg:pt-2.5 lg:pb-1 lg:px-6' : 'lg:pt-4 lg:pb-1.5 lg:px-6'
        }`}
      >
        {/* Mobile Pinned Top Bar (< 1024px) */}
        <div
          className={`pointer-events-auto flex lg:hidden items-center justify-between gap-3 border-b border-[var(--border-dark)] bg-[rgba(1,1,2,0.92)] backdrop-blur-xl text-[var(--white)] px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 ${
            condensed ? 'shadow-[0_10px_30px_rgba(0,0,0,0.55)]' : ''
          }`}
        >
          <Link
            to={localePath('/')}
            aria-label={t.nav.homeAriaLabel}
            className="df-header-logo-link inline-flex min-h-[44px] min-w-[44px] items-center justify-center shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--blue-hi)]"
          >
            <Logo variant="icon" theme="dark" size="md" interactive />
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={switchTargetPath}
              onClick={() => setLanguagePreference(lang === 'en' ? 'ar' : 'en')}
              aria-label={
                lang === 'en'
                  ? t.actions.switchLanguageToArAria
                  : t.actions.switchLanguageToEnAria
              }
              hrefLang={lang === 'en' ? 'ar' : 'en'}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[var(--border-dark-strong)] bg-[rgba(244,241,234,0.06)] px-3.5 text-xs font-bold tracking-tight text-[var(--white)] hover:border-[var(--blue-hi)] hover:text-[var(--blue-hi)] whitespace-nowrap"
            >
              {lang === 'en' ? t.actions.switchToAr : t.actions.switchToEn}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? t.actions.closeMenu : t.actions.openMenu}
              aria-expanded={mobileOpen}
              aria-controls="df-mobile-drawer"
              className="inline-flex h-11 w-11 items-center justify-center rounded-[11px] border border-[var(--border-dark-strong)] bg-[rgba(244,241,234,0.06)] text-[var(--white)] hover:border-[var(--blue-hi)] cursor-pointer shrink-0 transition-colors"
            >
              <span aria-hidden="true" className="relative flex h-4 w-5 flex-col items-center justify-center">
                <span
                  className={`df-burger-line block h-[1.75px] w-5 rounded-full bg-current ${
                    mobileOpen ? 'translate-y-[0.875px] rotate-45' : '-translate-y-[3.5px]'
                  }`}
                />
                <span
                  className={`df-burger-line block h-[1.75px] w-5 rounded-full bg-current ${
                    mobileOpen ? '-translate-y-[0.875px] -rotate-45' : 'translate-y-[3.5px]'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>

        {/* Desktop Studio Floating Header (>= 1024px) */}
        <div
          className={`pointer-events-auto relative mx-auto hidden lg:flex items-center justify-between gap-3 xl:gap-5 rounded-full border border-[var(--border-dark-strong)] bg-[rgba(1,1,2,0.88)] backdrop-blur-xl text-[var(--white)] transition-[max-width,padding,background-color,box-shadow] duration-[var(--dur-base)] ease-[var(--ease-out)] ${
            condensed
              ? 'max-w-[1160px] px-4 py-1.5 bg-[rgba(1,1,2,0.95)] shadow-[0_18px_46px_rgba(0,0,0,0.62)]'
              : 'max-w-[1260px] px-5 py-2 shadow-[0_12px_36px_rgba(0,0,0,0.38)]'
          }`}
        >
          <Link
            to={localePath('/')}
            aria-label={t.nav.homeAriaLabel}
            className="df-header-logo-link inline-flex min-h-[44px] items-center shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[var(--blue-hi)]"
          >
            <Logo variant="lockup-standard" theme="dark" size="sm" interactive />
          </Link>

          <nav
            aria-label={t.nav.primaryNavAriaLabel}
            className="flex items-center justify-center gap-3 xl:gap-5 text-[13px] xl:text-sm font-semibold text-[var(--white)]"
          >
            {PRIMARY_NAV.map((item) => {
              const isServices = Boolean(item.children);
              const normalizedActive = stripArPrefix(location.pathname);
              const isActive =
                normalizedActive === item.path ||
                (isServices && normalizedActive.startsWith('/services'));
              const label = getNavLabel(item.path, item.label, t);

              if (isServices) {
                return (
                  <div
                    key={item.path}
                    className="relative flex items-center shrink-0"
                    onMouseEnter={openMega}
                  >
                    <Link
                      to={localePath(item.path)}
                      onFocus={openMega}
                      className={`df-link-sweep whitespace-nowrap shrink-0 py-1.5 transition-colors ${
                        isActive ? 'text-[var(--blue-hi)]' : 'text-[var(--white)] hover:text-[var(--blue-hi)]'
                      }`}
                    >
                      {label}
                    </Link>
                    <button
                      type="button"
                      aria-expanded={megaOpen}
                      aria-controls="services-megamenu"
                      aria-label={t.actions.toggleServicesMenu}
                      onClick={() => {
                        const openedViaHoverJustNow =
                          hoverOpenedAtRef.current > 0 &&
                          performance.now() - hoverOpenedAtRef.current < 450;
                        hoverOpenedAtRef.current = 0;
                        if (openedViaHoverJustNow) {
                          setMegaOpen(true);
                        } else {
                          setMegaOpen((v) => !v);
                        }
                      }}
                      className="ms-0.5 inline-flex h-10 w-8 items-center justify-center text-[var(--white)]/85 hover:text-[var(--blue-hi)] cursor-pointer"
                    >
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-3.5 w-3.5 transition-transform duration-[var(--dur-fast)] ease-[var(--ease-out)] ${
                          megaOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>
                );
              }

              return (
                <Link
                  key={item.path}
                  to={localePath(item.path)}
                  onMouseEnter={() => setMegaOpen(false)}
                  className={`df-link-sweep whitespace-nowrap shrink-0 py-1.5 transition-colors ${
                    isActive ? 'text-[var(--blue-hi)]' : 'text-[var(--white)] hover:text-[var(--blue-hi)]'
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Hairline divider + Language Switcher + Day/Night Toggle + Primary CTA */}
          <div className="flex items-center gap-2 border-s border-[var(--border-dark)] ps-3 shrink-0">
            <Link
              to={switchTargetPath}
              onClick={() => setLanguagePreference(lang === 'en' ? 'ar' : 'en')}
              aria-label={
                lang === 'en'
                  ? t.actions.switchLanguageToArAria
                  : t.actions.switchLanguageToEnAria
              }
              hrefLang={lang === 'en' ? 'ar' : 'en'}
              className="inline-flex min-h-[38px] items-center justify-center rounded-full border border-[var(--border-dark-strong)] bg-[rgba(244,241,234,0.07)] px-3 text-xs font-bold tracking-tight text-[var(--white)] hover:border-[var(--blue-hi)] hover:text-[var(--blue-hi)] whitespace-nowrap"
            >
              {lang === 'en' ? t.actions.switchToAr : t.actions.switchToEn}
            </Link>

            <div
              role="group"
              aria-label={t.actions.themeModeAriaLabel}
              className="relative grid grid-cols-2 items-center rounded-full border border-[var(--border-dark-strong)] bg-[rgba(244,241,234,0.07)] p-0.5 shrink-0"
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-0.5 bottom-0.5 start-0.5 w-[calc(50%-2px)] rounded-full transition-transform duration-[var(--dur-base)] ease-[var(--ease-out)] ${
                  theme === 'night'
                    ? 'ltr:translate-x-full rtl:-translate-x-full bg-[var(--blue)]'
                    : 'translate-x-0 bg-[var(--white)]'
                }`}
              />

              <button
                type="button"
                aria-pressed={theme === 'day'}
                title={t.actions.switchToDayTitle}
                onClick={(e) => triggerTheme('day', e.currentTarget)}
                className={`relative z-10 inline-flex items-center justify-center gap-1 min-h-[38px] rounded-full px-2.5 py-1 text-xs font-bold tracking-tight whitespace-nowrap cursor-pointer transition-colors duration-[var(--dur-base)] focus-visible:outline-2 focus-visible:outline-[var(--blue-hi)] focus-visible:outline-offset-2 ${
                  theme === 'day'
                    ? 'text-[var(--black)]'
                    : 'text-[var(--on-dark-muted)] hover:text-[var(--white)]'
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
                title={t.actions.switchToNightTitle}
                onClick={(e) => triggerTheme('night', e.currentTarget)}
                className={`relative z-10 inline-flex items-center justify-center gap-1 min-h-[38px] rounded-full px-2.5 py-1 text-xs font-bold tracking-tight whitespace-nowrap cursor-pointer transition-colors duration-[var(--dur-base)] focus-visible:outline-2 focus-visible:outline-[var(--blue-hi)] focus-visible:outline-offset-2 ${
                  theme === 'night'
                    ? 'text-[var(--white)]'
                    : 'text-[var(--on-dark-muted)] hover:text-[var(--white)]'
                }`}
              >
                <span className="df-theme-icon-wrap" data-flipped={theme === 'night' ? 'false' : 'true'}>
                  <Moon aria-hidden="true" className="df-theme-icon h-3.5 w-3.5 shrink-0" />
                </span>
                <span>{t.actions.night}</span>
              </button>
            </div>

            <LinkButton
              to={HEADER_CTA.path}
              variant="primary"
              className="rounded-full !min-h-[40px] !px-4 !py-1.5 !text-xs"
            >
              {t.actions.startConversation}
            </LinkButton>
          </div>

          <MegaMenu isOpen={megaOpen} onClose={() => setMegaOpen(false)} />
        </div>
      </header>

      <MobileNav isOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
    </>
  );
}
