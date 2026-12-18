import { useEffect } from 'react';
import { MOTION_CONFIG } from '../../config/motion';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { useIntro } from './IntroContext';

/**
 * Lightweight, skippable < 1.45s session-once intro veil:
 * - Draws the slanted DF. monogram vector stroke + magenta focal block
 * - Lifts cleanly via opacity + slight scale to reveal the Hero headline line reveal
 * - Never hides underlying DOM content from crawlers/slow devices
 * - Dismisses immediately on click, key press, wheel, or reduced-motion
 */
export function IntroOverlay() {
  const { phase, markSettled, completeIntro } = useIntro();
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (phase === 'done') return;
    if (reducedMotion) {
      completeIntro();
      return;
    }

    const settleTimer = window.setTimeout(() => {
      markSettled();
    }, 960);

    const finishTimer = window.setTimeout(() => {
      completeIntro();
    }, MOTION_CONFIG.durations.introMaxMs);

    const skip = () => completeIntro();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        skip();
      }
    };

    window.addEventListener('keydown', onKeyDown, { passive: true });
    window.addEventListener('wheel', skip, { passive: true, once: true });

    return () => {
      window.clearTimeout(settleTimer);
      window.clearTimeout(finishTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('wheel', skip);
    };
  }, [phase, reducedMotion, markSettled, completeIntro]);

  if (phase === 'done' || reducedMotion) return null;

  const isDay = theme === 'day';
  const isSettling = phase === 'settling';

  return (
    <div
      role="presentation"
      onClick={completeIntro}
      className={`df-intro-overlay fixed inset-0 z-[var(--z-intro)] flex items-center justify-center cursor-pointer transition-opacity duration-[460ms] ease-[var(--ease-out)] ${
        isSettling ? 'opacity-0 pointer-events-none' : 'opacity-100'
      } ${isDay ? 'bg-[#F4F2EE] text-[#07070A]' : 'bg-[#07070A] text-[#F4F4F6]'}`}
    >
      <div
        className={`flex flex-col items-center gap-5 transition-transform duration-[460ms] ease-[var(--ease-out)] ${
          isSettling ? 'scale-[0.96]' : 'scale-100'
        }`}
      >
        <svg
          width="92"
          height="64"
          viewBox="0 0 112 76"
          fill="none"
          aria-hidden="true"
          className="overflow-visible"
        >
          {/* Slanted D */}
          <path
            d="M16 66 L26 10 L48 10 C62 10 68 20 65 38 C62 56 52 66 36 66 Z"
            stroke="currentColor"
            strokeWidth="5.5"
            strokeLinejoin="round"
            className="df-intro-stroke"
          />
          {/* Slanted F */}
          <path
            d="M66 66 L76 10 L102 10 M71 38 L94 38"
            stroke="currentColor"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="df-intro-stroke"
          />
          {/* Magenta DF. Dot */}
          <rect
            x="92"
            y="54"
            width="12"
            height="12"
            rx="1.5"
            transform="skewX(-12)"
            fill="#E23389"
            className="df-intro-dot"
          />
        </svg>

        <span className="text-[11px] font-semibold uppercase tracking-[0.22em] opacity-55">
          Performance in Context
        </span>
      </div>
    </div>
  );
}
