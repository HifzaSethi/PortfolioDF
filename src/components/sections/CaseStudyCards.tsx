import { Container } from '../layout/Container';
import { Section } from '../layout/Section';
import { ProjectPlate } from '../ui/ResponsiveImage';
import { SectionHeading } from '../ui/SectionHeading';
import { APPROVED_CASE_STUDIES, type ApprovedCaseStudy } from '../../data/proof';
import { useT } from '../../i18n/useLanguage';

interface CaseStudyCardsProps {
  items?: ApprovedCaseStudy[];
  sectorFilter?: string;
  heading?: string;
}

export function CaseStudyCards({
  items = APPROVED_CASE_STUDIES,
  sectorFilter,
  heading,
}: CaseStudyCardsProps) {
  const t = useT();
  const filtered = sectorFilter
    ? items.filter((item) => item.sector.toLowerCase() === sectorFilter.toLowerCase())
    : items;

  if (filtered.length === 0) return null;

  return (
    <Section surface="tint">
      <Container className="space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
            {t.common.proofEyebrow}
          </p>
          <SectionHeading as="h2" size="h2">
            {heading ?? t.common.selectedWorkHeading}
          </SectionHeading>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((study) => (
            <article key={study.id} className="df-card-surface df-ambient flex flex-col overflow-hidden">
              {study.imageSrc && (
                <ProjectPlate className="aspect-[4/3] w-full">
                  <img
                    src={study.imageSrc}
                    alt={study.imageAlt || `${study.client} — ${study.title}`}
                    loading="lazy"
                    decoding="async"
                    className="df-project-plate-img h-full w-full object-cover"
                  />
                </ProjectPlate>
              )}
              <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
                    {study.sector} · {study.client}
                  </p>
                  <h3 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                    {study.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                    {study.challenge}
                  </p>
                </div>
                <div className="border-t border-[var(--border-subtle)] pt-3 space-y-1">
                  {study.metric && (
                    <p className="text-lg font-extrabold text-[var(--pink)]">{study.metric}</p>
                  )}
                  <p className="text-xs font-semibold text-[var(--text-primary)]">{study.outcome}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </Container>
    </Section>
  );
}
