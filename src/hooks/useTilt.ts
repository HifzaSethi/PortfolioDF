import { useEffect, useRef } from 'react';
import { MOTION_CONFIG } from '../config/motion';
import { useReducedMotion } from './useReducedMotion';

const MAX_TILT_DEG = MOTION_CONFIG.tilt.maxDeg;
const MAX_CARD_WIDTH_PX = MOTION_CONFIG.tilt.maxCardWidthPx;
const DAMP_RATE = MOTION_CONFIG.tilt.dampRate;

export function useTilt<T extends HTMLElement>(enabled = true) {
  const ref = useRef<T | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const resetImmediate = () => {
      el.removeAttribute('data-tilting');
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--gx', '50%');
      el.style.setProperty('--gy', '50%');
      el.style.setProperty('--tilt-depth', '0');
    };

    if (
      !enabled ||
      reducedMotion ||
      el.classList.contains('df-slant-block') ||
      typeof window === 'undefined' ||
      !window.matchMedia('(any-hover: hover) and (any-pointer: fine)').matches
    ) {
      resetImmediate();
      return;
    }

    let rafId = 0;
    let lastMs = 0;
    const cur = { rx: 0, ry: 0, gx: 50, gy: 50, depth: 0 };
    const tgt = { rx: 0, ry: 0, gx: 50, gy: 50, depth: 0 };

    const write = () => {
      el.style.setProperty('--rx', `${cur.rx.toFixed(2)}deg`);
      el.style.setProperty('--ry', `${cur.ry.toFixed(2)}deg`);
      el.style.setProperty('--gx', `${cur.gx.toFixed(1)}%`);
      el.style.setProperty('--gy', `${cur.gy.toFixed(1)}%`);
      el.style.setProperty('--tilt-depth', cur.depth.toFixed(3));
    };

    const step = () => {
      rafId = 0;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.004, (now - (lastMs || now)) / 1000));
      lastMs = now;

      const alpha = 1 - Math.exp(-DAMP_RATE * dt);
      cur.rx += (tgt.rx - cur.rx) * alpha;
      cur.ry += (tgt.ry - cur.ry) * alpha;
      cur.gx += (tgt.gx - cur.gx) * alpha;
      cur.gy += (tgt.gy - cur.gy) * alpha;
      cur.depth += (tgt.depth - cur.depth) * alpha;

      write();

      const delta =
        Math.abs(tgt.rx - cur.rx) +
        Math.abs(tgt.ry - cur.ry) +
        Math.abs(tgt.depth - cur.depth) * 4;

      if (delta > 0.015) {
        rafId = window.requestAnimationFrame(step);
      } else {
        Object.assign(cur, tgt);
        write();
        if (tgt.depth === 0) {
          el.removeAttribute('data-tilting');
        }
      }
    };

    const kick = () => {
      if (!rafId) {
        lastMs = performance.now();
        rafId = window.requestAnimationFrame(step);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        tgt.rx = 0;
        tgt.ry = 0;
        tgt.gx = 50;
        tgt.gy = 50;
        tgt.depth = 0;
        kick();
        return;
      }

      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0 || rect.width > MAX_CARD_WIDTH_PX) {
        resetImmediate();
        return;
      }

      const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

      tgt.ry = (px - 0.5) * 2 * MAX_TILT_DEG;
      tgt.rx = (0.5 - py) * 2 * MAX_TILT_DEG;
      tgt.gx = px * 100;
      tgt.gy = py * 100;
      tgt.depth = 1;

      el.setAttribute('data-tilting', 'true');
      kick();
    };

    const onPointerLeave = () => {
      tgt.rx = 0;
      tgt.ry = 0;
      tgt.gx = 50;
      tgt.gy = 50;
      tgt.depth = 0;
      kick();
    };

    el.addEventListener('pointermove', onPointerMove, { passive: true });
    el.addEventListener('pointerleave', onPointerLeave, { passive: true });
    el.addEventListener('pointercancel', onPointerLeave, { passive: true });
    el.addEventListener('blur', onPointerLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerleave', onPointerLeave);
      el.removeEventListener('pointercancel', onPointerLeave);
      el.removeEventListener('blur', onPointerLeave);
      resetImmediate();
    };
  }, [enabled, reducedMotion]);

  return ref;
}
