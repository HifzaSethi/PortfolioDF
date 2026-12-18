import type { HTMLAttributes, ReactNode } from 'react';

interface AccentWordProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  children: ReactNode;
  tone?: 'pink' | 'purple' | 'blue';
  variant?: 'display' | 'serif';
  className?: string;
}

/**
 * Highlights a single key word inside a display headline or section title using
 * the single DF. hero magenta-pink accent color.
 */
export function AccentWord({
  children,
  className = '',
  ...rest
}: AccentWordProps) {
  return (
    <span {...rest} className={`inline font-extrabold text-[var(--pink)] ${className}`}>
      {children}
    </span>
  );
}
