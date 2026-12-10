import type { ReactNode } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { useInView } from '../../hooks/useInView';

export type SectionSurface =
  | 'off-white'
  | 'tint'
  | 'dark-mesh'
  | 'hospitality-mesh'
  | 'near-black'
  | 'hero-adaptive';

interface SectionProps {
  id?: string;
  surface?: SectionSurface;
  compact?: boolean;
  reveal?: boolean | 'rise' | 'slant-wipe' | 'fade';
  className?: string;
  children: ReactNode;
}

const SURFACE_CLASSES: Record<Exclude<SectionSurface, 'hero-adaptive'>, string> = {
  'off-white': 'df-surface-page text-[var(--text-primary)]',
  tint: 'bg-[var(--bg-tint)] df-night-mesh-subtle text-[var(--text-primary)]',
  'dark-mesh': 'df-mesh-dark df-mesh-animate text-[var(--soft-white)]',
  'hospitality-mesh': 'df-mesh-hospitality df-mesh-animate text-[var(--soft-white)]',
  'near-black': 'bg-[var(--deep-black)] text-[var(--soft-white)]',
};

export function Section({
  id,
  surface = 'off-white',
  compact = false,
  reveal = false,
  className = '',
  children,
}: SectionProps) {
  const { ref, isInView } = useInView<HTMLElement>({ threshold: 0.08, once: true });
  const { theme } = useTheme();
  const revealVariant = reveal === true ? 'rise' : reveal || undefined;

  const surfaceClass =
    surface === 'hero-adaptive'
      ? theme === 'night'
        ? 'df-mesh-dark df-mesh-animate text-[var(--soft-white)]'
        : 'df-mesh-day text-[var(--text-primary)]'
      : SURFACE_CLASSES[surface];

  return (
    <section
      id={id}
      ref={revealVariant ? ref : undefined}
      data-reveal={revealVariant}
      className={`relative overflow-x-clip ${surfaceClass} ${
        compact ? 'py-[var(--section-py-compact)]' : 'py-[var(--section-py)]'
      } ${revealVariant ? `df-reveal ${isInView ? 'is-visible' : ''}` : ''} ${className}`}
    >
      <div className="relative z-20 w-full">{children}</div>
    </section>
  );
}

export function TextReveal({
  className = '',
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const { ref, isInView } = useInView<HTMLDivElement>({ threshold: 0.12, once: true });

  return (
    <div
      ref={ref}
      data-reveal="rise"
      className={`${isInView ? 'is-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}
