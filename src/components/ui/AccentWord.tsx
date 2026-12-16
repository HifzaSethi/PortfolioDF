import type { ReactNode } from 'react';

interface AccentWordProps {
  children: ReactNode;
  tone?: 'pink' | 'purple' | 'blue';
  variant?: 'display' | 'serif';
  className?: string;
}

/**
 * Highlights a single key word inside a display headline or section title using Sora
 * and a controlled Phase-1 brand accent color (Magenta, Violet, or Electric Blue).
 */
export function AccentWord({
  children,
  tone = 'pink',
  className = '',
}: AccentWordProps) {
  const colorVar =
    tone === 'purple'
      ? 'text-[var(--accent)]'
      : tone === 'blue'
        ? 'text-[var(--link-accent)]'
        : 'text-[var(--pink)]';

  return <span className={`inline font-extrabold ${colorVar} ${className}`}>{children}</span>;
}
