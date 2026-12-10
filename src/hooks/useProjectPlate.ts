import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { useReducedMotion } from './useReducedMotion';

export interface UseProjectPlateOptions {
  enabled?: boolean;
  maxTiltDeg?: number;
  maxShiftPx?: number;
}

export function useProjectPlate<T extends HTMLElement = HTMLDivElement>({
  enabled = true,
  maxTiltDeg = 2.6,
  maxShiftPx = 10,
}: UseProjectPlateOptions = {}) {
  const ref = useRef<T | null>(null);
  const rafRef = useRef(0);
  const reducedMotion = useReducedMotion();
  const [finePointer, setFinePointer] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setFinePointer(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const canTrack = enabled && !reducedMotion && finePointer;

  const resetPlate = useCallback((el: T | null) => {
    if (!el) return;
    el.removeAttribute('data-plate-hover');
    el.style.setProperty('--plate-rx', '0deg');
    el.style.setProperty('--plate-ry', '0deg');
    el.style.setProperty('--plate-tx', '0px');
    el.style.setProperty('--plate-ty', '0px');
    el.style.setProperty('--plate-scale', '1');
    el.style.setProperty('--plate-gx', '50%');
    el.style.setProperty('--plate-gy', '50%');
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!canTrack && el) {
      resetPlate(el);
    }
    return () => {
      cancelAnimationFrame(rafRef.current);
    };
  }, [canTrack, resetPlate]);

  const onPointerMove = useCallback(
    (event: PointerEvent<T>) => {
      if (!canTrack || event.pointerType === 'touch') return;
      const el = ref.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const px = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      const nx = px * 2 - 1;
      const ny = py * 2 - 1;

      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        el.setAttribute('data-plate-hover', 'true');
        el.style.setProperty('--plate-rx', `${(-ny * maxTiltDeg).toFixed(2)}deg`);
        el.style.setProperty('--plate-ry', `${(nx * maxTiltDeg).toFixed(2)}deg`);
        el.style.setProperty('--plate-tx', `${(-nx * maxShiftPx).toFixed(2)}px`);
        el.style.setProperty('--plate-ty', `${(-ny * maxShiftPx).toFixed(2)}px`);
        el.style.setProperty('--plate-scale', '1.045');
        el.style.setProperty('--plate-gx', `${(px * 100).toFixed(1)}%`);
        el.style.setProperty('--plate-gy', `${(py * 100).toFixed(1)}%`);
      });
    },
    [canTrack, maxShiftPx, maxTiltDeg]
  );

  const onPointerLeave = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    resetPlate(ref.current);
  }, [resetPlate]);

  const plateStyle: CSSProperties | undefined = canTrack
    ? ({
        perspective: '900px',
      } as CSSProperties)
    : undefined;

  return {
    ref,
    canTrack,
    plateStyle,
    handlers: {
      onPointerMove,
      onPointerLeave,
      onPointerCancel: onPointerLeave,
    },
  };
}
