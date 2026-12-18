import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useT } from '../../i18n/useLanguage';
import { getPortfolioImageUrl } from '../../lib/supabase';
import type { PortfolioItem } from '../../types/cms';
import { ProjectPlate } from '../ui/ResponsiveImage';

interface WorksCarouselProps {
  items: PortfolioItem[];
  disciplineLabelMap: Map<string, string>;
}

export function WorksCarousel({ items, disciplineLabelMap }: WorksCarouselProps) {
  const reducedMotion = useReducedMotion();
  const t = useT();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const proxyRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const rotationRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);

  // Strict Part 4 contract: renders only when 3 or more published items exist.
  const canRender = items.length >= 3;
  const count = items.length;
  const stepDeg = count > 0 ? 360 / count : 0;

  // Preserve circular modulo wraps while tightening visual step to 14deg arc cadence
  const visualArcStepDeg = Math.min(14, count > 0 ? 180 / Math.max(3, count) : 14);

  useEffect(() => {
    if (!canRender || !trackRef.current) return;

    const applyArcTransforms = (angleDeg: number) => {
      const isRtl =
        typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
      const dirSign = isRtl ? -1 : 1;
      const winW = typeof window !== 'undefined' ? window.innerWidth : 1280;
      const arcRadius = winW >= 1024 ? 1100 : winW < 480 ? 440 : 720;

      cardRefs.current.forEach((card, i) => {
        if (!card) return;
        const rawDelta = ((i * stepDeg - angleDeg) % 360 + 540) % 360 - 180;
        const arcSlots = rawDelta / Math.max(1, stepDeg);
        const arcAngleDeg = arcSlots * visualArcStepDeg;
        const rad = (arcAngleDeg * Math.PI) / 180;
        const x = Math.sin(rad) * arcRadius * dirSign;
        const z = (Math.cos(rad) - 1) * (arcRadius * 0.72);
        const rotY = -arcAngleDeg * dirSign;
        const scale = Math.max(0.76, 0.85 + 0.15 * Math.cos(rad));
        const opacity = Math.abs(arcSlots) > 2.6 ? 0.18 : 0.48 + 0.52 * Math.max(0, Math.cos(rad));

        card.style.transition = 'none';
        card.style.transform = `translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        card.style.opacity = opacity.toFixed(2);
        card.style.zIndex = String(Math.round(50 + Math.cos(rad) * 30));
      });

      const norm = (((Math.round(angleDeg / stepDeg) % count) + count) % count);
      setActiveIndex(norm);
    };

    applyArcTransforms(rotationRef.current);

    if (reducedMotion || !proxyRef.current || typeof window === 'undefined') {
      return;
    }

    let disposed = false;
    let draggableInstance: { kill: () => void } | null = null;

    const mountDraggable = async () => {
      try {
        const [gsapMod, dragMod, inertiaMod] = await Promise.all([
          import('gsap'),
          import('gsap/Draggable'),
          import('gsap/InertiaPlugin'),
        ]);
        if (disposed || !proxyRef.current) return;

        const gsap = gsapMod.default;
        const { Draggable } = dragMod;
        const { InertiaPlugin } = inertiaMod;
        gsap.registerPlugin(Draggable, InertiaPlugin);

        const proxy = proxyRef.current;
        const pxPerDeg = 3.2;

        draggableInstance =
          Draggable.create(proxy, {
            trigger: trackRef.current ?? undefined,
            type: 'x',
            inertia: true,
            allowNativeTouchScrolling: true,
            onDrag() {
              const isRtl = document.documentElement.dir === 'rtl';
              const deltaDeg = (this.deltaX / pxPerDeg) * (isRtl ? 1 : -1);
              rotationRef.current += deltaDeg;
              applyArcTransforms(rotationRef.current);
            },
            onThrowUpdate() {
              const isRtl = document.documentElement.dir === 'rtl';
              const deltaDeg = (this.deltaX / pxPerDeg) * (isRtl ? 1 : -1);
              rotationRef.current += deltaDeg;
              applyArcTransforms(rotationRef.current);
            },
            snap: (endVal) => Math.round(endVal / (stepDeg * pxPerDeg)) * (stepDeg * pxPerDeg),
          })[0] ?? null;
      } catch {
        // Fallback to button/keyboard controls cleanly
      }
    };

    void mountDraggable();

    const onResize = () => applyArcTransforms(rotationRef.current);
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      disposed = true;
      window.removeEventListener('resize', onResize);
      draggableInstance?.kill();
    };
  }, [canRender, count, reducedMotion, stepDeg]);

  if (!canRender) return null;

  const rotateBy = (deltaSteps: number) => {
    const nextAngle = rotationRef.current + deltaSteps * stepDeg;
    rotationRef.current = nextAngle;
    const isRtl =
      typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    const dirSign = isRtl ? -1 : 1;
    const winW = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const arcRadius = winW >= 1024 ? 1100 : winW < 480 ? 440 : 720;

    cardRefs.current.forEach((card, i) => {
      if (!card) return;
      const rawDelta = ((i * stepDeg - nextAngle) % 360 + 540) % 360 - 180;
      const arcSlots = rawDelta / Math.max(1, stepDeg);
      const arcAngleDeg = arcSlots * visualArcStepDeg;
      const rad = (arcAngleDeg * Math.PI) / 180;
      const x = Math.sin(rad) * arcRadius * dirSign;
      const z = (Math.cos(rad) - 1) * (arcRadius * 0.72);
      const rotY = -arcAngleDeg * dirSign;
      const scale = Math.max(0.76, 0.85 + 0.15 * Math.cos(rad));
      const opacity = Math.abs(arcSlots) > 2.6 ? 0.18 : 0.48 + 0.52 * Math.max(0, Math.cos(rad));

      card.style.transition = reducedMotion
        ? 'none'
        : 'transform 560ms cubic-bezier(0.16, 1, 0.3, 1), opacity 420ms cubic-bezier(0.22, 1, 0.36, 1)';
      card.style.transform = `translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      card.style.opacity = opacity.toFixed(2);
      card.style.zIndex = String(Math.round(50 + Math.cos(rad) * 30));
    });

    const norm = (((Math.round(nextAngle / stepDeg) % count) + count) % count);
    setActiveIndex(norm);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const isRtl =
      typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      rotateBy(isRtl ? -1 : 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      rotateBy(isRtl ? 1 : -1);
    }
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={t.diagrams.worksAria}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="space-y-6 focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] focus-visible:outline-offset-4"
    >
      <div
        ref={trackRef}
        data-cursor="drag"
        className="relative h-[350px] sm:h-[420px] w-full overflow-hidden flex items-center justify-center cursor-grab active:cursor-grabbing select-none"
        style={{ perspective: '1600px', transformStyle: 'preserve-3d' }}
      >
        <div ref={proxyRef} aria-hidden="true" className="hidden" />
        {items.map((item, idx) => {
          const imgUrl = getPortfolioImageUrl(item.imagePath);
          const disciplineName =
            disciplineLabelMap.get(item.discipline.toLowerCase()) ?? item.discipline;
          const isCurrent = idx === activeIndex;

          return (
            <article
              key={item.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              onClick={() => {
                if (!isCurrent) {
                  let delta = idx - activeIndex;
                  if (delta > count / 2) delta -= count;
                  if (delta < -count / 2) delta += count;
                  rotateBy(delta);
                }
              }}
              className={`absolute w-[min(275px,78vw)] sm:w-[340px] df-card-surface df-ambient overflow-hidden border transition-colors duration-[var(--dur-fast)] ${
                isCurrent
                  ? 'border-[var(--link-accent)] shadow-[var(--shadow-lift)]'
                  : 'border-[var(--border-strong)] shadow-[var(--shadow-subtle)] cursor-pointer'
              }`}
            >
              {imgUrl && (
                <ProjectPlate className="aspect-[4/3] w-full">
                  <img
                    src={imgUrl}
                    alt={item.client ? `${item.title} for ${item.client}` : item.title}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="df-project-plate-img h-full w-full object-cover"
                  />
                </ProjectPlate>
              )}
              <div className="p-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
                  {disciplineName}
                  {item.client ? ` · ${item.client}` : ''}
                </p>
                <h3 className="text-lg font-extrabold tracking-tight text-[var(--text-primary)] truncate">
                  {item.title}
                </h3>
                {item.externalUrl && (
                  <a
                    href={item.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--link-accent)]"
                  >
                    <span>{t.common.viewProject}</span>
                    <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 rtl:-scale-x-100" />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-4">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)] tabular-nums">
          {t.diagrams.worksStatusTemplate
            .replace('{current}', String(activeIndex + 1))
            .replace('{total}', String(count))}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => rotateBy(-1)}
            aria-label={t.diagrams.worksPrevAria}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--pink)] cursor-pointer"
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
          </button>
          <button
            type="button"
            onClick={() => rotateBy(1)}
            aria-label={t.diagrams.worksNextAria}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--pink)] cursor-pointer"
          >
            <ChevronRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
          </button>
        </div>
      </div>
    </div>
  );
}
