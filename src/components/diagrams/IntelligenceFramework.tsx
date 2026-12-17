import { lazy, Suspense, useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { SHOW_TM } from '../../config/brand';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useLocalizedData } from '../../i18n/data.ar';
import { useT } from '../../i18n/useLanguage';
import { IntelligenceTransform, type TransformMode } from './IntelligenceTransform';

const DfPipelineStage3D = lazy(() => import('../three/DfPipelineStage3D'));

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

const STAGE_TARGETS = [0.12, 0.37, 0.62, 0.88];

export function IntelligenceFramework() {
  const { intelligenceStages, isAr } = useLocalizedData();
  const t = useT();
  const stagesRef = useRef(intelligenceStages);
  stagesRef.current = intelligenceStages;
  const reducedMotion = useReducedMotion();
  const [isScrubViewport, setIsScrubViewport] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.innerWidth >= 1024 && window.innerHeight >= 680
      : true
  );

  useEffect(() => {
    const checkViewport = () => {
      setIsScrubViewport(window.innerWidth >= 1024 && window.innerHeight >= 680);
    };
    window.addEventListener('resize', checkViewport, { passive: true });
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  const transformMode: TransformMode = reducedMotion
    ? 'reduced'
    : isScrubViewport
      ? 'scrub'
      : 'autoplay';

  const [activeIndex, setActiveIndex] = useState(0);
  const [replayNonce, setReplayNonce] = useState(0);
  const [cometBurst, setCometBurst] = useState(false);

  const stickyStageRef = useRef<HTMLDivElement | null>(null);
  const scrollTriggerRef = useRef<{ start: number; end: number; kill: () => void } | null>(null);
  const progressRef = useRef<number>(0.12);
  const railActiveRef = useRef<SVGLineElement | null>(null);
  const cometRef = useRef<SVGCircleElement | null>(null);
  const cometHaloRef = useRef<SVGCircleElement | null>(null);
  const scrollAnimRafRef = useRef<number>(0);
  const manualOverrideRef = useRef<boolean>(false);

  const syncRailToProgress = useCallback((p: number) => {
    const clamped = Math.max(0, Math.min(1, p));
    const cx = 100 + clamped * 600;
    if (railActiveRef.current) {
      railActiveRef.current.setAttribute('x2', cx.toFixed(1));
    }
    if (cometRef.current) {
      cometRef.current.setAttribute('cx', cx.toFixed(1));
    }
    if (cometHaloRef.current) {
      cometHaloRef.current.setAttribute('cx', cx.toFixed(1));
    }
  }, []);

  // Pulse comet once whenever activeIndex changes
  useEffect(() => {
    if (reducedMotion) return;
    setCometBurst(true);
    const id = window.setTimeout(() => setCometBurst(false), 420);
    return () => window.clearTimeout(id);
  }, [activeIndex, reducedMotion]);

  const manualPauseUntilRef = useRef(0);

  // Desktop GSAP ScrollTrigger pinning + scroll scrub (Data -> Context -> Intelligence -> Action)
  useEffect(() => {
    if (transformMode !== 'scrub' || !stickyStageRef.current || typeof window === 'undefined') {
      scrollTriggerRef.current = null;
      return;
    }

    let disposed = false;
    let rafId = 0;

    const mount = async () => {
      try {
        const [gsapMod, stMod] = await Promise.all([
          import('gsap'),
          import('gsap/ScrollTrigger'),
        ]);
        if (disposed || !stickyStageRef.current) return;

        const gsap = gsapMod.default;
        const { ScrollTrigger } = stMod;
        gsap.registerPlugin(ScrollTrigger);

        const st = ScrollTrigger.create({
          trigger: stickyStageRef.current,
          start: 'top top+=88',
          end: '+=1500',
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          scrub: true,
          onUpdate: (self) => {
            if (performance.now() < manualPauseUntilRef.current || manualOverrideRef.current) {
              return;
            }
            const p = self.progress;
            progressRef.current = p;
            syncRailToProgress(p);

            const stages = stagesRef.current;
            const idx = Math.min(
              stages.length - 1,
              Math.max(0, Math.floor(p * stages.length))
            );
            setActiveIndex((prev) => (prev !== idx ? idx : prev));
          },
        });
        scrollTriggerRef.current = st;
      } catch {
        // Fallback silently
      }
    };

    rafId = window.requestAnimationFrame(() => {
      rafId = 0;
      if (!disposed) void mount();
    });

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      scrollTriggerRef.current?.kill();
      scrollTriggerRef.current = null;
    };
  }, [transformMode, syncRailToProgress]);

  // Cancel smooth stage-jump animation on user input
  useEffect(() => {
    const cancelScrollAnim = () => {
      if (scrollAnimRafRef.current) {
        window.cancelAnimationFrame(scrollAnimRafRef.current);
        scrollAnimRafRef.current = 0;
        manualOverrideRef.current = false;
      }
    };
    window.addEventListener('wheel', cancelScrollAnim, { passive: true });
    window.addEventListener('touchstart', cancelScrollAnim, { passive: true });
    return () => {
      cancelScrollAnim();
      window.removeEventListener('wheel', cancelScrollAnim);
      window.removeEventListener('touchstart', cancelScrollAnim);
    };
  }, []);

  const selectStage = useCallback(
    (index: number) => {
      const clampedIdx = Math.max(0, Math.min(stagesRef.current.length - 1, index));
      const targetP = STAGE_TARGETS[clampedIdx] ?? 0.12;
      manualPauseUntilRef.current = performance.now() + 1400;
      setActiveIndex(clampedIdx);

      if (reducedMotion) {
        progressRef.current = targetP;
        syncRailToProgress(targetP);
        return;
      }

      if (scrollAnimRafRef.current) {
        window.cancelAnimationFrame(scrollAnimRafRef.current);
      }
      const startP = progressRef.current;
      const startTime = performance.now();
      const duration = 520;
      const stepToStage = (now: number) => {
        const rawT = Math.min(1, (now - startTime) / duration);
        const eased = easeInOutCubic(rawT);
        const curr = startP + (targetP - startP) * eased;
        progressRef.current = curr;
        syncRailToProgress(curr);
        if (rawT < 1) {
          scrollAnimRafRef.current = window.requestAnimationFrame(stepToStage);
        } else {
          scrollAnimRafRef.current = 0;
        }
      };
      scrollAnimRafRef.current = window.requestAnimationFrame(stepToStage);
    },
    [reducedMotion, syncRailToProgress]
  );

  const handleAutoplayAdvance = useCallback(
    (p: number) => {
      syncRailToProgress(p);
      const stages = stagesRef.current;
      const idx = Math.min(
        stages.length - 1,
        Math.max(0, Math.floor(p * stages.length))
      );
      setActiveIndex((prev) => (prev !== idx ? idx : prev));
    },
    [syncRailToProgress]
  );

  const handleReplay = useCallback(() => {
    progressRef.current = 0;
    syncRailToProgress(0);
    setActiveIndex(0);
    setReplayNonce((n) => n + 1);
  }, [syncRailToProgress]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const isRtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    const nextKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const prevKey = isRtl ? 'ArrowRight' : 'ArrowLeft';
    const len = intelligenceStages.length;

    let target: number | null = null;
    if (event.key === nextKey || event.key === 'ArrowDown') {
      target = (idx + 1) % len;
    } else if (event.key === prevKey || event.key === 'ArrowUp') {
      target = (idx - 1 + len) % len;
    } else if (event.key === 'Home') {
      target = 0;
    } else if (event.key === 'End') {
      target = len - 1;
    }

    if (target !== null) {
      event.preventDefault();
      selectStage(target);
      document.getElementById(`intel-stage-${intelligenceStages[target].id}`)?.focus();
    }
  };

  useEffect(() => {
    if (reducedMotion) {
      syncRailToProgress(STAGE_TARGETS[activeIndex] ?? 0.12);
    }
  }, [activeIndex, reducedMotion, syncRailToProgress]);

  const current = intelligenceStages[activeIndex] ?? intelligenceStages[0];
  const isScrubbing = transformMode === 'scrub';

  return (
    <div
      ref={stickyStageRef}
      data-gsap-pinned={isScrubbing ? 'true' : undefined}
      className="relative space-y-5 sm:space-y-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--eyebrow-accent)]">
            {isAr
              ? t.diagrams.intelligenceFrameworkEyebrow
              : SHOW_TM
                ? 'THE DF. INTELLIGENCE FRAMEWORK™'
                : 'THE DF. INTELLIGENCE FRAMEWORK'}
          </p>
          <h2 className="mt-1.5 max-w-2xl text-lg font-semibold text-[var(--white)]">
            {t.diagrams.intelligenceFrameworkTitle}
          </h2>
        </div>
        <p className="text-xs max-w-sm text-[var(--on-dark-muted)]">
          {t.diagrams.intelligenceFrameworkDesc}
        </p>
      </div>

      {/* Interactive 3D Intelligence Pipeline Stage (with Canvas 2D fallback on low-power devices) */}
      {(() => {
        const canvasFallback = (
          <IntelligenceTransform
            mode={transformMode}
            activeIndex={activeIndex}
            progressRef={progressRef}
            replayNonce={replayNonce}
            onAutoplayAdvance={handleAutoplayAdvance}
            onSelectStage={selectStage}
            onReplay={handleReplay}
          />
        );

        return (
          <Suspense fallback={canvasFallback}>
            <DfPipelineStage3D
              stages={intelligenceStages}
              activeIndex={activeIndex}
              onSelectStage={selectStage}
              fallback={canvasFallback}
              className="h-[270px] sm:h-[320px] lg:h-[360px] w-full"
            />
          </Suspense>
        );
      })()}

      {/* Connected Stage SVG Rail & Travelling Light Comet */}
      <div className="hidden md:block mb-1 px-6" aria-hidden="true">
        <svg className="w-full h-5 overflow-visible rtl:-scale-x-100" viewBox="0 0 800 20" preserveAspectRatio="none">
          <defs>
            <linearGradient id="df-rail-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--purple-soft)" />
              <stop offset="52%" stopColor="var(--blue-hi)" />
              <stop offset="100%" stopColor="var(--white)" />
            </linearGradient>
          </defs>
          <line
            x1="100"
            y1="10"
            x2="700"
            y2="10"
            stroke="rgba(193,193,193,0.22)"
            strokeWidth="2"
          />
          <line
            ref={railActiveRef}
            x1="100"
            y1="10"
            x2="172"
            y2="10"
            stroke="url(#df-rail-grad)"
            strokeWidth="2.5"
          />
          {intelligenceStages.map((st, idx) => {
            const cx = 100 + idx * 200;
            const isPast = idx < activeIndex;
            const isCurr = idx === activeIndex;
            return (
              <circle
                key={st.id}
                cx={cx}
                cy="10"
                r={isCurr ? 5 : 3.5}
                fill={
                  isCurr ? 'var(--purple)' : isPast ? 'var(--blue-hi)' : 'rgba(244,241,234,0.34)'
                }
                fillOpacity={isCurr ? 1 : isPast ? 0.85 : 0.45}
              />
            );
          })}
          {!reducedMotion && (
            <>
              <circle
                ref={cometHaloRef}
                cx="172"
                cy="10"
                r={cometBurst ? 13 : 8}
                fill="var(--purple-soft)"
                fillOpacity={cometBurst ? 0.46 : 0.24}
                style={{ transition: 'r 260ms ease, fill-opacity 260ms ease' }}
              />
              <circle ref={cometRef} cx="172" cy="10" r="4" fill="var(--white)" />
            </>
          )}
        </svg>
      </div>

      {/* 4-Stage Interactive Sequence */}
      <div
        role="tablist"
        aria-label={t.diagrams.intelligenceStagesAria}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {intelligenceStages.map((stage, idx) => {
          const isActive = idx === activeIndex;
          const isCompleted = idx < activeIndex;
          return (
            <button
              key={stage.id}
              id={`intel-stage-${stage.id}`}
              role="tab"
              type="button"
              aria-selected={isActive}
              aria-controls="intel-stage-panel"
              tabIndex={isActive ? 0 : -1}
              onClick={() => selectStage(idx)}
              onMouseEnter={() => selectStage(idx)}
              onFocus={() => selectStage(idx)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              data-spotlight=""
              className={`group relative text-start p-4 sm:p-5 df-interactive df-glass-dark transition-[opacity,border-color,background-color] duration-[var(--dur-fast)] ease-[var(--ease-out)] ${
                isActive
                  ? 'border-[var(--purple)] bg-[rgba(179,79,255,0.14)] opacity-100'
                  : isCompleted
                    ? 'opacity-82 hover:opacity-100 border-[var(--eyebrow-blue)]/45'
                    : 'opacity-55 hover:opacity-90'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] tabular-nums">
                <span
                  className={
                    isActive
                      ? 'text-[var(--eyebrow-accent)]'
                      : isCompleted
                        ? 'text-[var(--eyebrow-blue)]'
                        : 'text-[var(--on-dark-subtle)]'
                  }
                >
                  {t.diagrams.intelligenceStageLabel} {idx + 1}
                </span>
                <span
                  className={`h-1.5 w-4 ${
                    isActive
                      ? 'df-gradient-accent'
                      : isCompleted
                        ? 'bg-[var(--eyebrow-blue)]/75'
                        : 'bg-[var(--on-dark-subtle)]/30'
                  }`}
                  aria-hidden="true"
                />
              </div>

              <p className="mt-3 text-lg sm:text-xl font-extrabold tracking-tight text-[var(--white)]">
                {stage.label}
              </p>
              <p
                className={`mt-1 text-xs sm:text-sm font-semibold ${
                  isActive ? 'text-[var(--white)]/90' : 'text-[var(--on-dark-muted)]'
                }`}
              >
                {stage.question}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Stage Detail (Scroll + Keyboard Driven) */}
      <div
        id="intel-stage-panel"
        role="tabpanel"
        aria-live="polite"
        className="df-glass-dark p-4 sm:p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-4 overflow-hidden"
      >
        <div key={current.id} className="df-panel-crossfade space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--eyebrow-accent)]">
            {t.diagrams.intelligenceStageOf
              .replace('{n}', String(activeIndex + 1))
              .replace('{total}', String(intelligenceStages.length))}{' '}
            · {current.label}
          </p>
          <h3 className="text-xl sm:text-2xl font-bold text-[var(--white)]">
            {current.question}
          </h3>
          <p className="text-sm sm:text-base leading-relaxed text-[var(--on-dark-muted)]">
            {current.explanation}
          </p>
        </div>

        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--on-dark-subtle)] shrink-0">
          {isScrubbing ? t.diagrams.intelligenceScrubHint : t.diagrams.intelligenceSelectHint}
        </p>
      </div>
    </div>
  );
}
