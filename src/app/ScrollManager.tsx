import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ROUTE_META } from '../config/seo';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { scrollToTop } from '../lib/scroll';
import { refreshScrollTriggers } from '../lib/smoothScroll';

export function ScrollManager() {
  const { pathname } = useLocation();
  const reducedMotion = useReducedMotion();
  const isFirstMount = useRef(true);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    scrollToTop();
    const refreshId = window.setTimeout(() => {
      refreshScrollTriggers();
    }, reducedMotion ? 90 : 380);

    const meta = ROUTE_META[pathname] ?? ROUTE_META['/404'];
    setAnnouncement(`Navigated to ${meta.title}`);

    if (isFirstMount.current) {
      isFirstMount.current = false;
      return () => window.clearTimeout(refreshId);
    }

    // Move focus to main heading (or main landmark) after route curtain swaps at midpoint (~340ms)
    const focusDelay = reducedMotion ? 100 : 380;
    const timer = window.setTimeout(() => {
      const h1 = document.querySelector<HTMLElement>('main h1');
      if (h1) {
        if (!h1.hasAttribute('tabindex')) {
          h1.setAttribute('tabindex', '-1');
        }
        h1.focus({ preventScroll: true });
      } else {
        document.getElementById('main-content')?.focus({ preventScroll: true });
      }
    }, focusDelay);

    return () => {
      window.clearTimeout(refreshId);
      window.clearTimeout(timer);
    };
  }, [pathname, reducedMotion]);

  return (
    <div className="sr-only" aria-live="polite" aria-atomic="true">
      {announcement}
    </div>
  );
}
