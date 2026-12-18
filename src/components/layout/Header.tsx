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
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const navItemRefs = useRef<Record<string, HTMLElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number; visible: boolean }>({
    left: 0,
    width: 0,
    visible: false,
  });
  const closeTimeoutRef = useRef<number | null>(null);
  const hoverOpenedAtRef = useRef<number>(0);
  const lastScrollYRef = useRef<number>(0);
  const location = useLocation();
  const { theme, setTheme } = useTheme();
  const { lang, localePath, switchTargetPath, setLanguagePreference } = useLanguage();
  const t = useT();

  const isDay = theme === 'day';

  useEffect(() => {
    const measureIndicator = () => {
      const navEl = navRef.current;
      if (!navEl) return;
      const normalized = stripArPrefix(location.pathname);
      const activeNav = PRIMARY_NAV.find(
        (item) =>
          normalized === item.path ||
          (Boolean(item.children) && normalized.startsWith('/services'))
      );
      const targetEl = activeNav ? navItemRefs.current[activeNav.path] : null;
      if (!targetEl) {
        setIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        return;
      }
      const navRect = navEl.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();
      setIndicator({
        left: targetRect.left - navRect.left,
        width: targetRect.width,
        visible: targetRect.width > 0,
      });
    };

    measureIndicator();
    const raf = window.requestAnimationFrame(measureIndicator);
    window.addEventListener('resize', measureIndicator, { passive: true });
    if (document.fonts?.ready) {
      void document.fonts.ready.then(measureIndicator);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', measureIndicator);
    };
  }, [location.pathname, lang, condensed]);

  useEffect(() => {
    lastScrollYRef.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setCondensed(y > 80);

      const delta = y - lastScrollYRef.current;
      if (y <= 140) {
        setHiddenOnScroll(false);
      } else if (delta > 6 && !megaOpen && !mobileOpen) {
        setHiddenOnScroll(true);
      } else if (delta < -6) {
        setHiddenOnScroll(false);
      }
      lastScrollYRef.current = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [megaOpen, mobileOpen]);

  useEffect(() => {
    setMegaOpen(false);
    setMobileOpen(false);
    setHiddenOnScroll(false);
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
        className={`fixed top-0 inset-x-0 z-[var(--z-header)] pointer-events-none transition-[transform,opacity,padding] duration-[var(--dur-base)] ease-[var(--ease-out)] ${
          condensed ? 'lg:pt-2.5 lg:pb-1 lg:px-6' : 'lg:pt-4 lg:pb-1.5 lg:px-6'
        } ${
          hiddenOnScroll && !megaOpen && !mobileOpen
            ? '-translate-y-[120%] opacity-0'
            : 'translate-y-0 opacity-100'
        }`}
      >
        {/* Mobile Pinned Top Bar (< 1024px) */}
        <div
          className={`pointer-events-auto flex lg:hidden items-center justify-between gap-3 border-b backdrop-blur-[18px] saturate-[140%] px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 ${
            isDay
              ? 'border-[rgba(11,11,15,0.08)] bg-[rgba(255,255,255,0.82)] text-[#0B0B0F]'
              : 'border-[rgba(255,255,255,0.08)] bg-[rgba(14,14,19,0.82)] text-[#F4F4F6]'
          } ${
            condensed
              ? isDay
                ? 'shadow-[0_12px_32px_rgba(0,0,0,0.06)]'
                : 'shadow-[0_12px_32px_rgba(0,0,0,0.5)]'
              : ''
          }`}
        >
          <Link
            to={localePath('/')}
            aria-label={t.nav.homeAriaLabel}
            className="df-header-logo-link inline-flex min-h-[44px] min-w-[44px] items-center justify-center shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--focus-color)]"
          >
            <Logo variant="icon" theme={isDay ? 'light' : 'dark'} size="md" interactive />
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
              className={`inline-flex min-h-[44px] items-center justify-center rounded-full border px-3.5 text-xs font-bold tracking-tight whitespace-nowrap transition-colors ${
                isDay
                  ? 'border-[rgba(11,11,15,0.14)] bg-[rgba(11,11,15,0.04)] text-[#0B0B0F] hover:border-[var(--pink)] hover:text-[var(--link-accent)]'
                  : 'border-[rgba(255,255,255,0.14)] bg-[rgba(255,255,255,0.05)] text-[#F4F4F6] hover:border-[var(--pink)] hover:text-[var(--pink)]'
              }`}
            >
              {lang === 'en' ? t.actions.switchToAr : t.actions.switchToEn}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? t.actions.closeMenu : t.actions.openMenu}
              aria-expanded={mobileOpen}
              aria-controls="df-mobile-drawer"
              className={`inline-flex h-11 w-11 items-center justify-center rounded-[12px] border cursor-pointer shrink-0 transition-colors ${
                isDay
                  ? 'border-[rgba(11,11,15,0.14)] bg-[rgba(11,11,15,0.04)] text-[#0B0B0F] hover:border-[var(--pink)]'
                  : 'border-[rgba(255,255,255,0.14)] bg-[rgba(255,255,255,0.05)] text-[#F4F4F6] hover:border-[var(--pink)]'
              }`}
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
          className={`pointer-events-auto relative mx-auto hidden lg:flex items-center justify-between gap-3 xl:gap-5 rounded-full border backdrop-blur-[18px] saturate-[140%] transition-[max-width,padding,background-color,border-color,box-shadow] duration-[var(--dur-base)] ease-[var(--ease-out)] ${
            isDay
              ? 'border-[rgba(11,11,15,0.09)] bg-[rgba(255,255,255,0.76)] text-[#0B0B0F]'
              : 'border-[rgba(255,255,255,0.09)] bg-[rgba(14,14,19,0.74)] text-[#F4F4F6]'
          } ${
            condensed
              ? isDay
                ? 'max-w-[1140px] px-4 py-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_rgba(0,0,0,0.08)]'
                : 'max-w-[1140px] px-4 py-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.58)]'
              : isDay
                ? 'max-w-[1260px] px-5 py-2 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_rgba(0,0,0,0.06)]'
                : 'max-w-[1260px] px-5 py-2 shadow-[0_12px_36px_rgba(0,0,0,0.36)]'
          }`}
        >
          <Link
            to={localePath('/')}
            aria-label={t.nav.homeAriaLabel}
            className="df-header-logo-link inline-flex min-h-[44px] items-center shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[var(--focus-color)]"
          >
            <Logo variant="lockup-standard" theme={isDay ? 'light' : 'dark'} size="sm" interactive />
          </Link>

          <nav
            ref={navRef}
            aria-label={t.nav.primaryNavAriaLabel}
            className="relative flex items-center justify-center gap-3.5 xl:gap-6 text-[13px] xl:text-sm font-medium"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-0.5 left-0 h-[2px] rounded-full bg-[var(--pink)] transition-[transform,width,opacity] duration-[280ms] ease-[var(--ease-out)]"
              style={{
                width: `${indicator.width}px`,
                transform: `translate3d(${indicator.left}px, 0, 0)`,
                opacity: indicator.visible ? 1 : 0,
              }}
            />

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
                    ref={(el) => {
                      navItemRefs.current[item.path] = el;
                    }}
                    className="relative flex items-center shrink-0"
                    onMouseEnter={openMega}
                  >
                    <Link
                      to={localePath(item.path)}
                      onFocus={openMega}
                      className={`df-link-sweep inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1.5 transition-colors ${
                        isActive
                          ? 'font-semibold text-[var(--link-accent)]'
                          : 'text-[var(--text-primary)] hover:text-[var(--link-accent)]'
                      }`}
                    >
                      <span>{label}</span>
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
                      className="ms-0.5 inline-flex h-10 w-7 items-center justify-center text-[var(--text-muted)] hover:text-[var(--link-accent)] cursor-pointer"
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
                  ref={(el) => {
                    navItemRefs.current[item.path] = el;
                  }}
                  to={localePath(item.path)}
                  onMouseEnter={() => setMegaOpen(false)}
                  className={`df-link-sweep inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1.5 transition-colors ${
                    isActive
                      ? 'font-semibold text-[var(--link-accent)]'
                      : 'text-[var(--text-primary)] hover:text-[var(--link-accent)]'
                  }`}
                >
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Hairline divider + Language Switcher + Day/Night Toggle + Single Primary CTA */}
          <div className="flex items-center gap-2 border-s border-[var(--border-subtle)] ps-3 shrink-0">
            <Link
              to={switchTargetPath}
              onClick={() => setLanguagePreference(lang === 'en' ? 'ar' : 'en')}
              aria-label={
                lang === 'en'
                  ? t.actions.switchLanguageToArAria
                  : t.actions.switchLanguageToEnAria
              }
              hrefLang={lang === 'en' ? 'ar' : 'en'}
              className={`inline-flex min-h-[38px] items-center justify-center rounded-full border px-3 text-xs font-semibold tracking-tight whitespace-nowrap transition-colors ${
                isDay
                  ? 'border-[rgba(11,11,15,0.14)] bg-[rgba(11,11,15,0.03)] text-[#0B0B0F] hover:border-[var(--pink)] hover:text-[var(--link-accent)]'
                  : 'border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.04)] text-[#F4F4F6] hover:border-[var(--pink)] hover:text-[var(--pink)]'
              }`}
            >
              {lang === 'en' ? t.actions.switchToAr : t.actions.switchToEn}
            </Link>

            <div
              role="group"
              aria-label={t.actions.themeModeAriaLabel}
              className={`relative grid grid-cols-2 items-center rounded-full border p-0.5 shrink-0 ${
                isDay
                  ? 'border-[rgba(11,11,15,0.12)] bg-[rgba(11,11,15,0.04)]'
                  : 'border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.05)]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-0.5 bottom-0.5 start-0.5 w-[calc(50%-2px)] rounded-full transition-transform duration-[var(--dur-base)] ease-[var(--ease-out)] ${
                  theme === 'night'
                    ? 'ltr:translate-x-full rtl:-translate-x-full bg-[#F4F4F6]'
                    : 'translate-x-0 bg-[#0B0B0F]'
                }`}
              />

              <button
                type="button"
                aria-pressed={theme === 'day'}
                title={t.actions.switchToDayTitle}
                onClick={(e) => triggerTheme('day', e.currentTarget)}
                className={`relative z-10 inline-flex items-center justify-center gap-1 min-h-[36px] rounded-full px-2.5 py-1 text-xs font-semibold tracking-tight whitespace-nowrap cursor-pointer transition-colors duration-[var(--dur-base)] focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] focus-visible:outline-offset-2 ${
                  theme === 'day'
                    ? 'text-[#F4F4F6]'
                    : 'text-[var(--on-dark-muted)] hover:text-[#F4F4F6]'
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
                className={`relative z-10 inline-flex items-center justify-center gap-1 min-h-[36px] rounded-full px-2.5 py-1 text-xs font-semibold tracking-tight whitespace-nowrap cursor-pointer transition-colors duration-[var(--dur-base)] focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] focus-visible:outline-offset-2 ${
                  theme === 'night'
                    ? 'text-[#07070A]'
                    : 'text-[var(--text-muted)] hover:text-[#0B0B0F]'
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
