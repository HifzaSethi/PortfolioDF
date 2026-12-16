import { useEffect } from 'react';

/**
 * Single delegated pointermove listener for desktop [data-spotlight] elements.
 * Avoids heavy MutationObserver subtree scans on touch devices where CSS :active handles feedback.
 */
export function useInteractionPolish() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const supportsHover = window.matchMedia('(any-hover: hover) and (any-pointer: fine)').matches;
    if (!supportsHover) return;

    let rafId = 0;
    let pendingEvent: PointerEvent | null = null;

    const updateSpotlight = () => {
      rafId = 0;
      const e = pendingEvent;
      if (!e) return;
      const target = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-spotlight]') : null;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      target.style.setProperty('--mx', `${x.toFixed(1)}%`);
      target.style.setProperty('--my', `${y.toFixed(1)}%`);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      pendingEvent = e;
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateSpotlight);
      }
    };

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener('pointermove', onPointerMove);
    };
  }, []);
}
