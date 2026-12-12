import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { useIntro } from '../intro/IntroContext';
import { createLiquidEngine, type LiquidEngineController } from './liquidEngine';

const FINE_HOVER_QUERY = '(hover: hover) and (pointer: fine)';

export function LiquidCursor() {
  const { pathname } = useLocation();
  const { isActive: introActive } = useIntro();
  const reducedMotion = useReducedMotion();
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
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
      maxRipples: 5,
      maxBubbles: 6,
      maxParticles: 20,
      ambientDustCount: 28,
      spawnDistancePx: 26,
      rippleStartRadius: 6,
      rippleEndRadius: 48,
      rippleDurationMs: 760,
      rippleAlpha: 0.15,
      dprCap: 1.5,
      idleStopMs: 1400,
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

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[4] h-full w-full"
    />
  );
}
