import { useState } from 'react';
import { Container } from '../components/layout/Container';
import { Section } from '../components/layout/Section';
import { CtaBand } from '../components/sections/CtaBand';
import { PracticeHero } from '../components/sections/PracticeHero';
import { AccentWord } from '../components/ui/AccentWord';
import { SectionHeading } from '../components/ui/SectionHeading';
import { usePageMeta } from '../hooks/usePageMeta';
import { useLocalizedData } from '../i18n/data.ar';

export default function DigitalTransformationPage() {
  usePageMeta('/services/digital-transformation');
  const {
    isAr,
    digitalTransformationCopy: copy,
    transformationGroups: groups,
    transformationSystemNodes: systemNodes,
  } = useLocalizedData();
  const [activeGroupId, setActiveGroupId] = useState<string>(groups[0].id);

  const activeGroup = groups.find((g) => g.id === activeGroupId) ?? groups[0];

  return (
    <>
      <PracticeHero
        routePath="/services/digital-transformation"
        title={
          isAr ? (
            <>
              التحول <AccentWord>الرقمي.</AccentWord>
            </>
          ) : (
            <>
              Digital <AccentWord>Transformation.</AccentWord>
            </>
          )
        }
        lead={copy.lead}
        principle={copy.tagline}
      />

      {/* Claim, Then Reframe */}
      <Section surface="tint" compact>
        <Container>
          <div className="grid gap-6 lg:grid-cols-12 lg:items-center border-y border-[var(--border-strong)] py-8">
            <p className="lg:col-span-5 text-xl text-[var(--text-muted)]">
              {copy.contrastClaim}
            </p>
            <p className="lg:col-span-7 text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              {copy.contrastReframe}
            </p>
          </div>
        </Container>
      </Section>

      {/* Interactive Connected Systems Map + Five Groups */}
      <Section surface="page">
        <Container className="space-y-12">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                {isAr ? 'خريطة الأنظمة التفاعلية' : 'Interactive Systems Map'}
              </p>
              <p className="text-sm text-[var(--text-muted)]">
                {isAr
                  ? 'اختر أحد محاور التحول لمعاينة أنظمة المنظومة التي يربطها معاً.'
                  : 'Select a transformation pillar to inspect the ecosystem systems it connects.'}
              </p>

              <div
                className="space-y-2"
                role="tablist"
                aria-label={isAr ? 'محاور التحول الرقمي' : 'Transformation pillars'}
              >
                {groups.map((group) => {
                  const isActive = group.id === activeGroup.id;
                  return (
                    <button
                      key={group.id}
                      role="tab"
                      type="button"
                      aria-selected={isActive}
                      data-spotlight=""
                      onClick={() => setActiveGroupId(group.id)}
                      className={`w-full min-h-[52px] rounded-[11px] flex items-center justify-between gap-3 px-4 py-3 text-start border df-interactive cursor-pointer ${
                        isActive
                          ? 'bg-[var(--bg-card-active)] text-[var(--text-on-card-active)] border-[var(--link-accent)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)] hover:border-[var(--link-accent)]'
                      }`}
                    >
                      <span className="text-sm font-bold">{group.title}</span>
                      <span className="text-xs opacity-70 tabular-nums">
                        {group.items.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6" aria-live="polite">
              <div className="df-card-surface df-ambient df-panel-hairline p-4 sm:p-6 space-y-4">
                <p className="df-ambient-eyebrow text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {isAr ? 'عقد المنظومة المتصلة' : 'Connected Ecosystem Nodes'} · {activeGroup.title}
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {systemNodes.map((node) => {
                    const isLinked = activeGroup.connectedNodeIds.includes(node.id);
                    return (
                      <span
                        key={node.id}
                        className={`rounded-[10px] px-3.5 py-2 text-xs font-bold border transition-[border-color,background-color,color,opacity] duration-[var(--dur-fast)] ease-[var(--ease-out)] ${
                          isLinked
                            ? 'border-[var(--link-accent)] bg-[var(--bg-card-active)] text-[var(--text-on-card-active)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-page)] text-[var(--text-muted)] opacity-60'
                        }`}
                      >
                        {node.label}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="df-card-surface df-ambient df-panel-hairline p-4 sm:p-8 space-y-4">
                <h2 className="text-2xl font-extrabold text-[var(--text-primary)]">
                  {activeGroup.title}
                </h2>
                <p className="text-base text-[var(--text-muted)]">{activeGroup.summary}</p>
                <ul className="grid gap-3 sm:grid-cols-2 pt-2">
                  {activeGroup.items.map((item) => (
                    <li
                      key={item}
                      className="border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="border-t border-[var(--border-strong)] pt-12 space-y-8">
            <SectionHeading as="h2" size="h2">
              {isAr ? (
                <>
                  قدرات التحول المترابط <AccentWord>(5 مجموعات · 19 خدمة)</AccentWord>
                </>
              ) : (
                <>
                  Connected Transformation Capabilities <AccentWord>(5 Groups · 19 Services)</AccentWord>
                </>
              )}
            </SectionHeading>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {groups.map((group) => (
                <div
                  key={group.id}
                  className="df-card-surface df-ambient p-4 sm:p-6 space-y-4"
                >
                  <h3 className="text-base font-extrabold uppercase tracking-[0.06em] text-[var(--text-primary)]">
                    {group.title}
                  </h3>
                  <ul className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                    {group.items.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-[var(--text-primary)]"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 bg-[var(--text-muted)] shrink-0"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <p className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
              {copy.closing}
            </p>
          </div>
        </Container>
      </Section>

      <CtaBand serviceParam="Digital Transformation" />
    </>
  );
}
