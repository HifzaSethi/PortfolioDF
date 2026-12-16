import { useId } from 'react';

interface DfPatternProps {
  tone?: 'dark' | 'light';
  opacity?: number;
  className?: string;
}

/**
 * Subtle geometric architectural pattern derived from the DF. forward-leaning grid.
 * Used sparingly as a structured background accent — never competes with typography or marks.
 */
export function DfPattern({
  tone = 'dark',
  opacity,
  className = '',
}: DfPatternProps) {
  const patternId = useId().replace(/:/g, '');
  const strokeColor =
    tone === 'dark' ? 'rgba(244, 241, 234, 0.9)' : 'rgba(1, 1, 2, 0.75)';
  const accentStroke =
    tone === 'dark' ? 'rgba(179, 79, 255, 0.9)' : 'rgba(125, 42, 232, 0.65)';
  const resolvedOpacity =
    opacity ?? (tone === 'dark' ? 0.042 : 0.03);

  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full select-none ${className}`}
      style={{ opacity: resolvedOpacity }}
    >
      <defs>
        <pattern
          id={`df-pat-${patternId}`}
          width="112"
          height="64"
          patternUnits="userSpaceOnUse"
        >
          {/* Forward-leaning hairline polygon echoing the DF. slant geometry */}
          <path
            d="M 18 52 L 42 12 L 88 12 L 78 28 L 54 28 L 46 42 L 68 42 L 62 52 Z"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1"
          />
          {/* Magenta-node geometric echo */}
          <path
            d="M 74 52 L 80 42 L 96 42 L 90 52 Z"
            fill="none"
            stroke={accentStroke}
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#df-pat-${patternId})`} />
    </svg>
  );
}
