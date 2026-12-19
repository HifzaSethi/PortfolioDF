import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Container } from '../components/layout/Container';
import { Section } from '../components/layout/Section';
import { CaseStudyCards } from '../components/sections/CaseStudyCards';
import { CtaBand } from '../components/sections/CtaBand';
import { PracticeHero } from '../components/sections/PracticeHero';
import { AccentWord } from '../components/ui/AccentWord';
import { LinkButton } from '../components/ui/Button';
import { ProjectPlate } from '../components/ui/ResponsiveImage';
import { SHOW_ALL_INDUSTRIES } from '../config/brand';
import { usePageMeta } from '../hooks/usePageMeta';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useLocalizedData } from '../i18n/data.ar';
import { useLanguage, useT } from '../i18n/useLanguage';
import { usePageChoreography } from '../lib/motion';
import { getPortfolioImageUrl } from '../lib/supabase';
import type { IndustryItem } from '../types/content';

function MobileIndustryMedia({
  industry,
  reducedMotion,
}: {
  industry: IndustryItem;
  reducedMotion: boolean;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [revealed, setRevealed] = useState(reducedMotion);
  const cmsSrc = getPortfolioImageUrl(industry.image?.src);

  useEffect(() => {
    if (reducedMotion || revealed) return;
    const node = hostRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { rootMargin: '-18% 0px -18% 0px', threshold: 0.2 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [reducedMotion, revealed]);

  if (!cmsSrc) return null;

  return (
    <div ref={hostRef} className="mt-3 lg:hidden">
      <div className={`df-mobile-clip ${revealed || reducedMotion ? 'is-revealed' : ''} space-y-1.5`}>
        <ProjectPlate className="aspect-video">
          <img
            src={cmsSrc}
            srcSet={industry.image?.srcSet}
            sizes={industry.image?.sizes}
            alt={industry.image?.alt || industry.name}
            loading="lazy"
            decoding="async"
            className="df-project-plate-img h-full w-full object-cover"
          />
        </ProjectPlate>
      </div>
    </div>
  );
}

export default function IndustriesPage() {
  usePageMeta('/industries');
  const reducedMotion = useReducedMotion();
  const { localePath } = useLanguage();
  const t = useT();
  const { isAr, industriesCopy, industries: allIndustries } = useLocalizedData();

  const industries = SHOW_ALL_INDUSTRIES
    ? allIndustries
    : allIndustries.filter((item) => Boolean(item.isDedicatedPage));

  const [hoveredId, setHoveredId] = useState<string>(industries[0]?.id ?? '');
  const [announcedIndustry, setAnnouncedIndustry] = useState<string>('');
  const pointerInteractingRef = useRef(false);
  const pageRef = useRef<HTMLDivElement | null>(null);
  usePageChoreography(pageRef);

  const foundIndex = industries.findIndex((i) => i.id === hoveredId);
  const activeIndex = foundIndex >= 0 ? foundIndex : 0;
  const activeIndustry = industries[activeIndex] ?? industries[0];

  const activeCmsSrc = getPortfolioImageUrl(activeIndustry?.image?.src);
  const hasActiveMedia = Boolean(activeCmsSrc);

  const selectVisualIndustry = (id: string, announce = false) => {
    const idx = industries.findIndex((i) => i.id === id);
    if (idx >= 0 && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('df:select-industry', { detail: { index: idx } }));
    }
    if (id !== hoveredId) {
      setHoveredId(id);
    }
    if (announce) {
      const target = industries.find((i) => i.id === id);
      if (target) {
        setAnnouncedIndustry(`${target.name}: ${target.approachNote}`);
      }
    }
  };

  return (
    <div ref={pageRef}>
      <PracticeHero
        routePath="/industries"
        title={
          isAr ? (
            <>
              تسعة قطاعات. منظور مترابط <AccentWord>واحد.</AccentWord>
            </>
          ) : (
            <>
              Nine sectors. One connected <AccentWord>perspective.</AccentWord>
            </>
          )
        }
        lead={industriesCopy.lead}
        principle={industriesCopy.philosophyNote}
      />

      {/* Typographic Sector Index + Context Panel */}
      <Section surface="page" data-scene-anchor="industries">
        <Container className="space-y-14">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <ul
              data-gsap="stagger"
              className="lg:col-span-7 divide-y divide-[var(--border-strong)] border-y border-[var(--border-strong)]"
              onPointerDown={() => {
                pointerInteractingRef.current = true;
              }}
              onKeyDown={() => {
                pointerInteractingRef.current = false;
              }}
            >
              {industries.map((industry) => {
                const isSelected = activeIndustry ? industry.id === activeIndustry.id : false;
                const hasMobileMedia = Boolean(getPortfolioImageUrl(industry.image?.src));
                return (
                  <li
                    key={industry.id}
                    data-gsap-item=""
                    className="df-row py-1"
                    data-active={isSelected ? 'true' : undefined}
                  >
                    <Link
                      to={localePath(industry.path)}
                      onMouseEnter={() => selectVisualIndustry(industry.id, false)}
                      onFocus={() =>
                        selectVisualIndustry(industry.id, !pointerInteractingRef.current)
                      }
                      onClick={() => selectVisualIndustry(industry.id, true)}
                      className={`relative z-10 block py-4 px-3 transition-[color,transform] duration-[var(--dur-base)] ease-[var(--ease-out)] ${
                        isSelected
                          ? 'text-[var(--link-accent)] translate-x-1 rtl:-translate-x-1'
                          : 'text-[var(--text-primary)] hover:text-[var(--link-accent)]'
                      }`}
                    >
                      <div className="flex min-h-[44px] flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
                        <span className="df-row-title min-w-0 text-xl sm:text-2xl font-extrabold tracking-tight">
                          {industry.name}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em]">
                          <span>
                            {industry.isDedicatedPage
                              ? isAr
                                ? 'استكشف القطاع'
                                : 'Explore Sector'
                              : isAr
                                ? 'ناقش هذا القطاع'
                                : 'Discuss this sector'}
                          </span>
                          <ArrowUpRight aria-hidden="true" className="df-row-arrow h-4 w-4 rtl:-scale-x-100" />
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)] lg:hidden">
                        {industry.approachNote}
                      </p>
                    </Link>

                    {hasMobileMedia && (
                      <div className="px-3 pb-4 lg:hidden">
                        <MobileIndustryMedia
                          industry={industry}
                          reducedMotion={reducedMotion}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            {/* Desktop Sticky Column: Conditional Editorial Photo Plate + Context Reveal Panel */}
            {activeIndustry && (
              <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-5 [perspective:1200px]">
                {hasActiveMedia && activeCmsSrc && (
                  <div data-gsap="clip" className="hidden lg:block overflow-hidden rounded-[var(--radius-panel)]">
                    <ProjectPlate className="aspect-[4/5] max-h-[440px] w-full">
                      <img
                        src={activeCmsSrc}
                        srcSet={activeIndustry.image?.srcSet}
                        sizes={activeIndustry.image?.sizes}
                        alt={activeIndustry.image?.alt || activeIndustry.name}
                        loading="lazy"
                        decoding="async"
                        className="df-project-plate-img h-full w-full object-cover"
                      />

                      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#010102]/95 via-[#010102]/70 to-transparent p-6 pt-14 text-[var(--white)]">
                        <p className="text-2xl font-extrabold tracking-tight text-[var(--white)]">
                          {activeIndustry.name}
                        </p>
                      </div>
                    </ProjectPlate>
                  </div>
                )}

                <div
                  key={activeIndustry.id}
                  className="df-card-surface df-ambient df-panel-hairline df-panel-crossfade p-4 sm:p-7 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                      {isAr
                        ? 'الهدف ← المنظومة ← الذكاء التجاري ← الإجراء'
                        : 'Objective → Ecosystem → Intelligence → Action'}
                    </p>
                    <span className="text-xs font-bold tabular-nums text-[var(--link-accent)]">
                      0{activeIndex + 1} / 0{industries.length}
                    </span>
                  </div>
                  <h2 className="df-industry-swap text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                    {activeIndustry.name}
                  </h2>
                  <p className="df-industry-swap [animation-delay:45ms] text-base leading-relaxed text-[var(--text-muted)]">
                    {activeIndustry.approachNote}
                  </p>
                  <div className="pt-2">
                    <LinkButton to={activeIndustry.path} variant="primary">
                      <span>
                        {activeIndustry.isDedicatedPage
                          ? `${t.common.explorePrefix} ${t.nav.hospitality}`
                          : isAr
                            ? 'ناقش هذا القطاع'
                            : 'Discuss this sector'}
                      </span>
                      <ArrowUpRight aria-hidden="true" className="h-4 w-4 rtl:-scale-x-100" />
                    </LinkButton>
                  </div>
                </div>

                <div className="sr-only" aria-live="polite">
                  {announcedIndustry}
                </div>
              </aside>
            )}
          </div>
        </Container>
      </Section>

      {/* Renders only when approved real case studies exist */}
      <CaseStudyCards />

      <CtaBand />
    </div>
  );
}
