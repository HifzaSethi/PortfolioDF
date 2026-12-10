import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

/**
 * Attaches art-directed GSAP & ScrollTrigger animations scoped strictly to containerRef.
 * Guarantees deterministic gsap.context + ScrollTrigger cleanup on unmount/route switch.
 * Supports:
 * - [data-gsap="headline"] : crisp vertical mask reveal on block/inner children
 * - [data-gsap="clip"]     : architectural inset/clip-path unveil for visual plates
 * - [data-gsap="stagger"]  : sequenced stagger across [data-gsap-item] children
 * - [data-gsap="parallax"] : subtle scrubbed vertical depth translation
 */
export function usePageChoreography(
  containerRef: RefObject<HTMLElement | null>,
  deps: readonly unknown[] = []
): void {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const scope = containerRef.current;
    if (!scope || typeof window === 'undefined') return;

    if (reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const ctx = gsap.context(() => {
      // 1. Editorial masked headline & display copy reveals
      const headlines = gsap.utils.toArray<HTMLElement>('[data-gsap="headline"]', scope);
      for (const el of headlines) {
        gsap.fromTo(
          el,
          { yPercent: 18, opacity: 0, clipPath: 'inset(0 0 18% 0)' },
          {
            yPercent: 0,
            opacity: 1,
            clipPath: 'inset(0 0 0% 0)',
            duration: 0.85,
            ease: 'power3.out',
            clearProps: 'clipPath,transform',
            scrollTrigger: {
              trigger: el,
              start: 'top 86%',
              once: true,
            },
          }
        );
      }

      // 2. Architectural clip-path unveils for editorial plates & showcase imagery
      const clips = gsap.utils.toArray<HTMLElement>('[data-gsap="clip"]', scope);
      for (const el of clips) {
        gsap.fromTo(
          el,
          {
            clipPath: 'polygon(0% 10%, 100% 0%, 100% 100%, 0% 100%)',
            opacity: 0.25,
            scale: 1.035,
          },
          {
            clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
            opacity: 1,
            scale: 1,
            duration: 0.95,
            ease: 'power3.out',
            clearProps: 'clipPath,transform',
            scrollTrigger: {
              trigger: el,
              start: 'top 84%',
              once: true,
            },
          }
        );
      }

      // 3. Controlled stagger sequences (practices rows, pillar grids, value blocks)
      const staggerGroups = gsap.utils.toArray<HTMLElement>('[data-gsap="stagger"]', scope);
      for (const group of staggerGroups) {
        const items = gsap.utils.toArray<HTMLElement>('[data-gsap-item]', group);
        if (items.length === 0) continue;

        gsap.fromTo(
          items,
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.065,
            ease: 'power2.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: group,
              start: 'top 84%',
              once: true,
            },
          }
        );
      }

      // 3.5 Architectural hairline rules
      const lines = gsap.utils.toArray<HTMLElement>('[data-gsap="line"]', scope);
      for (const el of lines) {
        gsap.fromTo(
          el,
          { scaleX: 0, transformOrigin: 'left center' },
          {
            scaleX: 1,
            duration: 0.9,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              once: true,
            },
          }
        );
      }

      // 4. Desktop-only subtle parallax scrub (disabled on small screens for crisp scroll stability)
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        const parallaxEls = gsap.utils.toArray<HTMLElement>('[data-gsap="parallax"]', scope);
        for (const el of parallaxEls) {
          const distance = Number(el.dataset.parallaxY ?? '28');
          gsap.fromTo(
            el,
            { y: -distance * 0.5 },
            {
              y: distance * 0.5,
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.65,
              },
            }
          );
        }

        const ticks = gsap.utils.toArray<HTMLElement>('[data-gsap="connector-tick"]', scope);
        for (const el of ticks) {
          gsap.fromTo(
            el,
            { x: -16 },
            {
              x: 16,
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.65,
              },
            }
          );
        }

        // Desktop-only subtle sticky reframe highlight where opted in
        const pinSections = gsap.utils.toArray<HTMLElement>('[data-gsap="desktop-pin"]', scope);
        for (const pinEl of pinSections) {
          ScrollTrigger.create({
            trigger: pinEl,
            start: 'top top+=84',
            end: '+=240',
            pin: true,
            pinSpacing: true,
            anticipatePin: 1,
          });
        }
      });
    }, scope);

    const refreshId = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 90);

    return () => {
      window.clearTimeout(refreshId);
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion, ...deps]);
}
