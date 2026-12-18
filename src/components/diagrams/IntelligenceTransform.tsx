import { useEffect, useRef, type MutableRefObject } from 'react';
import { getCssToken } from '../../config/brand';
import { useTheme } from '../../hooks/useTheme';
import { useLocalizedData } from '../../i18n/data.ar';
import { useLanguage, useT } from '../../i18n/useLanguage';

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const parsed = Number.parseInt(clean, 16);
  if (Number.isNaN(parsed)) return `rgba(226, 51, 137, ${alpha})`;
  return `rgba(${(parsed >> 16) & 255}, ${(parsed >> 8) & 255}, ${parsed & 255}, ${alpha})`;
}

export type TransformMode = 'scrub' | 'autoplay' | 'reduced';

interface IntelligenceTransformProps {
  mode: TransformMode;
  activeIndex: number;
  progressRef: MutableRefObject<number>;
  replayNonce: number;
  onAutoplayAdvance?: (progress: number) => void;
  onSelectStage: (index: number) => void;
  onReplay: () => void;
}

interface Particle {
  x1: number;
  y1: number;
  seed: number;
  clusterIdx: number;
  cAngle: number;
  cRad: number;
  orbitAngle: number;
  orbitRad: number;
  streamT: number;
  streamSpread: number;
  size: number;
  colorIdx: number;
}

const CHIP_POSITIONS = [
  { x: 0.16, y: 0.25, phase: 0.3 },
  { x: 0.76, y: 0.24, phase: 1.7 },
  { x: 0.24, y: 0.76, phase: 2.9 },
  { x: 0.69, y: 0.73, phase: 4.1 },
];

const CAUSE_POSITIONS = [
  { x: 0.25, y: 0.31 },
  { x: 0.67, y: 0.31 },
  { x: 0.27, y: 0.73 },
];

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function buildParticles(count: number): Particle[] {
  const list: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const phi = (i * 2.399963) % (Math.PI * 2);
    const u1 = ((i * 37 + 11) % 97) / 97;
    const u2 = ((i * 53 + 23) % 89) / 89;
    const u3 = ((i * 71 + 19) % 83) / 83;
    list.push({
      x1: 0.08 + u1 * 0.84,
      y1: 0.14 + u2 * 0.72,
      seed: i * 1.17,
      clusterIdx: i % 6,
      cAngle: phi + u1 * 0.6,
      cRad: 0.018 + u3 * 0.055,
      orbitAngle: phi,
      orbitRad: 0.012 + Math.pow(u2, 0.75) * 0.09,
      streamT: (i / count + u3 * 0.12) % 1,
      streamSpread: (u1 - 0.5) * 2,
      size: 2.2 + (i % 4) * 1.05,
      colorIdx: i % 3,
    });
  }
  return list;
}

export function IntelligenceTransform({
  mode,
  activeIndex,
  progressRef,
  replayNonce,
  onAutoplayAdvance,
  onSelectStage,
  onReplay,
}: IntelligenceTransformProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useTheme();
  const { lang } = useLanguage();
  const { intelligenceStages } = useLocalizedData();
  const t = useT();

  const themeRef = useRef(theme);
  themeRef.current = theme;

  const langRef = useRef(lang);
  langRef.current = lang;

  const tRef = useRef(t);
  tRef.current = t;

  const modeRef = useRef(mode);
  modeRef.current = mode;

  const autoplayDoneRef = useRef(false);
  const onAutoplayRef = useRef(onAutoplayAdvance);
  onAutoplayRef.current = onAutoplayAdvance;

  useEffect(() => {
    autoplayDoneRef.current = false;
  }, [replayNonce, mode]);

  useEffect(() => {
    if (mode === 'reduced') return;
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobileViewport = window.innerWidth < 768;
    const isLowPower =
      isMobileViewport || (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4);
    const particleCount = isMobileViewport ? 70 : 140;
    const particles = buildParticles(particleCount);
    const minFrameMs = isLowPower ? 1000 / 30 : 0;

    let inView = true;
    let width = Math.max(280, host.clientWidth);
    let height = Math.max(210, host.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let cachedBeamGrad: CanvasGradient | null = null;
    let cachedBeamDark: boolean | null = null;

    let roRafId = 0;
    const resizeCanvas = () => {
      if (!host || !canvas) return;
      const nextW = Math.max(280, host.clientWidth);
      const nextH = Math.max(210, host.clientHeight);
      const nextDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const targetPixelW = Math.round(nextW * nextDpr);
      const targetPixelH = Math.round(nextH * nextDpr);
      if (
        nextW === width &&
        nextH === height &&
        nextDpr === dpr &&
        canvas.width === targetPixelW &&
        canvas.height === targetPixelH
      ) {
        return;
      }
      width = nextW;
      height = nextH;
      dpr = nextDpr;
      canvas.width = targetPixelW;
      canvas.height = targetPixelH;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      cachedBeamGrad = null;
    };
    resizeCanvas();

    const ro = new ResizeObserver(() => {
      if (roRafId) window.cancelAnimationFrame(roRafId);
      roRafId = window.requestAnimationFrame(() => {
        roRafId = 0;
        if (!disposed) resizeCanvas();
      });
    });
    ro.observe(host);

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry?.isIntersecting ?? true;
      },
      { threshold: 0.08 }
    );
    io.observe(host);

    const isInsideDarkContainer = () => Boolean(host.closest('.df-mesh'));

    const black = getCssToken('--black', '#07070A');
    const white = getCssToken('--white', '#F4F4F6');
    const gray = getCssToken('--gray', '#9A9891');
    const pink = getCssToken('--pink', '#E23389');
    const pinkHi = getCssToken('--pink-hi', '#EC56A0');
    const pinkDay = getCssToken('--pink-aa-day', '#C41C6F');
    const fontSans = getCssToken(
      '--font-sans',
      'ui-sans-serif, system-ui, -apple-system, sans-serif'
    );
    const fontArabic = getCssToken(
      '--font-arabic',
      'IBM Plex Sans Arabic, ui-sans-serif, system-ui, sans-serif'
    );
    const activeFont = langRef.current === 'ar' ? fontArabic : fontSans;

    let rafId = 0;
    let lastTime = performance.now();
    let lastDrawTime = 0;
    let timeSec = 0;
    let disposed = false;

    const darkPalette = [pinkHi, pink, white];
    const lightPalette = [pink, pinkDay, black];
    const slantedSkew = -0.21256; // tan(-12deg)

    const drawSlantRectDirect = (x: number, y: number, w: number, h: number) => {
      ctx.setTransform(dpr, 0, dpr * slantedSkew, dpr, x * dpr, y * dpr);
      ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
    };

    const drawChip = (
      cx: number,
      cy: number,
      label: string,
      sub: string | undefined,
      alpha: number,
      darkBg: boolean,
      accentStroke?: string
    ) => {
      if (alpha <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = clamp01(alpha);
      const isNarrow = width < 420;
      ctx.font = `600 ${isNarrow ? 10 : 11}px ${activeFont}`;
      const tw = ctx.measureText(label).width;
      const pw = Math.max(isNarrow ? 50 : 58, tw + (isNarrow ? 16 : 22));
      const ph = sub ? (isNarrow ? 30 : 34) : isNarrow ? 22 : 24;
      const clampedX = Math.max(pw * 0.5 + 8, Math.min(width - pw * 0.5 - 8, cx));
      const clampedY = Math.max(ph * 0.5 + 8, Math.min(height - ph * 0.5 - 8, cy));

      ctx.translate(clampedX, clampedY);
      ctx.fillStyle = darkBg ? hexToRgba(black, 0.88) : hexToRgba(white, 0.94);
      ctx.strokeStyle =
        accentStroke ?? (darkBg ? hexToRgba(gray, 0.36) : hexToRgba(black, 0.24));
      ctx.lineWidth = 1;
      ctx.fillRect(-pw * 0.5, -ph * 0.5, pw, ph);
      ctx.strokeRect(-pw * 0.5, -ph * 0.5, pw, ph);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = darkBg ? white : black;
      ctx.fillText(label, 0, sub ? -5 : 0);
      if (sub) {
        ctx.font = `500 8.5px ${activeFont}`;
        ctx.fillStyle = darkBg ? hexToRgba(white, 0.72) : hexToRgba(black, 0.62);
        ctx.fillText(sub, 0, 8);
      }
      ctx.restore();
    };

    const clusterCenters = [
      { x: 0.18, y: 0.28 },
      { x: 0.44, y: 0.22 },
      { x: 0.73, y: 0.27 },
      { x: 0.23, y: 0.72 },
      { x: 0.52, y: 0.77 },
      { x: 0.80, y: 0.69 },
    ];

    const screenPtsX = new Float32Array(particleCount);
    const screenPtsY = new Float32Array(particleCount);

    const renderFrame = (now: number) => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(renderFrame);

      if (!inView || document.hidden) {
        lastTime = now;
        return;
      }

      if (minFrameMs > 0 && now - lastDrawTime < minFrameMs) {
        return;
      }
      lastDrawTime = now;

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      timeSec += dt;

      if (modeRef.current === 'autoplay' && !autoplayDoneRef.current) {
        const nextP = clamp01(progressRef.current + dt / 9);
        progressRef.current = nextP;
        onAutoplayRef.current?.(nextP);
        if (nextP >= 1) {
          autoplayDoneRef.current = true;
        }
      }

      const p = clamp01(progressRef.current);
      const darkBg = isInsideDarkContainer() || themeRef.current === 'night';
      const paletteColors = darkBg ? darkPalette : lightPalette;

      // Stage weights with smooth overlapping transitions
      const wContext = smoothstep(0.18, 0.34, p);
      const wIntel = smoothstep(0.45, 0.62, p);
      const wAction = smoothstep(0.70, 0.86, p);

      const isNarrow = width < 420;
      const dotCx = width * (isNarrow ? 0.34 : 0.43);
      const dotCy = height * 0.50;
      const chartStartX = width * (isNarrow ? 0.52 : 0.63);
      const chartEndX = width * (isNarrow ? 0.93 : 0.90);
      const chartBaseY = height * 0.72;
      const chartTopY = height * 0.26;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Subtle architectural grid lines
      ctx.strokeStyle = darkBg ? hexToRgba(white, 0.06) : hexToRgba(black, 0.06);
      ctx.lineWidth = 1;
      for (let gx = width * 0.2; gx < width; gx += width * 0.2) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, height * 0.5);
      ctx.lineTo(width, height * 0.5);
      ctx.stroke();

      // Compute all particle coordinates across stages
      for (let i = 0; i < particleCount; i++) {
        const pt = particles[i];

        // 1. DATA: scattered jittering slanted squares
        const jitterX = Math.sin(timeSec * 2.1 + pt.seed) * 4.5 * (1 - wContext);
        const jitterY = Math.cos(timeSec * 1.9 + pt.seed * 1.3) * 4.5 * (1 - wContext);
        const xData = pt.x1 * width + jitterX;
        const yData = pt.y1 * height + jitterY;

        // 2. CONTEXT: 6 clusters with gentle orbital motion
        const cc = clusterCenters[pt.clusterIdx];
        const cTheta = pt.cAngle + timeSec * 0.35;
        const xCtx = cc.x * width + Math.cos(cTheta) * pt.cRad * width;
        const yCtx = cc.y * height + Math.sin(cTheta) * pt.cRad * height * 1.3;

        // 3. INTELLIGENCE: fused lattice resolving on the central DF dot
        const iTheta = pt.orbitAngle + timeSec * 0.45;
        const radScale = (1 - smoothstep(0.56, 0.72, p) * 0.62) * pt.orbitRad;
        const xIntel = dotCx + Math.cos(iTheta) * radScale * width;
        const yIntel = dotCy + Math.sin(iTheta) * radScale * height * 1.35;

        // 4. ACTION: particles streaming along the rising beam toward Commercial growth
        const streamPos = (pt.streamT + timeSec * 0.22) % 1;
        const targetBeamY = lerp(dotCy, lerp(chartBaseY - 12, chartTopY + 12, streamPos), streamPos);
        const xAct = lerp(dotCx + 14, chartEndX - 8, streamPos);
        const yAct = targetBeamY + pt.streamSpread * (4 + streamPos * 10);

        let px = lerp(xData, xCtx, wContext);
        let py = lerp(yData, yCtx, wContext);
        px = lerp(px, xIntel, wIntel);
        py = lerp(py, yIntel, wIntel);
        px = lerp(px, xAct, wAction);
        py = lerp(py, yAct, wAction);

        screenPtsX[i] = px;
        screenPtsY[i] = py;
      }

      // Draw proximity links in Context & Intelligence phases
      const linkWeight = wContext * (1 - wAction * 0.85);
      if (linkWeight > 0.04) {
        const threshold = lerp(74, 128, wIntel);
        const maxDistSq = threshold * threshold;
        ctx.lineWidth = lerp(0.8, 1.15, wIntel);

        for (let i = 0; i < particleCount; i += isMobileViewport ? 1 : 2) {
          const ax = screenPtsX[i];
          const ay = screenPtsY[i];
          for (let j = i + 1; j < Math.min(particleCount, i + 14); j++) {
            const dx = screenPtsX[j] - ax;
            const dy = screenPtsY[j] - ay;
            const dSq = dx * dx + dy * dy;
            if (dSq < maxDistSq && dSq > 4) {
              const proximity = 1 - Math.sqrt(dSq) / threshold;
              const alpha = proximity * lerp(0.26, 0.44, wIntel) * linkWeight;
              ctx.strokeStyle =
                i % 3 === 0
                  ? darkBg
                    ? hexToRgba(pinkHi, alpha)
                    : hexToRgba(pink, alpha)
                  : i % 3 === 1
                    ? darkBg
                      ? hexToRgba(pink, alpha * 0.85)
                      : hexToRgba(pinkDay, alpha * 0.85)
                    : darkBg
                      ? hexToRgba(white, alpha * 0.95)
                      : hexToRgba(black, alpha * 0.95);
              ctx.beginPath();
              ctx.moveTo(ax, ay);
              ctx.lineTo(screenPtsX[j], screenPtsY[j]);
              ctx.stroke();
            }
          }
        }
      }

      // Draw Action light beam & rising "Commercial growth" silhouette
      if (wAction > 0.02) {
        ctx.save();
        ctx.globalAlpha = wAction;
        if (darkBg) ctx.globalCompositeOperation = 'lighter';

        if (!cachedBeamGrad || cachedBeamDark !== darkBg) {
          const grad = ctx.createLinearGradient(dotCx, dotCy, chartEndX, chartTopY);
          grad.addColorStop(0, darkBg ? hexToRgba(pinkHi, 0.34) : hexToRgba(pink, 0.22));
          grad.addColorStop(0.55, darkBg ? hexToRgba(pink, 0.22) : hexToRgba(pinkDay, 0.14));
          grad.addColorStop(1, darkBg ? hexToRgba(white, 0.14) : hexToRgba(black, 0.08));
          cachedBeamGrad = grad;
          cachedBeamDark = darkBg;
        }
        ctx.fillStyle = cachedBeamGrad;

        ctx.beginPath();
        ctx.moveTo(dotCx + 6, dotCy - 6);
        ctx.lineTo(chartEndX, chartTopY - 10);
        ctx.lineTo(chartEndX, chartBaseY - 12);
        ctx.lineTo(dotCx + 6, dotCy + 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Rising step-chart silhouette (no fabricated numbers)
        ctx.save();
        ctx.globalAlpha = wAction;
        const barSteps = 6;
        const barW = Math.max(4, (chartEndX - chartStartX) / barSteps - (isNarrow ? 4 : 6));
        for (let b = 0; b < barSteps; b++) {
          const frac = (b + 1) / barSteps;
          const bh = lerp(18, chartBaseY - chartTopY, Math.pow(frac, 1.15));
          const bx = chartStartX + b * ((chartEndX - chartStartX) / barSteps);
          const by = chartBaseY - bh * wAction;
          ctx.fillStyle =
            b === barSteps - 1
              ? darkBg
                ? white
                : black
              : b >= barSteps - 2
                ? darkBg
                  ? pinkHi
                  : pink
                : b >= barSteps - 4
                  ? darkBg
                    ? pink
                    : pinkDay
                  : darkBg
                    ? hexToRgba(pink, 0.56)
                    : hexToRgba(pinkDay, 0.48);
          ctx.fillRect(bx, by, barW, bh * wAction);
        }

        // Baseline + Commercial growth label
        ctx.strokeStyle = darkBg ? hexToRgba(white, 0.4) : hexToRgba(black, 0.36);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(chartStartX - 6, chartBaseY + 2);
        ctx.lineTo(chartEndX + 4, chartBaseY + 2);
        ctx.stroke();

        ctx.font = `700 11px ${activeFont}`;
        ctx.fillStyle = darkBg ? white : black;
        ctx.textAlign = langRef.current === 'ar' ? 'center' : 'left';
        ctx.fillText(
          tRef.current.diagrams.intelligenceCommercialGrowth,
          langRef.current === 'ar' ? (chartStartX + chartEndX) * 0.5 : chartStartX,
          chartBaseY + 20
        );
        ctx.restore();
      }

      // Draw particles (zero save/restore inside loop)
      ctx.save();
      if (darkBg && wContext > 0.25) {
        ctx.globalCompositeOperation = 'lighter';
      }
      const baseParticleAlpha = lerp(0.45, 0.84, Math.max(wContext, wIntel));
      const usePalette = wContext >= 0.08;
      if (!usePalette) {
        ctx.fillStyle = darkBg ? white : black;
        ctx.globalAlpha = baseParticleAlpha;
      } else {
        ctx.globalAlpha = baseParticleAlpha;
      }
      for (let i = 0; i < particleCount; i++) {
        const pt = particles[i];
        if (usePalette) {
          ctx.fillStyle = paletteColors[pt.colorIdx];
        }
        drawSlantRectDirect(screenPtsX[i], screenPtsY[i], pt.size, pt.size);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.restore();

      // Stage 3 & 4 central slanted DF. Dot resolution + lock pulse
      if (wIntel > 0.08) {
        const pulse = Math.sin(clamp01((p - 0.52) / 0.22) * Math.PI);
        const haloR = lerp(18, 66, wIntel) + pulse * 18;
        ctx.save();
        if (darkBg) ctx.globalCompositeOperation = 'lighter';
        const radGrad = ctx.createRadialGradient(dotCx, dotCy, 2, dotCx, dotCy, haloR);
        radGrad.addColorStop(
          0,
          darkBg
            ? hexToRgba('#EC56A0', 0.48 * wIntel)
            : hexToRgba('#E23389', 0.36 * wIntel)
        );
        radGrad.addColorStop(
          0.55,
          darkBg
            ? hexToRgba('#F4F4F6', 0.14 * wIntel)
            : hexToRgba('#0B0B0F', 0.10 * wIntel)
        );
        radGrad.addColorStop(1, darkBg ? hexToRgba('#E23389', 0) : hexToRgba('#E23389', 0));
        ctx.fillStyle = radGrad;
        ctx.beginPath();
        ctx.arc(dotCx, dotCy, haloR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Central slanted DF square dot
        ctx.save();
        ctx.globalAlpha = wIntel;
        ctx.fillStyle = '#E23389';
        const dotSize = lerp(10, 18, wIntel) * (1 - wAction * 0.12);
        drawSlantRectDirect(dotCx, dotCy, dotSize, dotSize);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.restore();
      }

      // Stage 1 metric chips (Clicks, Impressions, CPC, CTR ↑ 12% Illustrative example)
      const dataAlpha = 1 - smoothstep(0.18, 0.30, p);
      if (dataAlpha > 0.02) {
        const chipLabels = tRef.current.diagrams.intelligenceMetricChips;
        for (let i = 0; i < CHIP_POSITIONS.length; i++) {
          const pos = CHIP_POSITIONS[i];
          const chipData = chipLabels[i];
          if (!chipData) continue;
          const driftX = Math.sin(timeSec * 0.9 + pos.phase) * 7;
          const driftY = Math.cos(timeSec * 0.75 + pos.phase) * 5;
          drawChip(
            pos.x * width + driftX,
            pos.y * height + driftY,
            chipData.label,
            chipData.sub,
            dataAlpha,
            darkBg
          );
        }
      }

      // Stage 2 context cluster labels
      const ctxLabelAlpha = smoothstep(0.22, 0.32, p) * (1 - smoothstep(0.46, 0.56, p));
      if (ctxLabelAlpha > 0.02) {
        const clusters = tRef.current.diagrams.intelligenceClusters;
        for (let c = 0; c < clusterCenters.length; c++) {
          const cc = clusterCenters[c];
          drawChip(
            cc.x * width,
            cc.y * height - 22,
            clusters[c] ?? '',
            undefined,
            ctxLabelAlpha,
            darkBg,
            paletteColors[c % 3]
          );
        }
      }

      // Stage 3 Intelligence cause tags
      const intelLabelAlpha = smoothstep(0.52, 0.62, p) * (1 - smoothstep(0.73, 0.82, p));
      if (intelLabelAlpha > 0.02) {
        const causes = tRef.current.diagrams.intelligenceCauseTags;
        for (let cIdx = 0; cIdx < CAUSE_POSITIONS.length; cIdx++) {
          const pos = CAUSE_POSITIONS[cIdx];
          drawChip(
            pos.x * width,
            pos.y * height,
            causes[cIdx] ?? '',
            undefined,
            intelLabelAlpha,
            darkBg,
            paletteColors[cIdx % 3]
          );
        }
      }

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      if (roRafId) window.cancelAnimationFrame(roRafId);
      ro.disconnect();
      io.disconnect();
    };
  }, [mode, progressRef, lang]);

  if (mode === 'reduced') {
    const activeStage = intelligenceStages[activeIndex] ?? intelligenceStages[0];
    return (
      <div
        className="df-glass-dark p-5 sm:p-6 space-y-4"
        aria-label={t.diagrams.intelligenceVisualAria}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-dark)] pb-3">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--gray)]">
            {t.diagrams.intelligenceStageLabel} {activeIndex + 1} · {activeStage.label}
          </span>
          <span className="text-xs text-[var(--on-dark-muted)]">{activeStage.question}</span>
        </div>

        <div className="min-h-[156px] flex flex-col justify-center">
          {activeIndex === 0 && (
            <div className="flex flex-wrap items-center gap-3">
              {t.diagrams.intelligenceMetricChips.map((chip) => (
                <div
                  key={chip.label}
                  className="border border-[var(--border-dark-strong)] bg-[var(--black)]/75 px-3.5 py-2"
                >
                  <p className="text-sm font-bold text-[var(--white)]">{chip.label}</p>
                  {chip.sub && (
                    <p className="text-[12px] text-[var(--on-dark-subtle)]">{chip.sub}</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeIndex === 1 && (
            <div className="flex flex-wrap gap-2.5">
              {t.diagrams.intelligenceClusters.map((label) => (
                <span
                  key={label}
                  className="border border-[var(--border-dark-strong)] bg-[var(--black)]/75 px-3.5 py-2 text-xs font-bold text-[var(--white)]"
                >
                  {label}
                </span>
              ))}
            </div>
          )}

          {activeIndex === 2 && (
            <div className="flex flex-wrap items-center gap-5">
              <span
                aria-hidden="true"
                className="h-7 w-7 bg-[var(--pink)] ltr:-skew-x-12 rtl:skew-x-12"
              />
              <div className="flex flex-wrap gap-2.5">
                {t.diagrams.intelligenceCauseTags.map((tag) => (
                  <span
                    key={tag}
                    className="border border-[var(--gray)] bg-[rgba(193,193,193,0.12)] px-3.5 py-1.5 text-xs font-bold text-[var(--white)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {activeIndex === 3 && (
            <div className="flex flex-wrap items-center gap-6">
              <span
                aria-hidden="true"
                className="h-6 w-6 bg-[var(--pink)] ltr:-skew-x-12 rtl:skew-x-12"
              />
              <span
                aria-hidden="true"
                className="h-0.5 w-20 bg-[var(--pink)]"
              />
              <div className="flex items-end gap-1.5 h-16" aria-hidden="true">
                {[24, 34, 44, 56, 64].map((h, idx) => (
                  <span
                    key={h}
                    className={`w-3 ${
                      idx >= 3 ? 'bg-[var(--pink)]' : 'bg-[var(--gray)]'
                    }`}
                    style={{
                      height: `${h}%`,
                      opacity: 0.58 + idx * 0.1,
                    }}
                  />
                ))}
              </div>
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--white)]">
                {t.diagrams.intelligenceCommercialGrowthTitle}
              </span>
            </div>
          )}
        </div>

        <p className="sr-only">
          {t.diagrams.intelligenceVisualAria}
        </p>
      </div>
    );
  }

  return (
    <div className="relative space-y-2.5 md:space-y-0">
      {/* Quick visible stage jump buttons + Replay */}
      <div className="md:absolute md:inset-x-3 md:top-3 z-10 flex flex-wrap items-center justify-between gap-2 md:pointer-events-none">
        <div
          className="flex flex-wrap gap-1.5 md:pointer-events-auto"
          role="group"
          aria-label={t.diagrams.intelligenceJumpAria}
        >
          {intelligenceStages.map((stage, idx) => {
            const current = idx === activeIndex;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => onSelectStage(idx)}
                className={`min-h-[44px] md:min-h-[34px] rounded-[12px] px-3 md:px-2.5 py-2 md:py-1 text-[12px] font-bold uppercase tracking-[0.12em] border transition-colors cursor-pointer ${
                  current
                    ? 'border-[var(--pink)] bg-[var(--pink)] text-[#07070A]'
                    : 'border-[var(--border-dark-strong)] bg-[#14141B]/90 text-[#F4F4F6]/85 hover:border-[var(--pink)]'
                }`}
              >
                <span>{stage.label}</span>
              </button>
            );
          })}
        </div>

        {mode === 'autoplay' && (
          <button
            type="button"
            onClick={onReplay}
            className="md:pointer-events-auto min-h-[44px] md:min-h-[34px] rounded-[12px] px-3 md:px-2.5 py-2 md:py-1 text-[12px] font-bold uppercase tracking-[0.12em] border border-[var(--border-dark-strong)] bg-[#14141B]/90 text-[#F4F4F6] hover:border-[var(--pink)] cursor-pointer"
          >
            <span>{t.diagrams.intelligenceReplay}</span>
          </button>
        )}
      </div>

      <div
        ref={hostRef}
        className="relative df-glass-dark rounded-[20px] overflow-hidden h-[240px] sm:h-[260px] xl:h-[280px] border border-[var(--border-dark-strong)]"
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="block h-full w-full"
        />

        <p className="sr-only">
          {t.diagrams.intelligenceVisualAria}
        </p>
      </div>
    </div>
  );
}
