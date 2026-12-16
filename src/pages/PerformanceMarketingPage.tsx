import { useMemo, useState } from 'react';
import { Container } from '../components/layout/Container';
import { Section } from '../components/layout/Section';
import { CtaBand } from '../components/sections/CtaBand';
import { PracticeHero } from '../components/sections/PracticeHero';
import { AccentWord } from '../components/ui/AccentWord';
import { Accordion, type AccordionItemData } from '../components/ui/Accordion';
import { usePageMeta } from '../hooks/usePageMeta';
import { useLocalizedData } from '../i18n/data.ar';
import { scrollToSection } from '../lib/scroll';

export default function PerformanceMarketingPage() {
  usePageMeta('/services/performance-marketing');
  const {
    isAr,
    performanceMarketingLead: leadCopy,
    performanceSections: sections,
  } = useLocalizedData();
  const [openIds, setOpenIds] = useState<string[]>(() => (sections[0] ? [sections[0].id] : []));

  const toggleId = (id: string) => {
    setOpenIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const jumpToPractice = (id: string) => {
    setOpenIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    scrollToSection(id);
  };

  const accordionItems: AccordionItemData[] = useMemo(
    () =>
      sections.map((section) => {
        const channelCount = section.subBlocks
          ? section.subBlocks.reduce((acc, blk) => acc + blk.items.length, 0)
          : (section.items?.length ?? 0);

        return {
          id: section.id,
          title: section.title,
          subtitle:
            channelCount > 0
              ? isAr
                ? `${channelCount} قدرة متخصصة · ${section.summary}`
                : `${channelCount} capabilities · ${section.summary}`
              : section.summary,
          content: (
            <div id={section.id} className="space-y-6 pt-2">
              {section.items && section.items.length > 0 && (
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {section.items.map((item) => (
                    <li
                      key={item}
                      className="df-card-surface df-ambient px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              )}

              {section.subBlocks && section.subBlocks.length > 0 && (
                <div className="space-y-5">
                  {section.subBlocks.map((block) => (
                    <div
                      key={block.id}
                      className="df-card-surface df-ambient p-4 sm:p-6 space-y-4"
                    >
                      <div>
                        <h3 className="text-lg font-extrabold text-[var(--text-primary)]">
                          {block.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-[var(--text-muted)]">
                          {block.summary}
                        </p>
                      </div>
                      <ul className="grid gap-2.5 sm:grid-cols-2">
                        {block.items.map((item) => (
                          <li
                            key={item}
                            className="flex items-center gap-2.5 text-sm font-semibold text-[var(--text-primary)]"
                          >
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 bg-[var(--text-muted)] shrink-0"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ),
        };
      }),
    [sections, isAr]
  );

  return (
    <>
      <PracticeHero
        routePath="/services/performance-marketing"
        title={
          isAr ? (
            <>
              تسويق <AccentWord>الأداء.</AccentWord>
            </>
          ) : (
            <>
              Performance <AccentWord>Marketing.</AccentWord>
            </>
          )
        }
        lead={leadCopy.lead}
        principle={leadCopy.principle}
      />

      <Section surface="page" className="pt-8">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
            {/* Sticky Side Index */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24 df-card-surface df-ambient df-panel-hairline p-4 sm:p-6 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                {isAr ? 'ست ممارسات للقنوات' : 'Six Channel Practices'}
              </p>
              <nav aria-label={isAr ? 'أقسام تسويق الأداء' : 'Performance Marketing sections'}>
                <ul className="space-y-1.5">
                  {sections.map((sec) => {
                    const isExpanded = openIds.includes(sec.id);
                    return (
                      <li key={sec.id}>
                        <button
                          type="button"
                          onClick={() => jumpToPractice(sec.id)}
                          className={`w-full min-h-[44px] flex items-center justify-between gap-3 rounded-[10px] px-3 py-2 text-start text-sm font-semibold df-interactive cursor-pointer ${
                            isExpanded
                              ? 'text-[var(--link-accent)]'
                              : 'text-[var(--text-primary)] hover:text-[var(--link-accent)]'
                          }`}
                        >
                          <span>{sec.title}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </aside>

            {/* Six Collapsible Practice Panels — Text Only, Zero Third-Party Logos */}
            <div className="lg:col-span-8 space-y-8">
              <Accordion
                items={accordionItems}
                allowMultiple
                openIds={openIds}
                onToggleId={toggleId}
              />

              <div className="border-t border-[var(--border-strong)] pt-8 space-y-3">
                <p className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  {leadCopy.closingNote}
                </p>
                <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                  {leadCopy.disclaimer}
                </p>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <CtaBand serviceParam="Performance Marketing" />
    </>
  );
}
