import { SHOW_MARQUEE_DIVIDERS } from '../../config/brand';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useLanguage } from '../../i18n/useLanguage';

interface MarqueeDividerProps {
  text?: string;
}

export function MarqueeDivider({ text }: MarqueeDividerProps) {
  const { isRtl } = useLanguage();
  const reducedMotion = useReducedMotion();

  if (!SHOW_MARQUEE_DIVIDERS) return null;

  const phrase =
    text ??
    (isRtl ? 'لا شيء يؤدي بمعزل عن البقية.' : 'Nothing performs in isolation.');

  const repeats = reducedMotion ? [0] : [0, 1, 2, 3, 4, 5];

  return (
    <div
      aria-hidden="true"
      className="df-marquee-wrap overflow-hidden border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] py-3.5 select-none"
    >
      <div className="df-marquee-track items-center">
        {repeats.map((i) => (
          <div key={i} className="inline-flex shrink-0 items-center gap-6 px-4 sm:gap-8 sm:px-6">
            <span className="text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[var(--text-muted)] whitespace-nowrap">
              {phrase}
            </span>
            <span className="inline-block h-2 w-2 shrink-0 bg-[var(--pink)] ltr:-skew-x-12" />
          </div>
        ))}
      </div>
    </div>
  );
}
