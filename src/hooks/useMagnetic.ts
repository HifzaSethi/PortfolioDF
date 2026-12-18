import { useEffect, useRef } from 'react';
import { MOTION_CONFIG } from '../config/motion';
import { useReducedMotion } from './useReducedMotion';

const MAGNETIC_RADIUS = MOTION_CONFIG.magnetic.radiusPx;
const MAGNETIC_MAX_OFFSET = MOTION_CONFIG.magnetic.maxOffsetPx;
const DAMP_RATE = MOTION_CONFIG.magnetic.dampRate;

export function useMagnetic<T extends HTMLElement>(enabled: boolean) {
  const ref = useRef<T | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled || reducedMotion) {
      if (el) el.style.translate = '0px 0px';
      return;
    }

    if (
      typeof window === 'undefined' ||
      !window.matchMedia('(any-hover: hover) and (any-pointer: fine)').matches
    ) {
      return;
    }

    let rafId = 0;
    let lastMs = 0;
    let curX = 0;
    let curY = 0;
    let tgtX = 0;
    let tgtY = 0;

    const step = () => {
      rafId = 0;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.004, (now - (lastMs || now)) / 1000));
      lastMs = now;

      const alpha = 1 - Math.exp(-DAMP_RATE * dt);
      curX += (tgtX - curX) * alpha;
      curY += (tgtY - curY) * alpha;

      el.style.translate = `${curX.toFixed(2)}px ${curY.toFixed(2)}px`;

      if (Math.abs(tgtX - curX) > 0.04 || Math.abs(tgtY - curY) > 0.04) {
        rafId = window.requestAnimationFrame(step);
      } else {
        curX = tgtX;
        curY = tgtY;
        el.style.translate = `${curX.toFixed(2)}px ${curY.toFixed(2)}px`;
      }
    };

    const kick = () => {
      if (!rafId) {
        lastMs = performance.now();
        rafId = window.requestAnimationFrame(step);
      }
    };

    const reset = () => {
      tgtX = 0;
      tgtY = 0;
      kick();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        reset();
        return;
      }

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;

      const edgeX = Math.max(0, Math.abs(dx) - rect.width / 2);
      const edgeY = Math.max(0, Math.abs(dy) - rect.height / 2);
      const edgeDist = Math.hypot(edgeX, edgeY);

      if (edgeDist > MAGNETIC_RADIUS) {
        if (tgtX !== 0 || tgtY !== 0) reset();
        return;
      }

      const strength = 1 - edgeDist / MAGNETIC_RADIUS;
      const nx = dx / (rect.width / 2 + MAGNETIC_RADIUS);
      const ny = dy / (rect.height / 2 + MAGNETIC_RADIUS);

      tgtX = Math.max(
        -MAGNETIC_MAX_OFFSET,
        Math.min(MAGNETIC_MAX_OFFSET, nx * MAGNETIC_MAX_OFFSET * 1.45 * strength)
      );
      tgtY = Math.max(
        -MAGNETIC_MAX_OFFSET,
        Math.min(MAGNETIC_MAX_OFFSET, ny * MAGNETIC_MAX_OFFSET * 1.45 * strength)
      );
      kick();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('blur', reset);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('blur', reset);
      if (rafId) window.cancelAnimationFrame(rafId);
      el.style.translate = '';
    };
  }, [enabled, reducedMotion]);

  return ref;
}
