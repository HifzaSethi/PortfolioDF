import type { ReactNode } from 'react';

interface TagProps {
  children: ReactNode;
  accent?: 'violet' | 'magenta' | 'blue';
  tone?: 'light' | 'dark';
  className?: string;
}

export function Tag({ children, accent, tone = 'light', className = '' }: TagProps) {
  const accentBorder =
    accent === 'violet'
      ? 'border-[var(--violet)]'
      : accent === 'magenta'
        ? 'border-[var(--magenta)]'
        : accent === 'blue'
          ? 'border-[var(--electric-blue)]'
          : tone === 'dark'
            ? 'border-[var(--border-dark-strong)]'
            : 'border-[var(--border-strong)]';

  const toneClass =
    tone === 'dark'
      ? `${accentBorder} bg-[var(--charcoal)] text-[var(--off-white)]`
      : `${accentBorder} bg-[var(--bg-elevated)] text-[var(--text-primary)]`;

  return (
    <span
      className={`inline-flex items-center border px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] select-none ${toneClass} ${className}`}
    >
      {children}
    </span>
  );
}
