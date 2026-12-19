import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { resolveRouteSceneId } from '../components/three/types';
import { getRouteMotionProfile } from '../config/motion';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { scrollToTop } from '../lib/scroll';

interface RouteTransitionProps {
  children: ReactNode;
}

/**
 * Non-blocking cinematic route transition:
 * - Syncs route motion accent tokens onto <html> so buttons, links & sweeps match the active page.
 * - Dispatches `df:route-transition` so the persistent 3D SceneController performs a subtle dolly pulse.
 * - Uses a fast translucent diagonal material/light sweep (no opaque freeze curtain, no heavy blur).
 */
export function RouteTransition({ children }: RouteTransitionProps) {
  const { pathname } = useLocation();
  const reducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<'idle' | 'entering'>('idle');
  const [sweepKey, setSweepKey] = useState(0);
  const prevPathRef = useRef(pathname);

  // Keep CSS custom properties synced to the active route's motion personality
  useEffect(() => {
    const sceneId = resolveRouteSceneId(pathname);
    const profile = getRouteMotionProfile(sceneId);
    const root = document.documentElement;
    root.dataset.motionRoute = sceneId;
    root.dataset.motionTone = profile.accentTone;
    root.style.setProperty('--route-sweep-color', profile.sweepColor);
    root.style.setProperty('--route-btn-glow', profile.buttonGlow);
    root.style.setProperty('--route-btn-shift', `${profile.buttonShiftPx}px`);
  }, [pathname]);

  useEffect(() => {
    if (prevPathRef.current === pathname) return;
    const fromPath = prevPathRef.current;
    prevPathRef.current = pathname;
    scrollToTop();

    const toSceneId = resolveRouteSceneId(pathname);
    const fromSceneId = resolveRouteSceneId(fromPath);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('df:route-transition', {
          detail: { from: fromSceneId, to: toSceneId },
        })
      );
    }

    if (reducedMotion) {
      setPhase('entering');
      const doneTimer = window.setTimeout(() => setPhase('idle'), 140);
      return () => window.clearTimeout(doneTimer);
    }

    setSweepKey((k) => k + 1);
    setPhase('entering');
    const doneTimer = window.setTimeout(() => {
      setPhase('idle');
    }, 520);

    return () => {
      window.clearTimeout(doneTimer);
    };
  }, [pathname, reducedMotion]);

  return (
    <div className="relative">
      <div
        key={pathname}
        className={
          reducedMotion
            ? 'df-route-enter-reduced'
            : 'df-route-enter'
        }
      >
        {children}
      </div>

      {!reducedMotion && phase === 'entering' && (
        <div
          key={sweepKey}
          aria-hidden="true"
          className="df-route-sweep pointer-events-none fixed inset-0 z-[190]"
        >
          <span className="df-route-sweep-beam" />
          <span className="df-route-sweep-edge" />
        </div>
      )}
    </div>
  );
}
