import type { HTMLAttributes, ReactNode } from 'react';

interface SectionHeadingProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  as?: 'h1' | 'h2' | 'h3' | 'p';
  size?: 'display' | 'h1' | 'h2' | 'subheading';
  slanted?: boolean;
  tone?: 'light' | 'dark' | 'auto';
  className?: string;
  children: ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<SectionHeadingProps['size']>, string> = {
  display: 'text-[length:var(--text-display)] font-extrabold leading-[0.98] tracking-[-0.03em]',
  h1: 'text-[length:var(--text-h1-sub)] font-bold leading-[1.04] tracking-[-0.028em]',
  h2: 'text-[length:var(--text-h2)] font-bold leading-[1.06] tracking-[-0.025em]',
  subheading: 'df-eyebrow',
};

export function SectionHeading({
  as: Tag = 'h2',
  size = 'h2',
  slanted = false,
  tone = 'auto',
  className = '',
  children,
  ...rest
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
      {...rest}
      className={`${SIZE_CLASSES[size]} ${colorClass} ${
        slanted ? 'ltr:italic' : ''
      } ${className}`}
    >
      {children}
    </Tag>
  );
}
