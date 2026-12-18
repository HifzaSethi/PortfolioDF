import { useEffect, type RefObject } from 'react';
import { MOTION_CONFIG } from '../config/motion';
import { useReducedMotion } from '../hooks/useReducedMotion';

/**
 * Scroll reveals scoped strictly to containerRef:
 * - LTR headings outside `#home-hero` use GSAP SplitText masked line rise and revert cleanly
 *   on completion/cleanup so typography and screen readers stay native.
 * - RTL headings skip DOM splitting completely to preserve connected Arabic ligatures.
 * - Eyebrows slide gently from start edge (mirrored in RTL); body copy fades up staggered.
 * - Clip targets reveal with inset clip-path + gentle 1.08 -> 1 inner image scale.
 * - Background `[data-gsap="parallax"]` layers get subtle 8-10% scrubbed depth on desktop.
 * - `[data-countup]` numeric stats count up cleanly once entering view.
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
        const isDesktop = window.innerWidth >= 768;
        const fontReady =
          document.fonts && typeof document.fonts.ready?.then === 'function'
            ? Promise.race([
                document.fonts.ready,
                new Promise<void>((resolve) => window.setTimeout(resolve, 150)),
              ])
            : Promise.resolve();

        const [gsapMod, stMod, splitMod] = await Promise.all([
          import('gsap'),
          import('gsap/ScrollTrigger'),
          isRtl ? Promise.resolve(null) : import('gsap/SplitText'),
          fontReady,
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
        const ease = MOTION_CONFIG.easeGsap;
        const revealDur = MOTION_CONFIG.durations.revealMs / 1000;

        ctx = gsap.context(() => {
          // 1. Headlines (Masked SplitText line reveal in LTR, calm masked rise in RTL)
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
                  { yPercent: 105, opacity: 0.12 },
                  {
                    yPercent: 0,
                    opacity: 1,
                    duration: revealDur,
                    stagger: MOTION_CONFIG.stagger.normal,
                    ease,
                    clearProps: 'transform,opacity',
                    scrollTrigger: {
                      trigger: headingEl,
                      start: 'top 85%',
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
              { y: MOTION_CONFIG.distance.revealY, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: revealDur,
                ease,
                clearProps: 'transform,opacity',
                scrollTrigger: {
                  trigger: headingEl,
                  start: 'top 85%',
                  once: true,
                },
              }
            );
          }

          // 2. Eyebrows slide gently from start edge (RTL-mirrored)
          const eyebrows = gsap.utils.toArray<HTMLElement>(
            'section:not(#home-hero) .df-eyebrow, [data-gsap="eyebrow"]',
            activeScope
          );
          for (const el of eyebrows) {
            if (el.closest('#home-hero')) continue;
            gsap.fromTo(
              el,
              {
                x: isRtl ? MOTION_CONFIG.distance.eyebrowX : -MOTION_CONFIG.distance.eyebrowX,
                opacity: 0,
              },
              {
                x: 0,
                opacity: 1,
                duration: 0.72,
                ease,
                clearProps: 'transform,opacity',
                scrollTrigger: {
                  trigger: el,
                  start: 'top 88%',
                  once: true,
                },
              }
            );
          }

          // 3. Body copy fade-up groups
          const bodyTargets = gsap.utils.toArray<HTMLElement>('[data-gsap="body"]', activeScope);
          for (const el of bodyTargets) {
            if (el.closest('#home-hero')) continue;
            gsap.fromTo(
              el,
              { y: MOTION_CONFIG.distance.revealY, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.78,
                ease,
                clearProps: 'transform,opacity',
                scrollTrigger: {
                  trigger: el,
                  start: 'top 85%',
                  once: true,
                },
              }
            );
          }

          // 4. Masked image / frame clip wipes (1.08 -> 1.0 settle)
          const clips = gsap.utils.toArray<HTMLElement>('[data-gsap="clip"]', activeScope);
          for (const el of clips) {
            const innerMedia = el.querySelector<HTMLElement>('img, video');
            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: el,
                start: 'top 85%',
                once: true,
              },
            });
            tl.fromTo(
              el,
              { clipPath: 'inset(0 0 100% 0)', opacity: 0.35 },
              {
                clipPath: 'inset(0 0 0% 0)',
                opacity: 1,
                duration: 0.84,
                ease,
                clearProps: 'clipPath,opacity',
              },
              0
            );
            if (innerMedia) {
              tl.fromTo(
                innerMedia,
                { scale: 1.08 },
                {
                  scale: 1,
                  duration: 0.96,
                  ease,
                  clearProps: 'transform',
                },
                0
              );
            }
          }

          // 5. Card / Row Stagger Groups
          const staggerGroups = gsap.utils.toArray<HTMLElement>('[data-gsap="stagger"]', activeScope);
          for (const group of staggerGroups) {
            const items = gsap.utils.toArray<HTMLElement>('[data-gsap-item]', group);
            if (items.length === 0) continue;

            gsap.fromTo(
              items,
              { y: MOTION_CONFIG.distance.cardY, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.74,
                stagger: MOTION_CONFIG.stagger.normal,
                ease,
                clearProps: 'transform,opacity',
                scrollTrigger: {
                  trigger: group,
                  start: 'top 86%',
                  once: true,
                },
              }
            );
          }

          // 6. Directional Hairline Dividers (RTL-mirrored origin)
          const lines = gsap.utils.toArray<HTMLElement>('[data-gsap="line"]', activeScope);
          for (const el of lines) {
            gsap.fromTo(
              el,
              { scaleX: 0, transformOrigin: isRtl ? 'right center' : 'left center' },
              {
                scaleX: 1,
                duration: 0.72,
                ease,
                clearProps: 'transform',
                scrollTrigger: {
                  trigger: el,
                  start: 'top 90%',
                  once: true,
                },
              }
            );
          }

          // 7. Gentle 8–10% vertical parallax on background elements (desktop only)
          if (isDesktop) {
            const parallaxEls = gsap.utils.toArray<HTMLElement>('[data-gsap="parallax"]', activeScope);
            for (const el of parallaxEls) {
              const parentTrigger = el.closest('section') ?? el;
              gsap.fromTo(
                el,
                { yPercent: -5 },
                {
                  yPercent: 5,
                  ease: 'none',
                  scrollTrigger: {
                    trigger: parentTrigger,
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: MOTION_CONFIG.scrub.parallax,
                  },
                }
              );
            }
          }

          // 8. Tabular numeral count-up stats ([data-countup="2024"])
          const countUpEls = gsap.utils.toArray<HTMLElement>('[data-countup]', activeScope);
          for (const el of countUpEls) {
            const rawAttr = el.getAttribute('data-countup') ?? el.textContent ?? '';
            const targetVal = Number.parseInt(rawAttr.replace(/[^\d]/g, ''), 10);
            if (!Number.isFinite(targetVal) || targetVal <= 0) continue;

            const startVal = Number.parseInt(
              el.getAttribute('data-countup-start') ?? (targetVal > 1000 ? String(targetVal - 24) : '0'),
              10
            );
            const state = { val: startVal };
            el.textContent = String(startVal);

            gsap.to(state, {
              val: targetVal,
              duration: 0.85,
              ease,
              scrollTrigger: {
                trigger: el,
                start: 'top 88%',
                once: true,
              },
              onUpdate: () => {
                el.textContent = String(Math.round(state.val));
              },
              onComplete: () => {
                el.textContent = String(targetVal);
              },
            });
          }
        }, activeScope);

        refreshTimer = window.setTimeout(() => {
          if (!disposed) {
            ScrollTrigger.sort();
            ScrollTrigger.refresh();
          }
        }, 120);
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
