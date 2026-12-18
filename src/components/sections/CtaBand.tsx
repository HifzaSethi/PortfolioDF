import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useT } from '../../i18n/useLanguage';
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
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [hovered, setHovered] = useState(false);

  const destination = serviceParam
    ? `/contact?service=${encodeURIComponent(serviceParam)}`
    : '/contact';

  const handlePointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (reducedMotion || e.pointerType === 'touch' || !sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    sectionRef.current.style.setProperty('--cta-mx', `${x.toFixed(0)}px`);
    sectionRef.current.style.setProperty('--cta-my', `${y.toFixed(0)}px`);
    if (!hovered) setHovered(true);
  };

  return (
    <Section
      ref={sectionRef}
      id="cta-band"
      data-cta-band="true"
      surface="dark-mesh"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setHovered(false)}
      backdrop={
        !reducedMotion ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-[var(--dur-slow)] ease-[var(--ease-out)]"
            style={{
              opacity: hovered ? 1 : 0,
              background:
                'radial-gradient(380px circle at var(--cta-mx, 50%) var(--cta-my, 50%), rgba(226, 51, 137, 0.14), transparent 72%)',
            }}
          />
        ) : undefined
      }
      className="relative overflow-hidden"
    >
      <Container className="relative z-10">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div data-gsap="headline" className="lg:col-span-8 space-y-5">
            <div className="flex items-center gap-3">
              <span data-gsap="parallax" className="inline-flex">
                <TridiMark size={22} tone="dark" className="opacity-75 shrink-0" />
              </span>
              <span className="df-eyebrow df-eyebrow-dark">
                {t.footer.badgePerformance}
              </span>
            </div>

            <SectionHeading as="h2" size="h2" tone="dark">
              {t.cta.headingPrefix} <AccentWord>{t.cta.headingAccent}</AccentWord>
            </SectionHeading>

            <p
              data-gsap="body"
              className="max-w-[60ch] text-[length:var(--text-body)] leading-relaxed text-[var(--on-dark-muted)]"
            >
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
