import { useRef } from 'react';
import { getCssToken } from '../../config/brand';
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
}

const LANES: LaneDef[] = [
  {
    id: 'paid',
    label: 'Paid media',
    sparkPath: 'M 4 20 L 14 14 L 22 17 L 32 7 L 42 11',
    durationSec: 4.1,
    delaySec: 0,
    tokenDay: '--blue',
    tokenNight: '--blue-hi',
    showDeadEndPulse: true,
  },
  {
    id: 'seo',
    label: 'SEO',
    sparkPath: 'M 4 22 L 15 19 L 25 12 L 33 14 L 42 6',
    durationSec: 5.3,
    delaySec: 0.7,
    tokenDay: '--purple',
    tokenNight: '--purple-soft',
    showDeadEndPulse: true,
  },
  {
    id: 'content',
    label: 'Content',
    sparkPath: 'M 4 15 L 13 9 L 23 18 L 34 10 L 42 13',
    durationSec: 3.7,
    delaySec: 1.4,
    tokenDay: '--black',
    tokenNight: '--purple-soft',
    showDeadEndPulse: true,
  },
  {
    id: 'website',
    label: 'Website',
    sparkPath: 'M 4 19 L 13 15 L 22 10 L 32 16 L 42 8',
    durationSec: 6.2,
    delaySec: 0.4,
    tokenDay: '--black',
    tokenNight: '--white',
    showDeadEndPulse: true,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    sparkPath: 'M 4 12 L 14 17 L 24 8 L 34 15 L 42 9',
    durationSec: 4.8,
    delaySec: 1.9,
    tokenDay: '--blue',
    tokenNight: '--blue-hi',
    showDeadEndPulse: false,
  },
];

export function SiloedChannelsDiagram() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useTheme();
  const t = useT();
  const reducedMotion = useReducedMotion();
  const hasEntered = useInViewOnce(containerRef, { threshold: 0.35 });
  const inViewActive = useInViewActive(containerRef, { threshold: 0.05 });
  const pageVisible = usePageVisible();

  const isPaused = reducedMotion || !hasEntered || !inViewActive || !pageVisible;
  const wallStroke = theme === 'night' ? 'rgba(244,241,234,0.2)' : 'rgba(1,1,2,0.16)';

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={t.diagrams.siloedAria}
      data-diagram-paused={isPaused ? 'true' : 'false'}
      className="df-card-surface df-ambient df-panel-hairline relative w-full max-w-xl overflow-hidden p-4 sm:p-5 text-[var(--text-primary)]"
    >
      <div aria-hidden="true" className="relative z-10 flex flex-col justify-between gap-4">
        {/* Header bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--text-primary)]">
            {t.diagrams.siloedTitle}
          </span>
          <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-subtle)]">
            {t.diagrams.siloedIllustrative}
          </span>
        </div>

        {/* Five vertical lanes separated by dashed walls */}
        <div className="relative grid grid-cols-5 items-stretch gap-0.5 sm:gap-2 min-h-[118px] sm:min-h-[142px]">
          {/* Vertical dashed divider walls spanning the 4 boundaries */}
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 500 140"
            preserveAspectRatio="none"
          >
            {[100, 200, 300, 400].map((x) => (
              <line
                key={x}
                x1={x}
                y1={4}
                x2={x}
                y2={136}
                stroke={wallStroke}
                strokeWidth="1"
                strokeDasharray="3 5"
              />
            ))}
          </svg>

          {LANES.map((lane, index) => {
            const accent = getCssToken(
              theme === 'night' ? lane.tokenNight : lane.tokenDay,
              theme === 'night' ? '#F4F1EA' : '#010102'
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
                    transform: hasEntered || reducedMotion ? 'translate3d(0,0,0)' : 'translate3d(0,10px,0)',
                    transition: reducedMotion
                      ? 'none'
                      : `opacity 520ms cubic-bezier(0.16, 1, 0.3, 1) ${transitionDelay}, transform 520ms cubic-bezier(0.16, 1, 0.3, 1) ${transitionDelay}`,
                  } as React.CSSProperties
                }
                className="relative flex flex-col items-center justify-between px-0.5 sm:px-1 py-2"
              >
                {/* Dead-end pulse rising toward dashed boundary and fading before crossing */}
                {lane.showDeadEndPulse && (
                  <span
                    className="df-silo-deadend pointer-events-none absolute end-0 sm:end-1.5 top-5 h-1.5 w-1.5 bg-[var(--accent)]"
                  />
                )}

                {/* Independent breathing report tile with micro sparkline */}
                <div
                  className="df-silo-tile relative flex h-8 w-8 sm:h-10 sm:w-14 items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-page)]"
                >
                  <svg
                    className="h-5 w-7 sm:h-7 sm:w-11 overflow-visible"
                    viewBox="0 0 46 26"
                  >
                    <path
                      d={lane.sparkPath}
                      fill="none"
                      stroke={accent}
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="df-silo-spark"
                    />
                  </svg>
                </div>

                {/* Lane caption chip */}
                <div className="mt-2.5 sm:mt-3 flex min-h-[2rem] sm:min-h-[2.1rem] items-center justify-center text-center">
                  <span className="inline-block px-0.5 py-0.5 text-[10.5px] sm:text-[13px] font-semibold leading-tight tracking-tight text-[var(--text-primary)] break-words">
                    {t.diagrams.siloedLanes[lane.id as keyof typeof t.diagrams.siloedLanes] ??
                      lane.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Disconnected bottom objective anchor */}
        <div className="flex items-center justify-center gap-2.5 border-t border-dashed border-[var(--border-strong)] pt-3">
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
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
            {t.diagrams.siloedNoObjective}
          </span>
        </div>
      </div>
    </div>
  );
}
