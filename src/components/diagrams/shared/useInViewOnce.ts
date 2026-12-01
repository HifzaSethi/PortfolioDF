import { useEffect, useState, type RefObject } from 'react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';

interface UseInViewOnceOptions {
  threshold?: number;
  rootMargin?: string;
}

export function useInViewOnce<T extends Element>(
  ref: RefObject<T | null>,
  { threshold = 0.45, rootMargin = '0px' }: UseInViewOnceOptions = {}
): boolean {
  const reducedMotion = useReducedMotion();
  const [hasEntered, setHasEntered] = useState<boolean>(() => {
    if (reducedMotion) return true;
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return true;
    return false;
  });

  useEffect(() => {
    if (reducedMotion) {
      setHasEntered(true);
      return;
    }
    if (hasEntered) return;

    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setHasEntered(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= threshold) {
            setHasEntered(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: [threshold], rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, threshold, rootMargin, hasEntered, reducedMotion]);

  return hasEntered;
}

export function useInViewActive<T extends Element>(
  ref: RefObject<T | null>,
  { threshold = 0.05, rootMargin = '80px' }: UseInViewOnceOptions = {}
): boolean {
  const [inView, setInView] = useState<boolean>(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setInView(entry.isIntersecting && entry.intersectionRatio >= threshold);
        }
      },
      { threshold: [0, threshold], rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, threshold, rootMargin]);

  return inView;
}
