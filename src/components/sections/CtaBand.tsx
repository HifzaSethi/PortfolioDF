import { ArrowRight } from 'lucide-react';
import { useT } from '../../i18n/useLanguage';
import { DfPattern } from '../brand/DfPattern';
import { TridiMark } from '../brand/TridiMark';
import { Container } from '../layout/Container';
import { Section } from '../layout/Section';
import { AccentWord } from '../ui/AccentWord';
import { LinkButton } from '../ui/Button';
import { SectionHeading } from '../ui/SectionHeading';

interface CtaBandProps {
  serviceParam?: string;
}

export function CtaBand({ serviceParam }: CtaBandProps) {
  const t = useT();
  const destination = serviceParam
    ? `/contact?service=${encodeURIComponent(serviceParam)}`
    : '/contact';

  return (
    <Section
      id="cta-band"
      data-cta-band="true"
      surface="dark-mesh"
      className="relative overflow-hidden"
    >
      <DfPattern tone="dark" opacity={0.04} />
      <Container className="relative z-10">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8 space-y-5">
            <div className="flex items-center gap-3">
              <TridiMark size={22} tone="dark" className="opacity-75 shrink-0" />
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--eyebrow-accent)]">
                {t.footer.badgePerformance}
              </span>
            </div>

            <SectionHeading as="h2" size="h2" tone="dark">
              {t.cta.headingPrefix} <AccentWord>{t.cta.headingAccent}</AccentWord>
            </SectionHeading>

            <p className="max-w-[60ch] text-[length:var(--text-body)] leading-relaxed text-[var(--on-dark-muted)]">
              {t.cta.lead}
            </p>
          </div>

          <div className="lg:col-span-4 lg:flex lg:justify-end">
            <LinkButton
              to={destination}
              variant="primary"
              magnetic
              ctaLabel={t.cta.button}
              ctaLocation="cta_band"
            >
              <span>{t.cta.button}</span>
              <ArrowRight aria-hidden="true" className="h-4 w-4 df-btn-arrow rtl:rotate-180" />
            </LinkButton>
          </div>
        </div>
      </Container>
    </Section>
  );
}
