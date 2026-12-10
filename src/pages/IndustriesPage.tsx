import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Container } from '../components/layout/Container';
import { Section } from '../components/layout/Section';
import { CtaBand } from '../components/sections/CtaBand';
import { PracticeHero } from '../components/sections/PracticeHero';
import { LinkButton } from '../components/ui/Button';
import { ProjectPlate, ResponsiveImage } from '../components/ui/ResponsiveImage';
import { useContent } from '../context/ContentContext';
import type { DfImageKey } from '../data/dfImages';
import { usePageMeta } from '../hooks/usePageMeta';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { usePageChoreography } from '../lib/motion';
import { getPortfolioImageUrl } from '../lib/supabase';
import type { IndustryItem } from '../types/content';

const INDUSTRY_MEDIA_MAP: Record<string, { imageKey: DfImageKey; aiGenerated?: boolean }> = {
  hospitality: { imageKey: 'hospitality-tower-pool' },
  'food-beverage': { imageKey: 'studio-fine-dining' },
  'lifestyle-luxury': { imageKey: 'studio-chrome-product-ai', aiGenerated: true },
};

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
  const mapped = INDUSTRY_MEDIA_MAP[industry.id];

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

  if (!cmsSrc && !mapped) return null;

  return (
    <div ref={hostRef} className="mt-3 lg:hidden">
      <div className={`df-mobile-clip ${revealed || reducedMotion ? 'is-revealed' : ''} space-y-1.5`}>
        {mapped ? (
          <ResponsiveImage
            imageKey={mapped.imageKey}
            sizes="100vw"
            overlayScrim="subtle"
            className="aspect-video"
          />
        ) : cmsSrc ? (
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
        ) : null}

        {mapped?.aiGenerated && (
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
            AI-generated sample
          </p>
        )}
      </div>
    </div>
  );
}

export default function IndustriesPage() {
  usePageMeta('/industries');
  const reducedMotion = useReducedMotion();
  const { content } = useContent();
  const { copy: industriesCopy, items: industries } = content.industries;

  const [hoveredId, setHoveredId] = useState<string>(industries[0]?.id ?? '');
  const [announcedIndustry, setAnnouncedIndustry] = useState<string>('');
  const pointerInteractingRef = useRef(false);
  const pageRef = useRef<HTMLDivElement | null>(null);
  usePageChoreography(pageRef);

  const foundIndex = industries.findIndex((i) => i.id === hoveredId);
  const activeIndex = foundIndex >= 0 ? foundIndex : 0;
  const activeIndustry = industries[activeIndex] ?? industries[0];

  const activeCmsSrc = getPortfolioImageUrl(activeIndustry?.image?.src);
  const activeMapped = activeIndustry ? INDUSTRY_MEDIA_MAP[activeIndustry.id] : undefined;
  const hasActiveMedia = Boolean(activeMapped || activeCmsSrc);

  const selectVisualIndustry = (id: string, announce = false) => {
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
        title={industriesCopy.headline}
        lead={industriesCopy.lead}
        principle={industriesCopy.philosophyNote}
      />

      {/* Typographic Index with Conditional Media Stage & Context Reveal Panel */}
      <Section surface="off-white">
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
                const isSelected = industry.id === activeIndustry.id;
                const hasMobileMedia = Boolean(
                  INDUSTRY_MEDIA_MAP[industry.id] || getPortfolioImageUrl(industry.image?.src)
                );
                return (
                  <li
                    key={industry.id}
                    data-gsap-item=""
                    className="df-row py-1"
                    data-active={isSelected ? 'true' : undefined}
                  >
                    <Link
                      to={industry.path}
                      onMouseEnter={() => selectVisualIndustry(industry.id, false)}
                      onFocus={() =>
                        selectVisualIndustry(industry.id, !pointerInteractingRef.current)
                      }
                      onClick={() => selectVisualIndustry(industry.id, true)}
                      className={`relative z-10 block py-4 px-3 ${
                        isSelected
                          ? 'text-[var(--link-accent)]'
                          : 'text-[var(--text-primary)] hover:text-[var(--link-accent)]'
                      }`}
                    >
                      <div className="flex min-h-[44px] flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
                        <span className="df-row-title min-w-0 text-xl sm:text-2xl font-extrabold tracking-tight">
                          {industry.name}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em]">
                          <span>{industry.isDedicatedPage ? 'Explore Sector' : 'Inquire'}</span>
                          <ArrowUpRight aria-hidden="true" className="df-row-arrow h-4 w-4" />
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
            <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
              {hasActiveMedia && (
                <ProjectPlate className="hidden lg:block aspect-[4/5] max-h-[440px] w-full">
                  {activeMapped ? (
                    <div className="df-project-plate-img h-full w-full">
                      <ResponsiveImage
                        imageKey={activeMapped.imageKey}
                        sizes="(min-width: 1024px) 38vw, 100vw"
                        overlayScrim="bottom"
                        interactive={false}
                        className="h-full w-full"
                      />
                    </div>
                  ) : activeCmsSrc ? (
                    <img
                      src={activeCmsSrc}
                      srcSet={activeIndustry.image?.srcSet}
                      sizes={activeIndustry.image?.sizes}
                      alt={activeIndustry.image?.alt || activeIndustry.name}
                      loading="lazy"
                      decoding="async"
                      className="df-project-plate-img h-full w-full object-cover"
                    />
                  ) : null}

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#08090B]/95 via-[#08090B]/70 to-transparent p-6 pt-14 text-[var(--soft-white)]">
                    {activeMapped?.aiGenerated && (
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--metallic-silver)] mb-1">
                        AI-generated sample
                      </p>
                    )}
                    <p className="text-2xl font-extrabold tracking-tight text-[var(--soft-white)]">
                      {activeIndustry.name}
                    </p>
                  </div>
                </ProjectPlate>
              )}

              {/* Context Reveal Panel */}
              <div className="df-card-surface df-ambient df-panel-hairline border-l-2 border-l-[var(--border-strong)] p-4 sm:p-7 space-y-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Objective &rarr; Ecosystem &rarr; Intelligence &rarr; Action
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  {activeIndustry.name}
                </h2>
                <p className="text-base leading-relaxed text-[var(--text-muted)]">
                  {activeIndustry.approachNote}
                </p>
                <div className="pt-2">
                  <LinkButton to={activeIndustry.path} variant="primary">
                    <span>
                      {activeIndustry.isDedicatedPage
                        ? 'Go to Hospitality Expertise'
                        : `Start a conversation for ${activeIndustry.name}`}
                    </span>
                    <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                  </LinkButton>
                </div>
              </div>

              {/* Screen-reader live region updates ONLY on keyboard/click selection */}
              <div className="sr-only" aria-live="polite">
                {announcedIndustry}
              </div>
            </aside>
          </div>

          {/* Editorial Case Studies Briefings Band */}
          <div className="df-card-surface df-ambient border-l-2 border-l-[var(--border-strong)] p-4 sm:p-8 space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {industriesCopy.caseStudiesPlaceholderTitle}
            </p>
            <p className="max-w-2xl text-sm text-[var(--text-muted)]">
              {industriesCopy.caseStudiesPlaceholderBody}
            </p>
          </div>
        </Container>
      </Section>

      <CtaBand />
    </div>
  );
}
