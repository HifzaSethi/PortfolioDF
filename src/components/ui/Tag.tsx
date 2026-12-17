import type { ReactNode } from 'react';

interface TagProps {
  children: ReactNode;
  accent?: 'cobalt' | 'gray' | 'slate' | 'blue' | 'purple' | 'pink' | 'green';
  tone?: 'light' | 'dark';
  className?: string;
}

export function Tag({ children, accent, tone = 'light', className = '' }: TagProps) {
  const accentBorder =
    accent === 'purple'
      ? 'border-[var(--purple)]'
      : accent === 'pink'
        ? 'border-[var(--pink)]'
        : accent === 'green'
          ? 'border-[var(--blue-hi)]'
          : accent === 'gray' || accent === 'slate'
            ? 'border-[var(--border-strong)]'
            : accent === 'cobalt' || accent === 'blue'
              ? 'border-[var(--blue-hi)]'
              : tone === 'dark'
                ? 'border-[var(--border-dark-strong)]'
                : 'border-[var(--border-strong)]';

  const toneClass =
    tone === 'dark'
      ? `${accentBorder} bg-[rgba(244,244,244,0.06)] text-[var(--white)]`
      : `${accentBorder} bg-[var(--bg-elevated)] text-[var(--text-primary)]`;

  return (
    <span
      className={`inline-flex items-center border px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] select-none ${toneClass} ${className}`}
    >
      {children}
    </span>
  );
}
