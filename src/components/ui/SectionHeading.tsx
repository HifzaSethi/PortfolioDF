import type { ReactNode } from 'react';

interface SectionHeadingProps {
  as?: 'h1' | 'h2' | 'h3' | 'p';
  size?: 'display' | 'h1' | 'h2' | 'subheading';
  slanted?: boolean;
  tone?: 'light' | 'dark' | 'auto';
  className?: string;
  children: ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<SectionHeadingProps['size']>, string> = {
  display: 'text-[length:var(--text-display)] font-extrabold leading-[0.95] tracking-[-0.035em]',
  h1: 'text-[length:var(--text-h1-sub)] font-bold leading-[1.02] tracking-[-0.03em]',
  h2: 'text-[length:var(--text-h2)] font-bold leading-[1.08] tracking-[-0.025em]',
  subheading: 'text-[length:var(--text-subheading)] font-semibold uppercase tracking-[0.12em] leading-[1.2]',
};

export function SectionHeading({
  as: Tag = 'h2',
  size = 'h2',
  slanted = false,
  tone = 'auto',
  className = '',
  children,
}: SectionHeadingProps) {
  const colorClass =
    tone === 'dark'
      ? 'text-[var(--white)]'
      : tone === 'light'
        ? 'text-[var(--black)]'
        : 'text-[var(--text-primary)]';

  return (
    <Tag
      data-df-heading={Tag === 'h1' || Tag === 'h2' ? 'true' : undefined}
      className={`${SIZE_CLASSES[size]} ${colorClass} ${
        slanted ? 'ltr:italic' : ''
      } ${className}`}
    >
      {children}
    </Tag>
  );
}
