import { useEffect, useRef, useState } from 'react';
import { ArrowRight, RotateCw } from 'lucide-react';
import { Container } from '../components/layout/Container';
import { Section } from '../components/layout/Section';
import { CtaBand } from '../components/sections/CtaBand';
import { PracticeHero } from '../components/sections/PracticeHero';
import { AccentWord } from '../components/ui/AccentWord';
import { SectionHeading } from '../components/ui/SectionHeading';
import { usePageMeta } from '../hooks/usePageMeta';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useLocalizedData } from '../i18n/data.ar';

export default function GrowthMarketingPage() {
  usePageMeta('/services/growth-marketing');
  const reducedMotion = useReducedMotion();
  const { isAr, growthMarketingCopy, growthStages } = useLocalizedData();
  const [selectedStageId, setSelectedStageId] = useState<string>('all');
  const [scrollLoopIndex, setScrollLoopIndex] = useState<number>(0);

  const stageSectionRefs = useRef<Array<HTMLElement | null>>([]);
  const loopTrackRef = useRef<HTMLDivElement | null>(null);

  const visibleStages =
    selectedStageId === 'all'
      ? growthStages
      : growthStages.filter((s) => s.id === selectedStageId);

  const activeLoopIndex =
    selectedStageId === 'all'
      ? scrollLoopIndex
      : Math.max(
          0,
          growthStages.findIndex((s) => s.id === selectedStageId)
        );

  useEffect(() => {
    if (reducedMotion || selectedStageId !== 'all' || typeof window === 'undefined') return;
    if (window.innerWidth < 1024) return;

    let ctx: { revert: () => void } | null = null;
    let disposed = false;

    const mountScrollLoop = async () => {
      try {
        const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
          import('gsap'),
          import('gsap/ScrollTrigger'),
        ]);
        if (disposed || !loopTrackRef.current) return;
        gsap.registerPlugin(ScrollTrigger);

        ctx = gsap.context(() => {
          stageSectionRefs.current.forEach((panel, idx) => {
            if (!panel) return;
            ScrollTrigger.create({
              trigger: panel,
              start: 'top 58%',
              end: 'bottom 42%',
              onEnter: () => setScrollLoopIndex(idx),
              onEnterBack: () => setScrollLoopIndex(idx),
            });
          });
        }, loopTrackRef);
      } catch {
        // Fallback stays functional without ScrollTrigger
      }
    };

    void mountScrollLoop();

    return () => {
      disposed = true;
      ctx?.revert();
    };
  }, [reducedMotion, selectedStageId]);

  return (
    <>
      <PracticeHero
        routePath="/services/growth-marketing"
        title={
          isAr ? (
            <>
              تسويق <AccentWord>النمو.</AccentWord>
            </>
          ) : (
            <>
              Growth <AccentWord>Marketing.</AccentWord>
            </>
          )
        }
        lead={growthMarketingCopy.lead}
        principle={growthMarketingCopy.cxConnection}
      />

      <Section surface="tint" compact>
        <Container className="space-y-8">
          {/* Interactive Scroll-Linked 5-Stage Growth Loop Bar */}
          <div className="df-card-surface df-ambient p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                {isAr ? 'دورة النمو المتكاملة عبر كامل الرحلة' : 'Full-Lifecycle Growth Loop'}
              </p>
              <button
                type="button"
                aria-pressed={selectedStageId === 'all'}
                onClick={() => setSelectedStageId('all')}
                className={`min-h-[44px] rounded-[10px] px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] border df-interactive cursor-pointer ${
                  selectedStageId === 'all'
                    ? 'bg-[var(--pink)] text-[var(--black)] border-transparent'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--link-accent)]'
                }`}
              >
                {isAr ? 'جميع المراحل الخمس (21 خدمة)' : 'All 5 Stages (21 Services)'}
              </button>
            </div>

            <div
              role="group"
              aria-label={isAr ? 'مراحل دورة النمو' : 'Growth lifecycle stages'}
              className="flex flex-wrap items-center gap-2 sm:gap-2.5"
            >
              {growthStages.map((stage, idx) => {
                const isActive = idx === activeLoopIndex;
                return (
                  <div key={stage.id} className="flex items-center gap-2 sm:gap-2.5">
                    <button
                      type="button"
                      aria-pressed={selectedStageId === stage.id}
                      onClick={() =>
                        setSelectedStageId((prev) => (prev === stage.id ? 'all' : stage.id))
                      }
                      className={`min-h-[44px] rounded-[10px] px-4 py-2 text-xs font-extrabold uppercase tracking-[0.12em] border df-interactive cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-[var(--pink)] text-[var(--black)] border-transparent'
                          : 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--link-accent)]'
                      }`}
                    >
                      {stage.stage}
                    </button>
                    {idx < growthStages.length - 1 ? (
                      <ArrowRight
                        aria-hidden="true"
                        className="h-3.5 w-3.5 text-[var(--text-subtle)] shrink-0 rtl:rotate-180"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        title={
                          isAr
                            ? 'يتراكم الأثر عائداً نحو الاستحواذ'
                            : 'Compounds back into Acquire'
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]"
                      >
                        <RotateCw className="h-3 w-3" />
                        <span>{isAr ? 'الاستحواذ' : 'Acquire'}</span>
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Stages Stack */}
          <div ref={loopTrackRef} className="space-y-8 pt-2">
            {visibleStages.map((stage, idx) => {
              const stageGlobalIdx = growthStages.findIndex((s) => s.id === stage.id);
              const isHighlighted = stageGlobalIdx === activeLoopIndex && selectedStageId === 'all';
              return (
                <section
                  key={stage.id}
                  ref={(el) => {
                    stageSectionRefs.current[idx] = el;
                  }}
                  className={`df-card-surface df-ambient df-panel-hairline p-4 sm:p-8 transition-colors duration-[var(--dur-base)] ${
                    isHighlighted
                      ? 'border-[var(--pink)]'
                      : 'border-[var(--border-subtle)]'
                  }`}
                >
                  <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
                    <div className="lg:col-span-4 space-y-3">
                      <span
                        className={`inline-block rounded-[8px] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.14em] ${
                          isHighlighted
                            ? 'bg-[var(--pink)] text-[var(--black)]'
                            : 'bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)]'
                        }`}
                      >
                        {isAr ? `المرحلة 0${stageGlobalIdx + 1}` : `Stage 0${stageGlobalIdx + 1}`}
                      </span>
                      <SectionHeading as="h2" size="h2">
                        {stage.stage}
                      </SectionHeading>
                    </div>

                    <div className="lg:col-span-8 space-y-6">
                      {stage.groups.map((group) => (
                        <div key={group.title} className="space-y-3">
                          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                            {group.title}
                          </h3>
                          <ul className="grid gap-3 sm:grid-cols-2">
                            {group.services.map((service) => (
                              <li
                                key={service}
                                className="border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
                              >
                                {service}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        </Container>
      </Section>

      <Section surface="page" compact>
        <Container>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)] max-w-3xl">
            {growthMarketingCopy.cxConnection}
          </p>
        </Container>
      </Section>

      <CtaBand serviceParam="Growth Marketing" />
    </>
  );
}
