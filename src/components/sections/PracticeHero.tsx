import type { ReactNode } from 'react';
import type { DfImageKey } from '../../data/dfImages';
import { Container } from '../layout/Container';
import { Section, type SectionSurface } from '../layout/Section';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { ResponsiveImage } from '../ui/ResponsiveImage';
import { SectionHeading } from '../ui/SectionHeading';

interface PracticeHeroProps {
  routePath: string;
  eyebrow?: string;
  number?: string;
  title: ReactNode;
  lead: string;
  principle?: string;
  surface?: SectionSurface;
  actions?: ReactNode;
  imageKey?: DfImageKey;
}

export function PracticeHero({
  routePath,
  title,
  lead,
  principle,
  surface = 'hero-adaptive',
  actions,
  imageKey,
}: PracticeHeroProps) {
  const isDarkMesh =
    surface === 'dark-mesh' || surface === 'hospitality-mesh' || surface === 'near-black';

  return (
    <Section surface={surface} className="pt-12 pb-14 sm:pt-16 sm:pb-20">
      <Container>
        <Breadcrumbs routePath={routePath} tone={isDarkMesh ? 'dark' : 'auto'} />

        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className={`${imageKey ? 'lg:col-span-7' : 'lg:col-span-9'} space-y-6 min-w-0`}>
            <SectionHeading
              as="h1"
              size="display"
              tone={isDarkMesh ? 'dark' : 'auto'}
            >
              {title}
            </SectionHeading>

            <p
              className={`max-w-[60ch] text-lg sm:text-xl leading-relaxed ${
                isDarkMesh ? 'text-[var(--on-dark-muted)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {lead}
            </p>

            {principle && (
              <div
                className={`border-t pt-4 max-w-xl ${
                  isDarkMesh ? 'border-[var(--border-dark-strong)]' : 'border-[var(--border-strong)]'
                }`}
              >
                <p
                  className={`text-xs font-semibold uppercase tracking-[0.14em] ${
                    isDarkMesh ? 'text-[var(--on-dark-subtle)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  Core Principle
                </p>
                <p
                  className={`mt-1.5 text-sm font-semibold ${
                    isDarkMesh ? 'text-[var(--soft-white)]' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {principle}
                </p>
              </div>
            )}

            {actions && <div className="pt-1">{actions}</div>}
          </div>

          {imageKey && (
            <div className="lg:col-span-5">
              <div className="mx-auto max-w-[520px] lg:ml-auto">
                <ResponsiveImage
                  imageKey={imageKey}
                  sizes="(min-width: 1024px) 42vw, 100vw"
                  overlayScrim="radial-edge"
                  className="aspect-[4/3] sm:aspect-square"
                />
              </div>
            </div>
          )}
        </div>
      </Container>
    </Section>
  );
}
