import { useEffect, useRef } from 'react';
import { SHOW_MARQUEE_DIVIDERS } from '../../config/brand';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useLanguage } from '../../i18n/useLanguage';
import { subscribeScrollVelocity } from '../../lib/smoothScroll';

interface MarqueeDividerProps {
  text?: string;
}

export function MarqueeDivider({ text }: MarqueeDividerProps) {
  const { isRtl } = useLanguage();
  const reducedMotion = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(false);

  useEffect(() => {
    const track = trackRef.current;
    const wrap = wrapRef.current;
    if (!track || !wrap || !SHOW_MARQUEE_DIVIDERS || reducedMotion || typeof window === 'undefined') {
      if (track) track.style.transform = '';
      return;
    }

    let rafId = 0;
    let offset = 0;
    let lastMs = performance.now();
    let boost = 0;
    let targetBoost = 0;
    let inViewport = true;

    const unsubscribeVelocity = subscribeScrollVelocity((velocity) => {
      targetBoost = Math.min(220, Math.abs(velocity) * 14);
    });

    const io = new IntersectionObserver(
      (entries) => {
        inViewport = entries[0]?.isIntersecting ?? true;
        if (inViewport && !rafId) {
          lastMs = performance.now();
          rafId = window.requestAnimationFrame(tick);
        }
      },
      { threshold: 0.01 }
    );
    io.observe(wrap);

    const baseSpeedPxPerSec = 38;

    const tick = () => {
      rafId = 0;
      if (!inViewport || document.hidden) return;

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.004, (now - lastMs) / 1000));
      lastMs = now;

      // Damped decay back to calm steady velocity
      targetBoost *= Math.exp(-4.5 * dt);
      boost += (targetBoost - boost) * (1 - Math.exp(-7 * dt));

      if (!pausedRef.current) {
        const halfWidth = Math.max(1, track.scrollWidth / 2);
        const speed = baseSpeedPxPerSec + boost;
        offset = (offset + speed * dt) % halfWidth;
        const signedOffset = isRtl ? offset : -offset;
        track.style.transform = `translate3d(${signedOffset.toFixed(2)}px, 0, 0)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    lastMs = performance.now();
    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      unsubscribeVelocity();
      io.disconnect();
      if (track) track.style.transform = '';
    };
  }, [isRtl, reducedMotion]);

  if (!SHOW_MARQUEE_DIVIDERS) return null;

  const phrase =
    text ??
    (isRtl ? 'لا شيء يؤدي بمعزل عن البقية.' : 'Nothing performs in isolation.');

  const repeats = reducedMotion ? [0] : [0, 1, 2, 3, 4, 5];

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      onMouseEnter={() => {
        pausedRef.current = true;
      }}
      onMouseLeave={() => {
        pausedRef.current = false;
      }}
      onFocusCapture={() => {
        pausedRef.current = true;
      }}
      onBlurCapture={() => {
        pausedRef.current = false;
      }}
      className="df-marquee-wrap border-y border-[var(--border-subtle)] overflow-hidden py-5 sm:py-7 select-none"
    >
      <div
        ref={trackRef}
        className="flex w-max items-center will-change-transform"
        style={reducedMotion ? { width: '100%', justifyContent: 'center' } : undefined}
      >
        {repeats.map((i) => (
          <div key={i} className="inline-flex shrink-0 items-center gap-6 px-5 sm:gap-10 sm:px-8">
            <span className="text-base sm:text-xl font-medium tracking-[-0.015em] text-[var(--text-primary)] whitespace-nowrap">
              {phrase}
            </span>
            <span className="inline-block h-2 w-2 shrink-0 rounded-[1.5px] bg-[var(--pink)]" />
          </div>
        ))}
      </div>
    </div>
  );
}
