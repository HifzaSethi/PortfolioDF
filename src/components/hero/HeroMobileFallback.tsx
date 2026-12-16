import { useEffect, useRef, useState } from 'react';
import { IDENTITY_PALETTE } from '../../config/brand';
import { SITE_CONFIG } from '../../config/site';
import type { DfTheme } from '../../hooks/useTheme';
import { useLanguage } from '../../i18n/useLanguage';

interface HeroMobileFallbackProps {
  theme: DfTheme;
  playIntro: boolean;
  reducedMotion: boolean;
  onPhaseSettle?: () => void;
  onIntroComplete?: () => void;
}

interface NavigatorWithMemory extends Navigator {
  deviceMemory?: number;
}

const MOBILE_PARTICLE_COUNT = 80;

/**
 * Mobile / constrained-device hero fallback (zero WebGL):
 * Renders the black/tinted strand poster with the official DF. mark.
 * When deviceMemory >= 4 and motion is enabled on a first visit, runs a lightweight
 * Canvas 2D convergence of 80 slanted fragments (no lines) before settling cleanly.
 */
export function HeroMobileFallback({
  theme,
  playIntro,
  reducedMotion,
  onPhaseSettle,
  onIntroComplete,
}: HeroMobileFallbackProps) {
  const { isRtl } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);

  const canRunCanvasAssembly =
    playIntro &&
    !reducedMotion &&
    typeof navigator !== 'undefined' &&
    ((navigator as NavigatorWithMemory).deviceMemory ?? 0) >= 4;

  const [animating, setAnimating] = useState<boolean>(canRunCanvasAssembly);

  useEffect(() => {
    if (!canRunCanvasAssembly) {
      onPhaseSettle?.();
      onIntroComplete?.();
      return;
    }

    const canvas = canvasRef.current;
    const slot = slotRef.current;
    if (!canvas || !slot) {
      onPhaseSettle?.();
      onIntroComplete?.();
      return;
    }

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) {
      onPhaseSettle?.();
      onIntroComplete?.();
      return;
    }

    let width = 320;
    let height = 220;
    const resize = () => {
      const rect = slot.getBoundingClientRect();
      width = Math.max(240, Math.round(rect.width));
      height = Math.max(160, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const seeds = Array.from({ length: MOBILE_PARTICLE_COUNT }, (_, i) => ({
      sx: ((i * 73) % 100) / 100,
      sy: ((i * 37) % 100) / 100,
      tx: 0.34 + ((i * 29) % 100) / 310,
      ty: 0.32 + ((i * 53) % 100) / 280,
      hue: i % 5 === 0 ? IDENTITY_PALETTE.purpleSoft : i % 4 === 0 ? IDENTITY_PALETTE.blueHi : IDENTITY_PALETTE.white,
    }));

    const startTime = performance.now();
    const totalMs = 2200;
    let rafId = 0;
    let settled = false;

    const frame = (now: number) => {
      const p = Math.min(1, (now - startTime) / totalMs);
      ctx.clearRect(0, 0, width, height);

      const pull = p < 0.25 ? 0 : Math.min(1, (p - 0.25) / 0.55);
      const eased = 1 - Math.pow(1 - pull, 3);
      const alphaOut = p > 0.78 ? Math.max(0, 1 - (p - 0.78) / 0.22) : 1;

      for (const s of seeds) {
        const x = (s.sx + (s.tx - s.sx) * eased) * width;
        const y = (s.sy + (s.ty - s.sy) * eased) * height;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-0.20944);
        ctx.globalAlpha = 0.35 * (0.4 + 0.6 * eased) * alphaOut;
        ctx.fillStyle = theme === 'day' ? IDENTITY_PALETTE.black : s.hue;
        ctx.fillRect(-3, -1, 6, 2);
        ctx.restore();
      }

      if (!settled && p >= 0.78) {
        settled = true;
        onPhaseSettle?.();
      }

      if (p < 1) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, width, height);
        setAnimating(false);
        onIntroComplete?.();
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [canRunCanvasAssembly, onIntroComplete, onPhaseSettle, theme]);

  return (
    <div
      ref={slotRef}
      className="relative flex items-center justify-center py-4 sm:py-8 w-full min-h-[160px]"
    >
      <img
        src={
          theme === 'day'
            ? SITE_CONFIG.assets.logos.iconLight
            : SITE_CONFIG.assets.logos.iconDark
        }
        alt={isRtl ? 'شعار Digital Field.' : 'Digital Field. mark'}
        className={`h-24 sm:h-32 w-auto object-contain select-none transition-opacity duration-[var(--dur-slow)] ease-[var(--ease-out)] ${
          animating ? 'opacity-25' : 'opacity-100'
        }`}
        draggable={false}
      />
      {animating && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      )}
    </div>
  );
}
