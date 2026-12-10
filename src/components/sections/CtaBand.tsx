import { ArrowRight } from 'lucide-react';
import type { DfImageKey } from '../../data/dfImages';
import { Container } from '../layout/Container';
import { Section } from '../layout/Section';
import { LinkButton } from '../ui/Button';
import { ResponsiveImage } from '../ui/ResponsiveImage';
import { SectionHeading } from '../ui/SectionHeading';

interface CtaBandProps {
  serviceParam?: string;
  imageKey?: DfImageKey;
}

export function CtaBand({ serviceParam, imageKey }: CtaBandProps) {
  const destination = serviceParam
    ? `/contact?service=${encodeURIComponent(serviceParam)}`
    : '/contact';

  return (
    <Section surface={imageKey ? 'near-black' : 'dark-mesh'} className="relative overflow-hidden">
      {imageKey && (
        <div className="mb-8 md:mb-0 md:pointer-events-none md:absolute md:inset-y-0 md:right-0 md:w-[62%] md:h-full">
          <div className="mx-auto max-w-[var(--container-max)] px-4 sm:px-6 lg:px-8 md:h-full md:max-w-none md:px-0">
            <ResponsiveImage
              imageKey={imageKey}
              sizes="(min-width: 768px) 62vw, 100vw"
              overlayScrim="left"
              interactive={false}
              className="aspect-video md:aspect-auto md:h-full md:w-full"
            />
          </div>
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08090B]/70 via-transparent to-[#08090B]/55"
          />
        </div>
      )}

      <Container className="relative z-10">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8 space-y-5">
            <SectionHeading as="h2" size="h1" tone="dark">
              What is the business trying to achieve?
            </SectionHeading>

            <p className="max-w-[60ch] text-base sm:text-lg leading-relaxed text-[var(--on-dark-muted)]">
              Tell us the objective. We connect the brand, search, media, content, technology, and
              data signals influencing your commercial growth.
            </p>
          </div>

          <div className="lg:col-span-4 lg:flex lg:justify-end">
            <LinkButton to={destination} variant="gradient" magnetic>
              <span>Start a conversation</span>
              <ArrowRight aria-hidden="true" className="h-4 w-4 df-btn-arrow" />
            </LinkButton>
          </div>
        </div>
      </Container>
    </Section>
  );
}
