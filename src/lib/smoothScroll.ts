import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

let activeLenis: Lenis | null = null;

export function getActiveLenis(): Lenis | null {
  return activeLenis;
}

export function refreshScrollTriggers(): void {
  ScrollTrigger.refresh();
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
 * Mounts Lenis synchronized strictly with GSAP's ticker and ScrollTrigger.update.
 * Automatically disabled on touch/coarse devices, reduced-motion preferences, /admin,
 * and during IntroGate overlays so native UX never feels intercepted.
 */
export function mountSmoothScroll(options: SmoothScrollControllerOptions): () => void {
  if (options.disabled || typeof window === 'undefined') {
    return () => {};
  }

  // Respect native momentum scrolling on touch-only mobile / tablet viewports
  if (window.matchMedia('(pointer: coarse)').matches) {
    return () => {};
  }

  const lenis = new Lenis({
    duration: 1.05,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    wheelMultiplier: 0.95,
    touchMultiplier: 1.0,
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

  return () => {
    gsap.ticker.remove(onTick);
    lenis.off('scroll', onScroll);
    lenis.destroy();
    if (activeLenis === lenis) {
      activeLenis = null;
    }
    document.documentElement.classList.remove('lenis', 'lenis-smooth');
  };
}
