import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SiloedChannelsDiagram } from '../components/diagrams/SiloedChannelsDiagram';
import { WaterMedia } from '../components/effects/WaterMedia';
import { useIntro } from '../components/intro/IntroContext';
import { useSceneStatus } from '../components/scene/SceneContext';
import { usePageChoreography } from '../lib/motion';

const SignalAlignmentModel = lazy(() =>
  import('../components/diagrams/SignalAlignmentModel').then((m) => ({
    default: m.SignalAlignmentModel,
  }))
);
const EcosystemDiagram = lazy(() =>
  import('../components/diagrams/EcosystemDiagram').then((m) => ({
    default: m.EcosystemDiagram,
  }))
);
const IntelligenceFramework = lazy(() =>
  import('../components/diagrams/IntelligenceFramework').then((m) => ({
    default: m.IntelligenceFramework,
  }))
);
import { Container } from '../components/layout/Container';
import { Section, TextReveal } from '../components/layout/Section';
import { CtaBand } from '../components/sections/CtaBand';
import { ValueList } from '../components/sections/ValueList';
import { LinkButton } from '../components/ui/Button';
import { ArchitecturalConnector } from '../components/ui/ArchitecturalConnector';
import { GradientText } from '../components/ui/GradientText';
import { ResponsiveImage } from '../components/ui/ResponsiveImage';
import { SectionHeading } from '../components/ui/SectionHeading';
import { useContent } from '../context/ContentContext';
import type { DfImageKey } from '../data/dfImages';
import { ECOSYSTEM_INTRO } from '../data/ecosystem';
import { PRACTICES, STUDIO_PRACTICE_SUMMARY } from '../data/practices';
import { usePageMeta } from '../hooks/usePageMeta';
import { useProjectPlate } from '../hooks/useProjectPlate';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTheme } from '../hooks/useTheme';

const PRACTICE_IMAGE_MAP: Record<string, DfImageKey> = {
  intelligence: 'intelligence-wave-sphere',
  'performance-marketing': 'performance-hotel-lobby',
  'search-intelligence': 'search-geodesic-sphere',
  'growth-marketing': 'growth-spiral-rings',
  'digital-transformation': 'transformation-glass-cubes',
};

const INDUSTRY_IMAGE_MAP: Record<string, { imageKey: DfImageKey; aiGenerated?: boolean }> = {
  hospitality: { imageKey: 'hospitality-tower-pool' },
  'food-beverage': { imageKey: 'studio-fine-dining' },
  'lifestyle-luxury': { imageKey: 'studio-chrome-product-ai', aiGenerated: true },
};

export default function HomePage() {
  usePageMeta('/');
  const { contentRevealAllowed } = useIntro();
  const { content } = useContent();
  const studioDisciplines = content.studio.disciplines;
  const industries = content.industries.items;
  const reducedMotion = useReducedMotion();
  const { theme } = useTheme();
  const { useStaticFallback } = useSceneStatus();
  const showHeroContent = contentRevealAllowed || reducedMotion;
  const pageRef = useRef<HTMLDivElement | null>(null);

  usePageChoreography(pageRef, [showHeroContent]);

  const [activePracticeId, setActivePracticeId] = useState<string>(PRACTICES[0].id);
  const [hoveredIndustryId, setHoveredIndustryId] = useState<string | null>('hospitality');

  const heroParallaxRef = useRef<HTMLDivElement | null>(null);
  const {
    ref: practicePlateRef,
    canTrack: practicePlateCanTrack,
    plateStyle: practicePlateStyle,
    handlers: practicePlateHandlers,
  } = useProjectPlate<HTMLDivElement>();

  useEffect(() => {
    const el = heroParallaxRef.current;
    if (!useStaticFallback || !el || reducedMotion || typeof window === 'undefined') return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    let rafId = 0;
    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width || 1);
      const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height || 1);
      const clampedX = Math.max(-1, Math.min(1, relX)) * 8;
      const clampedY = Math.max(-1, Math.min(1, relY)) * 8;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        el.style.transform = `translate3d(${clampedX.toFixed(2)}px, ${clampedY.toFixed(2)}px, 0)`;
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(rafId);
      el.style.transform = 'translate3d(0px, 0px, 0)';
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [reducedMotion, useStaticFallback]);

  const activePractice =
    PRACTICES.find((p) => p.id === activePracticeId) ?? PRACTICES[0];

  const activeIndustryMedia = hoveredIndustryId ? INDUSTRY_IMAGE_MAP[hoveredIndustryId] : undefined;
  const activeIndustryObj = hoveredIndustryId
    ? industries.find((ind) => ind.id === hoveredIndustryId)
    : undefined;

  return (
    <div ref={pageRef}>
      {/* 01 HERO — Editorial Two-Column Hero with Persistent 3D Brand Centerpiece */}
      <Section
        id="home-hero"
        surface="hero-adaptive"
        className="pt-6 pb-8 sm:pt-14 sm:pb-20 lg:min-h-[calc(100svh-var(--header-height,72px))] flex items-center"
      >
        <Container>
          <div className="grid gap-6 sm:gap-10 lg:grid-cols-12 lg:items-center">
            <div
              className={`lg:col-span-7 space-y-4 sm:space-y-6 transition-[opacity,transform] duration-[var(--dur-hero)] ease-[var(--ease-out)] ${
                showHeroContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
              }`}
            >
              <SectionHeading as="h1" size="display" tone="auto">
                SEE THE <GradientText>WHOLE FIELD.</GradientText>
              </SectionHeading>

              <p className="max-w-[54ch] text-[length:var(--text-body)] leading-relaxed text-[var(--text-muted)]">
                Nothing performs in isolation. DF. is a Digital Performance &amp; Intelligence
                Consultancy that connects the signals others report separately.
              </p>

              <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1 sm:pt-3">
                <LinkButton to="/contact" variant={theme === 'night' ? 'gradient' : 'primary'} magnetic>
                  <span>Start a conversation</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4 df-btn-arrow" />
                </LinkButton>
                <LinkButton to="/about" variant="secondary">
                  <span>See how we think</span>
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4 df-btn-arrow" />
                </LinkButton>
              </div>
            </div>

            <div className="lg:col-span-5">
              {useStaticFallback ? (
                <div
                  ref={heroParallaxRef}
                  className="transition-transform duration-[var(--dur-hero)] ease-[var(--ease-out)] will-change-transform"
                >
                  <WaterMedia
                    imageKey="hero-interlocking-rings"
                    priority
                    overlayScrim="radial-edge"
                    sizes="(min-width: 1024px) 640px, 100vw"
                    className="mx-auto w-full max-w-[640px] aspect-[4/5] sm:aspect-square"
                  />
                </div>
              ) : (
                <div
                  aria-hidden="true"
                  className="mx-auto w-full min-h-[260px] sm:min-h-[340px] lg:min-h-[480px]"
                />
              )}
            </div>
          </div>
        </Container>
      </Section>

      {/* 02 THE PROBLEM */}
      <Section surface="off-white">
        <Container>
          <ArchitecturalConnector index="01" label="The Context" />
          <div data-gsap="headline" className="border-b border-[var(--border-subtle)] pb-10">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              The Fragmentation Problem
            </p>
            <SectionHeading as="h2" size="h1" className="mt-4 max-w-4xl">
              Specialists optimize channels. Businesses inherit the gaps between them.
            </SectionHeading>
          </div>

          <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-[length:var(--text-body-lg)] leading-relaxed text-[var(--text-primary)]">
                The industry is highly specialized: one agency manages paid media, another SEO,
                another content, another websites, and another analytics.
              </p>
              <p className="text-base leading-relaxed text-[var(--text-muted)]">
                Each produces valid insight inside its own silo, yet leadership is left with
                fragmented data, disconnected recommendations, and no clear view of what truly
                drives commercial performance.
              </p>

              <div className="pt-4">
                <SiloedChannelsDiagram />
              </div>
            </div>

            <div className="lg:col-span-6 border-l-2 border-[var(--border-strong)] pl-5 sm:pl-8 pb-4 space-y-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Claim, Then Reframe
              </p>
              <blockquote className="space-y-4">
                <p className="text-xl font-normal text-[var(--text-muted)]">
                  Most agencies ask: &ldquo;How do we improve the campaign?&rdquo;
                </p>
                <p className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight text-[var(--text-primary)]">
                  DF. asks: &ldquo;What is the business trying to achieve, and what across the
                  digital field is influencing it?&rdquo;
                </p>
              </blockquote>
            </div>
          </div>
        </Container>
      </Section>

      {/* 03 NOTHING PERFORMS IN ISOLATION */}
      <Section surface="tint">
        <Container>
          <ArchitecturalConnector index="02" label="Alignment" />
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <TextReveal className="lg:col-span-6 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                The Alternative
              </p>
              <SectionHeading as="h2" size="h2">
                Nothing Performs in Isolation.
              </SectionHeading>
              <p className="text-base leading-relaxed text-[var(--text-primary)]">
                Marketing, sales, brand, ecommerce, technology, customer experience, and analytics
                teams each see part of the picture. DF. connects the signals across the business
                ecosystem — aligning digital strategy with brand positioning, content, media, PR,
                customer insights, offline activities, and commercial goals.
              </p>
              <p className="text-base font-semibold text-[var(--text-primary)]">
                Outcome: understand not only what is performing, but why, what is influencing it,
                and what should happen next.
              </p>
            </TextReveal>

            <Suspense
              fallback={
                <div
                  aria-hidden="true"
                  className="lg:col-span-6 df-card-surface df-ambient df-panel-hairline p-4 sm:p-7 space-y-4 animate-pulse"
                >
                  <div className="h-11 w-full bg-[var(--border-subtle)]/60" />
                  <div className="w-full aspect-[400/260] min-h-[230px] border border-[var(--border-subtle)] bg-[var(--bg-page)]" />
                </div>
              }
            >
              <SignalAlignmentModel />
            </Suspense>
          </div>
        </Container>
      </Section>

      {/* 04 DIGITAL ECOSYSTEM FRAMEWORK */}
      <Section id="ecosystem-framework" surface="off-white">
        <Container className="space-y-10">
          <ArchitecturalConnector index="03" label="Architecture" />
          <div data-gsap="headline" className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {ECOSYSTEM_INTRO.eyebrow}
            </p>
            <SectionHeading as="h2" size="h1">
              {ECOSYSTEM_INTRO.headline}
            </SectionHeading>
            <p className="text-lg leading-relaxed text-[var(--text-muted)]">
              {ECOSYSTEM_INTRO.description}
            </p>
          </div>

          <Suspense
            fallback={
              <div aria-hidden="true" className="space-y-6 animate-pulse">
                <div className="h-11 w-full bg-[var(--border-subtle)]/60" />
                <div className="min-h-[540px] md:min-h-[380px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]" />
              </div>
            }
          >
            <EcosystemDiagram />
          </Suspense>
        </Container>
      </Section>

      {/* 05 THE DF. INTELLIGENCE FRAMEWORK™ */}
      <Section surface="dark-mesh">
        <Container className="space-y-8">
          <Suspense
            fallback={
              <div aria-hidden="true" className="lg:min-h-[240vh] relative animate-pulse">
                <div className="lg:sticky lg:top-[84px] space-y-6">
                  <div className="h-14 w-2/3 bg-[var(--border-dark-strong)]/40" />
                  <div className="h-[240px] sm:h-[260px] xl:h-[280px] border border-[var(--border-dark-strong)] bg-[var(--deep-black)]/50" />
                  <div className="grid gap-3 md:grid-cols-4">
                    {[0, 1, 2, 3].map((slot) => (
                      <div
                        key={slot}
                        className="h-28 border border-[var(--border-dark)] bg-[var(--deep-black)]/50"
                      />
                    ))}
                  </div>
                  <div className="h-36 border border-[var(--border-dark)] bg-[var(--deep-black)]/50" />
                </div>
              </div>
            }
          >
            <IntelligenceFramework />
          </Suspense>
          <div className="pt-2">
            <Link
              to="/services/intelligence"
              className="inline-flex min-h-[44px] py-2 items-center gap-2 text-sm font-bold text-[var(--soft-white)] df-link-sweep"
            >
              <span>Explore the Intelligence Practice</span>
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </Container>
      </Section>

      {/* 06 FIVE PRACTICE AREAS — Interactive Index & Editorial Plate */}
      <Section surface="off-white">
        <Container className="space-y-10">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Five Practice Areas
              </p>
              <SectionHeading as="h2" size="h1">
                Intelligence at the centre. Four practices in motion.
              </SectionHeading>
            </div>
            <div className="lg:col-span-5">
              <p className="text-base font-semibold text-[var(--text-primary)]">
                Every other practice produces activity. Intelligence is what turns that activity
                into decisions.
              </p>
            </div>
          </div>

          {/* Desktop 2-Column Interactive Practice Index + Smooth Switching Photo Plate */}
          <div className="hidden lg:grid lg:grid-cols-12 lg:gap-10 lg:items-start">
            <div className="lg:col-span-6 space-y-6">
              <ul
                data-gsap="stagger"
                className="divide-y divide-[var(--border-strong)] border-y border-[var(--border-strong)]"
              >
                {PRACTICES.map((practice) => {
                  const isActive = practice.id === activePractice.id;
                  return (
                    <li
                      key={practice.id}
                      data-gsap-item=""
                      className="df-row"
                      data-active={isActive ? 'true' : undefined}
                    >
                      <Link
                        to={practice.path}
                        onMouseEnter={() => setActivePracticeId(practice.id)}
                        onFocus={() => setActivePracticeId(practice.id)}
                        className={`relative z-10 flex items-center justify-between gap-4 py-5 px-3 transition-colors ${
                          isActive
                            ? 'text-[var(--text-primary)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-subtle)]">
                            {practice.roleLabel}
                          </span>
                          <span className="df-row-title block text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                            {practice.name}
                          </span>
                          <span className="block text-sm text-[var(--text-muted)]">
                            {practice.tagline}
                          </span>
                        </div>
                        <ArrowUpRight
                          aria-hidden="true"
                          className={`df-row-arrow h-5 w-5 shrink-0 transition-transform duration-[var(--dur-base)] ease-[var(--ease-out)] ${
                            isActive ? 'opacity-100 translate-x-0.5 -translate-y-0.5' : 'opacity-60'
                          }`}
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <Link
                to={STUDIO_PRACTICE_SUMMARY.path}
                className="df-card-surface df-interactive flex items-center justify-between gap-4 p-5"
              >
                <div className="space-y-1">
                  <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-subtle)]">
                    Outer Creative Arm · Brought to life by DF. Studio
                  </span>
                  <span className="block text-lg font-extrabold text-[var(--text-primary)]">
                    {STUDIO_PRACTICE_SUMMARY.name} — {STUDIO_PRACTICE_SUMMARY.tagline}
                  </span>
                </div>
                <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--text-primary)]" />
              </Link>
            </div>

            <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-5">
              <div
                ref={practicePlateRef}
                style={practicePlateStyle}
                {...(practicePlateCanTrack ? practicePlateHandlers : {})}
                className="df-project-plate relative aspect-square w-full overflow-hidden bg-[var(--charcoal)]"
              >
                <div className="df-project-plate-inner relative h-full w-full">
                  {PRACTICES.map((practice) => {
                    const isActive = practice.id === activePractice.id;
                    const imageKey = PRACTICE_IMAGE_MAP[practice.id];
                    return (
                      <div
                        key={practice.id}
                        aria-hidden={!isActive}
                        className={`df-project-plate-img absolute inset-0 transition-opacity duration-[var(--dur-slow)] ease-[var(--ease-out)] ${
                          isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                        }`}
                      >
                        <ResponsiveImage
                          imageKey={imageKey}
                          sizes="(min-width: 1024px) 44vw, 100vw"
                          overlayScrim="bottom"
                          interactive={false}
                          className="h-full w-full"
                        />
                      </div>
                    );
                  })}

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-7 text-[var(--soft-white)] space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--metallic-silver)]">
                      {activePractice.roleLabel}
                    </p>
                    <p className="text-2xl font-extrabold tracking-tight">{activePractice.name}</p>
                    <p className="text-sm leading-relaxed text-[var(--on-dark-muted)] max-w-[46ch]">
                      {activePractice.summary}
                    </p>
                  </div>
                  <div aria-hidden="true" className="df-project-plate-sheen" />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
                <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs font-medium text-[var(--text-muted)]">
                  {activePractice.keyServices.map((svc) => (
                    <li key={svc}>{svc}</li>
                  ))}
                </ul>
                <Link
                  to={activePractice.path}
                  className="inline-flex min-h-[44px] py-2 items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--link-accent)] df-link-sweep shrink-0"
                >
                  <span>Explore {activePractice.name}</span>
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Mobile Stacked 16:9 Practice Cards */}
          <div className="lg:hidden space-y-5">
            {PRACTICES.map((practice) => (
              <Link
                key={practice.id}
                to={practice.path}
                className="block df-card-surface df-interactive overflow-hidden"
              >
                <ResponsiveImage
                  imageKey={PRACTICE_IMAGE_MAP[practice.id]}
                  sizes="100vw"
                  overlayScrim="bottom"
                  className="aspect-video w-full"
                />
                <div className="p-4 sm:p-5 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
                    {practice.roleLabel}
                  </p>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-xl font-extrabold text-[var(--text-primary)]">
                      {practice.name}
                    </h3>
                    <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--link-accent)]" />
                  </div>
                  <p className="text-sm text-[var(--text-muted)]">{practice.summary}</p>
                </div>
              </Link>
            ))}

            <Link
              to={STUDIO_PRACTICE_SUMMARY.path}
              className="block df-card-surface df-interactive p-4 sm:p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
                Brought to life by DF. Studio
              </p>
              <p className="mt-1 flex items-center justify-between text-lg font-bold text-[var(--text-primary)]">
                <span>
                  {STUDIO_PRACTICE_SUMMARY.name} — {STUDIO_PRACTICE_SUMMARY.tagline}
                </span>
                <ArrowUpRight aria-hidden="true" className="h-4 w-4 text-[var(--link-accent)]" />
              </p>
            </Link>
          </div>
        </Container>
      </Section>

      {/* 07 DF. STUDIO TEASER */}
      <Section surface="tint">
        <Container>
          <ArchitecturalConnector index="06" label="Creative Execution" />
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                DF. Studio
              </p>
              <SectionHeading as="h2" size="h1">
                Content in Context.
              </SectionHeading>
              <div className="space-y-3">
                <p className="text-base text-[var(--text-muted)]">
                  Most studios ask what will look good.
                </p>
                <p className="text-xl font-bold text-[var(--text-primary)]">
                  DF. Studio asks what the content needs to achieve.
                </p>
              </div>

              <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-[var(--border-subtle)] py-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                {studioDisciplines.map((disc, idx) => (
                  <li key={disc.id} className="inline-flex items-center gap-4">
                    <span>{disc.title}</span>
                    {idx < studioDisciplines.length - 1 && (
                      <span aria-hidden="true" className="text-[var(--text-subtle)]">/</span>
                    )}
                  </li>
                ))}
              </ul>

              <div className="pt-2">
                <LinkButton to="/studio" variant="primary">
                  <span>Explore DF. Studio</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </LinkButton>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-12 gap-4 items-end">
              <div data-gsap="clip" className="col-span-12 sm:col-span-8">
                <ResponsiveImage
                  imageKey="studio-fine-dining"
                  sizes="(min-width: 1024px) 34vw, 100vw"
                  overlayScrim="bottom"
                  className="aspect-[4/3]"
                />
              </div>
              <div
                data-gsap="parallax"
                data-parallax-y="24"
                className="col-span-12 max-w-[260px] sm:max-w-none sm:col-span-4 space-y-2"
              >
                <ResponsiveImage
                  imageKey="studio-chrome-product-ai"
                  sizes="(min-width: 1024px) 18vw, 66vw"
                  overlayScrim="subtle"
                  className="aspect-[3/4]"
                />
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
                  AI-generated sample
                </p>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* 08 INDUSTRIES AND HOSPITALITY */}
      <Section surface="off-white">
        <Container className="space-y-12">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Nine Industries
              </p>
              <SectionHeading as="h2" size="h2">
                Built for complex commercial ecosystems.
              </SectionHeading>
              <p className="text-base leading-relaxed text-[var(--text-muted)]">
                Digital marketing is our expertise. The entire digital field is our perspective.
              </p>
              <div className="pt-1">
                <Link
                  to="/industries"
                  className="inline-flex min-h-[44px] py-2 items-center gap-2 text-sm font-bold text-[var(--link-accent)] df-link-sweep"
                >
                  <span>Explore all nine industries</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>

              {activeIndustryMedia && activeIndustryObj && (
                <div className="hidden lg:block pt-4 space-y-2">
                  <ResponsiveImage
                    imageKey={activeIndustryMedia.imageKey}
                    sizes="(min-width: 1024px) 34vw, 100vw"
                    overlayScrim="bottom"
                    className="aspect-[4/3]"
                  />
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
                    <span>{activeIndustryObj.name}</span>
                    {activeIndustryMedia.aiGenerated && <span>AI-generated sample</span>}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-7">
              <ul className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                {industries.map((ind) => {
                  const media = INDUSTRY_IMAGE_MAP[ind.id];
                  const isActive = hoveredIndustryId === ind.id;
                  return (
                    <li
                      key={ind.id}
                      className="df-row"
                      data-active={isActive ? 'true' : undefined}
                    >
                      <Link
                        to={ind.path}
                        onMouseEnter={() => setHoveredIndustryId(ind.id)}
                        onFocus={() => setHoveredIndustryId(ind.id)}
                        className="relative z-10 flex min-h-[48px] items-center justify-between gap-4 py-3.5 px-3 text-base font-bold text-[var(--text-primary)] hover:text-[var(--link-accent)]"
                      >
                        <span className="df-row-title">{ind.name}</span>
                        <ArrowUpRight aria-hidden="true" className="df-row-arrow h-4 w-4 shrink-0" />
                      </Link>

                      {media && (
                        <div className="px-3 pb-4 lg:hidden space-y-1.5">
                          <ResponsiveImage
                            imageKey={media.imageKey}
                            sizes="100vw"
                            overlayScrim="subtle"
                            className="aspect-video"
                          />
                          {media.aiGenerated && (
                            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
                              AI-generated sample
                            </p>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Hospitality Dark Scrim Feature Band */}
          <div className="df-mesh-hospitality rounded-[12px] overflow-hidden border border-[var(--border-dark)] p-5 sm:p-12 grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--metallic-silver)]">
                Core Sector Expertise
              </p>
              <SectionHeading as="h2" size="h1" tone="dark">
                Built for hospitality performance.
              </SectionHeading>
              <p className="text-base sm:text-lg leading-relaxed text-[var(--on-dark-muted)]">
                Hospitality is one of the most complex digital ecosystems. Pricing, demand trends,
                distribution channels, search visibility, guest experience, review sentiment, and
                seasonality all shape commercial performance. It is one of our core areas of
                expertise.
              </p>
              <div className="flex flex-wrap gap-4 pt-2">
                <LinkButton to="/hospitality" variant="gradient">
                  <span>Explore Hospitality</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </LinkButton>
                <Link
                  to="/industries"
                  className="inline-flex min-h-[44px] items-center px-3 py-2 text-sm font-semibold text-[var(--soft-white)] df-link-sweep"
                >
                  All Industries
                </Link>
              </div>
            </div>

            <div data-gsap="clip" className="hidden lg:block lg:col-span-5">
              <ResponsiveImage
                imageKey="hospitality-tower-pool"
                sizes="(min-width: 1024px) 38vw, 100vw"
                overlayScrim="subtle"
                className="aspect-[4/3]"
              />
            </div>
          </div>
        </Container>
      </Section>

      {/* 09 WHY DIGITAL FIELD + THE DF. VALUE */}
      <Section surface="tint">
        <Container className="space-y-12">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Why Digital Field.
              </p>
              <SectionHeading as="h2" size="h2">
                One master proposition. One philosophy.
              </SectionHeading>
            </div>
            <div className="lg:col-span-7 space-y-4">
              <p className="text-lg leading-relaxed text-[var(--text-primary)]">
                Strategy, technology, data, content, customer experience, and marketing working
                toward one business goal. DF. goes beyond managing channels to explain the broader
                factors influencing visibility, customer acquisition, revenue, and long-term growth.
              </p>
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                Performance in Context.
              </p>
            </div>
          </div>

          <ValueList />
        </Container>
      </Section>

      {/* 10 CONTACT / CONVERSION BAND */}
      <CtaBand imageKey="cta-network-graph" />
    </div>
  );
}
