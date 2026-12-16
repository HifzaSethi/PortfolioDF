import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { useReducedMotion } from './useReducedMotion';

export interface UseProjectPlateOptions {
  enabled?: boolean;
  maxTiltDeg?: number;
  maxShiftPx?: number;
}

interface PlateValues {
  rx: number;
  ry: number;
  tx: number;
  ty: number;
  scale: number;
  gx: number;
  gy: number;
}

const REST_VALUES: PlateValues = {
  rx: 0,
  ry: 0,
  tx: 0,
  ty: 0,
  scale: 1,
  gx: 50,
  gy: 50,
};

export function useProjectPlate<T extends HTMLElement = HTMLDivElement>({
  enabled = true,
  maxTiltDeg = 2.6,
  maxShiftPx = 10,
}: UseProjectPlateOptions = {}) {
  const ref = useRef<T | null>(null);
  const rafRef = useRef(0);
  const lastMsRef = useRef(0);
  const currentRef = useRef<PlateValues>({ ...REST_VALUES });
  const targetRef = useRef<PlateValues>({ ...REST_VALUES });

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

  const writeVars = useCallback((el: T, v: PlateValues) => {
    el.style.setProperty('--plate-rx', `${v.rx.toFixed(2)}deg`);
    el.style.setProperty('--plate-ry', `${v.ry.toFixed(2)}deg`);
    el.style.setProperty('--plate-tx', `${v.tx.toFixed(2)}px`);
    el.style.setProperty('--plate-ty', `${v.ty.toFixed(2)}px`);
    el.style.setProperty('--plate-scale', v.scale.toFixed(3));
    el.style.setProperty('--plate-gx', `${v.gx.toFixed(1)}%`);
    el.style.setProperty('--plate-gy', `${v.gy.toFixed(1)}%`);
  }, []);

  const stepDamp = useCallback(() => {
    rafRef.current = 0;
    const el = ref.current;
    if (!el) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.004, (now - (lastMsRef.current || now)) / 1000));
    lastMsRef.current = now;

    // Pure studio damping curve (no overshoot / bouncy springs)
    const alpha = 1 - Math.exp(-10.5 * dt);
    const cur = currentRef.current;
    const tgt = targetRef.current;

    cur.rx += (tgt.rx - cur.rx) * alpha;
    cur.ry += (tgt.ry - cur.ry) * alpha;
    cur.tx += (tgt.tx - cur.tx) * alpha;
    cur.ty += (tgt.ty - cur.ty) * alpha;
    cur.scale += (tgt.scale - cur.scale) * alpha;
    cur.gx += (tgt.gx - cur.gx) * alpha;
    cur.gy += (tgt.gy - cur.gy) * alpha;

    writeVars(el, cur);

    const delta =
      Math.abs(tgt.rx - cur.rx) +
      Math.abs(tgt.ry - cur.ry) +
      Math.abs(tgt.tx - cur.tx) +
      Math.abs(tgt.ty - cur.ty) +
      Math.abs(tgt.scale - cur.scale) * 20;

    if (delta > 0.015) {
      rafRef.current = requestAnimationFrame(stepDamp);
    } else {
      Object.assign(cur, tgt);
      writeVars(el, cur);
    }
  }, [writeVars]);

  const kickLoop = useCallback(() => {
    if (!rafRef.current) {
      lastMsRef.current = performance.now();
      rafRef.current = requestAnimationFrame(stepDamp);
    }
  }, [stepDamp]);

  const resetPlate = useCallback(
    (el: T | null, immediate = false) => {
      if (!el) return;
      el.removeAttribute('data-plate-hover');
      targetRef.current = { ...REST_VALUES };
      if (immediate) {
        if (rafRef.current) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = 0;
        }
        currentRef.current = { ...REST_VALUES };
        writeVars(el, REST_VALUES);
      } else {
        kickLoop();
      }
    },
    [kickLoop, writeVars]
  );

  useEffect(() => {
    const el = ref.current;
    if (!canTrack && el) {
      resetPlate(el, true);
    }
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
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

      el.setAttribute('data-plate-hover', 'true');
      targetRef.current = {
        rx: -ny * maxTiltDeg,
        ry: nx * maxTiltDeg,
        tx: -nx * maxShiftPx,
        ty: -ny * maxShiftPx,
        scale: 1.045,
        gx: px * 100,
        gy: py * 100,
      };
      kickLoop();
    },
    [canTrack, kickLoop, maxShiftPx, maxTiltDeg]
  );

  const onPointerLeave = useCallback(() => {
    resetPlate(ref.current, false);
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
