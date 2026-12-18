import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MOTION_CONFIG } from '../../config/motion';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { useLanguage } from '../../i18n/useLanguage';
import { useIntro } from '../intro/IntroContext';
import { createLiquidEngine, type LiquidEngineController } from './liquidEngine';

const FINE_HOVER_QUERY = '(hover: hover) and (pointer: fine)';

type CursorState = 'default' | 'interactive' | 'drag' | 'hidden';

export function LiquidCursor() {
  const { pathname } = useLocation();
  const { isActive: introActive } = useIntro();
  const reducedMotion = useReducedMotion();
  const { theme } = useTheme();
  const { isRtl } = useLanguage();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<LiquidEngineController | null>(null);

  const [fineHover, setFineHover] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(FINE_HOVER_QUERY).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia(FINE_HOVER_QUERY);
    const update = () => setFineHover(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const enabled = fineHover && !reducedMotion && !introActive && !pathname.startsWith('/admin');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!enabled || !canvas) return;

    const controller = createLiquidEngine(canvas, {
      mode: 'window',
      theme,
      maxRipples: 4,
      maxBubbles: 4,
      maxParticles: 10,
      ambientDustCount: 10,
      spawnDistancePx: 32,
      rippleStartRadius: 6,
      rippleEndRadius: 40,
      rippleDurationMs: 700,
      rippleAlpha: 0.085,
      dprCap: 1.25,
      idleStopMs: 1100,
    });
    engineRef.current = controller;

    return () => {
      controller.destroy();
      engineRef.current = null;
    };
  }, [enabled]);

  useEffect(() => {
    engineRef.current?.setTheme(theme);
  }, [theme]);

  // Precision cursor dot + lagging outer ring with contextual Drag/Interactive feedback
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const dotEl = dotRef.current;
    const ringEl = ringRef.current;
    if (!dotEl || !ringEl) return;

    let rafId = 0;
    let visible = false;
    let lastMs = performance.now();
    let targetX = -100;
    let targetY = -100;
    let dotX = -100;
    let dotY = -100;
    let ringX = -100;
    let ringY = -100;
    let state: CursorState = 'default';

    const setCursorState = (next: CursorState) => {
      if (state === next) return;
      state = next;
      if (next === 'hidden' || !visible) {
        dotEl.style.opacity = '0';
        ringEl.style.opacity = '0';
      } else {
        dotEl.style.opacity = next === 'drag' ? '0' : '1';
        ringEl.style.opacity = '1';
      }
      ringEl.setAttribute('data-cursor-state', next);
    };

    const resolveTargetState = (target: EventTarget | null): CursorState => {
      if (!(target instanceof Element)) return 'default';
      if (target.closest('input, textarea, select, [contenteditable="true"]')) {
        return 'hidden';
      }
      if (target.closest('[data-cursor="drag"]')) {
        return 'drag';
      }
      if (
        target.closest(
          'a, button, [role="button"], [role="option"], [role="tab"], .df-interactive'
        )
      ) {
        return 'interactive';
      }
      return 'default';
    };

    const tick = () => {
      rafId = 0;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.004, (now - lastMs) / 1000));
      lastMs = now;

      const dotAlpha = 1 - Math.exp(-MOTION_CONFIG.cursor.dotDampRate * dt);
      const ringAlpha = 1 - Math.exp(-MOTION_CONFIG.cursor.ringDampRate * dt);

      dotX += (targetX - dotX) * dotAlpha;
      dotY += (targetY - dotY) * dotAlpha;
      ringX += (targetX - ringX) * ringAlpha;
      ringY += (targetY - ringY) * ringAlpha;

      dotEl.style.transform = `translate3d(${dotX.toFixed(1)}px, ${dotY.toFixed(1)}px, 0)`;
      ringEl.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0)`;

      const dist =
        Math.abs(targetX - ringX) +
        Math.abs(targetY - ringY) +
        Math.abs(targetX - dotX) +
        Math.abs(targetY - dotY);

      if (dist > 0.25 && visible) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const kick = () => {
      if (!rafId) {
        lastMs = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible) {
        visible = true;
        dotX = targetX;
        dotY = targetY;
        ringX = targetX;
        ringY = targetY;
      }
      setCursorState(resolveTargetState(e.target));
      kick();
    };

    const onPointerLeaveWindow = () => {
      visible = false;
      setCursorState('hidden');
    };

    const onPointerDown = () => {
      dotEl.style.scale = '0.78';
      ringEl.style.scale = '0.9';
    };

    const onPointerUp = () => {
      dotEl.style.scale = '1';
      ringEl.style.scale = '1';
    };

    dotEl.style.opacity = '0';
    ringEl.style.opacity = '0';

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeaveWindow);
    window.addEventListener('blur', onPointerLeaveWindow);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeaveWindow);
      window.removeEventListener('blur', onPointerLeaveWindow);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[4] h-full w-full"
      />
      <div ref={ringRef} aria-hidden="true" className="df-cursor-ring" data-cursor-state="default">
        <span className="df-cursor-label">{isRtl ? 'اسحب' : 'Drag'}</span>
      </div>
      <div ref={dotRef} aria-hidden="true" className="df-cursor-dot" />
    </>
  );
}
