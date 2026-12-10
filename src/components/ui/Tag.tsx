import type { ReactNode } from 'react';

interface TagProps {
  children: ReactNode;
  accent?: 'violet' | 'magenta' | 'blue';
  tone?: 'light' | 'dark';
  className?: string;
}

export function Tag({ children, tone = 'light', className = '' }: TagProps) {
  const toneClass =
    tone === 'dark'
      ? 'border-[var(--border-dark-strong)] bg-[var(--charcoal)] text-[var(--soft-white)]'
      : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]';

  return (
    <span
      className={`inline-flex items-center border px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] select-none ${toneClass} ${className}`}
    >
      {children}
    </span>
  );
}
