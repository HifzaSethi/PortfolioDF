import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { BrandPattern } from '../brand/BrandPattern';
import { GlowCore } from './shared/GlowCore';
import { SignalNode } from './shared/SignalNode';
import { getGroupPalette, type SignalGroup } from './shared/diagramTokens';
import { useInViewActive, useInViewOnce } from './shared/useInViewOnce';
import { usePageVisible } from './shared/usePageVisible';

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
    group: 'violet',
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
    group: 'blue',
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
    group: 'violet',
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
    group: 'blue',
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
    group: 'magenta',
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
    group: 'magenta',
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

function easeOutBackSoft(t: number): number {
  const c1 = 0.72;
  const c3 = c1 + 1;
  const x = t - 1;
  return 1 + c3 * x * x * x + c1 * x * x;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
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

export function SignalAlignmentModel() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const rawGradId = useId();
  const arcGradId = `df-arc-grad-${rawGradId.replace(/:/g, '')}`;

  const hasEntered = useInViewOnce(containerRef, { threshold: 0.55 });
  const inViewActive = useInViewActive(containerRef, { threshold: 0.05 });
  const pageVisible = usePageVisible();

  const [isAligned, setIsAligned] = useState<boolean>(() => reducedMotion);
  const [liveStatus, setLiveStatus] = useState<string>('');
  const userInteractedRef = useRef(false);

  // Imperative DOM refs for zero-React-re-render 60fps animation
  const nodeGroupRefs = useRef<(SVGGElement | null)[]>([]);
  const chipRefs = useRef<(HTMLDivElement | null)[]>([]);
  const arcPathRefs = useRef<(SVGPathElement | null)[]>([]);
  const pulseDotRefs = useRef<(SVGCircleElement | null)[]>([]);
  const corePulseGroupRef = useRef<SVGGElement | null>(null);

  // Imperative position/transition state (always synchronized without causing re-renders)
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

  // Trigger autoplay once when 55% in view (800ms delay) unless user already toggled
  useEffect(() => {
    if (reducedMotion) {
      setIsAligned(true);
      simRef.current.targetAligned = true;
      return;
    }
    if (!hasEntered || userInteractedRef.current) return;

    const timer = window.setTimeout(() => {
      if (!userInteractedRef.current) {
        setIsAligned(true);
      }
    }, 800);

    return () => window.clearTimeout(timer);
  }, [hasEntered, reducedMotion]);

  // Synchronize transition start when isAligned flips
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
          chip.style.left = `${(dest.x / VIEW_W) * 100}%`;
          chip.style.top = `${((dest.y + 18) / VIEW_H) * 100}%`;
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

    sim.startPositions = sim.positions.map((p) => ({ ...p }));
    sim.targetAligned = isAligned;
    sim.transitionStartMs = performance.now();
    sim.inTransition = true;
  }, [isAligned, reducedMotion]);

  // Single 60fps imperative RAF driver — paused cleanly offscreen or when tab is hidden
  const shouldAnimate = !reducedMotion && inViewActive && pageVisible;

  useEffect(() => {
    if (!shouldAnimate) return;

    let rafId = 0;

    const step = (now: number) => {
      const sim = simRef.current;
      const elapsedSec = now * 0.001;
      const transElapsed = now - sim.transitionStartMs;

      let allSettled = true;
      let anyPulseArrived = false;

      for (let i = 0; i < NODES.length; i++) {
        const node = NODES[i];
        const staggerMs = sim.targetAligned ? i * 90 : i * 55;
        const durationMs = sim.targetAligned ? 760 : 640;

        let x = sim.positions[i].x;
        let y = sim.positions[i].y;

        if (sim.inTransition) {
          const localElapsed = Math.max(0, transElapsed - staggerMs);
          const rawT = Math.min(1, localElapsed / durationMs);
          if (rawT < 1) allSettled = false;

          const eased = sim.targetAligned
            ? easeOutBackSoft(rawT)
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
            Math.max(0, Math.min(1.03, eased)),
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
          // Gentle subtle aligned breath (<= 1.8px)
          x = node.aligned.x + Math.sin(elapsedSec * 0.9 + node.driftPhase) * 1.4;
          y = node.aligned.y + Math.cos(elapsedSec * 0.75 + node.driftPhase) * 1.4;
        } else {
          // Desynchronized gentle Lissajous drift in disconnected silos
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
          chip.style.left = `${((x / VIEW_W) * 100).toFixed(2)}%`;
          chip.style.top = `${(((y + 18) / VIEW_H) * 100).toFixed(2)}%`;
        }

        // Update curved link path between node and GlowCore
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

          const totalLen = path.getTotalLength() || 180;
          path.style.strokeDasharray = `${totalLen.toFixed(1)}`;

          if (sim.targetAligned) {
            const arcStartDelay = i * 90 + 260;
            const arcT = sim.inTransition
              ? Math.max(0, Math.min(1, (transElapsed - arcStartDelay) / 680))
              : 1;
            const drawProgress = easeInOutCubic(arcT);
            path.style.strokeDashoffset = `${((1 - drawProgress) * totalLen).toFixed(1)}`;
            path.style.opacity = drawProgress > 0.02 ? '0.82' : '0';

            // Travelling light pulse every 2.4-3.6s after arcs finish drawing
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
            // Retract links when toggling back to disconnected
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
        next
          ? 'Signal Alignment Model resolved: all six signals connected to the central business objective.'
          : 'Signal Alignment Model switched to disconnected state: signals operating independently.'
      );
      return next;
    });
  }, []);

  const ringStroke = theme === 'night' ? 'rgba(244,241,234,0.08)' : 'rgba(1,1,2,0.08)';
  const ariaLabel = isAligned
    ? 'Interactive signal alignment diagram showing Brand, Search, Content, Media, CX & CRM, and Offline & PR resolving along curved paths to one central Business Objective anchor'
    : 'Interactive signal alignment diagram showing Brand, Search, Content, Media, CX & CRM, and Offline & PR operating independently in disconnected positions';

  const coreChipStyles = useMemo(
    () =>
      theme === 'night'
        ? {
            backgroundColor: 'rgba(9, 7, 15, 0.92)',
            borderColor: isAligned ? 'rgba(226, 51, 137, 0.72)' : 'rgba(226, 51, 137, 0.4)',
            color: '#F4F1EA',
          }
        : {
            backgroundColor: 'rgba(244, 241, 234, 0.96)',
            borderColor: isAligned ? '#B81B68' : 'rgba(184, 27, 104, 0.45)',
            color: '#010102',
          },
    [theme, isAligned]
  );

  return (
    <div
      ref={containerRef}
      data-diagram-paused={!shouldAnimate ? 'true' : 'false'}
      className="lg:col-span-6 df-card-surface df-ambient df-panel-hairline df-frame-l p-4 sm:p-7 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
          Signal Alignment Model
        </span>
        <button
          type="button"
          aria-pressed={isAligned}
          onClick={handleToggle}
          className="min-h-[44px] sm:min-h-[40px] px-4 py-1.5 border border-[var(--border-strong)] bg-[var(--bg-page)] text-xs font-bold uppercase tracking-[0.06em] text-[var(--text-primary)] hover:border-[var(--link-accent)] hover:text-[var(--link-accent)] df-slant-block df-interactive df-chip-wipe"
        >
          <span className="relative z-10 df-unslant inline-block">
            {isAligned ? 'Show Disconnected State' : 'Resolve to Business Objective'}
          </span>
        </button>
      </div>

      {/* Screen reader polite status announcement */}
      <p className="sr-only" aria-live="polite">
        {liveStatus}
      </p>

      {/* Interactive Stage: shared SVG coordinate layer + synced HTML chips >= 12px */}
      <div
        role="img"
        aria-label={ariaLabel}
        className="relative w-full aspect-[400/260] min-h-[230px] border border-[var(--border-subtle)] bg-[var(--bg-page)] overflow-hidden"
      >
        <BrandPattern tone={theme === 'night' ? 'dark' : 'light'} opacity={0.045} />

        {/* Soft central ambient vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              theme === 'night'
                ? 'radial-gradient(ellipse 68% 64% at 50% 50%, rgba(179,79,255,0.12), rgba(226,51,137,0.06) 46%, transparent 76%)'
                : 'radial-gradient(ellipse 68% 64% at 50% 50%, rgba(179,79,255,0.08), rgba(0,87,255,0.04) 48%, transparent 78%)',
          }}
        />

        {/* Vector Geometry Layer */}
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="pointer-events-none relative z-10 h-full w-full"
        >
          <defs>
            <linearGradient id={arcGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#B34FFF" />
              <stop offset="100%" stopColor="#E23389" />
            </linearGradient>
          </defs>

          {/* Subtle orbital guide ellipses */}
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

          {/* Curved gradient signal arcs + travelling pulses */}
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
                fill="#F4F1EA"
                stroke="#E23389"
                strokeWidth="1.1"
                style={{ opacity: 0 }}
              />
            </g>
          ))}

          {/* Central DF. Business Objective GlowCore */}
          <g
            ref={corePulseGroupRef}
            transform={`translate(${CORE_X}, ${CORE_Y})`}
          >
            <GlowCore
              mode={isAligned ? 'aligned' : 'hollow'}
              theme={theme}
              isRunning={shouldAnimate}
              reducedMotion={reducedMotion}
            />
          </g>

          {/* Six Slanted Signal Nodes */}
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

        {/* HTML Label Chips (>=12px Sora SemiBold) synchronized 1:1 with SVG coords */}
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
                  transform: 'translate(-50%, 0) skewX(var(--slant))',
                  backgroundColor:
                    theme === 'night' ? 'rgba(9, 7, 15, 0.88)' : palette.chipBg,
                  borderColor: palette.chipBorder,
                  color: palette.chipText,
                  transition:
                    'color 260ms ease, border-color 260ms ease, background-color 260ms ease, opacity 150ms ease',
                }}
                className="absolute whitespace-nowrap border px-2 py-0.5 text-xs font-semibold leading-tight"
              >
                <span className="df-unslant inline-block">{node.label}</span>
              </div>
            );
          })}

          {/* Central Business Objective Label */}
          <div
            style={{
              left: '50%',
              top: `${((CORE_Y + 22) / VIEW_H) * 100}%`,
              transform: 'translate(-50%, 0) skewX(var(--slant))',
              ...coreChipStyles,
              transition:
                'color 260ms ease, border-color 260ms ease, background-color 260ms ease',
            }}
            className="absolute whitespace-nowrap border px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-[0.06em]"
          >
            <span className="df-unslant inline-block">Business Objective</span>
          </div>
        </div>
      </div>
    </div>
  );
}
