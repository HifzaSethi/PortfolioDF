import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useLocalizedData } from '../../i18n/data.ar';
import { useT } from '../../i18n/useLanguage';
import { getPortfolioImageUrl } from '../../lib/supabase';

type FilmTransitionType = 'wipe' | 'push' | 'letterbox' | 'lightleak' | 'whip';

const TRANSITION_ORDER: FilmTransitionType[] = [
  'wipe',
  'push',
  'letterbox',
  'lightleak',
  'whip',
];

export function StudioCinema() {
  const reducedMotion = useReducedMotion();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [transitionType, setTransitionType] = useState<FilmTransitionType>('wipe');
  const [transitionSeed, setTransitionSeed] = useState(0);

  const [userPaused, setUserPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocusWithin, setHasFocusWithin] = useState(false);
  const [isOffscreen, setIsOffscreen] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);

  const { portfolioItems } = useContent();
  const { studioDisciplines } = useLocalizedData();
  const t = useT();
  const disciplines = studioDisciplines;
  const total = Math.max(1, disciplines.length);
  const safeIndex = activeIndex % total;
  const activeDiscipline = disciplines[safeIndex] ?? disciplines[0];
  const prevDiscipline =
    prevIndex !== null && prevIndex !== safeIndex
      ? disciplines[prevIndex] ?? null
      : null;

  const resolveDisciplineSrc = (disc: (typeof disciplines)[number] | null) => {
    if (!disc) return null;
    if (disc.image?.src) return disc.image.src;
    const match = portfolioItems.find(
      (item) =>
        item.discipline.toLowerCase() === disc.id.toLowerCase() ||
        item.discipline.toLowerCase() === disc.title.toLowerCase()
    );
    return match ? getPortfolioImageUrl(match.imagePath) : null;
  };

  const isPlaying =
    !reducedMotion &&
    !userPaused &&
    !isHovered &&
    !hasFocusWithin &&
    !isOffscreen &&
    !isTabHidden;

  const goToIndex = useCallback(
    (nextIdx: number) => {
      const normalized = ((nextIdx % total) + total) % total;
      if (normalized === activeIndex) return;

      setPrevIndex(activeIndex);
      setActiveIndex(normalized);
      setTransitionType((prevType) => {
        const curPos = TRANSITION_ORDER.indexOf(prevType);
        const nextType = TRANSITION_ORDER[(curPos + 1) % TRANSITION_ORDER.length];
        return nextType;
      });
      setTransitionSeed((s) => s + 1);
    },
    [activeIndex, total]
  );

  useEffect(() => {
    const host = rootRef.current;
    const onVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);

    let observer: IntersectionObserver | null = null;
    if (host && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        ([entry]) => setIsOffscreen(!(entry?.isIntersecting ?? true)),
        { threshold: 0.15 }
      );
      observer.observe(host);
    }

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setTimeout(() => {
      goToIndex(activeIndex + 1);
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [activeIndex, goToIndex, isPlaying]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const isRtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goToIndex(activeIndex + (isRtl ? -1 : 1));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goToIndex(activeIndex + (isRtl ? 1 : -1));
    }
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const isRtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      const goForward = isRtl ? dx > 0 : dx < 0;
      goToIndex(activeIndex + (goForward ? 1 : -1));
    }
  };

  const incomingClass =
    transitionSeed === 0
      ? ''
      : transitionType === 'wipe'
        ? 'df-cinema-in-wipe'
        : transitionType === 'push'
          ? 'df-cinema-in-push'
          : transitionType === 'whip'
            ? 'df-cinema-in-whip'
            : 'df-cinema-in-cross';

  const outgoingClass =
    transitionSeed === 0
      ? ''
      : transitionType === 'whip'
        ? 'df-cinema-out-whip'
        : 'df-cinema-out-fade';

  const activeSrc = resolveDisciplineSrc(activeDiscipline);
  const prevSrc = prevDiscipline ? resolveDisciplineSrc(prevDiscipline) : null;

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={t.diagrams.studioReelAria}
      tabIndex={0}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setHasFocusWithin(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setHasFocusWithin(false);
        }
      }}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="space-y-4 [perspective:1400px] focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] focus-visible:outline-offset-4"
    >
      <div
        className="relative overflow-hidden rounded-[12px] border border-[var(--border-dark-strong)] bg-[var(--black)] transition-[transform,border-color,box-shadow] duration-[var(--dur-slow)] ease-[var(--ease-out)] hover:border-[var(--purple)]/70 hover:shadow-[var(--shadow-lift)]"
        aria-live="off"
      >
        <div className="relative overflow-hidden aspect-video lg:aspect-[21/9]">
          {prevDiscipline && prevSrc && (
            <div
              key={`out-${prevDiscipline.id}-${transitionSeed}`}
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 ${outgoingClass}`}
            >
              <img
                src={prevSrc}
                srcSet={prevDiscipline.image?.srcSet}
                sizes={prevDiscipline.image?.sizes}
                alt=""
                loading="lazy"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          )}

          <div
            key={`in-${activeDiscipline.id}-${transitionSeed}`}
            role="group"
            aria-roledescription="slide"
            aria-label={`${safeIndex + 1} / ${total}: ${activeDiscipline.title}`}
            className={`relative h-full w-full ${incomingClass}`}
          >
            {activeSrc ? (
              <img
                src={activeSrc}
                srcSet={activeDiscipline.image?.srcSet}
                sizes={activeDiscipline.image?.sizes}
                alt={activeDiscipline.altText}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="df-mesh flex h-full w-full items-start justify-between p-6 sm:p-10">
                <p className="relative z-10 max-w-xl text-sm sm:text-base leading-relaxed text-[var(--white)]/85">
                  {activeDiscipline.shotDescription}
                </p>
              </div>
            )}
          </div>

          {transitionSeed > 0 && transitionType === 'letterbox' && !reducedMotion && (
            <>
              <div
                key={`lb-top-${transitionSeed}`}
                aria-hidden="true"
                className="df-cinema-letterbox-bar pointer-events-none absolute inset-x-0 top-0 z-20 h-[14%] origin-top bg-[var(--black)]"
              />
              <div
                key={`lb-bot-${transitionSeed}`}
                aria-hidden="true"
                className="df-cinema-letterbox-bar pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[14%] origin-bottom bg-[var(--black)]"
              />
            </>
          )}

          <div
            aria-hidden="true"
            className="df-film-grain pointer-events-none absolute inset-0 z-20"
          />
        </div>

        <div className="relative sm:pointer-events-none sm:absolute sm:inset-x-0 sm:bottom-0 z-30 border-t border-[var(--border-dark)] sm:border-t-0 bg-[var(--black)] sm:bg-transparent sm:bg-gradient-to-t sm:from-[#010102]/95 sm:via-[#010102]/70 sm:to-transparent p-4 sm:p-8 sm:pt-16 text-[var(--white)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--eyebrow-accent)] tabular-nums">
              {activeDiscipline.title}
            </p>
            <p className="hidden sm:block text-xs font-semibold uppercase tracking-[0.16em] text-[var(--white)]/65 tabular-nums">
              {t.diagrams.studioReelLabel}
            </p>
          </div>

          <div
            key={`text-${activeDiscipline.id}-${transitionSeed}`}
            className="mt-2 max-w-3xl space-y-1.5"
          >
            <div className="overflow-hidden">
              <h3 className="df-line-mask-rise text-xl sm:text-4xl font-extrabold tracking-tight text-[var(--white)]">
                {activeDiscipline.title}
              </h3>
            </div>
            <div className="overflow-hidden">
              <p className="df-line-mask-rise text-xs sm:text-base font-medium text-[var(--white)]/88">
                {activeDiscipline.tagline}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div
          className="grid grid-cols-6 w-full sm:w-auto sm:flex sm:items-center sm:gap-2"
          role="tablist"
          aria-label={t.diagrams.studioReelTabsAria}
        >
          {disciplines.map((disc, idx) => {
            const isCurrent = idx === safeIndex;
            return (
              <button
                key={disc.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                aria-label={`${disc.title} (${idx + 1} / ${total})`}
                onClick={() => goToIndex(idx)}
                className="group flex h-11 min-w-[44px] items-center justify-center px-1 sm:px-1.5 cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className={`block h-2 transition-[width,background-color] duration-[var(--dur-base)] ease-[var(--ease-out)] ${
                    isCurrent
                      ? 'w-7 sm:w-9 bg-[var(--pink)]'
                      : 'w-4 sm:w-5 bg-[var(--border-strong)] group-hover:bg-[var(--link-accent)]'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setUserPaused((p) => !p)}
            aria-pressed={userPaused}
            aria-label={userPaused ? t.diagrams.studioPlayReel : t.diagrams.studioPauseReel}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[var(--text-primary)] df-interactive hover:border-[var(--link-accent)] cursor-pointer"
          >
            {userPaused ? (
              <>
                <Play aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{t.diagrams.studioPlay}</span>
              </>
            ) : (
              <>
                <Pause aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{t.diagrams.studioPause}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => goToIndex(activeIndex - 1)}
            aria-label={t.diagrams.studioPrevScene}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] df-interactive hover:border-[var(--link-accent)] cursor-pointer"
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
          </button>

          <button
            type="button"
            onClick={() => goToIndex(activeIndex + 1)}
            aria-label={t.diagrams.studioNextScene}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] df-interactive hover:border-[var(--link-accent)] cursor-pointer"
          >
            <ChevronRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
          </button>
        </div>
      </div>
    </div>
  );
}
