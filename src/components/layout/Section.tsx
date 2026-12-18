import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { useInView } from '../../hooks/useInView';

export type SectionSurface =
  | 'page'
  | 'tint'
  | 'dark-mesh'
  | 'near-black'
  | 'hero-adaptive';

interface SectionProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  id?: string;
  surface?: SectionSurface;
  compact?: boolean;
  reveal?: boolean | 'rise' | 'slant-wipe' | 'fade';
  backdrop?: ReactNode;
  className?: string;
  children: ReactNode;
}

const SURFACE_CLASSES: Record<Exclude<SectionSurface, 'hero-adaptive'>, string> = {
  page: 'df-surface-page text-[var(--text-primary)]',
  tint: 'df-surface-tint df-night-mesh-subtle text-[var(--text-primary)]',
  'dark-mesh': 'df-surface-dark-section text-[var(--white)]',
  'near-black': 'df-surface-near-black text-[var(--white)]',
};

export const Section = forwardRef<HTMLElement, SectionProps>(function Section(
  {
    id,
    surface = 'page',
    compact = false,
    reveal = false,
    backdrop,
    className = '',
    children,
    ...rest
  },
  forwardedRef
) {
  const { ref: revealRef, isInView } = useInView<HTMLElement>({ threshold: 0.08, once: true });
  const { theme } = useTheme();

  const revealVariant = reveal === true ? 'rise' : reveal || undefined;

  const surfaceClass =
    surface === 'hero-adaptive'
      ? theme === 'night'
        ? 'df-surface-hero-night text-[var(--white)]'
        : 'df-surface-hero-day text-[var(--text-primary)]'
      : SURFACE_CLASSES[surface];

  const setRefs = (node: HTMLElement | null) => {
    if (revealVariant) {
      revealRef.current = node;
    }
    if (typeof forwardedRef === 'function') {
      forwardedRef(node);
    } else if (forwardedRef) {
      forwardedRef.current = node;
    }
  };

  return (
    <section
      id={id}
      ref={setRefs}
      data-reveal={revealVariant}
      {...rest}
      className={`relative isolate overflow-x-clip ${surfaceClass} ${
        compact ? 'py-[var(--section-py-compact)]' : 'py-[var(--section-py)]'
      } ${revealVariant ? `df-reveal ${isInView ? 'is-visible' : ''}` : ''} ${className}`}
    >
      {backdrop}
      <div className="relative z-20 w-full">{children}</div>
    </section>
  );
});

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
