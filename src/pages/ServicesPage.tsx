import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Container } from '../components/layout/Container';
import { Section } from '../components/layout/Section';
import { CtaBand } from '../components/sections/CtaBand';
import { PracticeHero } from '../components/sections/PracticeHero';
import { AccentWord } from '../components/ui/AccentWord';
import { SectionHeading } from '../components/ui/SectionHeading';
import { usePageMeta } from '../hooks/usePageMeta';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useLocalizedData } from '../i18n/data.ar';
import { useLanguage, useT } from '../i18n/useLanguage';
import { usePageChoreography } from '../lib/motion';
import { buildPracticesItemListJsonLd } from '../lib/seo';

export default function ServicesPage() {
  const { lang, localePath } = useLanguage();
  const t = useT();
  const { isAr, positioningLine, practices, studioPracticeSummary } = useLocalizedData();
  const extraJsonLd = useMemo(() => buildPracticesItemListJsonLd(lang), [lang]);
  usePageMeta('/services', extraJsonLd);
  const reducedMotion = useReducedMotion();
  const pageRef = useRef<HTMLDivElement | null>(null);
  const pinSectionRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const [isDesktopPin, setIsDesktopPin] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  usePageChoreography(pageRef);

  const core = practices.find((p) => p.isCore);
  const actionPractices = practices.filter((p) => !p.isCore);
  const orderedPractices = useMemo(
    () => [...(core ? [core] : []), ...actionPractices],
    [core, actionPractices]
  );

  useEffect(() => {
    const check = () => setIsDesktopPin(window.innerWidth >= 1024);
    window.addEventListener('resize', check, { passive: true });
    return () => window.removeEventListener('resize', check);
  }, []);

  // Desktop horizontal scroll-pinned sequence (5 practices + DF. Studio)
  useEffect(() => {
    const triggerEl = pinSectionRef.current;
    const trackEl = trackRef.current;
    if (!isDesktopPin || reducedMotion || !triggerEl || !trackEl || typeof window === 'undefined') {
      if (trackEl) trackEl.style.transform = '';
      return;
    }

    let disposed = false;
    let rafId = 0;
    let st: { kill: () => void } | null = null;

    const mount = async () => {
      try {
        const [gsapMod, stMod] = await Promise.all([
          import('gsap'),
          import('gsap/ScrollTrigger'),
        ]);
        if (disposed || !triggerEl || !trackEl) return;

        const gsap = gsapMod.default;
        const { ScrollTrigger } = stMod;
        gsap.registerPlugin(ScrollTrigger);

        const getDistance = () => {
          const parentWidth = trackEl.parentElement?.clientWidth ?? window.innerWidth;
          return Math.max(0, trackEl.scrollWidth - parentWidth);
        };

        st = ScrollTrigger.create({
          trigger: triggerEl,
          start: 'top top+=84',
          end: () => `+=${Math.max(900, getDistance() + 360)}`,
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const dist = getDistance();
            const rtl = document.documentElement.dir === 'rtl';
            const offset = dist * self.progress * (rtl ? 1 : -1);
            trackEl.style.transform = `translate3d(${offset.toFixed(1)}px, 0, 0)`;

            if (progressBarRef.current) {
              progressBarRef.current.style.transform = `scaleX(${self.progress.toFixed(3)})`;
            }

            const totalCards = cardRefs.current.length;
            if (totalCards > 1) {
              const activeFloat = self.progress * (totalCards - 1);
              window.dispatchEvent(
                new CustomEvent('df:select-service', {
                  detail: { index: Math.round(activeFloat) },
                })
              );
              cardRefs.current.forEach((card, i) => {
                if (!card) return;
                const d = Math.min(1.5, Math.abs(i - activeFloat));
                const scale = 1 - Math.min(0.08, d * 0.055);
                const opacity = 1 - Math.min(0.35, d * 0.24);
                card.style.transform = `scale(${scale.toFixed(3)})`;
                card.style.opacity = opacity.toFixed(2);
              });
            }
          },
        });
      } catch {
        // Fallback smoothly to non-pinned horizontal scroll container
      }
    };

    rafId = window.requestAnimationFrame(() => {
      rafId = 0;
      if (!disposed) void mount();
    });

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      st?.kill();
      if (trackEl) trackEl.style.transform = '';
      if (progressBarRef.current) progressBarRef.current.style.transform = 'scaleX(0)';
      cardRefs.current.forEach((card) => {
        if (!card) return;
        card.style.transform = '';
        card.style.opacity = '';
      });
    };
  }, [isDesktopPin, reducedMotion]);

  return (
    <div ref={pageRef}>
      <PracticeHero
        routePath="/services"
        number="01"
        eyebrow={isAr ? 'ممارسات الاستشارات' : 'Consultancy Practices'}
        title={
          isAr ? (
            <>
              خمس ممارسات. وذراع إبداعي <AccentWord>واحد.</AccentWord>
            </>
          ) : (
            <>
              Five practices. One creative <AccentWord>arm.</AccentWord>
            </>
          )
        }
        lead={
          isAr
            ? `بصفتها شركة ${positioningLine}، تبني DF. المنظومات الرقمية المترابطة وتطوّرها وتوسّع أثرها لتحقيق نمو تجاري قابل للقياس.`
            : `As a ${positioningLine}, DF. builds, optimises, and scales connected digital ecosystems for measurable commercial growth.`
        }
        principle={
          isAr
            ? 'كل ممارسة أخرى تنتج نشاطاً. والذكاء التجاري يحوله إلى قرارات.'
            : 'Every other practice produces activity. Intelligence turns it into decisions.'
        }
      />

      {/* Desktop Horizontal Scroll-Pinned Sequence / Mobile Vertical Stack */}
      <Section surface="page" data-scene-anchor="services" className="overflow-x-clip">
        <div
          ref={pinSectionRef}
          data-gsap-pinned={isDesktopPin && !reducedMotion ? 'true' : undefined}
        >
          <Container className="space-y-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {isAr ? 'هيكلة الممارسات' : 'Practice Architecture'}
                </p>
                <SectionHeading as="h2" size="h2">
                  {isAr ? (
                    <>
                      استكشف كل <AccentWord>ممارسة.</AccentWord>
                    </>
                  ) : (
                    <>
                      Explore each <AccentWord>practice.</AccentWord>
                    </>
                  )}
                </SectionHeading>
              </div>
              {isDesktopPin && !reducedMotion && (
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  {isAr ? 'مرّر لاستعراض كافة الممارسات' : 'Scroll to advance across practices'}
                </p>
              )}
            </div>

            {/* Desktop Horizontal Track */}
            <div className="hidden lg:block space-y-4">
              <div
                aria-hidden="true"
                className="h-0.5 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]"
              >
                <div
                  ref={progressBarRef}
                  className="h-full w-full ltr:origin-left rtl:origin-right bg-[var(--pink)]"
                  style={{ transform: 'scaleX(0)' }}
                />
              </div>
              <div className="overflow-hidden">
                <div
                  ref={trackRef}
                  className="flex items-stretch gap-6 w-max will-change-transform py-2"
                >
                  {orderedPractices.map((practice, idx) => (
                    <article
                      key={practice.id}
                      ref={(el) => {
                        cardRefs.current[idx] = el;
                      }}
                      className={`w-[390px] shrink-0 flex flex-col justify-between rounded-[28px] border p-8 transition-colors ${
                        practice.isCore
                          ? 'df-card-surface border-[var(--pink)]/65'
                          : 'df-card-surface border-[var(--border-subtle)]'
                      }`}
                    >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className={`df-eyebrow ${
                            practice.isCore
                              ? 'text-[var(--text-primary)]'
                              : 'text-[var(--text-subtle)]'
                          }`}
                        >
                          0{idx + 1} · {practice.roleLabel}
                        </span>
                      </div>

                      <h3 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                        {practice.name}
                      </h3>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {practice.tagline}
                      </p>
                      <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                        {practice.summary}
                      </p>

                      <ul className="space-y-1.5 border-t border-[var(--border-subtle)] pt-4">
                        {practice.keyServices.map((svc) => (
                          <li
                            key={svc}
                            className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]"
                          >
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 shrink-0 bg-[var(--text-muted)]"
                            />
                            <span>{svc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-6 mt-6 border-t border-[var(--border-subtle)]">
                      <Link
                        to={localePath(practice.path)}
                        className="inline-flex min-h-[44px] items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[var(--link-accent)] df-link-sweep"
                      >
                        <span>
                          {t.common.explorePrefix} {practice.name}
                        </span>
                        <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
                      </Link>
                    </div>
                  </article>
                ))}

                {/* Creative Arm — Distinctively Styled Dark Mesh Card */}
                <article
                  ref={(el) => {
                    cardRefs.current[orderedPractices.length] = el;
                  }}
                  onMouseEnter={() => {
                    window.dispatchEvent(new CustomEvent('df:select-service', { detail: { index: orderedPractices.length } }));
                  }}
                  onFocus={() => {
                    window.dispatchEvent(new CustomEvent('df:select-service', { detail: { index: orderedPractices.length } }));
                  }}
                  className="w-[410px] shrink-0 flex flex-col justify-between rounded-[28px] df-mesh border border-[var(--pink)]/50 p-8 text-[var(--white)]"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="df-eyebrow df-eyebrow-dark">
                        {isAr ? 'الذراع الإبداعي' : 'Creative Arm'} · {studioPracticeSummary.roleLabel}
                      </span>
                      <span
                        aria-hidden="true"
                        className="inline-block h-2.5 w-2.5 bg-[var(--pink)] ltr:-skew-x-12"
                      />
                    </div>
                    <h3 className="text-3xl font-extrabold tracking-tight text-[var(--white)]">
                      {studioPracticeSummary.name}
                    </h3>
                    <p className="text-sm font-semibold text-[var(--white)]">
                      {studioPracticeSummary.tagline}
                    </p>
                    <p className="text-sm leading-relaxed text-[var(--on-dark-muted)]">
                      {studioPracticeSummary.summary}
                    </p>

                    <ul className="space-y-1.5 border-t border-[var(--border-dark)] pt-4">
                      {studioPracticeSummary.keyServices.map((svc) => (
                        <li
                          key={svc}
                          className="flex items-center gap-2 text-xs font-semibold text-[var(--white)]"
                        >
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 shrink-0 bg-[var(--pink)]"
                          />
                          <span>{svc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-6 mt-6 border-t border-[var(--border-dark)]">
                    <Link
                      to={localePath(studioPracticeSummary.path)}
                      className="inline-flex min-h-[44px] items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[var(--pink)] df-link-sweep"
                    >
                      <span>{t.nav.exploreDfStudio}</span>
                      <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
                    </Link>
                  </div>
                </article>
              </div>
              </div>
            </div>

            {/* Mobile & Tablet Vertical Stack */}
            <div className="lg:hidden space-y-4">
              {orderedPractices.map((practice, idx) => (
                <article
                  key={practice.id}
                  className={`rounded-[20px] border p-6 space-y-4 ${
                    practice.isCore
                      ? 'df-card-surface border-[var(--pink)]/65'
                      : 'df-card-surface border-[var(--border-subtle)]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <p className="df-eyebrow">
                      0{idx + 1} · {practice.roleLabel}
                    </p>
                    <h3 className="text-2xl font-extrabold text-[var(--text-primary)]">
                      {practice.name}
                    </h3>
                    <p className="text-sm text-[var(--text-muted)]">{practice.summary}</p>
                  </div>
                  <Link
                    to={localePath(practice.path)}
                    className="inline-flex min-h-[44px] items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[var(--link-accent)]"
                  >
                    <span>
                      {t.common.explorePrefix} {practice.name}
                    </span>
                    <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
                  </Link>
                </article>
              ))}

              <article className="rounded-[20px] df-mesh border border-[var(--pink)]/50 p-6 space-y-4 text-[var(--white)]">
                <div className="space-y-1.5">
                  <p className="df-eyebrow df-eyebrow-dark">
                    {isAr ? 'الذراع الإبداعي' : 'Creative Arm'} · {studioPracticeSummary.roleLabel}
                  </p>
                  <h3 className="text-2xl font-extrabold text-[var(--white)]">
                    {studioPracticeSummary.name}
                  </h3>
                  <p className="text-sm text-[var(--on-dark-muted)]">
                    {studioPracticeSummary.summary}
                  </p>
                </div>
                <Link
                  to={localePath(studioPracticeSummary.path)}
                  className="inline-flex min-h-[44px] items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[var(--pink)]"
                >
                  <span>{t.nav.exploreDfStudio}</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
                </Link>
              </article>
            </div>
          </Container>
        </div>
      </Section>

      <CtaBand />
    </div>
  );
}
