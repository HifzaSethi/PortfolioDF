import type Lenis from 'lenis';

let activeLenis: Lenis | null = null;
let scrollTriggerRef: typeof import('gsap/ScrollTrigger').ScrollTrigger | null = null;

export function getActiveLenis(): Lenis | null {
  return activeLenis;
}

export function refreshScrollTriggers(): void {
  scrollTriggerRef?.refresh();
}

export function scrollLenisTo(target: number | HTMLElement, immediate = false): void {
  if (activeLenis) {
    activeLenis.scrollTo(target, { immediate });
    return;
  }

  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: immediate ? 'auto' : 'smooth' });
  } else {
    target.scrollIntoView({ behavior: immediate ? 'auto' : 'smooth', block: 'start' });
  }
}

export interface SmoothScrollControllerOptions {
  disabled: boolean;
}

/**
 * Lazily mounts Lenis synchronized with GSAP's ticker and ScrollTrigger.update AFTER first paint.
 * Automatically disabled on touch/coarse devices, reduced-motion preferences, /admin,
 * and during IntroGate overlays so native UX never feels intercepted.
 */
export function mountSmoothScroll(options: SmoothScrollControllerOptions): () => void {
  if (options.disabled || typeof window === 'undefined') {
    return () => {};
  }

  if (
    window.matchMedia('(pointer: coarse)').matches ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return () => {};
  }

  let disposed = false;
  let teardown: (() => void) | null = null;
  let rafId = 0;

  const startAsync = () => {
    void Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
      import('lenis'),
    ]).then(([gsapMod, stMod, lenisMod]) => {
      if (disposed) return;

      const gsap = gsapMod.default;
      const { ScrollTrigger } = stMod;
      const LenisCtor = lenisMod.default;

      gsap.registerPlugin(ScrollTrigger);
      scrollTriggerRef = ScrollTrigger;

      const lenis = new LenisCtor({
        lerp: 0.09,
        smoothWheel: true,
        syncTouch: false,
        wheelMultiplier: 0.95,
        anchors: false,
      });

      activeLenis = lenis;
      document.documentElement.classList.add('lenis', 'lenis-smooth');

      const onScroll = () => {
        ScrollTrigger.update();
      };
      lenis.on('scroll', onScroll);

      const onTick = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(onTick);
      gsap.ticker.lagSmoothing(0);

      teardown = () => {
        gsap.ticker.remove(onTick);
        lenis.off('scroll', onScroll);
        lenis.destroy();
        if (activeLenis === lenis) {
          activeLenis = null;
        }
        document.documentElement.classList.remove('lenis', 'lenis-smooth');
      };
    });
  };

  rafId = window.requestAnimationFrame(() => {
    rafId = 0;
    if (!disposed) startAsync();
  });

  return () => {
    disposed = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    teardown?.();
    teardown = null;
  };
}
