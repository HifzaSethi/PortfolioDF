import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  BarChart3,
  Bot,
  CalendarClock,
  Database,
  GitMerge,
  Globe2,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { DashboardContext } from '../components/diagrams/DashboardContext';
import { IntelligenceFramework } from '../components/diagrams/IntelligenceFramework';
import { Container } from '../components/layout/Container';
import { Section, TextReveal } from '../components/layout/Section';
import { CtaBand } from '../components/sections/CtaBand';
import { PracticeHero } from '../components/sections/PracticeHero';
import { ReportingVsIntelligence } from '../components/sections/ReportingVsIntelligence';
import { AccentWord } from '../components/ui/AccentWord';
import { SectionHeading } from '../components/ui/SectionHeading';
import { SHOW_TM } from '../config/brand';
import { usePageMeta } from '../hooks/usePageMeta';
import { useLocalizedData } from '../i18n/data.ar';

const SERVICE_ICONS: Record<string, LucideIcon> = {
  'bi-dashboards': BarChart3,
  'data-strategy-governance': ShieldCheck,
  'cross-channel-intelligence': Activity,
  'unified-reporting-attribution': GitMerge,
  'predictive-trend-analysis': TrendingUp,
  'competitive-market-intelligence': Globe2,
  'customer-revenue-intelligence': Database,
  'ai-powered-insights': Bot,
  'recurring-intelligence-reviews': CalendarClock,
};

export default function IntelligencePage() {
  usePageMeta('/services/intelligence');
  const { isAr, intelligenceServices, dataSourcesSingleTruth } = useLocalizedData();

  return (
    <>
      <PracticeHero
        routePath="/services/intelligence"
        surface="dark-mesh"
        title={
          isAr ? (
            <AccentWord tone="purple">الذكاء التجاري.</AccentWord>
          ) : (
            <AccentWord tone="purple">Intelligence.</AccentWord>
          )
        }
        lead={
          isAr
            ? 'جوهر كل ما تقوم به DF. تولّد ممارسات الأداء والبحث والنمو والتحول إشارات متواصلة؛ بينما يحولها الذكاء التجاري إلى قرارات واضحة.'
            : 'The core of everything DF. does. Performance, Search, Growth, and Transformation generate signals; Intelligence turns them into commercial decisions.'
        }
        principle={
          isAr
            ? 'إطار الذكاء التجاري من DF. يعمل كخدمة استراتيجية مستمرة.'
            : SHOW_TM
              ? 'The DF. Intelligence Framework™ operating as an ongoing service.'
              : 'The DF. Intelligence Framework operating as an ongoing service.'
        }
      />

      {/* Interactive 4-Stage Framework */}
      <Section surface="dark-mesh">
        <Container className="space-y-12">
          <IntelligenceFramework />
          <DashboardContext tone="dark" />
        </Container>
      </Section>

      {/* Reporting vs Intelligence */}
      <Section surface="page">
        <Container>
          <ReportingVsIntelligence />
        </Container>
      </Section>

      {/* Nine Intelligence Capabilities — 3x3 Grid with lucide-react icons */}
      <Section surface="tint">
        <Container className="space-y-8">
          <TextReveal className="max-w-3xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {isAr ? 'تسع قدرات في الذكاء التجاري' : 'Nine Intelligence Capabilities'}
            </p>
            <SectionHeading as="h2" size="h2">
              {isAr ? (
                <>
                  من الأرقام المجردة إلى الوضوح <AccentWord tone="purple">التجاري.</AccentWord>
                </>
              ) : (
                <>
                  From raw metrics to commercial <AccentWord tone="purple">clarity.</AccentWord>
                </>
              )}
            </SectionHeading>
          </TextReveal>

          <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {intelligenceServices.map((service, idx) => {
              const Icon = SERVICE_ICONS[service.id] ?? Activity;
              return (
                <article
                  key={service.id}
                  className="border-t border-[var(--border-strong)] pt-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-page)] text-[var(--accent)]">
                      <Icon aria-hidden="true" className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-xs font-bold tabular-nums tracking-[0.14em] text-[var(--text-subtle)]">
                      0{idx + 1}
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-[var(--text-primary)]">
                    {service.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                    {service.outcome}
                  </p>
                </article>
              );
            })}
          </div>
        </Container>
      </Section>

      {/* Single Source of Truth + Closing Line */}
      <Section surface="page">
        <Container className="space-y-10">
          <div className="df-card-surface df-ambient df-panel-hairline grid gap-8 lg:grid-cols-12 lg:items-center p-5 sm:p-8">
            <div className="lg:col-span-5 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                {isAr ? 'هدف البيانات والتحليلات' : 'Data & Analytics Goal'}
              </p>
              <h2 className="text-2xl font-extrabold text-[var(--text-primary)]">
                {isAr ? 'مصدر موحد للحقيقة لاتخاذ القرار.' : 'One source of truth for decision-making.'}
              </h2>
            </div>
            <ul className="lg:col-span-7 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
              {dataSourcesSingleTruth.map((source, idx) => (
                <li
                  key={source}
                  className="flex items-center justify-between gap-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
                >
                  <span>{source}</span>
                  <span className="text-xs font-bold tabular-nums text-[var(--text-subtle)]">
                    0{idx + 1}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)] max-w-4xl">
            {isAr
              ? 'كل ممارسة أخرى تنتج نشاطاً. والذكاء التجاري يحوله إلى قرارات.'
              : 'Every other practice produces activity. Intelligence turns it into decisions.'}
          </p>
        </Container>
      </Section>

      <CtaBand serviceParam="Intelligence" />
    </>
  );
}
