import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { useConsent } from '../../context/ConsentContext';
import { useLanguage, useT } from '../../i18n/useLanguage';
import { useIntro } from '../intro/IntroContext';

export function ConsentBanner() {
  const {
    consent,
    hasDecided,
    preferencesOpen,
    openPreferences,
    closePreferences,
    acceptAll,
    denyAll,
    savePreferences,
  } = useConsent();
  const { isActive: introActive } = useIntro();
  const { localePath } = useLanguage();
  const t = useT();

  const [analytics, setAnalytics] = useState(consent.analytics);
  const [advertising, setAdvertising] = useState(consent.advertising);
  const [functional, setFunctional] = useState(consent.functional);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const reopenBtnRef = useRef<HTMLButtonElement | null>(null);
  const bannerPrefBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevTriggerKindRef = useRef<'reopen' | 'banner' | 'other' | null>(null);
  const prevTriggerElRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (preferencesOpen) {
      if (!wasOpenRef.current) {
        const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        if (active && active === reopenBtnRef.current) {
          prevTriggerKindRef.current = 'reopen';
        } else if (active && active === bannerPrefBtnRef.current) {
          prevTriggerKindRef.current = 'banner';
        } else {
          prevTriggerKindRef.current = 'other';
          prevTriggerElRef.current = active;
        }
      }
      wasOpenRef.current = true;
      setAnalytics(consent.analytics);
      setAdvertising(consent.advertising);
      setFunctional(consent.functional);
      closeBtnRef.current?.focus();
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const kind = prevTriggerKindRef.current;
      const fallbackEl = prevTriggerElRef.current;
      prevTriggerKindRef.current = null;
      prevTriggerElRef.current = null;
      if (kind === 'reopen' && reopenBtnRef.current) {
        reopenBtnRef.current.focus();
      } else if (kind === 'banner' && bannerPrefBtnRef.current) {
        bannerPrefBtnRef.current.focus();
      } else if (fallbackEl && document.contains(fallbackEl)) {
        fallbackEl.focus();
      } else if (reopenBtnRef.current) {
        reopenBtnRef.current.focus();
      } else if (bannerPrefBtnRef.current) {
        bannerPrefBtnRef.current.focus();
      }
    }
  }, [preferencesOpen, consent]);

  useEffect(() => {
    if (!preferencesOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closePreferences();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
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
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [preferencesOpen, closePreferences]);

  return (
    <>
      {hasDecided && !preferencesOpen && (
        <button
          ref={reopenBtnRef}
          type="button"
          onClick={openPreferences}
          aria-label={t.footer.cookieSettings}
          title={t.footer.cookieSettings}
          className="fixed bottom-[max(0.875rem,env(safe-area-inset-bottom))] start-4 z-[74] inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-[var(--border-dark-strong)] bg-[#0A0A0F] text-[var(--white)] shadow-[0_8px_20px_rgba(0,0,0,0.42)] transition-colors hover:border-[var(--blue-hi)] hover:text-[var(--blue-hi)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--blue-hi)]"
        >
          <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
        </button>
      )}

      {!hasDecided && !preferencesOpen && !introActive && (
        <div
          role="region"
          aria-label={t.consent.bannerRegionLabel}
          className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] inset-x-3 sm:inset-x-auto sm:start-6 z-[78] sm:max-w-[460px] rounded-[12px] border border-[var(--border-dark-strong)] bg-[#0A0A0F] p-5 sm:p-6 text-[var(--white)] shadow-[0_18px_48px_rgba(0,0,0,0.65)]"
        >
          <div className="space-y-3">
            <div className="space-y-1.5">
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--white)]">
                {t.consent.title}
              </p>
              <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--on-dark-muted)]">
                {t.consent.description}{' '}
                <Link
                  to={localePath('/cookies')}
                  className="underline text-[var(--white)] hover:text-[var(--blue-hi)]"
                >
                  {t.consent.cookieDetails}
                </Link>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={acceptAll}
                className="min-h-[44px] rounded-[10px] bg-[var(--pink)] px-3.5 py-2 text-xs font-extrabold tracking-tight text-[var(--black)] hover:bg-[var(--pink-hi)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--blue-hi)]"
              >
                {t.consent.acceptAll}
              </button>
              <button
                type="button"
                onClick={denyAll}
                className="min-h-[44px] rounded-[10px] border border-[var(--border-dark-strong)] bg-[rgba(244,244,244,0.1)] px-3.5 py-2 text-xs font-extrabold tracking-tight text-[var(--white)] hover:bg-[rgba(244,244,244,0.18)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--blue-hi)]"
              >
                {t.consent.denyNonEssential}
              </button>
            </div>

            <button
              ref={bannerPrefBtnRef}
              type="button"
              onClick={openPreferences}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] border border-[var(--border-dark)] px-3 py-1.5 text-xs font-semibold text-[var(--on-dark-muted)] hover:text-[var(--white)] hover:border-[var(--border-dark-strong)] cursor-pointer"
            >
              <SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5" />
              <span>{t.consent.preferences}</span>
            </button>
          </div>
        </div>
      )}

      {preferencesOpen && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-[var(--black)]/78">
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="df-consent-modal-title"
            data-lenis-prevent
            className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-[12px] border border-[var(--border-dark-strong)] bg-[#0A0A0F] p-5 sm:p-7 text-[var(--white)] shadow-[0_24px_56px_rgba(0,0,0,0.75)] space-y-6"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-dark)] pb-4">
              <div>
                <h2 id="df-consent-modal-title" className="text-lg font-extrabold tracking-tight">
                  {t.consent.modalTitle}
                </h2>
                <p className="mt-1 text-xs text-[var(--on-dark-muted)]">
                  {t.consent.modalSubtitle}
                </p>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closePreferences}
                aria-label={t.consent.closePreferences}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border border-[var(--border-dark)] text-[var(--white)] hover:border-[var(--border-dark-strong)] cursor-pointer"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="rounded-[12px] border border-[var(--border-dark)] bg-[rgba(244,244,244,0.04)] p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-bold text-[var(--white)]">
                    {t.consent.strictlyNecessaryTitle}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--blue-hi)]">
                    {t.consent.alwaysActive}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--on-dark-muted)]">
                  {t.consent.strictlyNecessaryDesc}
                </p>
              </div>

              <label className="block rounded-[12px] border border-[var(--border-dark)] p-4 cursor-pointer hover:border-[var(--border-dark-strong)]">
                <span className="flex min-h-[44px] items-center justify-between gap-3">
                  <span className="text-sm font-bold text-[var(--white)]">
                    {t.consent.analyticsTitle}
                  </span>
                  <input
                    type="checkbox"
                    checked={analytics}
                    onChange={(e) => setAnalytics(e.target.checked)}
                    className="h-5 w-5 accent-[var(--pink)]"
                  />
                </span>
                <span className="block text-xs leading-relaxed text-[var(--on-dark-muted)]">
                  {t.consent.analyticsDesc}
                </span>
              </label>

              <label className="block rounded-[12px] border border-[var(--border-dark)] p-4 cursor-pointer hover:border-[var(--border-dark-strong)]">
                <span className="flex min-h-[44px] items-center justify-between gap-3">
                  <span className="text-sm font-bold text-[var(--white)]">
                    {t.consent.advertisingTitle}
                  </span>
                  <input
                    type="checkbox"
                    checked={advertising}
                    onChange={(e) => setAdvertising(e.target.checked)}
                    className="h-5 w-5 accent-[var(--pink)]"
                  />
                </span>
                <span className="block text-xs leading-relaxed text-[var(--on-dark-muted)]">
                  {t.consent.advertisingDesc}
                </span>
              </label>

              <label className="block rounded-[12px] border border-[var(--border-dark)] p-4 cursor-pointer hover:border-[var(--border-dark-strong)]">
                <span className="flex min-h-[44px] items-center justify-between gap-3">
                  <span className="text-sm font-bold text-[var(--white)]">
                    {t.consent.functionalTitle}
                  </span>
                  <input
                    type="checkbox"
                    checked={functional}
                    onChange={(e) => setFunctional(e.target.checked)}
                    className="h-5 w-5 accent-[var(--pink)]"
                  />
                </span>
                <span className="block text-xs leading-relaxed text-[var(--on-dark-muted)]">
                  {t.consent.functionalDesc}
                </span>
              </label>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-3 pt-2 border-t border-[var(--border-dark)]">
              <button
                type="button"
                onClick={acceptAll}
                className="min-h-[44px] rounded-[10px] bg-[var(--pink)] px-3.5 py-2 text-xs font-extrabold text-[var(--black)] hover:bg-[var(--pink-hi)] cursor-pointer"
              >
                {t.consent.acceptAll}
              </button>
              <button
                type="button"
                onClick={denyAll}
                className="min-h-[44px] rounded-[10px] border border-[var(--border-dark-strong)] bg-[rgba(244,244,244,0.1)] px-3.5 py-2 text-xs font-extrabold text-[var(--white)] hover:bg-[rgba(244,244,244,0.18)] cursor-pointer"
              >
                {t.consent.denyAll}
              </button>
              <button
                type="button"
                onClick={() => savePreferences({ analytics, advertising, functional })}
                className="min-h-[44px] rounded-[10px] border border-[var(--blue-hi)] bg-[var(--blue)] px-3.5 py-2 text-xs font-extrabold text-[var(--white)] hover:bg-[var(--blue-hi)] cursor-pointer"
              >
                {t.consent.saveChoices}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
