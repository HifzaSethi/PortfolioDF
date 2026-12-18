import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { getCssToken } from '../../config/brand';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { useT } from '../../i18n/useLanguage';
import { GlowCore } from './shared/GlowCore';
import { SignalNode } from './shared/SignalNode';
import { getGroupPalette, type SignalGroup } from './shared/diagramTokens';
import { useInViewActive, useInViewOnce } from './shared/useInViewOnce';
import { usePageVisible } from './shared/usePageVisible';

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const parsed = Number.parseInt(clean, 16);
  if (Number.isNaN(parsed)) return `rgba(226, 51, 137, ${alpha})`;
  return `rgba(${(parsed >> 16) & 255}, ${(parsed >> 8) & 255}, ${parsed & 255}, ${alpha})`;
}

interface NodeSpec {
  id: string;
  label: string;
  group: Exclude<SignalGroup, 'neutral'>;
  aligned: { x: number; y: number };
  disconnected: { x: number; y: number };
  driftFreqX: number;
  driftFreqY: number;
  driftPhase: number;
  arcCurveOffset: number;
  pulsePeriodMs: number;
  pulsePhaseMs: number;
}

const VIEW_W = 400;
const VIEW_H = 260;
const CORE_X = 200;
const CORE_Y = 128;

const NODES: NodeSpec[] = [
  {
    id: 'brand',
    label: 'Brand',
    group: 'obsidian',
    aligned: { x: 72, y: 74 },
    disconnected: { x: 58, y: 44 },
    driftFreqX: 0.78,
    driftFreqY: 0.62,
    driftPhase: 0.2,
    arcCurveOffset: -20,
    pulsePeriodMs: 2650,
    pulsePhaseMs: 100,
  },
  {
    id: 'search',
    label: 'Search',
    group: 'cobalt',
    aligned: { x: 200, y: 40 },
    disconnected: { x: 164, y: 58 },
    driftFreqX: 0.64,
    driftFreqY: 0.85,
    driftPhase: 1.5,
    arcCurveOffset: 18,
    pulsePeriodMs: 3100,
    pulsePhaseMs: 650,
  },
  {
    id: 'content',
    label: 'Content',
    group: 'obsidian',
    aligned: { x: 328, y: 74 },
    disconnected: { x: 330, y: 46 },
    driftFreqX: 0.72,
    driftFreqY: 0.58,
    driftPhase: 2.8,
    arcCurveOffset: 20,
    pulsePeriodMs: 2850,
    pulsePhaseMs: 1200,
  },
  {
    id: 'media',
    label: 'Media',
    group: 'cobalt',
    aligned: { x: 72, y: 184 },
    disconnected: { x: 66, y: 196 },
    driftFreqX: 0.83,
    driftFreqY: 0.67,
    driftPhase: 4.1,
    arcCurveOffset: 20,
    pulsePeriodMs: 3400,
    pulsePhaseMs: 1750,
  },
  {
    id: 'cx-crm',
    label: 'CX & CRM',
    group: 'silver',
    aligned: { x: 328, y: 184 },
    disconnected: { x: 332, y: 176 },
    driftFreqX: 0.61,
    driftFreqY: 0.79,
    driftPhase: 5.0,
    arcCurveOffset: -20,
    pulsePeriodMs: 2950,
    pulsePhaseMs: 2150,
  },
  {
    id: 'offline-pr',
    label: 'Offline & PR',
    group: 'silver',
    aligned: { x: 200, y: 214 },
    disconnected: { x: 224, y: 210 },
    driftFreqX: 0.75,
    driftFreqY: 0.69,
    driftPhase: 3.3,
    arcCurveOffset: -18,
    pulsePeriodMs: 3550,
    pulsePhaseMs: 900,
  },
];

function easeOutStudio(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function computeQuadraticControl(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  perpOffset: number
): { cx: number; cy: number } {
  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  return {
    cx: mx + nx * perpOffset,
    cy: my + ny * perpOffset,
  };
}

function evalQuadratic(
  t: number,
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number
): { x: number; y: number } {
  const u = 1 - t;
  return {
    x: u * u * x1 + 2 * u * t * cx + t * t * x2,
    y: u * u * y1 + 2 * u * t * cy + t * t * y2,
  };
}

function approxQuadraticLength(
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number
): number {
  let len = 0;
  let px = x1;
  let py = y1;
  const steps = 6;
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    const u = 1 - t;
    const nx = u * u * x1 + 2 * u * t * cx + t * t * x2;
    const ny = u * u * y1 + 2 * u * t * cy + t * t * y2;
    len += Math.hypot(nx - px, ny - py);
    px = nx;
    py = ny;
  }
  return len || 180;
}

interface SignalAlignmentModelProps {
  disablePin?: boolean;
}

export function SignalAlignmentModel({ disablePin = false }: SignalAlignmentModelProps = {}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useTheme();
  const t = useT();
  const reducedMotion = useReducedMotion();
  const rawGradId = useId();
  const arcGradId = `df-arc-grad-${rawGradId.replace(/:/g, '')}`;

  const [isDesktopPin, setIsDesktopPin] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 && window.innerHeight >= 660 : false
  );

  useEffect(() => {
    const update = () => {
      setIsDesktopPin(window.innerWidth >= 1024 && window.innerHeight >= 660);
    };
    update();
    window.addEventListener('resize', update, { passive: true });
    return () => window.removeEventListener('resize', update);
  }, []);

  const hasEntered = useInViewOnce(containerRef, { threshold: 0.45 });
  const inViewActive = useInViewActive(containerRef, { threshold: 0.05 });
  const pageVisible = usePageVisible();

  const [isAligned, setIsAligned] = useState<boolean>(() => reducedMotion);
  const [liveStatus, setLiveStatus] = useState<string>('');
  const userInteractedRef = useRef(false);
  const scrollControlledRef = useRef(false);
  const scrollProgressRef = useRef(0);

  useEffect(() => {
    const onEcoSelect = () => {
      userInteractedRef.current = true;
      setIsAligned(true);
    };
    window.addEventListener('df:select-ecosystem-node', onEcoSelect);
    return () => window.removeEventListener('df:select-ecosystem-node', onEcoSelect);
  }, []);

  // Imperative DOM refs for zero-React-re-render 60fps animation
  const stageRef = useRef<HTMLDivElement | null>(null);
  const stageSizeRef = useRef<{ width: number; height: number }>({ width: VIEW_W, height: VIEW_H });
  const nodeGroupRefs = useRef<(SVGGElement | null)[]>([]);
  const chipRefs = useRef<(HTMLDivElement | null)[]>([]);
  const arcPathRefs = useRef<(SVGPathElement | null)[]>([]);
  const pulseDotRefs = useRef<(SVGCircleElement | null)[]>([]);
  const corePulseGroupRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === 'undefined') return;
    let rafId = 0;
    const updateSize = () => {
      stageSizeRef.current = {
        width: Math.max(1, stage.clientWidth),
        height: Math.max(1, stage.clientHeight),
      };
    };
    updateSize();
    const ro = new ResizeObserver(() => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updateSize();
      });
    });
    ro.observe(stage);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  // Imperative position/transition state
  const simRef = useRef({
    positions: NODES.map((n) => ({
      x: reducedMotion ? n.aligned.x : n.disconnected.x,
      y: reducedMotion ? n.aligned.y : n.disconnected.y,
    })),
    startPositions: NODES.map((n) => ({
      x: reducedMotion ? n.aligned.x : n.disconnected.x,
      y: reducedMotion ? n.aligned.y : n.disconnected.y,
    })),
    targetAligned: reducedMotion,
    transitionStartMs: 0,
    inTransition: false,
    corePulseUntilMs: 0,
  });

  // Desktop scroll-pinned scrub progression (scattered -> aligned)
  useEffect(() => {
    const el = containerRef.current;
    if (reducedMotion || disablePin || !isDesktopPin || !el || typeof window === 'undefined') {
      scrollControlledRef.current = false;
      return;
    }

    let disposed = false;
    let rafId = 0;
    let trigger: { kill: () => void } | null = null;

    const mount = async () => {
      try {
        const [gsapMod, stMod] = await Promise.all([
          import('gsap'),
          import('gsap/ScrollTrigger'),
        ]);
        if (disposed || !containerRef.current) return;

        const gsap = gsapMod.default;
        const { ScrollTrigger } = stMod;
        gsap.registerPlugin(ScrollTrigger);

        scrollControlledRef.current = true;
        trigger = ScrollTrigger.create({
          trigger: containerRef.current,
          start: 'top top+=104',
          end: '+=560',
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          scrub: 0.3,
          onUpdate: (self) => {
            if (userInteractedRef.current) return;
            scrollProgressRef.current = self.progress;
            const resolved = self.progress >= 0.55;
            setIsAligned((prev) => (prev !== resolved ? resolved : prev));
          },
        });
      } catch {
        scrollControlledRef.current = false;
      }
    };

    rafId = window.requestAnimationFrame(() => {
      rafId = 0;
      if (!disposed) void mount();
    });

    return () => {
      disposed = true;
      scrollControlledRef.current = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      trigger?.kill();
    };
  }, [disablePin, isDesktopPin, reducedMotion]);

  // Mobile / tablet (<1024px) or unpinned autoplay fallback when scrolling into view
  useEffect(() => {
    if (reducedMotion) {
      setIsAligned(true);
      simRef.current.targetAligned = true;
      return;
    }
    if ((!disablePin && isDesktopPin) || !hasEntered || userInteractedRef.current) return;

    const timer = window.setTimeout(() => {
      if (!userInteractedRef.current) {
        setIsAligned(true);
      }
    }, 650);

    return () => window.clearTimeout(timer);
  }, [disablePin, hasEntered, isDesktopPin, reducedMotion]);

  // Synchronize transition start when isAligned flips (manual override or mobile autoplay)
  useEffect(() => {
    const sim = simRef.current;
    if (reducedMotion) {
      sim.targetAligned = isAligned;
      sim.inTransition = false;
      NODES.forEach((node, i) => {
        const dest = isAligned ? node.aligned : node.disconnected;
        sim.positions[i] = { x: dest.x, y: dest.y };
        nodeGroupRefs.current[i]?.setAttribute('transform', `translate(${dest.x}, ${dest.y})`);
        const chip = chipRefs.current[i];
        if (chip) {
          const { width: sw, height: sh } = stageSizeRef.current;
          const basePxX = (node.aligned.x / VIEW_W) * sw;
          const rawPxX = (dest.x / VIEW_W) * sw;
          const clampedPxX = sw < 420 ? Math.max(44, Math.min(sw - 44, rawPxX)) : rawPxX;
          const dx = clampedPxX - basePxX;
          const dy = ((dest.y - node.aligned.y) / VIEW_H) * sh;
          chip.style.transform = `translate3d(calc(-50% + ${dx.toFixed(1)}px), ${dy.toFixed(1)}px, 0)`;
        }
        const path = arcPathRefs.current[i];
        if (path) {
          const { cx, cy } = computeQuadraticControl(
            dest.x,
            dest.y,
            CORE_X,
            CORE_Y,
            node.arcCurveOffset
          );
          path.setAttribute('d', `M ${dest.x} ${dest.y} Q ${cx} ${cy} ${CORE_X} ${CORE_Y}`);
          path.style.opacity = isAligned ? '0.78' : '0';
          path.style.strokeDasharray = 'none';
          path.style.strokeDashoffset = '0';
        }
        const dot = pulseDotRefs.current[i];
        if (dot) dot.style.opacity = '0';
      });
      return;
    }

    if (scrollControlledRef.current && !userInteractedRef.current) {
      sim.targetAligned = isAligned;
      return;
    }

    sim.startPositions = sim.positions.map((p) => ({ ...p }));
    sim.targetAligned = isAligned;
    sim.transitionStartMs = performance.now();
    sim.inTransition = true;
  }, [isAligned, reducedMotion]);

  const shouldAnimate = !reducedMotion && inViewActive && pageVisible;

  useEffect(() => {
    if (!shouldAnimate) return;

    let rafId = 0;

    const step = (now: number) => {
      const sim = simRef.current;
      const elapsedSec = now * 0.001;
      const transElapsed = now - sim.transitionStartMs;

      const isScrubbingScroll = scrollControlledRef.current && !userInteractedRef.current;
      const scrubP = easeInOutCubic(Math.max(0, Math.min(1, scrollProgressRef.current)));

      let allSettled = true;
      let anyPulseArrived = false;

      for (let i = 0; i < NODES.length; i++) {
        const node = NODES[i];
        const staggerMs = sim.targetAligned ? i * 90 : i * 55;
        const durationMs = sim.targetAligned ? 760 : 640;

        let x = sim.positions[i].x;
        let y = sim.positions[i].y;

        if (isScrubbingScroll) {
          const breathAmt = (1 - scrubP) * 3.8 + scrubP * 1.2;
          const bx = Math.sin(elapsedSec * node.driftFreqX + node.driftPhase) * breathAmt;
          const by = Math.cos(elapsedSec * node.driftFreqY + node.driftPhase) * breathAmt;
          x = lerp(node.disconnected.x, node.aligned.x, scrubP) + bx;
          y = lerp(node.disconnected.y, node.aligned.y, scrubP) + by;
        } else if (sim.inTransition) {
          const localElapsed = Math.max(0, transElapsed - staggerMs);
          const rawT = Math.min(1, localElapsed / durationMs);
          if (rawT < 1) allSettled = false;

          const eased = sim.targetAligned
            ? easeOutStudio(rawT)
            : easeInOutCubic(rawT);

          const start = sim.startPositions[i];
          const dest = sim.targetAligned ? node.aligned : node.disconnected;
          const { cx, cy } = computeQuadraticControl(
            start.x,
            start.y,
            dest.x,
            dest.y,
            sim.targetAligned ? node.arcCurveOffset * 0.85 : -node.arcCurveOffset * 0.7
          );
          const pt = evalQuadratic(
            Math.max(0, Math.min(1, eased)),
            start.x,
            start.y,
            cx,
            cy,
            dest.x,
            dest.y
          );
          x = pt.x;
          y = pt.y;
        } else if (sim.targetAligned) {
          x = node.aligned.x + Math.sin(elapsedSec * 0.9 + node.driftPhase) * 1.4;
          y = node.aligned.y + Math.cos(elapsedSec * 0.75 + node.driftPhase) * 1.4;
        } else {
          x = node.disconnected.x + Math.sin(elapsedSec * node.driftFreqX + node.driftPhase) * 5.2;
          y = node.disconnected.y + Math.cos(elapsedSec * node.driftFreqY + node.driftPhase * 1.3) * 4.2;
        }

        sim.positions[i] = { x, y };

        const g = nodeGroupRefs.current[i];
        if (g) {
          g.setAttribute('transform', `translate(${x.toFixed(2)}, ${y.toFixed(2)})`);
        }

        const chip = chipRefs.current[i];
        if (chip) {
          const basePt = reducedMotion ? node.aligned : node.disconnected;
          const { width: sw, height: sh } = stageSizeRef.current;
          const basePxX = (basePt.x / VIEW_W) * sw;
          const rawPxX = (x / VIEW_W) * sw;
          const clampedPxX = sw < 420 ? Math.max(44, Math.min(sw - 44, rawPxX)) : rawPxX;
          const dx = clampedPxX - basePxX;
          const dy = ((y - basePt.y) / VIEW_H) * sh;
          chip.style.transform = `translate3d(calc(-50% + ${dx.toFixed(1)}px), ${dy.toFixed(1)}px, 0)`;
        }

        const path = arcPathRefs.current[i];
        if (path) {
          const { cx, cy } = computeQuadraticControl(
            x,
            y,
            CORE_X,
            CORE_Y,
            node.arcCurveOffset
          );
          path.setAttribute(
            'd',
            `M ${x.toFixed(2)} ${y.toFixed(2)} Q ${cx.toFixed(2)} ${cy.toFixed(2)} ${CORE_X} ${CORE_Y}`
          );

          const totalLen = approxQuadraticLength(x, y, cx, cy, CORE_X, CORE_Y);
          path.style.strokeDasharray = `${totalLen.toFixed(1)}`;

          if (isScrubbingScroll) {
            const drawProgress = easeInOutCubic(Math.max(0, Math.min(1, (scrubP - 0.3) / 0.6)));
            path.style.strokeDashoffset = `${((1 - drawProgress) * totalLen).toFixed(1)}`;
            path.style.opacity = drawProgress > 0.04 ? (drawProgress * 0.82).toFixed(2) : '0';

            const dot = pulseDotRefs.current[i];
            if (dot) {
              if (drawProgress > 0.88) {
                const cyclePos =
                  ((now + node.pulsePhaseMs) % node.pulsePeriodMs) / node.pulsePeriodMs;
                const activeWindow = 0.34;
                if (cyclePos <= activeWindow) {
                  const ptRatio = easeInOutCubic(cyclePos / activeWindow);
                  const pulsePt = evalQuadratic(ptRatio, x, y, cx, cy, CORE_X, CORE_Y);
                  dot.setAttribute('cx', pulsePt.x.toFixed(2));
                  dot.setAttribute('cy', pulsePt.y.toFixed(2));
                  const fade =
                    ptRatio < 0.15 ? ptRatio / 0.15 : ptRatio > 0.85 ? (1 - ptRatio) / 0.15 : 1;
                  dot.style.opacity = (0.95 * fade).toFixed(2);
                  if (ptRatio > 0.9) anyPulseArrived = true;
                } else {
                  dot.style.opacity = '0';
                }
              } else {
                dot.style.opacity = '0';
              }
            }
          } else if (sim.targetAligned) {
            const arcStartDelay = i * 90 + 260;
            const arcT = sim.inTransition
              ? Math.max(0, Math.min(1, (transElapsed - arcStartDelay) / 680))
              : 1;
            const drawProgress = easeInOutCubic(arcT);
            path.style.strokeDashoffset = `${((1 - drawProgress) * totalLen).toFixed(1)}`;
            path.style.opacity = drawProgress > 0.02 ? '0.82' : '0';

            const dot = pulseDotRefs.current[i];
            if (dot) {
              if (!sim.inTransition || arcT >= 1) {
                const cyclePos =
                  ((now + node.pulsePhaseMs) % node.pulsePeriodMs) / node.pulsePeriodMs;
                const activeWindow = 0.34;
                if (cyclePos <= activeWindow) {
                  const ptRatio = easeInOutCubic(cyclePos / activeWindow);
                  const pulsePt = evalQuadratic(ptRatio, x, y, cx, cy, CORE_X, CORE_Y);
                  dot.setAttribute('cx', pulsePt.x.toFixed(2));
                  dot.setAttribute('cy', pulsePt.y.toFixed(2));
                  const fade =
                    ptRatio < 0.15
                      ? ptRatio / 0.15
                      : ptRatio > 0.85
                      ? (1 - ptRatio) / 0.15
                      : 1;
                  dot.style.opacity = (0.95 * fade).toFixed(2);
                  if (ptRatio > 0.9) {
                    anyPulseArrived = true;
                  }
                } else {
                  dot.style.opacity = '0';
                }
              } else {
                dot.style.opacity = '0';
              }
            }
          } else {
            const retractT = sim.inTransition
              ? Math.max(0, Math.min(1, transElapsed / 380))
              : 1;
            path.style.strokeDashoffset = `${(retractT * totalLen).toFixed(1)}`;
            path.style.opacity = `${(1 - retractT) * 0.72}`;
            const dot = pulseDotRefs.current[i];
            if (dot) dot.style.opacity = '0';
          }
        }
      }

      if (sim.inTransition && allSettled) {
        sim.inTransition = false;
      }

      if (anyPulseArrived && now > sim.corePulseUntilMs) {
        sim.corePulseUntilMs = now + 260;
      }

      if (corePulseGroupRef.current) {
        const pulseRemaining = sim.corePulseUntilMs - now;
        if (pulseRemaining > 0) {
          const p = 1 - pulseRemaining / 260;
          const bump = 1 + Math.sin(p * Math.PI) * 0.08;
          corePulseGroupRef.current.setAttribute(
            'transform',
            `translate(${CORE_X}, ${CORE_Y}) scale(${bump.toFixed(3)})`
          );
        } else {
          corePulseGroupRef.current.setAttribute('transform', `translate(${CORE_X}, ${CORE_Y})`);
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [shouldAnimate]);

  const handleToggle = useCallback(() => {
    userInteractedRef.current = true;
    setIsAligned((prev) => {
      const next = !prev;
      setLiveStatus(
        next ? t.diagrams.signalResolvedStatus : t.diagrams.signalDisconnectedStatus
      );
      return next;
    });
  }, [t.diagrams.signalDisconnectedStatus, t.diagrams.signalResolvedStatus]);

  const tokens = useMemo(
    () => ({
      black: getCssToken('--ink', '#0B0B0F'),
      white: getCssToken('--white', '#F4F4F6'),
      gray: getCssToken('--gray', '#C1C1C1'),
      pink: getCssToken('--pink', '#E23389'),
      pinkHi: getCssToken('--pink-hi', '#EC56A0'),
    }),
    [theme]
  );
  const { black, white, gray, pink, pinkHi } = tokens;

  const ringStroke = theme === 'night' ? hexToRgba(gray, 0.14) : hexToRgba(black, 0.1);
  const ariaLabel = isAligned
    ? t.diagrams.signalAlignedAria
    : t.diagrams.signalDisconnectedAria;

  const coreChipStyles = useMemo(
    () =>
      theme === 'night'
        ? {
            backgroundColor: hexToRgba('#14141B', 0.94),
            borderColor: isAligned ? pinkHi : hexToRgba(gray, 0.32),
            color: white,
          }
        : {
            backgroundColor: hexToRgba('#FFFFFF', 0.96),
            borderColor: isAligned ? pink : hexToRgba(black, 0.28),
            color: black,
          },
    [theme, isAligned, black, white, gray, pink, pinkHi]
  );

  return (
    <div
      ref={containerRef}
      data-gsap-pinned={!disablePin && isDesktopPin && !reducedMotion ? 'true' : undefined}
      data-diagram-paused={!shouldAnimate ? 'true' : 'false'}
      className="lg:col-span-6 df-card-surface df-panel-hairline rounded-[28px] p-5 sm:p-8 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="df-eyebrow text-[var(--text-muted)]">
          {t.diagrams.signalAlignmentTitle}
        </span>
        <button
          type="button"
          aria-pressed={isAligned}
          onClick={handleToggle}
          className="min-h-[44px] rounded-[12px] px-4 py-1.5 border border-[var(--border-strong)] bg-[var(--bg-page)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-primary)] hover:border-[var(--pink)] hover:text-[var(--text-primary)] df-interactive cursor-pointer"
        >
          <span>
            {isAligned ? t.diagrams.showDisconnectedState : t.diagrams.resolveToBusinessObjective}
          </span>
        </button>
      </div>

      {/* Screen reader polite status announcement */}
      <p className="sr-only" aria-live="polite">
        {liveStatus}
      </p>

      {/* Interactive Stage: shared SVG coordinate layer + synced HTML chips >= 12px */}
      <div
        ref={stageRef}
        dir="ltr"
        role="img"
        aria-label={ariaLabel}
        className="relative w-full aspect-[400/260] min-h-[205px] sm:min-h-[230px] rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-page)] overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              theme === 'night'
                ? `radial-gradient(ellipse 62% 58% at 50% 50%, ${hexToRgba(pink, 0.14)}, transparent 74%)`
                : `radial-gradient(ellipse 62% 58% at 50% 50%, ${hexToRgba(pink, 0.08)}, transparent 76%)`,
          }}
        />

        <svg
          aria-hidden="true"
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="pointer-events-none relative z-10 h-full w-full"
        >
          <defs>
            <linearGradient id={arcGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop
                offset="0%"
                stopColor={theme === 'night' ? 'rgba(244,244,246,0.34)' : 'rgba(11,11,15,0.22)'}
              />
              <stop offset="100%" stopColor={theme === 'night' ? pinkHi : pink} />
            </linearGradient>
          </defs>

          <ellipse
            cx={CORE_X}
            cy={CORE_Y}
            rx={144}
            ry={86}
            fill="none"
            stroke={ringStroke}
            strokeWidth="1"
          />
          <ellipse
            cx={CORE_X}
            cy={CORE_Y}
            rx={98}
            ry={56}
            fill="none"
            stroke={ringStroke}
            strokeWidth="1"
            strokeDasharray="2 4"
          />

          {NODES.map((node, index) => (
            <g key={`arc-${node.id}`}>
              <path
                ref={(el) => {
                  arcPathRefs.current[index] = el;
                }}
                d={`M ${node.aligned.x} ${node.aligned.y} Q ${CORE_X} ${CORE_Y} ${CORE_X} ${CORE_Y}`}
                fill="none"
                stroke={`url(#${arcGradId})`}
                strokeWidth="1.35"
                strokeLinecap="round"
                style={{ opacity: reducedMotion && isAligned ? 0.78 : 0 }}
              />
              <circle
                ref={(el) => {
                  pulseDotRefs.current[index] = el;
                }}
                r="2.6"
                fill={theme === 'night' ? pinkHi : pink}
                stroke={theme === 'night' ? white : black}
                strokeOpacity="0.45"
                strokeWidth="1"
                style={{ opacity: 0 }}
              />
            </g>
          ))}

          <g ref={corePulseGroupRef} transform={`translate(${CORE_X}, ${CORE_Y})`}>
            <GlowCore
              mode={isAligned ? 'aligned' : 'hollow'}
              theme={theme}
              isRunning={shouldAnimate}
              reducedMotion={reducedMotion}
            />
          </g>

          {NODES.map((node, index) => {
            const initPt = reducedMotion ? node.aligned : node.disconnected;
            return (
              <g
                key={node.id}
                ref={(el) => {
                  nodeGroupRefs.current[index] = el;
                }}
                transform={`translate(${initPt.x}, ${initPt.y})`}
              >
                <SignalNode
                  group={node.group}
                  state={isAligned ? 'active' : 'dim'}
                  theme={theme}
                />
              </g>
            );
          })}
        </svg>

        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
          {NODES.map((node, index) => {
            const initPt = reducedMotion ? node.aligned : node.disconnected;
            const palette = getGroupPalette(isAligned ? node.group : 'neutral', theme);
            return (
              <div
                key={`chip-${node.id}`}
                ref={(el) => {
                  chipRefs.current[index] = el;
                }}
                style={{
                  left: `${(initPt.x / VIEW_W) * 100}%`,
                  top: `${((initPt.y + 18) / VIEW_H) * 100}%`,
                  transform: 'translate3d(-50%, 0, 0)',
                  backgroundColor:
                    theme === 'night' ? hexToRgba(black, 0.9) : palette.chipBg,
                  borderColor: palette.chipBorder,
                  color: palette.chipText,
                  transition:
                    'color 260ms ease, border-color 260ms ease, background-color 260ms ease, opacity 150ms ease',
                }}
                className="absolute whitespace-nowrap rounded-[6px] border px-1.5 sm:px-2 py-0.5 text-[10.5px] sm:text-xs font-semibold leading-tight"
              >
                <span className="inline-block">
                  {t.diagrams.signalNodes[node.id as keyof typeof t.diagrams.signalNodes] ??
                    node.label}
                </span>
              </div>
            );
          })}

          <div
            style={{
              left: '50%',
              top: `${((CORE_Y + 22) / VIEW_H) * 100}%`,
              transform: 'translate(-50%, 0)',
              ...coreChipStyles,
              transition:
                'color 260ms ease, border-color 260ms ease, background-color 260ms ease',
            }}
            className="absolute whitespace-nowrap rounded-[6px] border px-2 sm:px-2.5 py-0.5 text-[10.5px] sm:text-xs font-extrabold uppercase tracking-[0.06em]"
          >
            <span className="inline-block">{t.diagrams.businessObjectiveAnchor}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
