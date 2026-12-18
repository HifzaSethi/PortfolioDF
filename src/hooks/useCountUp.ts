import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './useReducedMotion';

export interface UseCountUpOptions {
  target: number;
  start?: number;
  durationMs?: number;
  enabled?: boolean;
}

/**
 * Counts a tabular numeral from `start` to `target` once when entering the viewport,
 * using cubic-bezier(0.22, 1, 0.36, 1)-inspired ease-out deceleration.
 * Respects `prefers-reduced-motion` by displaying `target` immediately.
 */
export function useCountUp({
  target,
  start = 0,
  durationMs = 820,
  enabled = true,
}: UseCountUpOptions) {
  const ref = useRef<HTMLElement | null>(null);
  const reducedMotion = useReducedMotion();
  const [value, setValue] = useState<number>(() =>
    reducedMotion || !enabled ? target : target
  );

  useEffect(() => {
    const node = ref.current;
    if (reducedMotion || !enabled || !node || typeof IntersectionObserver === 'undefined') {
      setValue(target);
      return;
    }

    let rafId = 0;
    let started = false;

    const run = () => {
      if (started) return;
      started = true;
      const t0 = performance.now();

      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / Math.max(120, durationMs));
        // Decelerated studio easeOut (matching cubic-bezier(0.22, 1, 0.36, 1))
        const eased = 1 - Math.pow(1 - p, 3.2);
        const current = Math.round(start + (target - start) * eased);
        setValue(current);
        if (p < 1) {
          rafId = window.requestAnimationFrame(step);
        } else {
          setValue(target);
        }
      };

      setValue(start);
      rafId = window.requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          run();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [durationMs, enabled, reducedMotion, start, target]);

  return { ref, value };
}
