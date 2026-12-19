import { useRef, type ReactNode } from 'react';
import { Container } from '../layout/Container';
import { Section, type SectionSurface } from '../layout/Section';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { SectionHeading } from '../ui/SectionHeading';
import { useT } from '../../i18n/useLanguage';
import { useHeroMotion } from '../../lib/motion';

interface PracticeHeroProps {
  routePath: string;
  eyebrow?: string;
  number?: string;
  title: ReactNode;
  lead: string;
  principle?: string;
  surface?: SectionSurface;
  actions?: ReactNode;
  visual?: ReactNode;
}

export function PracticeHero({
  routePath,
  title,
  lead,
  principle,
  surface = 'hero-adaptive',
  actions,
  visual,
}: PracticeHeroProps) {
  const t = useT();
  const heroRef = useRef<HTMLDivElement | null>(null);
  const isDarkMesh = surface === 'dark-mesh' || surface === 'near-black';

  useHeroMotion(heroRef, routePath, [routePath]);

  return (
    <Section surface={surface} className="pt-8 pb-10 sm:pt-16 sm:pb-20">
      <Container>
        <div ref={heroRef} data-hero-scope="true">
          <Breadcrumbs routePath={routePath} tone={isDarkMesh ? 'dark' : 'auto'} />

          <div className="grid gap-7 sm:gap-10 lg:grid-cols-12 lg:items-center">
            <div className={`${visual ? 'lg:col-span-7' : 'lg:col-span-9'} space-y-5 sm:space-y-6 min-w-0`}>
              <div data-gsap="hero-depth">
                <SectionHeading
                  as="h1"
                  size="display"
                  tone={isDarkMesh ? 'dark' : 'auto'}
                >
                  {title}
                </SectionHeading>
              </div>

              <p
                data-hero-part="lead"
                className={`max-w-[60ch] text-[length:var(--text-body)] leading-relaxed ${
                  isDarkMesh ? 'text-[var(--on-dark-muted)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {lead}
              </p>

              {principle && (
                <div
                  data-hero-part="principle"
                  className={`border-t pt-4 max-w-xl ${
                    isDarkMesh ? 'border-[var(--border-dark-strong)]' : 'border-[var(--border-strong)]'
                  }`}
                >
                  <p
                    className={`text-xs font-semibold uppercase tracking-[0.14em] ${
                      isDarkMesh ? 'text-[var(--on-dark-subtle)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {t.common.corePrinciple}
                  </p>
                  <p
                    className={`mt-1.5 text-sm font-semibold ${
                      isDarkMesh ? 'text-[var(--white)]' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {principle}
                  </p>
                </div>
              )}

              {actions && (
                <div data-hero-part="actions" className="pt-1">
                  {actions}
                </div>
              )}
            </div>

            {visual && (
              <div data-hero-part="visual" className="lg:col-span-5">
                {visual}
              </div>
            )}
          </div>
        </div>
      </Container>
    </Section>
  );
}
