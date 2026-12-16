import { useEffect, type RefObject } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

/**
 * Scroll reveals scoped strictly to containerRef:
 * - LTR headings outside `#home-hero` use GSAP SplitText masked line rise and revert cleanly
 *   on completion/cleanup so typography, italic overhangs, and screen readers stay native.
 * - RTL headings skip DOM splitting completely to preserve connected Arabic ligatures.
 * - Clip targets reveal with inset clip-path + gentle 1.12 -> 1 inner image scale.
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

    let disposed = false;
    let rafId = 0;
    let refreshTimer = 0;
    let ctx: { revert: () => void } | null = null;
    const splitInstances: Array<{ revert: () => void }> = [];

    const setup = async () => {
      try {
        const isRtl = document.documentElement.dir === 'rtl';
        const [gsapMod, stMod, splitMod] = await Promise.all([
          import('gsap'),
          import('gsap/ScrollTrigger'),
          isRtl ? Promise.resolve(null) : import('gsap/SplitText'),
        ]);
        if (disposed || !containerRef.current) return;

        const gsap = gsapMod.default;
        const { ScrollTrigger } = stMod;
        if (splitMod?.SplitText) {
          gsap.registerPlugin(ScrollTrigger, splitMod.SplitText);
        } else {
          gsap.registerPlugin(ScrollTrigger);
        }

        const activeScope = containerRef.current;

        ctx = gsap.context(() => {
          const headlineTargets = new Set<HTMLElement>();
          gsap.utils.toArray<HTMLElement>('[data-gsap="headline"]', activeScope).forEach((wrap) => {
            const innerHeadings = wrap.querySelectorAll<HTMLElement>('h1, h2');
            if (innerHeadings.length > 0) {
              innerHeadings.forEach((h) => headlineTargets.add(h));
            } else if (wrap.matches('h1, h2')) {
              headlineTargets.add(wrap);
            }
          });
          activeScope
            .querySelectorAll<HTMLElement>('section:not(#home-hero) h2[data-df-heading="true"]')
            .forEach((h) => headlineTargets.add(h));

          for (const headingEl of headlineTargets) {
            if (headingEl.closest('#home-hero')) continue;

            if (!isRtl && splitMod?.SplitText) {
              const split = splitMod.SplitText.create(headingEl, {
                type: 'lines,words',
                mask: 'lines',
                aria: 'auto',
                deepSlice: true,
              });
              splitInstances.push(split);

              if (split.lines.length > 0) {
                gsap.fromTo(
                  split.lines,
                  { yPercent: 105, opacity: 0.1 },
                  {
                    yPercent: 0,
                    opacity: 1,
                    duration: 0.62,
                    stagger: 0.06,
                    ease: 'power3.out',
                    clearProps: 'transform,opacity',
                    scrollTrigger: {
                      trigger: headingEl,
                      start: 'top 90%',
                      once: true,
                    },
                    onComplete: () => {
                      if (!disposed) split.revert();
                    },
                  }
                );
                continue;
              }
            }

            gsap.fromTo(
              headingEl,
              { y: 14, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.5,
                ease: 'power2.out',
                clearProps: 'transform,opacity',
                scrollTrigger: {
                  trigger: headingEl,
                  start: 'top 90%',
                  once: true,
                },
              }
            );
          }

          const clips = gsap.utils.toArray<HTMLElement>('[data-gsap="clip"]', activeScope);
          for (const el of clips) {
            const innerMedia = el.querySelector<HTMLElement>('img, video');
            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: el,
                start: 'top 88%',
                once: true,
              },
            });
            tl.fromTo(
              el,
              { clipPath: 'inset(0 0 100% 0)', opacity: 0.35 },
              {
                clipPath: 'inset(0 0 0% 0)',
                opacity: 1,
                duration: 0.72,
                ease: 'power3.out',
                clearProps: 'clipPath,opacity',
              },
              0
            );
            if (innerMedia) {
              tl.fromTo(
                innerMedia,
                { scale: 1.12 },
                {
                  scale: 1,
                  duration: 0.85,
                  ease: 'power3.out',
                  clearProps: 'transform',
                },
                0
              );
            }
          }

          const staggerGroups = gsap.utils.toArray<HTMLElement>('[data-gsap="stagger"]', activeScope);
          for (const group of staggerGroups) {
            const items = gsap.utils.toArray<HTMLElement>('[data-gsap-item]', group);
            if (items.length === 0) continue;

            gsap.fromTo(
              items,
              { y: 14, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.45,
                stagger: 0.045,
                ease: 'power2.out',
                clearProps: 'transform,opacity',
                scrollTrigger: {
                  trigger: group,
                  start: 'top 88%',
                  once: true,
                },
              }
            );
          }

          const lines = gsap.utils.toArray<HTMLElement>('[data-gsap="line"]', activeScope);
          for (const el of lines) {
            gsap.fromTo(
              el,
              { scaleX: 0, transformOrigin: isRtl ? 'right center' : 'left center' },
              {
                scaleX: 1,
                duration: 0.6,
                ease: 'power2.out',
                clearProps: 'transform',
                scrollTrigger: {
                  trigger: el,
                  start: 'top 92%',
                  once: true,
                },
              }
            );
          }
        }, activeScope);

        refreshTimer = window.setTimeout(() => {
          if (!disposed) ScrollTrigger.refresh();
        }, 90);
      } catch {
        // Fallback silently with natural CSS visibility
      }
    };

    rafId = window.requestAnimationFrame(() => {
      rafId = 0;
      if (!disposed) void setup();
    });

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (refreshTimer) window.clearTimeout(refreshTimer);
      for (const s of splitInstances) {
        try {
          s.revert();
        } catch {
          // ignore
        }
      }
      ctx?.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion, ...deps]);
}
