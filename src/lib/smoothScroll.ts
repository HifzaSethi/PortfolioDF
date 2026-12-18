import type Lenis from 'lenis';

let activeLenis: Lenis | null = null;
let scrollTriggerRef: typeof import('gsap/ScrollTrigger').ScrollTrigger | null = null;
const velocityListeners = new Set<(velocity: number) => void>();

export function getActiveLenis(): Lenis | null {
  return activeLenis;
}

export function refreshScrollTriggers(): void {
  scrollTriggerRef?.refresh();
}

export function subscribeScrollVelocity(cb: (velocity: number) => void): () => void {
  velocityListeners.add(cb);
  return () => {
    velocityListeners.delete(cb);
  };
}

function emitScrollVelocity(velocity: number): void {
  for (const listener of velocityListeners) {
    listener(velocity);
  }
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
 * Refreshes ScrollTrigger once web fonts settle so SplitText/pins measure cleanly.
 * Automatically disabled on touch/coarse devices, reduced-motion preferences, /admin,
 * and during Intro overlays.
 */
export function mountSmoothScroll(options: SmoothScrollControllerOptions): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  // Always allow native velocity fallback even when Lenis isn't active (mobile / reduced-motion off)
  const isTouchOrReduced =
    options.disabled ||
    window.matchMedia('(pointer: coarse)').matches ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (isTouchOrReduced) {
    let lastY = window.scrollY;
    let lastMs = performance.now();
    const onNativeScroll = () => {
      const now = performance.now();
      const dt = Math.max(8, now - lastMs);
      const dy = window.scrollY - lastY;
      lastY = window.scrollY;
      lastMs = now;
      emitScrollVelocity((dy / dt) * 16.67);
    };
    window.addEventListener('scroll', onNativeScroll, { passive: true });
    return () => window.removeEventListener('scroll', onNativeScroll);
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

      const onScroll = (e: { velocity?: number }) => {
        ScrollTrigger.update();
        if (typeof e?.velocity === 'number') {
          emitScrollVelocity(e.velocity);
        }
      };
      lenis.on('scroll', onScroll);

      const onTick = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(onTick);
      gsap.ticker.lagSmoothing(0);

      if (document.fonts?.ready) {
        void document.fonts.ready.then(() => {
          if (!disposed) ScrollTrigger.refresh();
        });
      }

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
