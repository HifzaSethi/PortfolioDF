export type LiquidTheme = 'night' | 'day';

export interface LiquidEngineOptions {
  mode?: 'window' | 'element';
  targetElement?: HTMLElement | null;
  theme?: LiquidTheme;
  maxRipples?: number;
  maxBubbles?: number;
  maxParticles?: number;
  ambientDustCount?: number;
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
  tint: 'ring' | 'accent' | 'spec';
}

interface AmbientDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
  isAccent: boolean;
}

interface TrailPoint {
  x: number;
  y: number;
  born: number;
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

function clampAlpha(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return v < 0 ? 0 : v > 1 ? 1 : v;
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
  let ambientDustCount = options.ambientDustCount ?? (mode === 'window' ? 24 : 0);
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
  const dust: AmbientDust[] = [];
  const trail: TrailPoint[] = [];

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = 0;
  let lastFrameTime = 0;
  let lastActivityTime = 0;
  let lastSpawnX = Number.NaN;
  let lastSpawnY = Number.NaN;
  let pointerX = Number.NaN;
  let pointerY = Number.NaN;
  let smoothX = Number.NaN;
  let smoothY = Number.NaN;
  let pointerSpeed = 0;
  let targetIntensity = 1;
  let currentIntensity = 1;
  let halvedPerformance = false;
  let disabledByPerf = false;
  let destroyed = false;
  const frameSamples: number[] = [];

  const seedAmbientDust = () => {
    dust.length = 0;
    if (ambientDustCount <= 0 || width <= 0 || height <= 0) return;
    for (let i = 0; i < ambientDustCount; i++) {
      dust.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 14,
        vy: -5 - Math.random() * 12,
        r: 0.9 + Math.random() * 1.45,
        alpha: 0.14 + Math.random() * 0.24,
        phase: Math.random() * Math.PI * 2,
        isAccent: i % 4 === 0,
      });
    }
  };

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

    if (ambientDustCount > 0 && dust.length === 0) {
      seedAmbientDust();
    }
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

  const spawnAt = (x: number, y: number, now: number, vxBias = 0, vyBias = 0) => {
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
      const bubbleCount = mode === 'element' ? 1 : Math.random() > 0.4 ? 2 : 1;
      for (let i = 0; i < bubbleCount; i++) {
        if (bubbles.length >= maxBubbles) bubbles.shift();
        const angle = Math.random() * Math.PI * 2;
        const offset = (mode === 'element' ? 4 : 8) + Math.random() * 10;
        bubbles.push({
          x: x + Math.cos(angle) * offset,
          y: y + Math.sin(angle) * offset,
          r: 1.8 + Math.random() * 4.2,
          born: now,
          duration: 860 + Math.random() * 180,
          vy: 12 + Math.random() * 14,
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
        const speed = 10 + Math.random() * 20;
        particles.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 10,
          r: 1 + Math.random() * 1.15,
          vx: Math.cos(angle) * speed + vxBias * 0.25,
          vy: Math.sin(angle) * speed - 6 + vyBias * 0.25,
          born: now,
          duration: 640 + Math.random() * 140,
          tint: i % 2 === 0 ? 'ring' : Math.random() > 0.5 ? 'accent' : 'spec',
        });
      }
    }
  };

  const step = () => {
    rafId = 0;
    if (destroyed || disabledByPerf || document.hidden) return;
    const now = performance.now();

    let dtMs = 16.6;
    if (lastFrameTime > 0) {
      dtMs = now - lastFrameTime;
      if (dtMs > 0 && dtMs < 100) {
        frameSamples.push(dtMs);
        if (frameSamples.length >= 36) {
          const avg =
            frameSamples.reduce((acc, val) => acc + val, 0) / frameSamples.length;
          frameSamples.length = 0;
          if (avg > 34 && !halvedPerformance) {
            halvedPerformance = true;
            maxRipples = Math.max(2, Math.floor(maxRipples / 2));
            maxBubbles = Math.max(2, Math.floor(maxBubbles / 2));
            maxParticles = Math.max(6, Math.floor(maxParticles / 2));
            ambientDustCount = Math.max(8, Math.floor(ambientDustCount / 2));
            if (dust.length > ambientDustCount) dust.length = ambientDustCount;
          }
        }
      }
    }
    lastFrameTime = now;
    const dtSec = Math.min(0.05, Math.max(0.004, dtMs / 1000));

    currentIntensity += (targetIntensity - currentIntensity) * 0.18;
    pointerSpeed *= 0.92;

    if (Number.isFinite(pointerX) && Number.isFinite(pointerY)) {
      if (Number.isNaN(smoothX) || Number.isNaN(smoothY)) {
        smoothX = pointerX;
        smoothY = pointerY;
      } else {
        smoothX += (pointerX - smoothX) * 0.24;
        smoothY += (pointerY - smoothY) * 0.24;
      }
    }

    clearCanvas();

    const isNight = currentTheme === 'night';
    // Day: accessible Violet (#892CE0) + Electric Blue (#0057FF) + Magenta spark (#E23389)
    // Night: vibrant Digital Field Violet (#B34FFF) + Electric Blue (#4084FF) + Magenta spark (#E23389)
    const ringRgb = isNight ? '179, 79, 255' : '137, 44, 224';
    const accentRgb = isNight ? '64, 132, 255' : '0, 87, 255';
    const specularRgb = isNight ? '238, 232, 255' : '255, 255, 255';
    const rimRgb = '226, 51, 137';

    // 0A. Subtle soft cursor aura & velocity fluid sheen (window mode behind all content)
    if (
      mode === 'window' &&
      Number.isFinite(smoothX) &&
      Number.isFinite(smoothY) &&
      now - lastActivityTime < idleStopMs * 1.4
    ) {
      const auraFade = clampAlpha(
        1 - Math.max(0, (now - lastActivityTime - idleStopMs * 0.5) / (idleStopMs * 0.9))
      );
      const auraR = 148 + Math.min(54, pointerSpeed * 0.7);
      const auraAlpha = clampAlpha((isNight ? 0.13 : 0.1) * auraFade * currentIntensity);

      if (auraAlpha > 0.003 && Number.isFinite(auraR) && auraR > 8) {
        const auraGrad = ctx.createRadialGradient(smoothX, smoothY, 2, smoothX, smoothY, auraR);
        auraGrad.addColorStop(0, `rgba(${ringRgb}, ${auraAlpha.toFixed(3)})`);
        auraGrad.addColorStop(0.45, `rgba(${accentRgb}, ${(auraAlpha * 0.58).toFixed(3)})`);
        auraGrad.addColorStop(1, `rgba(${accentRgb}, 0)`);
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(smoothX, smoothY, auraR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 0B. Soft light trail following recent cursor samples
    if (mode === 'window' && trail.length > 1) {
      for (let i = trail.length - 1; i >= 0; i--) {
        if (now - trail[i].born > 420) {
          trail.splice(i, 1);
        }
      }
      if (trail.length > 1) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < trail.length; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          const ageNorm = 1 - Math.max(0, Math.min(1, (now - p1.born) / 420));
          const progress = i / trail.length;
          const alpha = clampAlpha(ageNorm * progress * (isNight ? 0.24 : 0.18) * currentIntensity);
          if (alpha <= 0.004) continue;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.strokeStyle = `rgba(${i % 2 === 0 ? ringRgb : accentRgb}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = Math.max(0.75, progress * 3.4);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 0C. Floating ambient dust particles reacting organically to cursor proximity
    if (dust.length > 0) {
      const hasCursor =
        Number.isFinite(smoothX) &&
        Number.isFinite(smoothY) &&
        now - lastActivityTime < idleStopMs * 2;
      const tSec = now * 0.001;

      for (let i = 0; i < dust.length; i++) {
        const d = dust[i];
        d.x += (d.vx + Math.sin(tSec * 0.8 + d.phase) * 5) * dtSec;
        d.y += d.vy * dtSec;

        if (d.x < -12) d.x = width + 12;
        else if (d.x > width + 12) d.x = -12;
        if (d.y < -12) d.y = height + 12;
        else if (d.y > height + 12) d.y = -12;

        let glowMult = 1;
        if (hasCursor) {
          const dx = d.x - smoothX;
          const dy = d.y - smoothY;
          const dist = Math.hypot(dx, dy);
          if (dist > 1 && dist < 130) {
            const influence = (1 - dist / 130) * 44;
            d.x += (dx / dist) * influence * dtSec * 3;
            d.y += (dy / dist) * influence * dtSec * 3;
            glowMult = 1 + (1 - dist / 130) * 1.1;
          }
        }

        const alpha = clampAlpha(d.alpha * glowMult * (isNight ? 1 : 0.88));
        if (alpha <= 0.01) continue;

        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * (glowMult > 1.25 ? 1.2 : 1), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${d.isAccent ? accentRgb : ringRgb}, ${alpha.toFixed(3)})`;
        ctx.fill();
      }
    }

    // 1. Liquid Ripples (concentric rings + top-left specular arc)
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
      const alpha = clampAlpha(r.alpha * (1 - t) * currentIntensity);
      if (!Number.isFinite(radius) || alpha <= 0.004) continue;

      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${ringRgb}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.05;
      ctx.stroke();

      const innerRadius = radius * 0.7;
      if (innerRadius > 2.5) {
        ctx.beginPath();
        ctx.arc(r.x, r.y, innerRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${accentRgb}, ${clampAlpha(alpha * 0.56).toFixed(3)})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, Math.PI * 1.04, Math.PI * 1.5);
      ctx.strokeStyle = `rgba(${specularRgb}, ${clampAlpha(alpha * (isNight ? 0.85 : 0.7)).toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }

    // 2. Translucent liquid droplets / bubbles (for element hover or gentle wakes)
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
      const alpha = clampAlpha(fadeIn * fadeOut * currentIntensity);
      if (alpha <= 0.005) continue;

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
      const stop0 = clampAlpha(alpha * (isNight ? 0.24 : 0.18)).toFixed(3);
      const stop1 = clampAlpha(alpha * (isNight ? 0.14 : 0.10)).toFixed(3);
      grad.addColorStop(0, `rgba(${specularRgb}, ${stop0})`);
      grad.addColorStop(0.75, `rgba(${ringRgb}, ${stop1})`);
      grad.addColorStop(1, `rgba(${ringRgb}, 0)`);

      ctx.beginPath();
      ctx.arc(bx, by, b.r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = `rgba(${rimRgb}, ${clampAlpha(alpha * (isNight ? 0.26 : 0.16)).toFixed(3)})`;
      ctx.lineWidth = 0.7;
      ctx.stroke();

      const dotR = Math.max(0.65, b.r * 0.22);
      ctx.beginPath();
      ctx.arc(bx - b.r * 0.34, by - b.r * 0.34, dotR, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${specularRgb}, ${clampAlpha(alpha * (isNight ? 0.62 : 0.5)).toFixed(3)})`;
      ctx.fill();
    }

    // 3. Reactive glowing micro-particles spawned by pointer velocity
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      const age = Math.max(0, now - p.born);
      if (age >= p.duration) {
        particles.splice(i, 1);
        continue;
      }
      const t = Math.max(0, Math.min(1, age / p.duration));
      const alpha = clampAlpha((1 - t) * (isNight ? 0.56 : 0.44) * currentIntensity);
      if (alpha <= 0.005) continue;

      const sec = age / 1000;
      const px = p.x + p.vx * sec;
      const py = p.y + p.vy * sec;
      const col = p.tint === 'spec' ? specularRgb : p.tint === 'accent' ? accentRgb : ringRgb;

      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${col}, ${alpha.toFixed(3)})`;
      ctx.fill();
    }

    const hasEntities =
      ripples.length > 0 ||
      bubbles.length > 0 ||
      particles.length > 0 ||
      trail.length > 0 ||
      dust.length > 0;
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

    if (Number.isFinite(pointerX) && Number.isFinite(pointerY)) {
      pointerSpeed = Math.min(80, Math.hypot(x - pointerX, y - pointerY));
    }
    const vxBias = Number.isFinite(pointerX) ? (x - pointerX) * 1.4 : 0;
    const vyBias = Number.isFinite(pointerY) ? (y - pointerY) * 1.4 : 0;
    pointerX = x;
    pointerY = y;

    if (mode === 'window') {
      trail.push({ x, y, born: now });
      if (trail.length > 14) trail.shift();

      const under = document.elementFromPoint(e.clientX, e.clientY);
      const overInteractive = Boolean(under && under.closest(INTERACTIVE_DAMP_SELECTOR));
      targetIntensity = overInteractive ? 0.65 : 1;
    } else {
      targetIntensity = 1;
    }

    if (Number.isNaN(lastSpawnX) || Number.isNaN(lastSpawnY)) {
      lastSpawnX = x;
      lastSpawnY = y;
      spawnAt(x, y, now, vxBias, vyBias);
      ensureLoop();
      return;
    }

    const dist = Math.hypot(x - lastSpawnX, y - lastSpawnY);
    if (dist >= spawnDistancePx) {
      lastSpawnX = x;
      lastSpawnY = y;
      spawnAt(x, y, now, vxBias, vyBias);
    }

    ensureLoop();
  };

  const onPointerLeaveElement = () => {
    lastSpawnX = Number.NaN;
    lastSpawnY = Number.NaN;
    pointerX = Number.NaN;
    pointerY = Number.NaN;
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      stopLoop();
      clearCanvas();
    } else if (
      ripples.length > 0 ||
      bubbles.length > 0 ||
      particles.length > 0 ||
      dust.length > 0
    ) {
      lastFrameTime = 0;
      ensureLoop();
    }
  };

  resize();
  if (dust.length > 0 && !document.hidden) {
    ensureLoop();
  }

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
