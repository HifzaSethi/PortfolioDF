import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { scrollToTop } from '../lib/scroll';

interface RouteTransitionProps {
  children: ReactNode;
}

export function RouteTransition({ children }: RouteTransitionProps) {
  const { pathname } = useLocation();
  const reducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<'idle' | 'wiping' | 'settling'>('idle');
  const prevPathRef = useRef(pathname);

  useEffect(() => {
    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;
    scrollToTop();

    if (reducedMotion) {
      setPhase('settling');
      const doneTimer = window.setTimeout(() => {
        setPhase('idle');
      }, 150);
      return () => window.clearTimeout(doneTimer);
    }

    setPhase('wiping');
    const settleTimer = window.setTimeout(() => {
      setPhase('settling');
    }, 220);
    const doneTimer = window.setTimeout(() => {
      setPhase('idle');
    }, 520);

    return () => {
      window.clearTimeout(settleTimer);
      window.clearTimeout(doneTimer);
    };
  }, [pathname, reducedMotion]);

  return (
    <div className="relative">
      <div
        className={
          reducedMotion
            ? `transition-opacity duration-150 ${phase === 'settling' ? 'opacity-90' : 'opacity-100'}`
            : `transition-opacity duration-[260ms] ease-[var(--ease-out)] ${
                phase === 'wiping' ? 'opacity-80' : 'opacity-100'
              }`
        }
      >
        {children}
      </div>

      {!reducedMotion && phase !== 'idle' && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-x-0 bottom-0 top-0 z-[190] bg-[var(--bg-page)] border-t-2 border-[var(--pink)] transition-transform duration-[280ms] ease-[var(--ease-cinematic)] ${
            phase === 'wiping' ? 'translate-y-0' : '-translate-y-full'
          }`}
        />
      )}
    </div>
  );
}
