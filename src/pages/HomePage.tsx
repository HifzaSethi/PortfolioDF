import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/brand/Logo';
import { TridiMark } from '../components/brand/TridiMark';
import { SiloedChannelsDiagram } from '../components/diagrams/SiloedChannelsDiagram';
import { useIntro } from '../components/intro/IntroContext';
import { Container } from '../components/layout/Container';
import { Section, TextReveal } from '../components/layout/Section';
import { CaseStudyCards } from '../components/sections/CaseStudyCards';
import { CtaBand } from '../components/sections/CtaBand';
import { MarqueeDivider } from '../components/sections/MarqueeDivider';
import { ProofStrip } from '../components/sections/ProofStrip';
import { AccentWord } from '../components/ui/AccentWord';
import { LinkButton } from '../components/ui/Button';
import { SectionHeading } from '../components/ui/SectionHeading';
import { SHOW_TM } from '../config/brand';
import { MOTION_CONFIG } from '../config/motion';
import { APPROVED_CASE_STUDIES, APPROVED_CLIENT_LOGOS } from '../data/proof';
import { usePageMeta } from '../hooks/usePageMeta';
import { useProjectPlate } from '../hooks/useProjectPlate';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTheme } from '../hooks/useTheme';
import { useLocalizedData } from '../i18n/data.ar';
import { useLanguage, useT } from '../i18n/useLanguage';
import { usePageChoreography } from '../lib/motion';

const SignalAlignmentModel = lazy(() =>
  import('../components/diagrams/SignalAlignmentModel').then((m) => ({
    default: m.SignalAlignmentModel,
  }))
);

export default function HomePage() {
  usePageMeta('/');
  const { localePath } = useLanguage();
  const { theme } = useTheme();
  const t = useT();
  const {
    isAr,
    positioningLine,
    practices,
    studioPracticeSummary,
    studioDisciplines,
    intelligenceStages,
    ecosystemNodes,
    industries,
  } = useLocalizedData();
  const pageRef = useRef<HTMLDivElement | null>(null);
  const heroCopyRef = useRef<HTMLDivElement | null>(null);
  const ecoPinRef = useRef<HTMLElement | null>(null);
  const manualEcoPauseUntilRef = useRef<number>(0);
  const lastScrolledEcoIdRef = useRef<string>('');
  const hasPlayedHeroRef = useRef(false);

  const reducedMotion = useReducedMotion();
  const { contentRevealAllowed } = useIntro();

  usePageChoreography(pageRef, [isAr]);

  const [activePracticeId, setActivePracticeId] = useState<string>(practices[0].id);
  const [activeEcoId, setActiveEcoId] = useState<string>(ecosystemNodes[0]?.id ?? 'business-objectives');
  const [activeIntelIdx, setActiveIntelIdx] = useState<number>(0);
  const [hoveredHeroPose, setHoveredHeroPose] = useState<number | null>(null);
  const [autoHeroPose, setAutoHeroPose] = useState<number>(0);
  const [isHeroInView, setIsHeroInView] = useState<boolean>(true);
  const [heroUnderlineDrawn, setHeroUnderlineDrawn] = useState<boolean>(() => reducedMotion);

  const activeHeroPose = hoveredHeroPose ?? (reducedMotion ? 0 : autoHeroPose);

  // Track hero visibility so ambient hero pose timer pauses when scrolled offscreen
  useEffect(() => {
    const el = heroCopyRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setIsHeroInView(entry?.isIntersecting ?? true);
      },
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Subtle ambient rotation across the 4 Intelligence stages when hero ledger is idle & visible
  useEffect(() => {
    if (reducedMotion || !isHeroInView || hoveredHeroPose !== null) return;
    const id = window.setInterval(() => {
      setAutoHeroPose((prev) => (prev + 1) % Math.max(1, intelligenceStages.length));
    }, 3600);
    return () => window.clearInterval(id);
  }, [reducedMotion, isHeroInView, hoveredHeroPose, intelligenceStages.length]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('df:scene-pose', { detail: { poseIndex: activeHeroPose } })
      );
    }
  }, [activeHeroPose]);

  // Hero masked headline reveal + accent underline sweep synced to intro gate
  useEffect(() => {
    if (reducedMotion) {
      setHeroUnderlineDrawn(true);
      return;
    }
    if (!contentRevealAllowed || hasPlayedHeroRef.current || !heroCopyRef.current) return;

    let disposed = false;
    let rafId = 0;
    let ctx: { revert: () => void } | null = null;
    let splitInstance: { revert: () => void; lines: Element[] } | null = null;

    const playHero = async () => {
      try {
        const isRtl = document.documentElement.dir === 'rtl';
        const [gsapMod, splitMod] = await Promise.all([
          import('gsap'),
          isRtl ? Promise.resolve(null) : import('gsap/SplitText'),
        ]);
        if (disposed || !heroCopyRef.current) return;

        hasPlayedHeroRef.current = true;
        const gsap = gsapMod.default;
        if (splitMod?.SplitText) {
          gsap.registerPlugin(splitMod.SplitText);
        }

        const root = heroCopyRef.current;
        const eyebrowEl = root.querySelector<HTMLElement>('[data-hero-eyebrow]');
        const headingEl = root.querySelector<HTMLElement>('h1');
        const leadEl = root.querySelector<HTMLElement>('[data-hero-lead]');
        const ctaEl = root.querySelector<HTMLElement>('[data-hero-cta]');

        ctx = gsap.context(() => {
          const tl = gsap.timeline({
            defaults: { ease: MOTION_CONFIG.easeGsap },
            onComplete: () => {
              if (!disposed) splitInstance?.revert();
            },
          });

          if (eyebrowEl) {
            tl.fromTo(
              eyebrowEl,
              { x: isRtl ? 16 : -16, opacity: 0 },
              { x: 0, opacity: 1, duration: 0.68, clearProps: 'transform,opacity' },
              0
            );
          }

          if (headingEl) {
            if (!isRtl && splitMod?.SplitText) {
              const split = splitMod.SplitText.create(headingEl, {
                type: 'lines,words',
                mask: 'lines',
                aria: 'auto',
                deepSlice: true,
              });
              splitInstance = split;
              if (split.lines.length > 0) {
                tl.fromTo(
                  split.lines,
                  { yPercent: 105, opacity: 0.12 },
                  {
                    yPercent: 0,
                    opacity: 1,
                    duration: MOTION_CONFIG.durations.heroMs / 1000,
                    stagger: MOTION_CONFIG.stagger.normal,
                    clearProps: 'transform,opacity',
                  },
                  0.06
                );
              }
            } else {
              tl.fromTo(
                headingEl,
                { y: 22, opacity: 0 },
                {
                  y: 0,
                  opacity: 1,
                  duration: MOTION_CONFIG.durations.heroMs / 1000,
                  clearProps: 'transform,opacity',
                },
                0.06
              );
            }
          }

          tl.call(() => {
            if (!disposed) setHeroUnderlineDrawn(true);
          }, [], 0.42);

          const tailTargets = [leadEl, ctaEl].filter((el): el is HTMLElement => Boolean(el));
          if (tailTargets.length > 0) {
            tl.fromTo(
              tailTargets,
              { y: 18, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.76,
                stagger: MOTION_CONFIG.stagger.wide,
                clearProps: 'transform,opacity',
              },
              0.24
            );
          }
        }, root);
      } catch {
        setHeroUnderlineDrawn(true);
      }
    };

    rafId = window.requestAnimationFrame(() => {
      rafId = 0;
      if (!disposed) void playHero();
    });

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      try {
        splitInstance?.revert();
      } catch {
        // ignore
      }
      ctx?.revert();
    };
  }, [contentRevealAllowed, reducedMotion]);

  const selectHomeEcoNode = (id: string, isUserInteraction = true) => {
    if (isUserInteraction) {
      manualEcoPauseUntilRef.current = performance.now() + 2200;
    }
    setActiveEcoId(id);
    if (typeof window !== 'undefined') {
      const idx = Math.max(
        0,
        ecosystemNodes.findIndex((n) => n.id === id)
      );
      window.dispatchEvent(
        new CustomEvent('df:select-ecosystem-node', {
          detail: { id, index: idx, total: ecosystemNodes.length },
        })
      );
    }
  };

  // Desktop pinned scroll-stepping across the 10 Ecosystem nodes
  useEffect(() => {
    const sectionEl = ecoPinRef.current;
    if (
      reducedMotion ||
      !sectionEl ||
      ecosystemNodes.length === 0 ||
      typeof window === 'undefined'
    ) {
      return;
    }

    let disposed = false;
    let rafId = 0;
    let mm: { revert: () => void } | null = null;

    const mountEcoPin = async () => {
      try {
        const [gsapMod, stMod] = await Promise.all([
          import('gsap'),
          import('gsap/ScrollTrigger'),
        ]);
        if (disposed || !ecoPinRef.current) return;

        const gsap = gsapMod.default;
        const { ScrollTrigger } = stMod;
        gsap.registerPlugin(ScrollTrigger);

        const matchMedia = gsap.matchMedia();
        mm = matchMedia;

        matchMedia.add('(min-width: 1024px)', () => {
          const st = ScrollTrigger.create({
            trigger: sectionEl,
            start: 'top top+=72',
            end: '+=1080',
            pin: true,
            pinSpacing: true,
            anticipatePin: 1,
            scrub: MOTION_CONFIG.scrub.pin,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (performance.now() < manualEcoPauseUntilRef.current) return;
              const idx = Math.min(
                ecosystemNodes.length - 1,
                Math.max(0, Math.floor(self.progress * ecosystemNodes.length))
              );
              const nextNode = ecosystemNodes[idx];
              if (nextNode && lastScrolledEcoIdRef.current !== nextNode.id) {
                lastScrolledEcoIdRef.current = nextNode.id;
                selectHomeEcoNode(nextNode.id, false);
              }
            },
          });

          return () => {
            st.kill();
          };
        });
      } catch {
        // Graceful non-pinned fallback
      }
    };

    rafId = window.requestAnimationFrame(() => {
      rafId = 0;
      if (!disposed) void mountEcoPin();
    });

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      mm?.revert();
    };
  }, [reducedMotion, ecosystemNodes]);

  const activeEcoNode =
    ecosystemNodes.find((n) => n.id === activeEcoId) ?? ecosystemNodes[0];

  const {
    ref: practicePlateRef,
    canTrack: practicePlateCanTrack,
    plateStyle: practicePlateStyle,
    handlers: practicePlateHandlers,
  } = useProjectPlate<HTMLDivElement>();

  const activePractice =
    practices.find((p) => p.id === activePracticeId) ?? practices[0];

  const hasProof = APPROVED_CLIENT_LOGOS.length > 0 || APPROVED_CASE_STUDIES.length > 0;
  const featuredIndustries = industries.slice(0, 6);

  return (
    <div ref={pageRef}>
      {/* 01 HERO — Asymmetric Editorial Studio Stage */}
      <Section
        id="home-hero"
        surface="hero-adaptive"
        className="min-h-[calc(100svh-var(--header-height,76px))] flex items-center py-10 sm:py-20 lg:py-24"
      >
        <Container>
          <div className="grid gap-10 lg:gap-14 lg:grid-cols-12 lg:items-center">
            <div ref={heroCopyRef} className="lg:col-span-7 space-y-6 sm:space-y-8">
              <SectionHeading as="p" size="subheading" tone="auto" data-hero-eyebrow="">
                {isAr ? 'الأداء في سياقه الكامل' : 'Performance in Context'}
              </SectionHeading>

              <SectionHeading as="h1" size="display" tone="auto">
                {isAr ? (
                  <>
                    نرى{' '}
                    <AccentWord
                      className="df-hero-underline"
                      data-drawn={heroUnderlineDrawn ? 'true' : undefined}
                    >
                      المشهد كاملاً.
                    </AccentWord>
                  </>
                ) : (
                  <>
                    See the whole{' '}
                    <AccentWord
                      className="df-hero-underline"
                      data-drawn={heroUnderlineDrawn ? 'true' : undefined}
                    >
                      field.
                    </AccentWord>
                  </>
                )}
              </SectionHeading>

              <p
                data-hero-lead=""
                className="max-w-[60ch] text-[length:var(--text-body)] leading-relaxed text-[var(--text-muted)]"
              >
                {isAr ? (
                  <>
                    Digital Field. شركة {positioningLine} توحّد الإشارات التي تقيسها الجهات الأخرى
                    بشكل منفصل في منظومة نمو تجاري واحدة.
                  </>
                ) : (
                  <>
                    Digital Field. is a {positioningLine} uniting signals other agencies report
                    separately into one connected system.
                  </>
                )}
              </p>

              <div data-hero-cta="" className="flex flex-wrap items-center gap-3 sm:gap-5 pt-2">
                <LinkButton
                  to="/contact"
                  variant="primary"
                  magnetic
                  ctaLabel={t.actions.startTheConversation}
                  ctaLocation="home_hero"
                >
                  <span>{t.actions.startTheConversation}</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4 df-btn-arrow rtl:rotate-180" />
                </LinkButton>
                <Link
                  to={localePath('/services/intelligence')}
                  className="df-link-sweep inline-flex min-h-[44px] items-center gap-1.5 px-2 text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--link-accent)]"
                >
                  <span>{isAr ? 'اكتشف منهجيتنا' : 'See how we think'}</span>
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4 rtl:-scale-x-100" />
                </Link>
                <Link
                  to={localePath('/about')}
                  className="df-link-sweep inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  {t.nav.about}
                </Link>
              </div>
            </div>

            {/* Right Architectural Studio Stage: Transparent Viewport Window over GlobalScene + Solid Ledger */}
            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-[28px] border border-[var(--border-subtle)] bg-transparent shadow-[var(--shadow-card)]">
                {/* Unobstructed Transparent Aperture aligned with GlobalScene Hero Monolith */}
                <div
                  data-scene-anchor="hero"
                  aria-label={
                    isAr ? 'مجسم Digital Field ثلاثي الأبعاد' : 'Digital Field 3D studio stage'
                  }
                  className="relative flex h-[220px] sm:h-[320px] w-full items-center justify-center border-b border-[var(--border-subtle)] bg-transparent"
                >
                  {/* Static architectural badge shown on mobile (<768px) or reduced-motion where WebGL is disabled */}
                  <div className="flex items-center gap-4 md:hidden">
                    <Logo
                      variant="icon"
                      theme={theme === 'day' ? 'light' : 'dark'}
                      size="lg"
                    />
                    <TridiMark
                      size={28}
                      tone={theme === 'day' ? 'light' : 'dark'}
                      className="opacity-75"
                    />
                  </div>
                </div>

                {/* Crisp Solid-Surface Pipeline Ledger below 3D Stage */}
                <div className="relative z-10 bg-[var(--bg-elevated)]/92 p-6 sm:p-8 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="df-eyebrow text-[var(--text-primary)]">
                      {isAr
                        ? 'البيانات ← السياق ← الذكاء ← الإجراء'
                        : 'Data → Context → Intelligence → Action'}
                    </p>
                    <TridiMark size={20} tone="auto" className="opacity-70 shrink-0" />
                  </div>

                  <ol
                    onMouseLeave={() => setHoveredHeroPose(null)}
                    className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]"
                  >
                    {intelligenceStages.map((stage, idx) => {
                      const isStageHighlighted = idx === activeHeroPose;
                      return (
                        <li key={stage.id}>
                          <Link
                            to={localePath('/services/intelligence')}
                            onMouseEnter={() => setHoveredHeroPose(idx)}
                            onFocus={() => setHoveredHeroPose(idx)}
                            onBlur={() => setHoveredHeroPose(null)}
                            className={`group flex min-h-[48px] flex-col items-start sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-4 py-2.5 px-2 -mx-2 rounded-[10px] text-sm transition-[color,background-color,transform] duration-[var(--dur-fast)] ease-[var(--ease-out)] ${
                              isStageHighlighted
                                ? 'bg-[var(--bg-page)]/70 text-[var(--link-accent)]'
                                : 'hover:text-[var(--link-accent)]'
                            }`}
                          >
                            <div className="flex items-baseline gap-3 min-w-0 shrink-0">
                              <span
                                className={`text-xs font-semibold tabular-nums transition-colors duration-[var(--dur-fast)] ${
                                  isStageHighlighted
                                    ? 'text-[var(--pink)]'
                                    : 'text-[var(--text-subtle)]'
                                }`}
                              >
                                0{idx + 1}
                              </span>
                              <span
                                className={`font-bold transition-colors duration-[var(--dur-fast)] ${
                                  isStageHighlighted
                                    ? 'text-[var(--link-accent)]'
                                    : 'text-[var(--text-primary)] group-hover:text-[var(--link-accent)]'
                                }`}
                              >
                                {stage.label}
                              </span>
                            </div>
                            <span className="text-xs text-[var(--text-muted)] text-start sm:text-end sm:truncate ps-7 sm:ps-0">
                              {stage.question}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ol>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
                      {isAr ? 'دبي · الرياض' : 'Dubai · Riyadh'}
                    </p>
                    <Link
                      to={localePath('/services')}
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--link-accent)] df-link-sweep shrink-0"
                    >
                      <span>{t.common.allPractices}</span>
                      <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 rtl:rotate-180" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* 02 THE PROBLEM & REFRAME — L-Shaped Editorial Framing */}
      <Section surface="page" data-scene-anchor="silo-gap" className="py-16 sm:py-24 lg:py-28">
        <Container>
          <div className="grid gap-10 lg:gap-14 lg:grid-cols-12 lg:items-start">
            {/* Vertical L-Stem Anchor: Claim-then-Reframe */}
            <aside className="lg:col-span-4 lg:sticky lg:top-28 border-t border-[var(--border-strong)] pt-6 space-y-5">
              <p className="df-eyebrow">
                {isAr ? 'الفجوة التجارية' : 'The Silo Gap'}
              </p>
              <blockquote className="space-y-4">
                <p className="text-lg font-normal leading-relaxed text-[var(--text-muted)]">
                  {isAr
                    ? 'معظم الوكالات تسأل: «كيف نحسّن أداء الحملة؟»'
                    : 'Most agencies ask: “How do we improve the campaign?”'}
                </p>
                <p className="text-xl sm:text-2xl font-extrabold leading-snug tracking-tight text-[var(--text-primary)]">
                  {isAr
                    ? 'DF. تسأل: «ما الذي تسعى الأعمال إلى تحقيقه، وما العوامل المؤثرة فيه عبر كامل الميدان؟»'
                    : 'DF. asks: “What is the business trying to achieve, and what across the field is influencing it?”'}
                </p>
              </blockquote>
            </aside>

            {/* Horizontal L-Arm: Problem Thesis + Siloed Channels Visual */}
            <div className="lg:col-span-8 space-y-8">
              <div data-gsap="headline" className="space-y-4">
                <SectionHeading as="h2" size="h2">
                  {isAr ? (
                    <>
                      المختصون يطوّرون القنوات. والأعمال تتحمل{' '}
                      <AccentWord>الفجوات.</AccentWord>
                    </>
                  ) : (
                    <>
                      Specialists optimise channels. Businesses inherit the{' '}
                      <AccentWord>gaps.</AccentWord>
                    </>
                  )}
                </SectionHeading>
                <div data-gsap="body" className="grid gap-6 sm:grid-cols-2 pt-2">
                  <p className="text-[length:var(--text-body)] leading-relaxed text-[var(--text-primary)]">
                    {isAr
                      ? 'أخصائي يدير الوسائط المدفوعة، وآخر يدير SEO، وثالث المحتوى، ورابع الموقع الإلكتروني، وخامس التحليلات.'
                      : 'One specialist runs paid media, another SEO, another content, another websites, and another analytics.'}
                  </p>
                  <p className="text-[length:var(--text-body)] leading-relaxed text-[var(--text-muted)]">
                    {isAr
                      ? 'كل جهة تقدّم تقاريرها داخل جزيرتها المنفصلة، لتترك الإدارة أمام نصائح متباينة دون رؤية موحدة لما يحرك النمو التجاري.'
                      : 'Each reports inside its own silo, leaving leadership with disconnected advice and no single view of what drives commercial growth.'}
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <SiloedChannelsDiagram />
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <MarqueeDivider />

      {/* 03 ECOSYSTEM FRAMEWORK & SIGNAL ALIGNMENT — T-Shaped Editorial Chapter */}
      <Section
        ref={ecoPinRef}
        id="ecosystem-chapter"
        data-scene-anchor="ecosystem"
        surface="tint"
        data-gsap-pinned={!reducedMotion ? 'true' : undefined}
        className="py-16 sm:py-24 lg:py-28"
      >
        <Container className="space-y-10 sm:space-y-14">
          {/* Top T-Bar */}
          <div className="grid gap-6 sm:gap-8 lg:grid-cols-12 lg:items-end border-b border-[var(--border-strong)] pb-8 sm:pb-12">
            <TextReveal className="lg:col-span-7 space-y-3">
              <p className="df-eyebrow">
                {isAr ? 'إطار المنظومة الرقمية' : 'The Ecosystem Framework'}
              </p>
              <SectionHeading as="h2" size="h2">
                {isAr ? (
                  <>
                    لا شيء يؤدي بمعزل عن <AccentWord>البقية.</AccentWord>
                  </>
                ) : (
                  <>
                    Nothing performs in <AccentWord>isolation.</AccentWord>
                  </>
                )}
              </SectionHeading>
            </TextReveal>

            <div className="lg:col-span-5 space-y-4">
              <p className="text-[length:var(--text-body)] leading-relaxed text-[var(--text-primary)]">
                {isAr
                  ? 'يمتلك كل من التسويق والمبيعات والعلامة والتجارة الإلكترونية والتقنية وتجربة العملاء والتحليلات جزءاً من الحقيقة.'
                  : 'Marketing, sales, brand, e-commerce, technology, CX, and analytics departments each hold part of the truth.'}
              </p>
              <Link
                to={localePath('/about')}
                className="df-link-sweep inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--link-accent)]"
              >
                <span>{isAr ? 'استكشف عقد المنظومة العشر' : 'Explore the 10 Ecosystem Nodes'}</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            </div>
          </div>

          {/* T-Stem Split: Interactive Signal Model + Clean Unboxed 10-Node Chain Index */}
          <div className="grid gap-8 lg:gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7">
              <Suspense
                fallback={
                  <div
                    aria-hidden="true"
                    className="df-card-surface df-panel-hairline p-4 sm:p-7 space-y-4"
                  >
                    <div className="h-11 w-full bg-[var(--border-subtle)]/60" />
                    <div className="w-full aspect-[400/260] min-h-[230px] border border-[var(--border-subtle)] bg-[var(--bg-page)]" />
                  </div>
                }
              >
                <SignalAlignmentModel disablePin />
              </Suspense>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <p className="df-eyebrow">
                  {isAr ? 'مسار الأثر من الهدف إلى الإيرادات' : 'Connected Signal Chain · 01 to 10'}
                </p>
                <span className="text-xs font-bold tabular-nums text-[var(--link-accent)]">
                  {String(activeEcoNode.order).padStart(2, '0')} / {String(ecosystemNodes.length).padStart(2, '0')}
                </span>
              </div>

              <ol
                className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]"
                role="listbox"
                aria-label={isAr ? 'عقد المنظومة الرقمية' : 'Connected Ecosystem Nodes'}
              >
                {ecosystemNodes.map((node) => {
                  const isNodeActive = node.id === activeEcoNode.id;
                  return (
                    <li key={node.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={isNodeActive}
                        onMouseEnter={() => selectHomeEcoNode(node.id, true)}
                        onFocus={() => selectHomeEcoNode(node.id, true)}
                        onClick={() => selectHomeEcoNode(node.id, true)}
                        className={`w-full flex items-baseline justify-between gap-4 py-2.5 px-3 text-start text-sm transition-[color,background-color,transform,opacity,box-shadow] duration-[var(--dur-fast)] ease-[var(--ease-out)] cursor-pointer ${
                          isNodeActive
                            ? 'bg-[var(--bg-elevated)] text-[var(--link-accent)] translate-x-1 rtl:-translate-x-1 scale-[1.015] shadow-[var(--shadow-subtle)] opacity-100 border-s-2 border-[var(--pink)]'
                            : 'text-[var(--text-primary)] opacity-75 hover:opacity-100 hover:text-[var(--link-accent)]'
                        }`}
                      >
                        <span className="font-bold">{node.shortTitle}</span>
                        <span
                          className={`text-xs font-semibold tabular-nums ${
                            isNodeActive ? 'text-[var(--link-accent)]' : 'text-[var(--text-subtle)]'
                          }`}
                        >
                          {String(node.order).padStart(2, '0')}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>

              {/* Contextual Node Intelligence Readout */}
              <div
                aria-live="polite"
                className="df-card-surface df-panel-hairline rounded-[20px] p-5 sm:p-6 space-y-2.5 transition-[border-color] duration-[var(--dur-fast)] ease-[var(--ease-out)]"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm font-extrabold text-[var(--text-primary)]">
                    {activeEcoNode.title}
                  </p>
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--pink)] tabular-nums shrink-0">
                    #{String(activeEcoNode.order).padStart(2, '0')}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                  {activeEcoNode.summary}
                </p>
                <p className="text-[11px] font-semibold text-[var(--text-subtle)] leading-relaxed">
                  {activeEcoNode.items.slice(0, 6).join(' · ')}
                </p>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* 04 THE DF. INTELLIGENCE FRAMEWORK™ — Dedicated Dark Chapter */}
      <Section
        surface="dark-mesh"
        data-scene-anchor="intelligence"
        className="relative overflow-hidden py-16 sm:py-24 lg:py-28"
      >
        <Container className="relative z-10 space-y-10 sm:space-y-14">
          <div className="grid gap-6 sm:gap-8 lg:grid-cols-12 lg:items-end border-b border-[var(--border-dark)] pb-8 sm:pb-12">
            <div data-gsap="headline" className="lg:col-span-8 space-y-3">
              <div className="flex items-center gap-3">
                <TridiMark size={24} tone="dark" className="opacity-80 shrink-0" />
                <p className="df-eyebrow df-eyebrow-dark">
                  {isAr
                    ? 'إطار الذكاء التجاري من DF.'
                    : SHOW_TM
                      ? 'The DF. Intelligence Framework™'
                      : 'The DF. Intelligence Framework'}
                </p>
              </div>
              <SectionHeading as="h2" size="h2" tone="dark">
                {isAr ? (
                  <>
                    معظم الوكالات تقدم تقارير. DF. تقدم{' '}
                    <AccentWord>ذكاءً تجارياً.</AccentWord>
                  </>
                ) : (
                  <>
                    Most agencies provide reporting. DF. provides{' '}
                    <AccentWord>intelligence.</AccentWord>
                  </>
                )}
              </SectionHeading>
            </div>

            <div className="lg:col-span-4 lg:flex lg:justify-end">
              <LinkButton to="/services/intelligence" variant="secondary">
                <span>{isAr ? 'استكشف الإطار الكامل' : 'Explore Intelligence'}</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4 df-btn-arrow rtl:rotate-180" />
              </LinkButton>
            </div>
          </div>

          <div className="space-y-6">
            {/* Progression Hairline Rail across DATA -> CONTEXT -> INTELLIGENCE -> ACTION */}
            <div className="hidden md:block relative h-px bg-[var(--border-dark)]" aria-hidden="true">
              <div
                className="h-[2px] -mt-px bg-[var(--pink)] transition-[width] duration-[var(--dur-base)] ease-[var(--ease-out)]"
                style={{ width: `${((activeIntelIdx + 1) / Math.max(1, intelligenceStages.length)) * 100}%` }}
              />
            </div>

            <div data-gsap="stagger" className="grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-4 [perspective:1200px]">
              {intelligenceStages.map((stage, idx) => {
                const isSelected = idx === activeIntelIdx;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    data-gsap-item=""
                    onMouseEnter={() => {
                      setActiveIntelIdx(idx);
                      window.dispatchEvent(
                        new CustomEvent('df:select-intelligence-stage', { detail: { index: idx } })
                      );
                    }}
                    onFocus={() => {
                      setActiveIntelIdx(idx);
                      window.dispatchEvent(
                        new CustomEvent('df:select-intelligence-stage', { detail: { index: idx } })
                      );
                    }}
                    onClick={() => {
                      setActiveIntelIdx(idx);
                      window.dispatchEvent(
                        new CustomEvent('df:select-intelligence-stage', { detail: { index: idx } })
                      );
                    }}
                    aria-pressed={isSelected}
                    className={`group text-start border-t pt-6 pb-5 px-5 rounded-[20px] space-y-3 transition-[transform,border-color,background-color,opacity] duration-[var(--dur-base)] ease-[var(--ease-out)] cursor-pointer ${
                      isSelected
                        ? 'border-[var(--pink)] bg-[rgba(226,51,137,0.08)] opacity-100 -translate-y-1'
                        : 'border-[var(--border-dark-strong)] bg-transparent opacity-70 hover:opacity-95 hover:border-[var(--pink)]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--on-dark-subtle)] tabular-nums">
                        0{idx + 1} · {stage.label}
                      </p>
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-3 rounded-[1px] transition-colors duration-[var(--dur-fast)] ${
                          isSelected ? 'bg-[var(--pink)]' : 'bg-[var(--border-dark-strong)]'
                        }`}
                      />
                    </div>
                    <h3 className="text-xl font-extrabold text-[var(--white)]">
                      {stage.question}
                    </h3>
                    <p className="text-sm leading-relaxed text-[var(--on-dark-muted)]">
                      {stage.explanation}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </Container>
      </Section>

      {/* 05 CORE PRACTICES + DF. STUDIO — L-Shaped Architectural Chapter */}
      <Section surface="page" data-scene-anchor="services" className="py-16 sm:py-24 lg:py-28">
        <Container className="space-y-12 sm:space-y-16">
          <div className="grid gap-10 lg:gap-14 lg:grid-cols-12 lg:items-start">
            {/* Sticky Left Anchor: Thesis + Live Practice Context */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
              <div className="space-y-3">
                <p className="df-eyebrow">
                  {isAr ? 'الممارسات الخمس' : 'Core Practices'}
                </p>
                <SectionHeading as="h2" size="h2">
                  {isAr ? (
                    <>
                      الذكاء التجاري في المركز. وأربع ممارسات في{' '}
                      <AccentWord>حركة متكاملة.</AccentWord>
                    </>
                  ) : (
                    <>
                      Intelligence at the centre. Four practices in{' '}
                      <AccentWord>motion.</AccentWord>
                    </>
                  )}
                </SectionHeading>
                <p className="text-[length:var(--text-body)] font-semibold text-[var(--text-primary)]">
                  {isAr
                    ? 'كل ممارسة أخرى تنتج نشاطاً. والذكاء التجاري يحوله إلى قرارات.'
                    : 'Every other practice produces activity. Intelligence turns it into decisions.'}
                </p>
              </div>

              {/* Active Practice Detail Plate (Single elevated slate block) */}
              <div
                ref={practicePlateRef}
                style={practicePlateStyle}
                {...(practicePlateCanTrack ? practicePlateHandlers : {})}
                className="df-project-plate df-mesh relative min-h-[240px] sm:min-h-[296px] w-full overflow-hidden rounded-[28px] border border-[var(--border-dark)] p-6 sm:p-8 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="df-eyebrow df-eyebrow-dark">
                      {activePractice.roleLabel}
                    </p>
                    <Logo variant="icon" theme="dark" size="sm" />
                  </div>
                  <p className="text-2xl font-extrabold tracking-tight text-[var(--white)]">
                    {activePractice.name}
                  </p>
                  <p className="text-sm leading-relaxed text-[var(--on-dark-muted)]">
                    {activePractice.summary}
                  </p>
                </div>

                <div className="pt-5 border-t border-[var(--border-dark)] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[var(--on-dark-muted)]">
                    {activePractice.keyServices.slice(0, 3).join(' · ')}
                  </p>
                  <Link
                    to={localePath(activePractice.path)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--pink)] df-link-sweep shrink-0"
                  >
                    <span>
                      {t.common.explorePrefix} {activePractice.name}
                    </span>
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 rtl:rotate-180" />
                  </Link>
                </div>
                <div aria-hidden="true" className="df-project-plate-sheen" />
              </div>
            </div>

            {/* Right Interactive Practice Index */}
            <div className="lg:col-span-7 space-y-6">
              <ul
                data-gsap="stagger"
                className="divide-y divide-[var(--border-strong)] border-y border-[var(--border-strong)]"
              >
                {practices.map((practice, idx) => {
                  const isActive = practice.id === activePractice.id;
                  return (
                    <li
                      key={practice.id}
                      data-gsap-item=""
                      className="df-row"
                      data-active={isActive ? 'true' : undefined}
                    >
                      <Link
                        to={localePath(practice.path)}
                        onMouseEnter={() => setActivePracticeId(practice.id)}
                        onFocus={() => setActivePracticeId(practice.id)}
                        className={`relative z-10 flex items-center justify-between gap-4 py-5 sm:py-6 px-3 transition-colors ${
                          isActive
                            ? 'text-[var(--text-primary)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <div className="space-y-1.5 min-w-0">
                          <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-subtle)] tabular-nums">
                            0{idx + 1} · {practice.roleLabel}
                          </span>
                          <span className="df-row-title block text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                            {practice.name}
                          </span>
                          <span className="block text-sm text-[var(--text-muted)]">
                            {practice.tagline}
                          </span>
                        </div>
                        <ArrowUpRight
                          aria-hidden="true"
                          className={`df-row-arrow h-5 w-5 shrink-0 rtl:-scale-x-100 transition-transform duration-[var(--dur-base)] ease-[var(--ease-out)] ${
                            isActive ? 'opacity-100 translate-x-0.5 -translate-y-0.5' : 'opacity-60'
                          }`}
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Integrated DF. Studio Ledger Band (Clean hairline index, zero repetitive card rows) */}
          <div className="border-t border-[var(--border-strong)] pt-12 sm:pt-16 grid gap-10 lg:grid-cols-12 lg:items-start">
            <div data-gsap="headline" className="lg:col-span-5 space-y-5">
              <p className="df-eyebrow">
                {isAr ? 'الذراع الإبداعي · DF. Studio' : 'Creative Arm · DF. Studio'}
              </p>
              <SectionHeading as="h2" size="h2">
                {isAr ? (
                  <>
                    المحتوى في <AccentWord>سياقه.</AccentWord>
                  </>
                ) : (
                  <>
                    Content in <AccentWord>Context.</AccentWord>
                  </>
                )}
              </SectionHeading>
              <div data-gsap="body" className="space-y-2">
                <p className="text-[length:var(--text-body)] text-[var(--text-muted)]">
                  {isAr
                    ? 'معظم الاستوديوهات تسأل عمّا يبدو جميلاً.'
                    : 'Most studios ask what looks good.'}
                </p>
                <p className="text-[length:var(--text-body-lg)] font-bold text-[var(--text-primary)]">
                  {isAr
                    ? 'DF. Studio يسأل عمّا يجب أن يحققه المحتوى تجارياً.'
                    : 'DF. Studio asks what the content needs to achieve.'}
                </p>
              </div>
              <div className="pt-2">
                <LinkButton to={studioPracticeSummary.path} variant="primary">
                  <span>{t.nav.exploreDfStudio}</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
                </LinkButton>
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="df-eyebrow pb-4">
                {isAr ? 'ستة تخصصات إنتاجية' : 'Six Production Disciplines'}
              </p>
              <ol data-gsap="stagger" className="grid sm:grid-cols-2 border-t border-[var(--border-subtle)]">
                {studioDisciplines.map((disc, idx) => (
                  <li
                    key={disc.id}
                    data-gsap-item=""
                    className="border-b border-[var(--border-subtle)] py-4 sm:pe-6 flex items-baseline gap-3"
                  >
                    <span className="text-xs font-bold tabular-nums text-[var(--text-subtle)]">
                      0{idx + 1}
                    </span>
                    <div>
                      <p className="text-base font-extrabold text-[var(--text-primary)]">
                        {disc.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">{disc.tagline}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Container>
      </Section>

      {/* 06 HOSPITALITY & INDUSTRIES — Asymmetric Contrast Split */}
      <Section surface="tint" data-scene-anchor="industries" className="py-16 sm:py-24 lg:py-28">
        <Container>
          <div className="grid gap-10 lg:grid-cols-12 lg:items-stretch">
            {/* Dark Hospitality Anchor */}
            <div className="lg:col-span-7 relative overflow-hidden df-mesh rounded-[28px] border border-[var(--border-dark)] p-6 sm:p-10 flex flex-col justify-between gap-8">
              <div data-gsap="headline" className="relative z-10 space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <p className="df-eyebrow df-eyebrow-dark">
                    {isAr ? 'تخصص الضيافة' : 'Hospitality Practice'}
                  </p>
                  <TridiMark size={26} tone="dark" className="opacity-75 shrink-0" />
                </div>

                <SectionHeading as="h2" size="h2" tone="dark">
                  {isAr ? (
                    <>
                      مصمم لأداء قطاع <AccentWord>الضيافة.</AccentWord>
                    </>
                  ) : (
                    <>
                      Built for hospitality <AccentWord>performance.</AccentWord>
                    </>
                  )}
                </SectionHeading>

                <p className="text-[length:var(--text-body)] leading-relaxed text-[var(--on-dark-muted)] max-w-[48ch]">
                  {isAr
                    ? 'التسعير، والطلب البحثي، وتوزيع OTAs، وتقييمات الضيوف، والموسمية كلها تحرّك الحجوزات. نربط جميع نقاط اتصال الضيافة الـ 14 في محرك تجاري واحد.'
                    : 'Pricing, search demand, OTA distribution, guest reviews, and seasonality all move bookings. We connect all 14 hospitality touchpoints into one commercial engine.'}
                </p>
              </div>

              <div className="relative z-10 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4 border-y border-[var(--border-dark)] py-4 text-xs sm:text-sm font-bold text-[var(--white)]">
                  <span>{isAr ? 'الحجوزات المباشرة وADR' : 'Direct Bookings & ADR'}</span>
                  <span>{isAr ? 'العائد RevPAR' : 'RevPAR & Yield'}</span>
                  <span>{isAr ? 'قابلية حجز وكلاء AI' : 'AXO Agent Bookability'}</span>
                </div>

                <LinkButton to="/hospitality" variant="primary">
                  <span>
                    {t.common.explorePrefix} {t.nav.hospitality}
                  </span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
                </LinkButton>
              </div>
            </div>

            {/* Clean Neutral Industries Ledger */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-6 border-t border-[var(--border-strong)] lg:border-t-0 lg:border-s lg:ps-10 pt-8 lg:pt-0">
              <div className="space-y-4">
                <p className="df-eyebrow">
                  {isAr ? 'القطاعات' : 'Industries'}
                </p>
                <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  {isAr ? 'تسعة قطاعات. منظور مترابط واحد.' : 'Nine sectors. One connected perspective.'}
                </h3>

                <ul className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                  {featuredIndustries.map((sector) => (
                    <li key={sector.id}>
                      <Link
                        to={localePath(sector.path)}
                        className="group flex min-h-[44px] items-center justify-between gap-3 py-2.5 text-sm font-bold text-[var(--text-primary)] hover:text-[var(--link-accent)]"
                      >
                        <span>{sector.name}</span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 opacity-60 transition-transform group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 rtl:-scale-x-100"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                to={localePath('/industries')}
                className="df-link-sweep inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--link-accent)] self-start"
              >
                <span>{t.common.allIndustries}</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            </div>
          </div>
        </Container>
      </Section>

      {/* 07 PROOF — Renders only when real approved logos/case studies exist */}
      {hasProof && (
        <>
          <ProofStrip />
          <CaseStudyCards />
        </>
      )}

      {/* 08 CTA — Closing Question */}
      <CtaBand />
    </div>
  );
}
