import { useEffect, useRef } from 'react';
import { getCssToken } from '../../config/brand';
import { MOTION_CONFIG } from '../../config/motion';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { useT } from '../../i18n/useLanguage';
import { GlowCore } from './shared/GlowCore';
import { useInViewActive, useInViewOnce } from './shared/useInViewOnce';
import { usePageVisible } from './shared/usePageVisible';

interface LaneDef {
  id: string;
  label: string;
  sparkPath: string;
  durationSec: number;
  delaySec: number;
  tokenDay: string;
  tokenNight: string;
  showDeadEndPulse: boolean;
  startX: number;
}

const LANES: LaneDef[] = [
  {
    id: 'paid',
    label: 'Paid media',
    sparkPath: 'M 4 20 L 14 14 L 22 17 L 32 7 L 42 11',
    durationSec: 4.1,
    delaySec: 0,
    tokenDay: '--text-primary',
    tokenNight: '--text-primary',
    showDeadEndPulse: true,
    startX: 50,
  },
  {
    id: 'seo',
    label: 'SEO',
    sparkPath: 'M 4 22 L 15 19 L 25 12 L 33 14 L 42 6',
    durationSec: 5.3,
    delaySec: 0.7,
    tokenDay: '--text-muted',
    tokenNight: '--text-muted',
    showDeadEndPulse: true,
    startX: 150,
  },
  {
    id: 'content',
    label: 'Content',
    sparkPath: 'M 4 15 L 13 9 L 23 18 L 34 10 L 42 13',
    durationSec: 3.7,
    delaySec: 1.4,
    tokenDay: '--text-primary',
    tokenNight: '--text-primary',
    showDeadEndPulse: true,
    startX: 250,
  },
  {
    id: 'website',
    label: 'Website',
    sparkPath: 'M 4 19 L 13 15 L 22 10 L 32 16 L 42 8',
    durationSec: 6.2,
    delaySec: 0.4,
    tokenDay: '--text-muted',
    tokenNight: '--text-muted',
    showDeadEndPulse: true,
    startX: 350,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    sparkPath: 'M 4 12 L 14 17 L 24 8 L 34 15 L 42 9',
    durationSec: 4.8,
    delaySec: 1.9,
    tokenDay: '--pink',
    tokenNight: '--pink',
    showDeadEndPulse: false,
    startX: 450,
  },
];

export function SiloedChannelsDiagram() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wallRefs = useRef<Array<SVGLineElement | null>>([]);
  const convergePathRefs = useRef<Array<SVGPathElement | null>>([]);
  const coreRingRef = useRef<SVGCircleElement | null>(null);

  const { theme } = useTheme();
  const t = useT();
  const reducedMotion = useReducedMotion();
  const hasEntered = useInViewOnce(containerRef, { threshold: 0.35 });
  const inViewActive = useInViewActive(containerRef, { threshold: 0.05 });
  const pageVisible = usePageVisible();

  const isPaused = reducedMotion || !hasEntered || !inViewActive || !pageVisible;
  const wallStroke = theme === 'night' ? 'rgba(244,244,246,0.14)' : 'rgba(11,11,15,0.12)';
  const bridgeStroke = theme === 'night' ? 'rgba(226,51,137,0.72)' : 'rgba(196,28,111,0.72)';

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof window === 'undefined') return;

    const paths = convergePathRefs.current.filter((p): p is SVGPathElement => Boolean(p));
    const walls = wallRefs.current.filter((w): w is SVGLineElement => Boolean(w));

    if (reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      paths.forEach((p) => {
        p.style.strokeDasharray = 'none';
        p.style.strokeDashoffset = '0';
        p.style.opacity = '0.5';
      });
      walls.forEach((w) => {
        w.style.opacity = '0.7';
      });
      return;
    }

    let disposed = false;
    let rafId = 0;
    let ctx: { revert: () => void } | null = null;

    const mountScrub = async () => {
      try {
        const [gsapMod, stMod] = await Promise.all([
          import('gsap'),
          import('gsap/ScrollTrigger'),
        ]);
        if (disposed || !containerRef.current) return;

        const gsap = gsapMod.default;
        const { ScrollTrigger } = stMod;
        gsap.registerPlugin(ScrollTrigger);

        ctx = gsap.context(() => {
          paths.forEach((p) => {
            const len = typeof p.getTotalLength === 'function' ? p.getTotalLength() : 240;
            gsap.set(p, {
              strokeDasharray: len,
              strokeDashoffset: len,
              opacity: 0.2,
            });
          });

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: container,
              start: 'top 82%',
              end: 'top 36%',
              scrub: MOTION_CONFIG.scrub.default,
            },
          });

          tl.to(
            walls,
            {
              opacity: 0.22,
              ease: 'none',
            },
            0
          ).to(
            paths,
            {
              strokeDashoffset: 0,
              opacity: 0.88,
              stagger: 0.04,
              ease: 'none',
            },
            0.08
          );

          if (coreRingRef.current) {
            tl.fromTo(
              coreRingRef.current,
              { scale: 0.65, opacity: 0.15, transformOrigin: 'center' },
              { scale: 1.15, opacity: 0.82, ease: 'none' },
              0.55
            );
          }
        }, container);
      } catch {
        // Static view fallback
      }
    };

    rafId = window.requestAnimationFrame(() => {
      rafId = 0;
      if (!disposed) void mountScrub();
    });

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      ctx?.revert();
    };
  }, [reducedMotion]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={t.diagrams.siloedAria}
      data-diagram-paused={isPaused ? 'true' : 'false'}
      className="df-card-surface df-panel-hairline relative w-full overflow-hidden rounded-[28px] p-6 sm:p-9 text-[var(--text-primary)]"
    >
      <div aria-hidden="true" className="relative z-10 flex flex-col justify-between gap-6">
        {/* Header bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <span className="df-eyebrow text-[var(--text-primary)]">
            {t.diagrams.siloedTitle}
          </span>
          <span className="text-xs font-medium text-[var(--text-subtle)]">
            {t.diagrams.siloedIllustrative}
          </span>
        </div>

        {/* Five vertical lanes separated by dashed walls + scroll-scrubbed unifying bridges */}
        <div className="relative grid grid-cols-2 sm:grid-cols-5 items-stretch gap-3 sm:gap-4 min-h-[146px] sm:min-h-[164px]">
          <svg
            className="hidden sm:block pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            viewBox="0 0 500 156"
            preserveAspectRatio="none"
          >
            {/* Dashed silo walls */}
            {[100, 200, 300, 400].map((x, idx) => (
              <line
                key={x}
                ref={(el) => {
                  wallRefs.current[idx] = el;
                }}
                x1={x}
                y1={4}
                x2={x}
                y2={132}
                stroke={wallStroke}
                strokeWidth="1"
                strokeDasharray="3 5"
              />
            ))}

            {/* Scroll-scrubbed signal bridge paths converging toward the objective core */}
            {LANES.map((lane, idx) => (
              <path
                key={lane.id}
                ref={(el) => {
                  convergePathRefs.current[idx] = el;
                }}
                d={`M ${lane.startX} 118 C ${lane.startX} 142, 250 132, 250 154`}
                fill="none"
                stroke={bridgeStroke}
                strokeWidth="1.35"
                strokeLinecap="round"
              />
            ))}
            <circle
              ref={coreRingRef}
              cx="250"
              cy="154"
              r="3.2"
              fill="var(--pink)"
              opacity="0.2"
            />
          </svg>

          {LANES.map((lane, index) => {
            const accent = getCssToken(
              theme === 'night' ? lane.tokenNight : lane.tokenDay,
              theme === 'night' ? '#F4F4F6' : '#0B0B0F'
            );
            const transitionDelay = reducedMotion ? '0ms' : `${index * 60}ms`;

            return (
              <div
                key={lane.id}
                style={
                  {
                    '--lane-dur': `${lane.durationSec}s`,
                    '--lane-delay': `${lane.delaySec}s`,
                    opacity: hasEntered ? 1 : 0,
                    transform:
                      hasEntered || reducedMotion ? 'translate3d(0,0,0)' : 'translate3d(0,10px,0)',
                    transition: reducedMotion
                      ? 'none'
                      : `opacity 520ms cubic-bezier(0.22, 1, 0.36, 1) ${transitionDelay}, transform 520ms cubic-bezier(0.22, 1, 0.36, 1) ${transitionDelay}`,
                  } as React.CSSProperties
                }
                className={`relative flex flex-col items-center justify-between px-1 sm:px-1.5 py-2 ${
                  index === LANES.length - 1 ? 'col-span-2 sm:col-span-1 max-w-[180px] sm:max-w-none w-full mx-auto' : ''
                }`}
              >
                {/* Dead-end pulse rising toward dashed boundary and fading before crossing */}
                {lane.showDeadEndPulse && (
                  <span
                    className="hidden sm:block df-silo-deadend pointer-events-none absolute end-0 sm:end-1 top-6 h-1.5 w-1.5 rounded-[1px] bg-[var(--pink)]"
                  />
                )}

                {/* Independent breathing report tile with larger, equal-weight sparkline */}
                <div
                  className="df-silo-tile relative flex h-12 sm:h-16 w-full items-center justify-center rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] px-1.5 sm:px-3"
                >
                  <svg
                    className="h-7 w-full max-w-[60px] sm:h-9 overflow-visible"
                    viewBox="0 0 46 26"
                  >
                    <path
                      d={lane.sparkPath}
                      fill="none"
                      stroke={accent}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="df-silo-spark"
                    />
                  </svg>
                </div>

                {/* Lane caption */}
                <div className="mt-3 sm:mt-4 flex min-h-[2.25rem] items-center justify-center text-center">
                  <span className="inline-block px-0.5 text-[11px] sm:text-xs font-semibold leading-snug tracking-tight text-[var(--text-primary)] break-words">
                    {t.diagrams.siloedLanes[lane.id as keyof typeof t.diagrams.siloedLanes] ??
                      lane.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom objective anchor strip */}
        <div className="-mx-6 sm:-mx-9 -mb-6 sm:-mb-9 mt-2 flex items-center justify-center gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-tint)]/55 px-6 sm:px-9 py-4">
          <svg
            width="24"
            height="24"
            viewBox="-14 -14 28 28"
            className="df-silo-ghost shrink-0 overflow-visible"
          >
            <GlowCore
              mode="hollow"
              theme={theme}
              isRunning={!isPaused}
              reducedMotion={reducedMotion}
            />
          </svg>
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
            {t.diagrams.siloedNoObjective}
          </span>
        </div>
      </div>
    </div>
  );
}
