import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { scrollToTop } from '../lib/scroll';
import { refreshScrollTriggers } from '../lib/smoothScroll';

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
        refreshScrollTriggers();
      }, 160);
      return () => window.clearTimeout(doneTimer);
    }

    setPhase('wiping');
    const settleTimer = window.setTimeout(() => {
      setPhase('settling');
      refreshScrollTriggers();
    }, 340);
    const doneTimer = window.setTimeout(() => {
      setPhase('idle');
    }, 680);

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
            : `transition-opacity duration-[320ms] ease-[var(--ease-out)] ${
                phase === 'wiping' ? 'opacity-85' : 'opacity-100'
              }`
        }
      >
        {children}
      </div>

      {!reducedMotion && phase !== 'idle' && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-x-0 bottom-0 top-0 z-[190] rounded-t-[var(--radius-panel)] bg-[var(--black)] border-t border-[var(--purple-soft)]/50 transition-transform duration-[340ms] ease-[var(--ease-cinematic)] ${
            phase === 'wiping' ? 'translate-y-0' : '-translate-y-full'
          }`}
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(179, 79, 255, 0.28), rgba(0, 87, 255, 0.24) 60%, rgba(1, 1, 2, 0.98) 100%)',
            backgroundSize: '100% 3px',
            backgroundRepeat: 'no-repeat',
          }}
        />
      )}
    </div>
  );
}
