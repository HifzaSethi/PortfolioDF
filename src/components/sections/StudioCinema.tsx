import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { getPortfolioImageUrl } from '../../lib/supabase';
import { ImageSlot } from '../brand/ImageSlot';
import { renderStudioArtwork } from '../brand/slotArtwork';

type FilmTransitionType = 'wipe' | 'push' | 'letterbox' | 'lightleak' | 'whip';

const TRANSITION_ORDER: FilmTransitionType[] = [
  'wipe',
  'push',
  'letterbox',
  'lightleak',
  'whip',
];

export const SCENE_GRADIENTS: Record<string, string> = {
  copywriting:
    'radial-gradient(circle at 22% 78%, rgba(179,79,255,0.62) 0%, transparent 56%), radial-gradient(circle at 80% 24%, rgba(226,51,137,0.44) 0%, transparent 52%), linear-gradient(135deg, #010102 0%, #150821 100%)',
  photography:
    'radial-gradient(circle at 76% 32%, rgba(0,87,255,0.58) 0%, transparent 54%), radial-gradient(circle at 24% 72%, rgba(179,79,255,0.5) 0%, transparent 54%), linear-gradient(135deg, #010102 0%, #07132c 100%)',
  videography:
    'radial-gradient(circle at 30% 34%, rgba(226,51,137,0.62) 0%, transparent 56%), radial-gradient(circle at 76% 74%, rgba(0,87,255,0.48) 0%, transparent 54%), linear-gradient(135deg, #010102 0%, #170818 100%)',
  'graphic-design':
    'radial-gradient(circle at 82% 72%, rgba(179,79,255,0.64) 0%, transparent 54%), radial-gradient(circle at 18% 28%, rgba(0,87,255,0.52) 0%, transparent 54%), linear-gradient(135deg, #010102 0%, #0d0e26 100%)',
  'motion-graphics':
    'radial-gradient(circle at 68% 24%, rgba(226,51,137,0.64) 0%, transparent 52%), radial-gradient(circle at 28% 76%, rgba(179,79,255,0.56) 0%, transparent 56%), linear-gradient(135deg, #010102 0%, #1a0721 100%)',
  'ai-content':
    'radial-gradient(circle at 74% 66%, rgba(0,87,255,0.64) 0%, transparent 54%), radial-gradient(circle at 32% 30%, rgba(226,51,137,0.54) 0%, transparent 54%), linear-gradient(135deg, #010102 0%, #09122e 100%)',
};

export function renderDisciplineArtwork(disciplineId: string, theme: 'day' | 'night' = 'night') {
  return renderStudioArtwork(disciplineId, theme);
}

export function StudioCinema() {
  const reducedMotion = useReducedMotion();
  const { theme } = useTheme();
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

  const { content, portfolioItems } = useContent();
  const disciplines = content.studio.disciplines;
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

  // Track visibility off-screen and tab hidden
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

  // 5.5s Autoplay timer
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setTimeout(() => {
      goToIndex(activeIndex + 1);
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [activeIndex, goToIndex, isPlaying]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goToIndex(activeIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goToIndex(activeIndex - 1);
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
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) goToIndex(activeIndex + 1);
      else goToIndex(activeIndex - 1);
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

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="carousel"
      aria-label="DF. Studio Creative Disciplines Reel"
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
      className="space-y-4 focus-visible:outline-2 focus-visible:outline-[var(--electric-blue)] focus-visible:outline-offset-4"
    >
      {/* Cinema Stage (21:9 desktop, 16:9 mobile) */}
      <div
        className="relative overflow-hidden border border-[var(--border-strong)] bg-[var(--near-black)]"
        aria-live="off"
      >
        <div className="relative overflow-hidden aspect-video lg:aspect-[21/9]">
          {/* Outgoing Slide Layer */}
          {prevDiscipline && (
            <div
              key={`out-${prevDiscipline.id}-${transitionSeed}`}
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 ${outgoingClass}`}
            >
              <ImageSlot
                src={resolveDisciplineSrc(prevDiscipline)}
                srcSet={prevDiscipline.image?.srcSet}
                sizes={prevDiscipline.image?.sizes}
                alt=""
                shotDescription={prevDiscipline.shotDescription}
                aspectRatio="cinema"
                tone="dark"
                badgeLabel=""
                gradientStyle={SCENE_GRADIENTS[prevDiscipline.id]}
                artwork={renderStudioArtwork(prevDiscipline.id, theme)}
                hideCaption
                className="h-full w-full border-0"
              />
            </div>
          )}

          {/* Active Slide Layer */}
          <div
            key={`in-${activeDiscipline.id}-${transitionSeed}`}
            role="group"
            aria-roledescription="slide"
            aria-label={`Scene ${safeIndex + 1} of ${total}: ${activeDiscipline.title}`}
            className={`relative h-full w-full ${incomingClass}`}
          >
            <ImageSlot
              src={resolveDisciplineSrc(activeDiscipline)}
              srcSet={activeDiscipline.image?.srcSet}
              sizes={activeDiscipline.image?.sizes}
              alt={activeDiscipline.altText}
              shotDescription={activeDiscipline.shotDescription}
              aspectRatio="cinema"
              tone="dark"
              badgeLabel=""
              gradientStyle={SCENE_GRADIENTS[activeDiscipline.id]}
              artwork={renderStudioArtwork(activeDiscipline.id, theme)}
              hideCaption
              className="h-full w-full border-0"
            />
          </div>

          {/* Letterbox 2.39:1 Squeeze Bars (triggered during letterbox transition only) */}
          {transitionSeed > 0 && transitionType === 'letterbox' && !reducedMotion && (
            <>
              <div
                key={`lb-top-${transitionSeed}`}
                aria-hidden="true"
                className="df-cinema-letterbox-bar pointer-events-none absolute inset-x-0 top-0 z-20 h-[14%] origin-top bg-[#010102]"
              />
              <div
                key={`lb-bot-${transitionSeed}`}
                aria-hidden="true"
                className="df-cinema-letterbox-bar pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[14%] origin-bottom bg-[#010102]"
              />
            </>
          )}

          {/* Brief Light-Leak Radial Wash (triggered during lightleak transition only) */}
          {transitionSeed > 0 && transitionType === 'lightleak' && !reducedMotion && (
            <div
              key={`leak-${transitionSeed}`}
              aria-hidden="true"
              className="df-cinema-lightleak pointer-events-none absolute inset-0 z-20"
            />
          )}

          {/* Static SVG feTurbulence Film Grain Overlay (~6% opacity) */}
          <div
            aria-hidden="true"
            className="df-film-grain pointer-events-none absolute inset-0 z-20"
          />
        </div>

        {/* Below stage on mobile (<sm) so 16:9 canvas is unobstructed; scrim overlay on sm+ */}
        <div className="relative sm:pointer-events-none sm:absolute sm:inset-x-0 sm:bottom-0 z-30 border-t border-[var(--border-dark)] sm:border-t-0 bg-[var(--near-black)] sm:bg-transparent sm:bg-gradient-to-t sm:from-[#010102]/95 sm:via-[#010102]/70 sm:to-transparent p-4 sm:p-8 sm:pt-16 text-[var(--off-white)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--violet)] tabular-nums">
              SCENE {String(activeIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')} &middot;{' '}
              {activeDiscipline.title.toUpperCase()}
            </p>
            <p className="hidden sm:block text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--off-white)]/65 tabular-nums">
              2.39:1 &middot; DF. STUDIO REEL
            </p>
          </div>

          <div
            key={`text-${activeDiscipline.id}-${transitionSeed}`}
            className="mt-2 max-w-3xl space-y-1.5"
          >
            <div className="overflow-hidden">
              <h3 className="df-line-mask-rise text-xl sm:text-4xl font-extrabold tracking-tight text-[var(--off-white)]">
                {activeDiscipline.title}
              </h3>
            </div>
            <div className="overflow-hidden">
              <p className="df-line-mask-rise text-xs sm:text-base font-medium text-[var(--off-white)]/88">
                {activeDiscipline.tagline}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Carousel Controls & Slanted Frame Progress Ticks */}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div
          className="grid grid-cols-6 w-full sm:w-auto sm:flex sm:items-center sm:gap-2"
          role="tablist"
          aria-label="Studio reel scenes"
        >
          {disciplines.map((disc, idx) => {
            const isCurrent = idx === safeIndex;
            return (
              <button
                key={disc.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                aria-label={`Scene 0${idx + 1}: ${disc.title}`}
                onClick={() => goToIndex(idx)}
                className="group flex h-11 min-w-[44px] items-center justify-center px-1 sm:px-1.5 cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className={`block h-2.5 df-slant-block transition-[width,background-color,box-shadow] duration-300 ${
                    isCurrent
                      ? 'w-7 sm:w-9 bg-[var(--magenta)] shadow-[0_0_12px_var(--glow-magenta)]'
                      : 'w-4 sm:w-5 bg-[var(--border-strong)] group-hover:bg-[var(--violet)]'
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
            aria-label={userPaused ? 'Play discipline reel' : 'Pause discipline reel'}
            className="inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[var(--text-primary)] df-interactive hover:border-[var(--link-accent)]"
          >
            {userPaused ? (
              <>
                <Play aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Play</span>
              </>
            ) : (
              <>
                <Pause aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Pause</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => goToIndex(activeIndex - 1)}
            aria-label="Previous discipline scene"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] df-interactive hover:border-[var(--link-accent)]"
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => goToIndex(activeIndex + 1)}
            aria-label="Next discipline scene"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] df-interactive hover:border-[var(--link-accent)]"
          >
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
