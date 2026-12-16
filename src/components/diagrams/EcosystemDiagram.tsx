import { lazy, Suspense, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowRight, ListTree } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useLocalizedData } from '../../i18n/data.ar';
import { useLanguage, useT } from '../../i18n/useLanguage';
import type { EcosystemNode } from '../../types/content';

const DfEcosystemStage3D = lazy(() => import('../three/DfEcosystemStage3D'));

interface EcosystemDiagramProps {
  compact?: boolean;
}

export function EcosystemDiagram({ compact = false }: EcosystemDiagramProps) {
  const { ecosystemNodes } = useLocalizedData();
  const { localePath } = useLanguage();
  const t = useT();

  const [activeId, setActiveId] = useState<string>(ecosystemNodes[0].id);
  const [showListView, setShowListView] = useState(false);
  const [isDesktopPin, setIsDesktopPin] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 && window.innerHeight >= 660 : false
  );

  const reducedMotion = useReducedMotion();
  const pinHostRef = useRef<HTMLDivElement | null>(null);
  const manualPauseUntilRef = useRef(0);
  const nodesRef = useRef(ecosystemNodes);
  nodesRef.current = ecosystemNodes;

  useEffect(() => {
    const update = () => {
      setIsDesktopPin(window.innerWidth >= 1024 && window.innerHeight >= 660);
    };
    update();
    window.addEventListener('resize', update, { passive: true });
    return () => window.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    const handleExternalSelect = (event: Event) => {
      const detail = (event as CustomEvent<{ id?: string }>).detail;
      if (detail?.id && nodesRef.current.some((n) => n.id === detail.id)) {
        manualPauseUntilRef.current = performance.now() + 1400;
        setActiveId(detail.id);
        setShowListView(false);
      }
    };
    window.addEventListener('df:select-ecosystem-node', handleExternalSelect);
    return () => window.removeEventListener('df:select-ecosystem-node', handleExternalSelect);
  }, []);

  // Desktop scroll-pinned sequence: lights up nodes sequentially along the 10-node chain
  useEffect(() => {
    if (reducedMotion || !isDesktopPin || showListView || !pinHostRef.current || typeof window === 'undefined') {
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
        if (disposed || !pinHostRef.current) return;

        const gsap = gsapMod.default;
        const { ScrollTrigger } = stMod;
        gsap.registerPlugin(ScrollTrigger);

        trigger = ScrollTrigger.create({
          trigger: pinHostRef.current,
          start: 'top top+=96',
          end: '+=1100',
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          scrub: true,
          onUpdate: (self) => {
            if (performance.now() < manualPauseUntilRef.current) return;
            const list = nodesRef.current;
            const rawIdx = Math.min(
              list.length - 1,
              Math.max(0, Math.floor(self.progress * list.length))
            );
            const targetId = list[rawIdx]?.id;
            if (targetId) {
              setActiveId((prev) => (prev !== targetId ? targetId : prev));
            }
          },
        });
      } catch {
        // Ignore if dynamic GSAP load fails; manual interactions still work
      }
    };

    rafId = window.requestAnimationFrame(() => {
      rafId = 0;
      if (!disposed) void mount();
    });

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      trigger?.kill();
    };
  }, [isDesktopPin, reducedMotion, showListView]);

  const activeIndex = ecosystemNodes.findIndex((n) => n.id === activeId);
  const safeIndex = activeIndex >= 0 ? activeIndex : 0;
  const activeNode: EcosystemNode = ecosystemNodes[safeIndex] ?? ecosystemNodes[0];

  const selectManually = (id: string) => {
    manualPauseUntilRef.current = performance.now() + 1400;
    setActiveId(id);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const isRtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    const nextKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const prevKey = isRtl ? 'ArrowRight' : 'ArrowLeft';

    if (event.key === nextKey || event.key === 'ArrowDown') {
      event.preventDefault();
      const next = (index + 1) % ecosystemNodes.length;
      selectManually(ecosystemNodes[next].id);
      document.getElementById(`eco-node-${ecosystemNodes[next].id}`)?.focus();
    } else if (event.key === prevKey || event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = (index - 1 + ecosystemNodes.length) % ecosystemNodes.length;
      selectManually(ecosystemNodes[prev].id);
      document.getElementById(`eco-node-${ecosystemNodes[prev].id}`)?.focus();
    } else if (event.key === 'Escape') {
      selectManually(ecosystemNodes[0].id);
    }
  };

  return (
    <div
      ref={pinHostRef}
      data-gsap-pinned={isDesktopPin && !reducedMotion && !showListView ? 'true' : undefined}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
          <span className="inline-block h-2.5 w-2.5 bg-[var(--accent)] ltr:-skew-x-12" aria-hidden="true" />
          <span>{t.diagrams.ecosystemFixedAnchor}</span>
        </div>

        <button
          type="button"
          onClick={() => setShowListView((v) => !v)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[11px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--link-accent)] hover:text-[var(--link-accent)] df-interactive"
        >
          <ListTree aria-hidden="true" className="h-4 w-4" />
          <span>{showListView ? t.diagrams.ecosystemChainView : t.diagrams.ecosystemListView}</span>
        </button>
      </div>

      {showListView ? (
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {ecosystemNodes.map((node) => (
            <li key={node.id} className="df-card-surface df-ambient p-4">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">{node.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">{node.summary}</p>
            </li>
          ))}
        </ol>
      ) : (
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Desktop 3D Ecosystem Stage + Connected Chain / Mobile Vertical Stepped Path */}
          <div className="lg:col-span-7">
            <div
              className="hidden md:block relative df-card-surface df-ambient p-5 sm:p-6 space-y-4"
              role="group"
              aria-label={t.diagrams.ecosystemChainAria}
            >
              {(() => {
                const svgRailFallback = (
                  <svg
                    aria-hidden="true"
                    className="w-full h-14 mb-2 rtl:-scale-x-100"
                    viewBox="0 0 800 56"
                    preserveAspectRatio="none"
                  >
                    <defs>
                      <linearGradient id="df-eco-line-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="var(--link-accent)" />
                        <stop offset="100%" stopColor="var(--accent)" />
                      </linearGradient>
                    </defs>
                    <line
                      x1="36"
                      y1="42"
                      x2="764"
                      y2="14"
                      stroke="var(--text-primary)"
                      strokeOpacity="0.2"
                      strokeWidth="2"
                    />
                    <line
                      x1="36"
                      y1="42"
                      x2={36 + (safeIndex / 9) * 728}
                      y2={42 - (safeIndex / 9) * 28}
                      stroke="url(#df-eco-line-grad)"
                      strokeWidth="3"
                    />
                    {ecosystemNodes.map((node, idx) => {
                      const cx = 36 + (idx / 9) * 728;
                      const cy = 42 - (idx / 9) * 28;
                      const isCurrent = node.id === activeNode.id;
                      const isLit = idx <= safeIndex;
                      const isAnchor = idx === 0;
                      return (
                        <rect
                          key={node.id}
                          x={cx - (isCurrent ? 6 : 4)}
                          y={cy - (isCurrent ? 6 : 4)}
                          width={isCurrent ? 12 : 8}
                          height={isCurrent ? 12 : 8}
                          fill={
                            isAnchor || isLit
                              ? 'var(--link-accent)'
                              : 'var(--text-primary)'
                          }
                          fillOpacity={isCurrent ? 1 : isLit ? 0.72 : 0.34}
                        />
                      );
                    })}
                  </svg>
                );

                return (
                  <Suspense fallback={svgRailFallback}>
                    <DfEcosystemStage3D
                      nodes={ecosystemNodes}
                      activeId={activeNode.id}
                      onSelectNode={selectManually}
                      fallback={svgRailFallback}
                      className={compact ? 'h-[220px] lg:h-[250px] w-full' : 'h-[250px] lg:h-[280px] w-full'}
                    />
                  </Suspense>
                );
              })()}

              {/* 10 Nodes arranged in 2 rows of 5 */}
              <div className="grid grid-cols-5 gap-2.5">
                {ecosystemNodes.map((node, index) => {
                  const isSelected = node.id === activeNode.id;
                  const isNeighbor = Math.abs(index - safeIndex) === 1 || index === 0;
                  return (
                    <button
                      key={node.id}
                      id={`eco-node-${node.id}`}
                      type="button"
                      data-spotlight=""
                      onClick={() => selectManually(node.id)}
                      onMouseEnter={() => selectManually(node.id)}
                      onFocus={() => selectManually(node.id)}
                      onKeyDown={(e) => handleKeyDown(e, index)}
                      aria-pressed={isSelected}
                      className={`group text-start p-3 rounded-[10px] border min-h-[84px] flex flex-col justify-between df-interactive ${
                        isSelected
                          ? 'border-[var(--link-accent)] bg-[var(--bg-card-active)] text-[var(--text-on-card-active)] shadow-sm'
                          : isNeighbor
                            ? 'border-[var(--border-strong)] bg-[var(--bg-page)] text-[var(--text-primary)] hover:border-[var(--link-accent)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-tint)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span className="flex items-center justify-between text-[12px] font-semibold uppercase tracking-[0.1em]">
                        <span
                          className={
                            isSelected ? 'text-[var(--white)]/80' : 'text-[var(--text-subtle)]'
                          }
                        >
                          {index === 0
                            ? t.diagrams.ecosystemAnchorLabel
                            : `${t.diagrams.ecosystemStepPrefix} ${node.order}`}
                        </span>
                        {index === 0 && (
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 bg-[var(--accent)] ltr:-skew-x-12"
                            title={t.diagrams.ecosystemObjectiveAnchor}
                          />
                        )}
                      </span>
                      <span className="mt-2 block text-xs font-bold leading-snug">
                        {node.shortTitle}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="mt-4 text-xs text-[var(--text-muted)]">
                {t.diagrams.ecosystemHelper}
              </p>
            </div>

            {/* Mobile Vertical Stepped Accordion */}
            <div className="md:hidden space-y-2">
              {ecosystemNodes.map((node, index) => {
                const isSelected = node.id === activeNode.id;
                const panelId = `eco-mobile-panel-${node.id}`;
                return (
                  <div key={node.id} className="space-y-2">
                    <button
                      type="button"
                      onClick={() => selectManually(node.id)}
                      aria-expanded={isSelected}
                      aria-controls={panelId}
                      className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-start rounded-[11px] border min-h-[48px] df-interactive ${
                        isSelected
                          ? 'border-[var(--text-primary)] bg-[var(--bg-card-active)] text-[var(--text-on-card-active)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span className="text-sm font-bold">{node.title}</span>
                      </span>
                      <span className="text-xs opacity-75 shrink-0">
                        {isSelected
                          ? t.diagrams.ecosystemActive
                          : index === 0
                            ? t.diagrams.ecosystemAnchorLabel
                            : t.diagrams.ecosystemInspect}
                      </span>
                    </button>

                    {isSelected && (
                      <div
                        id={panelId}
                        aria-live="polite"
                        className="df-card-surface df-panel-hairline p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                          <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--text-muted)] tabular-nums">
                            {t.diagrams.ecosystemNodeOf.replace('{n}', String(node.order))}
                          </span>
                          <span className="text-xs font-semibold text-[var(--text-muted)]">
                            {node.order === 1
                              ? t.diagrams.ecosystemObjectiveAnchor
                              : `${t.diagrams.ecosystemConnectedTo} ${ecosystemNodes[node.order - 2]?.shortTitle}`}
                          </span>
                        </div>

                        <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                          {node.summary}
                        </p>

                        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 border-y border-[var(--border-subtle)] py-3">
                          {node.items.map((item) => (
                            <li
                              key={item}
                              className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]"
                            >
                              <span aria-hidden="true" className="h-1.5 w-1.5 bg-[var(--text-primary)]" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>

                        <p className="text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
                          {node.closingLine}
                        </p>

                        {node.linkTo && (
                          <div className="pt-1">
                            <Link
                              to={localePath(node.linkTo.path)}
                              className="inline-flex min-h-[44px] py-2 items-center gap-2 text-sm font-bold text-[var(--link-accent)] df-link-sweep"
                            >
                              <span>{node.linkTo.label}</span>
                              <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
                            </Link>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Desktop Detail Panel */}
          <div
            aria-live="polite"
            className={`hidden md:block lg:col-span-5 df-card-surface df-ambient df-panel-hairline ${
              compact ? 'p-6' : 'p-7 sm:p-8'
            }`}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
              <span className="df-ambient-eyebrow text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)] tabular-nums">
                {t.diagrams.ecosystemNodeOf.replace('{n}', String(activeNode.order))}
              </span>
              <span className="text-xs font-semibold text-[var(--text-muted)]">
                {activeNode.order === 1
                  ? t.diagrams.ecosystemObjectiveAnchor
                  : `${t.diagrams.ecosystemConnectedTo} ${ecosystemNodes[activeNode.order - 2]?.shortTitle}`}
              </span>
            </div>

            <h3 className="mt-5 text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
              {activeNode.title}
            </h3>
            <p className="mt-3 text-base leading-relaxed text-[var(--text-primary)]">
              {activeNode.summary}
            </p>

            <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-y border-[var(--border-subtle)] py-4">
              {activeNode.items.map((item) => (
                <li
                  key={item}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]"
                >
                  <span aria-hidden="true" className="h-1.5 w-1.5 bg-[var(--text-primary)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <p className="mt-4 text-sm font-semibold text-[var(--text-primary)]">
              {activeNode.closingLine}
            </p>

            {activeNode.linkTo && (
              <div className="mt-5">
                <Link
                  to={localePath(activeNode.linkTo.path)}
                  className="inline-flex min-h-[44px] py-2 items-center gap-2 text-sm font-bold text-[var(--link-accent)] df-link-sweep"
                >
                  <span>{activeNode.linkTo.label}</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
