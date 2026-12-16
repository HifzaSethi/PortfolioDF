import { ArrowRight } from 'lucide-react';
import { Container } from '../components/layout/Container';
import { Section } from '../components/layout/Section';
import { CtaBand } from '../components/sections/CtaBand';
import { AccentWord } from '../components/ui/AccentWord';
import { LinkButton } from '../components/ui/Button';
import { SectionHeading } from '../components/ui/SectionHeading';
import { usePageMeta } from '../hooks/usePageMeta';
import { useT } from '../i18n/useLanguage';

export default function NotFoundPage() {
  usePageMeta('/404');
  const t = useT();

  return (
    <>
      <Section surface="dark-mesh" className="py-24 sm:py-32">
        <Container className="space-y-6 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--eyebrow-accent)]">
            {t.notFound.eyebrow}
          </p>
          <SectionHeading as="h1" size="display" tone="dark">
            {t.notFound.titlePrefix} <AccentWord>{t.notFound.titleAccent}</AccentWord>
          </SectionHeading>
          <p className="text-lg leading-relaxed text-[var(--on-dark-muted)]">
            {t.notFound.lead}
          </p>
          <div className="flex flex-wrap gap-4 pt-3">
            <LinkButton to="/" variant="primary">
              <span>{t.nav.home}</span>
              <ArrowRight aria-hidden="true" className="h-4 w-4 df-btn-arrow rtl:rotate-180" />
            </LinkButton>
            <LinkButton
              to="/services"
              variant="secondary"
              className="!text-[var(--white)] !border-[var(--border-dark-strong)] hover:!border-[var(--link-accent)]"
            >
              <span>{t.nav.services}</span>
            </LinkButton>
            <LinkButton
              to="/contact"
              variant="secondary"
              className="!text-[var(--white)] !border-[var(--border-dark-strong)] hover:!border-[var(--link-accent)]"
            >
              <span>{t.nav.contact}</span>
            </LinkButton>
          </div>
        </Container>
      </Section>

      <CtaBand />
    </>
  );
}
