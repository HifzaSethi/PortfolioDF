import { useEffect, type RefObject } from 'react';
import {
  getRouteMotionProfile,
  MOTION_CONFIG,
  type RouteMotionProfile,
} from '../config/motion';
import { resolveRouteSceneId } from '../components/three/types';
import { useReducedMotion } from '../hooks/useReducedMotion';

type SplitFactory = typeof import('gsap/SplitText').SplitText;

interface HeadlineTweenOptions {
  gsap: typeof import('gsap').default;
  headingEl: HTMLElement;
  profile: RouteMotionProfile;
  isRtl: boolean;
  SplitText?: SplitFactory | null;
  scrollTrigger?: Record<string, unknown>;
  delay?: number;
  splitCollector: Array<{ revert: () => void }>;
  isDisposed: () => boolean;
}

/**
 * Shared route-signature headline animator.
 * Strictly skips DOM text splitting in Arabic/RTL so cursive ligatures remain unbroken.
 */
function animateSignatureHeadline({
  gsap,
  headingEl,
  profile,
  isRtl,
  SplitText,
  scrollTrigger,
  delay = 0,
  splitCollector,
  isDisposed,
}: HeadlineTweenOptions): void {
  const { headlineStyle, durationSec, staggerSec, ease, distanceY, distanceX, perspectivePx } =
    profile;
  const dirSign = isRtl ? -1 : 1;
  const baseTrigger = scrollTrigger ? { scrollTrigger } : {};

  // Use SplitText masked lines only on LTR for styles that shine with line choreography
  const wantsLineSplit =
    !isRtl &&
    Boolean(SplitText) &&
    (headlineStyle === 'mask-rise' ||
      headlineStyle === 'depth-perspective' ||
      headlineStyle === 'rail-slide' ||
      headlineStyle === 'strata-stack' ||
      headlineStyle === 'loop-settle' ||
      headlineStyle === 'cinema-unveil');

  if (wantsLineSplit && SplitText) {
    const split = SplitText.create(headingEl, {
      type: 'lines,words',
      mask: 'lines',
      aria: 'auto',
      deepSlice: true,
    });
    splitCollector.push(split);

    if (split.lines.length > 0) {
      const done = () => {
        if (!isDisposed()) split.revert();
      };

      switch (headlineStyle) {
        case 'depth-perspective':
          gsap.set(headingEl, { perspective: perspectivePx });
          gsap.fromTo(
            split.lines,
            { yPercent: 86, rotateX: 14, z: -38, opacity: 0.08, transformOrigin: '50% 100%' },
            {
              yPercent: 0,
              rotateX: 0,
              z: 0,
              opacity: 1,
              duration: durationSec,
              stagger: staggerSec,
              delay,
              ease,
              clearProps: 'transform,opacity',
              ...baseTrigger,
              onComplete: done,
            }
          );
          return;

        case 'rail-slide':
          gsap.fromTo(
            split.lines,
            { x: -distanceX * dirSign, opacity: 0.06 },
            {
              x: 0,
              opacity: 1,
              duration: durationSec,
              stagger: staggerSec,
              delay,
              ease,
              clearProps: 'transform,opacity',
              ...baseTrigger,
              onComplete: done,
            }
          );
          return;

        case 'strata-stack':
          gsap.fromTo(
            split.lines,
            { yPercent: 118, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: durationSec,
              stagger: staggerSec,
              delay,
              ease,
              clearProps: 'transform,opacity',
              ...baseTrigger,
              onComplete: done,
            }
          );
          return;

        case 'loop-settle':
          gsap.fromTo(
            split.lines,
            { yPercent: 94, x: 10 * dirSign, skewX: -4 * dirSign, opacity: 0.1 },
            {
              yPercent: 0,
              x: 0,
              skewX: 0,
              opacity: 1,
              duration: durationSec,
              stagger: staggerSec,
              delay,
              ease,
              clearProps: 'transform,opacity',
              ...baseTrigger,
              onComplete: done,
            }
          );
          return;

        case 'cinema-unveil':
          gsap.fromTo(
            split.lines,
            { yPercent: 72, opacity: 0, letterSpacing: '0.03em' },
            {
              yPercent: 0,
              opacity: 1,
              letterSpacing: '0em',
              duration: durationSec,
              stagger: staggerSec,
              delay,
              ease,
              clearProps: 'transform,opacity,letterSpacing',
              ...baseTrigger,
              onComplete: done,
            }
          );
          return;

        case 'mask-rise':
        default:
          gsap.fromTo(
            split.lines,
            { yPercent: 105, opacity: 0.12 },
            {
              yPercent: 0,
              opacity: 1,
              duration: durationSec,
              stagger: staggerSec,
              delay,
              ease,
              clearProps: 'transform,opacity',
              ...baseTrigger,
              onComplete: done,
            }
          );
          return;
      }
    }
  }

  // Whole-heading / RTL-safe signature reveals (no character/word DOM splitting)
  switch (headlineStyle) {
    case 'depth-perspective':
      gsap.fromTo(
        headingEl,
        {
          y: distanceY,
          rotateX: 11,
          transformPerspective: perspectivePx,
          transformOrigin: '50% 100%',
          opacity: 0,
        },
        {
          y: 0,
          rotateX: 0,
          opacity: 1,
          duration: durationSec,
          delay,
          ease,
          clearProps: 'transform,opacity',
          ...baseTrigger,
        }
      );
      break;

    case 'rail-slide':
      gsap.fromTo(
        headingEl,
        { x: -distanceX * dirSign, clipPath: isRtl ? 'inset(0 0 0 18%)' : 'inset(0 18% 0 0)', opacity: 0 },
        {
          x: 0,
          clipPath: 'inset(0 0% 0 0%)',
          opacity: 1,
          duration: durationSec,
          delay,
          ease,
          clearProps: 'transform,clipPath,opacity',
          ...baseTrigger,
        }
      );
      break;

    case 'tracking-resolve':
      if (isRtl) {
        gsap.fromTo(
          headingEl,
          { clipPath: 'inset(0 100% 0 0)', opacity: 0.15 },
          {
            clipPath: 'inset(0 0% 0 0)',
            opacity: 1,
            duration: durationSec,
            delay,
            ease,
            clearProps: 'clipPath,opacity',
            ...baseTrigger,
          }
        );
      } else {
        gsap.fromTo(
          headingEl,
          { letterSpacing: '0.07em', y: 10, opacity: 0, clipPath: 'inset(0 0 28% 0)' },
          {
            letterSpacing: '-0.025em',
            y: 0,
            opacity: 1,
            clipPath: 'inset(0 0 0% 0)',
            duration: durationSec,
            delay,
            ease,
            clearProps: 'letterSpacing,transform,opacity,clipPath',
            ...baseTrigger,
          }
        );
      }
      break;

    case 'optical-focus':
      gsap.fromTo(
        headingEl,
        { filter: 'blur(7px)', scale: 1.022, opacity: 0, transformOrigin: isRtl ? 'right center' : 'left center' },
        {
          filter: 'blur(0px)',
          scale: 1,
          opacity: 1,
          duration: durationSec,
          delay,
          ease,
          clearProps: 'filter,transform,opacity',
          ...baseTrigger,
        }
      );
      break;

    case 'louver-wipe':
      gsap.fromTo(
        headingEl,
        {
          clipPath: isRtl
            ? 'polygon(100% 0%, 100% 0%, 92% 100%, 92% 100%)'
            : 'polygon(0% 0%, 8% 0%, 0% 100%, 0% 100%)',
          x: -14 * dirSign,
          opacity: 0.25,
        },
        {
          clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
          x: 0,
          opacity: 1,
          duration: durationSec,
          delay,
          ease,
          clearProps: 'clipPath,transform,opacity',
          ...baseTrigger,
        }
      );
      break;

    case 'chassis-lock':
      gsap.fromTo(
        headingEl,
        { x: -distanceX * dirSign, y: distanceY, opacity: 0 },
        {
          x: 0,
          y: 0,
          opacity: 1,
          duration: durationSec,
          delay,
          ease,
          clearProps: 'transform,opacity',
          ...baseTrigger,
        }
      );
      break;

    case 'env-crossfade':
      gsap.fromTo(
        headingEl,
        { y: distanceY, clipPath: 'inset(0 0 100% 0)', opacity: 0.15 },
        {
          y: 0,
          clipPath: 'inset(0 0 0% 0)',
          opacity: 1,
          duration: durationSec,
          delay,
          ease,
          clearProps: 'transform,clipPath,opacity',
          ...baseTrigger,
        }
      );
      break;

    case 'cinema-unveil':
      gsap.fromTo(
        headingEl,
        { clipPath: 'inset(100% 0 0 0)', y: 12, opacity: 0 },
        {
          clipPath: 'inset(0% 0 0 0)',
          y: 0,
          opacity: 1,
          duration: durationSec,
          delay,
          ease,
          clearProps: 'clipPath,transform,opacity',
          ...baseTrigger,
        }
      );
      break;

    case 'horizon-calm':
      gsap.fromTo(
        headingEl,
        { y: 10, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: durationSec,
          delay,
          ease,
          clearProps: 'transform,opacity',
          ...baseTrigger,
        }
      );
      break;

    case 'strata-stack':
    case 'loop-settle':
    case 'mask-rise':
    default:
      gsap.fromTo(
        headingEl,
        { y: distanceY, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: durationSec,
          delay,
          ease,
          clearProps: 'transform,opacity',
          ...baseTrigger,
        }
      );
      break;
  }
}

/**
 * Immediate above-the-fold hero reveal tailored to each route's motion personality.
 * Used by PracticeHero on all sub-pages (Home keeps its intro-gated hero reveal).
 */
export function useHeroMotion(
  heroRef: RefObject<HTMLElement | null>,
  routePath: string,
  deps: readonly unknown[] = []
): void {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const scope = heroRef.current;
    if (!scope || typeof window === 'undefined') return;
    if (reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let disposed = false;
    let rafId = 0;
    let ctx: { revert: () => void } | null = null;
    const splitInstances: Array<{ revert: () => void }> = [];

    const setup = async () => {
      try {
        const isRtl = document.documentElement.dir === 'rtl';
        const sceneId = resolveRouteSceneId(routePath);
        const profile = getRouteMotionProfile(sceneId);
        const fontReady =
          document.fonts && typeof document.fonts.ready?.then === 'function'
            ? Promise.race([
                document.fonts.ready,
                new Promise<void>((resolve) => window.setTimeout(resolve, 140)),
              ])
            : Promise.resolve();

        const [gsapMod, splitMod] = await Promise.all([
          import('gsap'),
          isRtl ? Promise.resolve(null) : import('gsap/SplitText'),
          fontReady,
        ]);
        if (disposed || !heroRef.current) return;

        const gsap = gsapMod.default;
        if (splitMod?.SplitText) gsap.registerPlugin(splitMod.SplitText);

        const active = heroRef.current;
        const h1 = active.querySelector<HTMLElement>('h1');
        const lead = active.querySelector<HTMLElement>('[data-hero-part="lead"]');
        const principle = active.querySelector<HTMLElement>('[data-hero-part="principle"]');
        const actions = active.querySelector<HTMLElement>('[data-hero-part="actions"]');
        const visual = active.querySelector<HTMLElement>('[data-hero-part="visual"]');
        const dirSign = isRtl ? -1 : 1;

        ctx = gsap.context(() => {
          if (h1) {
            animateSignatureHeadline({
              gsap,
              headingEl: h1,
              profile,
              isRtl,
              SplitText: splitMod?.SplitText,
              delay: 0.04,
              splitCollector: splitInstances,
              isDisposed: () => disposed,
            });
          }

          if (lead) {
            gsap.fromTo(
              lead,
              { y: Math.min(18, profile.distanceY), opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: Math.min(0.84, profile.durationSec * 0.92),
                delay: 0.16,
                ease: profile.ease,
                clearProps: 'transform,opacity',
              }
            );
          }

          if (principle) {
            gsap.fromTo(
              principle,
              { x: -12 * dirSign, opacity: 0 },
              {
                x: 0,
                opacity: 1,
                duration: 0.68,
                delay: 0.28,
                ease: profile.ease,
                clearProps: 'transform,opacity',
              }
            );
          }

          if (actions) {
            gsap.fromTo(
              actions,
              { y: 12, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.62,
                delay: 0.34,
                ease: profile.ease,
                clearProps: 'transform,opacity',
              }
            );
          }

          if (visual) {
            gsap.fromTo(
              visual,
              { y: 18, scale: 0.97, opacity: 0 },
              {
                y: 0,
                scale: 1,
                opacity: 1,
                duration: 0.88,
                delay: 0.18,
                ease: profile.ease,
                clearProps: 'transform,opacity',
              }
            );
          }
        }, active);
      } catch {
        // Leave content naturally visible
      }
    };

    rafId = window.requestAnimationFrame(() => {
      rafId = 0;
      if (!disposed) void setup();
    });

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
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
  }, [reducedMotion, routePath, ...deps]);
}

/**
 * Scroll reveals scoped strictly to containerRef:
 * - Looks up the active route's distinct typography choreography from ROUTE_MOTION_PROFILES.
 * - LTR headings outside `#home-hero` and `[data-hero-scope]` receive route-specific reveals.
 * - RTL headings never split text nodes so Arabic ligatures stay connected.
 * - Eyebrows slide gently from start edge; body copy stays readable immediately with light fade-up.
 * - Clip targets reveal with inset clip-path + gentle 1.08 -> 1 inner image scale.
 * - Background `[data-gsap="parallax"]` layers get subtle scrubbed depth on desktop.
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
        const sceneId = resolveRouteSceneId(window.location.pathname);
        const profile = getRouteMotionProfile(sceneId);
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
        const ease = profile.ease || MOTION_CONFIG.easeGsap;

        ctx = gsap.context(() => {
          // 1. Headlines — distinct reveal choreography per route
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
            if (headingEl.closest('#home-hero') || headingEl.closest('[data-hero-scope]')) continue;
            animateSignatureHeadline({
              gsap,
              headingEl,
              profile,
              isRtl,
              SplitText: splitMod?.SplitText,
              scrollTrigger: {
                trigger: headingEl,
                start: 'top 86%',
                once: true,
              },
              splitCollector: splitInstances,
              isDisposed: () => disposed,
            });
          }

          // 2. Eyebrows slide gently from start edge (RTL-mirrored)
          const eyebrows = gsap.utils.toArray<HTMLElement>(
            'section:not(#home-hero):not([data-hero-scope]) .df-eyebrow, [data-gsap="eyebrow"]',
            activeScope
          );
          for (const el of eyebrows) {
            if (el.closest('#home-hero') || el.closest('[data-hero-scope]')) continue;
            gsap.fromTo(
              el,
              {
                x: isRtl ? MOTION_CONFIG.distance.eyebrowX : -MOTION_CONFIG.distance.eyebrowX,
                opacity: 0,
              },
              {
                x: 0,
                opacity: 1,
                duration: 0.66,
                ease,
                clearProps: 'transform,opacity',
                scrollTrigger: {
                  trigger: el,
                  start: 'top 89%',
                  once: true,
                },
              }
            );
          }

          // 3. Body copy light fade-up groups (short distance so copy reads instantly)
          const bodyTargets = gsap.utils.toArray<HTMLElement>('[data-gsap="body"]', activeScope);
          for (const el of bodyTargets) {
            if (el.closest('#home-hero') || el.closest('[data-hero-scope]')) continue;
            gsap.fromTo(
              el,
              { y: Math.min(16, profile.distanceY), opacity: 0.08 },
              {
                y: 0,
                opacity: 1,
                duration: 0.72,
                ease,
                clearProps: 'transform,opacity',
                scrollTrigger: {
                  trigger: el,
                  start: 'top 87%',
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
                start: 'top 86%',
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
              { y: Math.min(24, profile.distanceY + 4), opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.72,
                stagger: profile.staggerSec,
                ease,
                clearProps: 'transform,opacity',
                scrollTrigger: {
                  trigger: group,
                  start: 'top 87%',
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

            // Subtle scroll-synchronized depth drift on hero headlines
            const heroDepthEls = gsap.utils.toArray<HTMLElement>('[data-gsap="hero-depth"]', activeScope);
            for (const el of heroDepthEls) {
              const hostSection = el.closest('section') ?? el;
              gsap.to(el, {
                y: -18,
                opacity: 0.9,
                ease: 'none',
                scrollTrigger: {
                  trigger: hostSection,
                  start: 'top top',
                  end: 'bottom top',
                  scrub: 0.85,
                },
              });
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
