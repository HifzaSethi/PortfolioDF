export type LiquidTheme = 'night' | 'day';

export interface LiquidEngineOptions {
  mode?: 'window' | 'element';
  targetElement?: HTMLElement | null;
  theme?: LiquidTheme;
  maxRipples?: number;
  maxBubbles?: number;
  maxParticles?: number;
  spawnDistancePx?: number;
  rippleStartRadius?: number;
  rippleEndRadius?: number;
  rippleDurationMs?: number;
  rippleAlpha?: number;
  dprCap?: number;
  idleStopMs?: number;
}

interface Ripple {
  x: number;
  y: number;
  born: number;
  duration: number;
  alpha: number;
}

interface Bubble {
  x: number;
  y: number;
  r: number;
  born: number;
  duration: number;
  vy: number;
  driftX: number;
  phase: number;
}

interface MicroParticle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  born: number;
  duration: number;
}

export interface LiquidEngineController {
  setTheme: (theme: LiquidTheme) => void;
  resize: () => void;
  destroy: () => void;
}

const INTERACTIVE_DAMP_SELECTOR =
  'a, button, input, textarea, select, [role="button"], [data-no-liquid]';

function easeOutCubic(t: number): number {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

export function createLiquidEngine(
  canvas: HTMLCanvasElement,
  options: LiquidEngineOptions = {}
): LiquidEngineController {
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) {
    return {
      setTheme: () => {},
      resize: () => {},
      destroy: () => {},
    };
  }

  const mode = options.mode ?? 'window';
  const targetElement = options.targetElement ?? null;
  let currentTheme: LiquidTheme = options.theme ?? 'night';
  let maxRipples = options.maxRipples ?? 6;
  let maxBubbles = options.maxBubbles ?? 14;
  let maxParticles = options.maxParticles ?? 24;
  const spawnDistancePx = options.spawnDistancePx ?? 28;
  const rippleStartRadius = options.rippleStartRadius ?? 8;
  const rippleEndRadius = options.rippleEndRadius ?? 70;
  const rippleDurationMs = options.rippleDurationMs ?? 900;
  const rippleBaseAlpha = options.rippleAlpha ?? 0.18;
  const dprCap = options.dprCap ?? 1.5;
  const idleStopMs = options.idleStopMs ?? 1200;

  const ripples: Ripple[] = [];
  const bubbles: Bubble[] = [];
  const particles: MicroParticle[] = [];

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = 0;
  let lastFrameTime = 0;
  let lastActivityTime = 0;
  let lastSpawnX = Number.NaN;
  let lastSpawnY = Number.NaN;
  let targetIntensity = 1;
  let currentIntensity = 1;
  let halvedPerformance = false;
  let disabledByPerf = false;
  let destroyed = false;
  const frameSamples: number[] = [];

  const resize = () => {
    if (destroyed) return;
    dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    if (mode === 'element' && targetElement) {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
    } else {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
    }
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const clearCanvas = () => {
    ctx.clearRect(0, 0, width, height);
  };

  const stopLoop = () => {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastFrameTime = 0;
  };

  const spawnAt = (x: number, y: number, now: number) => {
    if (maxRipples > 0) {
      if (ripples.length >= maxRipples) ripples.shift();
      ripples.push({
        x,
        y,
        born: now,
        duration: rippleDurationMs,
        alpha: rippleBaseAlpha,
      });
    }

    if (maxBubbles > 0) {
      const bubbleCount = mode === 'element' ? 1 : Math.random() > 0.35 ? 2 : 1;
      for (let i = 0; i < bubbleCount; i++) {
        if (bubbles.length >= maxBubbles) bubbles.shift();
        const angle = Math.random() * Math.PI * 2;
        const offset = (mode === 'element' ? 4 : 8) + Math.random() * 10;
        bubbles.push({
          x: x + Math.cos(angle) * offset,
          y: y + Math.sin(angle) * offset,
          r: 2 + Math.random() * 5,
          born: now,
          duration: 900 + Math.random() * 160,
          vy: 14 + Math.random() * 16,
          driftX: (Math.random() - 0.5) * 8,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    if (maxParticles > 0) {
      const particleCount = mode === 'element' ? 1 : 2;
      for (let i = 0; i < particleCount; i++) {
        if (particles.length >= maxParticles) particles.shift();
        const angle = Math.random() * Math.PI * 2;
        const speed = 10 + Math.random() * 18;
        particles.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 10,
          r: 1 + Math.random() * 1,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 8,
          born: now,
          duration: 600,
        });
      }
    }
  };

  const step = () => {
    rafId = 0;
    if (destroyed || disabledByPerf || document.hidden) return;
    const now = performance.now();

    if (lastFrameTime > 0) {
      const dt = now - lastFrameTime;
      if (dt > 0 && dt < 100) {
        frameSamples.push(dt);
        if (frameSamples.length >= 30) {
          const avg =
            frameSamples.reduce((acc, val) => acc + val, 0) / frameSamples.length;
          frameSamples.length = 0;
          if (avg > 12) {
            if (!halvedPerformance) {
              halvedPerformance = true;
              maxRipples = Math.max(1, Math.floor(maxRipples / 2));
              maxBubbles = Math.max(2, Math.floor(maxBubbles / 2));
              maxParticles = Math.max(2, Math.floor(maxParticles / 2));
            } else {
              disabledByPerf = true;
              ripples.length = 0;
              bubbles.length = 0;
              particles.length = 0;
              clearCanvas();
              return;
            }
          }
        }
      }
    }
    lastFrameTime = now;

    // Smooth intensity ramp when crossing interactive controls
    currentIntensity += (targetIntensity - currentIntensity) * 0.22;

    clearCanvas();

    const isNight = currentTheme === 'night';
    const ringRgb = isNight ? '179, 79, 255' : '0, 87, 255';
    const specularRgb = isNight ? '244, 241, 234' : '255, 255, 255';
    const bubbleCoreRgb = isNight ? '226, 51, 137' : '179, 79, 255';
    const rimRgb = isNight ? '244, 241, 234' : '1, 1, 2';

    // 1. Ripples (two concentric rings + faint top-left specular arc)
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      const age = Math.max(0, now - r.born);
      if (age >= r.duration) {
        ripples.splice(i, 1);
        continue;
      }
      const t = Math.max(0, Math.min(1, age / r.duration));
      const eased = easeOutCubic(t);
      const radius = rippleStartRadius + (rippleEndRadius - rippleStartRadius) * eased;
      const alpha = r.alpha * (1 - t) * currentIntensity;
      if (!Number.isFinite(alpha) || !Number.isFinite(radius) || alpha <= 0.004) continue;

      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${ringRgb}, ${Math.min(1, alpha).toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      const innerRadius = radius * 0.72;
      if (innerRadius > 2.5) {
        ctx.beginPath();
        ctx.arc(r.x, r.y, innerRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${bubbleCoreRgb}, ${Math.min(1, alpha * 0.58).toFixed(3)})`;
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }

      // Specular arc top-left
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, Math.PI * 1.04, Math.PI * 1.5);
      ctx.strokeStyle = `rgba(${specularRgb}, ${Math.min(1, alpha * (isNight ? 0.9 : 0.75)).toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }

    // 2. Bubbles (2-7px translucent circles with soft radial fill, low-alpha rim & highlight dot)
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      const age = Math.max(0, now - b.born);
      if (age >= b.duration) {
        bubbles.splice(i, 1);
        continue;
      }
      const progress = Math.max(0, Math.min(1, age / b.duration));
      const fadeIn = Math.min(1, age / 120);
      const fadeOut = 1 - Math.pow(progress, 1.35);
      const rawAlpha = Math.max(0, fadeIn * fadeOut) * currentIntensity;
      if (!Number.isFinite(rawAlpha) || rawAlpha <= 0.005) continue;
      const alpha = Math.min(1, rawAlpha);

      const sec = age / 1000;
      const bx = b.x + Math.sin(sec * 3.2 + b.phase) * b.driftX * sec;
      const by = b.y - b.vy * sec;
      if (!Number.isFinite(bx) || !Number.isFinite(by) || !Number.isFinite(b.r) || b.r <= 0.2) continue;

      const grad = ctx.createRadialGradient(
        bx - b.r * 0.28,
        by - b.r * 0.28,
        b.r * 0.1,
        bx,
        by,
        b.r
      );
      const stop0 = Math.max(0, Math.min(1, alpha * (isNight ? 0.24 : 0.20))).toFixed(3);
      const stop1 = Math.max(0, Math.min(1, alpha * (isNight ? 0.14 : 0.12))).toFixed(3);
      grad.addColorStop(0, `rgba(${specularRgb}, ${stop0})`);
      grad.addColorStop(0.75, `rgba(${bubbleCoreRgb}, ${stop1})`);
      grad.addColorStop(1, `rgba(${bubbleCoreRgb}, 0)`);

      ctx.beginPath();
      ctx.arc(bx, by, b.r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = `rgba(${rimRgb}, ${Math.min(1, alpha * (isNight ? 0.28 : 0.18)).toFixed(3)})`;
      ctx.lineWidth = 0.75;
      ctx.stroke();

      // Tiny highlight dot
      const dotR = Math.max(0.65, b.r * 0.22);
      ctx.beginPath();
      ctx.arc(bx - b.r * 0.34, by - b.r * 0.34, dotR, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${specularRgb}, ${Math.min(1, alpha * (isNight ? 0.65 : 0.55)).toFixed(3)})`;
      ctx.fill();
    }

    // 3. Micro particles (1-2px dissolving over ~600ms)
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      const age = Math.max(0, now - p.born);
      if (age >= p.duration) {
        particles.splice(i, 1);
        continue;
      }
      const t = Math.max(0, Math.min(1, age / p.duration));
      const alpha = (1 - t) * (isNight ? 0.36 : 0.28) * currentIntensity;
      if (!Number.isFinite(alpha) || alpha <= 0.005) continue;

      const sec = age / 1000;
      const px = p.x + p.vx * sec;
      const py = p.y + p.vy * sec;

      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${ringRgb}, ${alpha.toFixed(3)})`;
      ctx.fill();
    }

    const hasEntities = ripples.length > 0 || bubbles.length > 0 || particles.length > 0;
    const withinIdleWindow = now - lastActivityTime < idleStopMs;

    if (hasEntities || withinIdleWindow) {
      rafId = window.requestAnimationFrame(step);
    } else {
      clearCanvas();
      stopLoop();
    }
  };

  const ensureLoop = () => {
    if (destroyed || disabledByPerf || document.hidden || rafId) return;
    rafId = window.requestAnimationFrame(step);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (destroyed || disabledByPerf || document.hidden) return;
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;

    let x = e.clientX;
    let y = e.clientY;

    if (mode === 'element') {
      const rect = canvas.getBoundingClientRect();
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
    }

    const now = performance.now();
    lastActivityTime = now;

    if (mode === 'window') {
      const under = document.elementFromPoint(e.clientX, e.clientY);
      const overInteractive = Boolean(under && under.closest(INTERACTIVE_DAMP_SELECTOR));
      targetIntensity = overInteractive ? 0.3 : 1;
      if (overInteractive) {
        lastSpawnX = x;
        lastSpawnY = y;
        ensureLoop();
        return;
      }
    } else {
      targetIntensity = 1;
    }

    if (Number.isNaN(lastSpawnX) || Number.isNaN(lastSpawnY)) {
      lastSpawnX = x;
      lastSpawnY = y;
      spawnAt(x, y, now);
      ensureLoop();
      return;
    }

    const dist = Math.hypot(x - lastSpawnX, y - lastSpawnY);
    if (dist >= spawnDistancePx) {
      lastSpawnX = x;
      lastSpawnY = y;
      spawnAt(x, y, now);
    }

    ensureLoop();
  };

  const onPointerLeaveElement = () => {
    lastSpawnX = Number.NaN;
    lastSpawnY = Number.NaN;
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      stopLoop();
      clearCanvas();
    } else if (ripples.length > 0 || bubbles.length > 0 || particles.length > 0) {
      lastFrameTime = 0;
      ensureLoop();
    }
  };

  resize();

  const listenTarget: Window | HTMLElement =
    mode === 'element' && targetElement ? targetElement : window;

  listenTarget.addEventListener('pointermove', onPointerMove as EventListener, { passive: true });
  if (mode === 'element' && targetElement) {
    targetElement.addEventListener('pointerleave', onPointerLeaveElement, { passive: true });
  }
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);

  let ro: ResizeObserver | null = null;
  if (mode === 'element' && typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(resize);
    ro.observe(canvas);
  }

  return {
    setTheme: (nextTheme: LiquidTheme) => {
      currentTheme = nextTheme;
    },
    resize,
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      stopLoop();
      clearCanvas();
      listenTarget.removeEventListener('pointermove', onPointerMove as EventListener);
      if (mode === 'element' && targetElement) {
        targetElement.removeEventListener('pointerleave', onPointerLeaveElement);
      }
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      ro?.disconnect();
    },
  };
}
