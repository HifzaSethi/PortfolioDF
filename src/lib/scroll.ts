import { scrollLenisTo } from './smoothScroll';

export function scrollToSection(elementId: string, offset = 96): void {
  const el = document.getElementById(elementId);
  if (!el) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset);

  scrollLenisTo(top, prefersReduced);
}

export function scrollToTop(): void {
  scrollLenisTo(0, true);
}
