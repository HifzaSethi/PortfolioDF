import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { useLanguage } from '../../i18n/useLanguage';
import { isLowPowerDevice } from './dfMaterials';
import type { SceneController } from './SceneController';

export function GlobalScene() {
  const { theme } = useTheme();
  const { isRtl } = useLanguage();
  const { pathname } = useLocation();
  const reducedMotion = useReducedMotion();

  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SceneController | null>(null);

  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [fallbackActive, setFallbackActive] = useState<boolean>(() => isLowPowerDevice());

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => {
      setIsDesktopViewport(window.innerWidth >= 768);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const enableWebGL = isDesktopViewport && !reducedMotion && !fallbackActive;

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!enableWebGL || !mountEl) return;

    let disposed = false;
    let instance: SceneController | null = null;

    void import('./SceneController')
      .then(({ SceneController: Controller }) => {
        if (disposed || !mountRef.current) return;
        instance = new Controller(mountRef.current, {
          theme,
          isRtl,
          pathname,
          reducedMotion,
          onContextLost: () => setFallbackActive(true),
        });
        controllerRef.current = instance;
      })
      .catch(() => {
        if (!disposed) {
          setFallbackActive(true);
        }
      });

    return () => {
      disposed = true;
      if (instance) {
        instance.dispose();
        instance = null;
      }
      if (controllerRef.current) {
        controllerRef.current = null;
      }
    };
    // Keep WebGL context mounted across route/theme/language changes!
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enableWebGL]);

  useEffect(() => {
    controllerRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    controllerRef.current?.setRtl(isRtl);
  }, [isRtl]);

  useEffect(() => {
    controllerRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    controllerRef.current?.syncRoute(pathname);
  }, [pathname]);

  const isDay = theme === 'day';
  const perimeterGlowStyle = isDay
    ? 'radial-gradient(ellipse 54% 44% at 88% 92%, rgba(226,51,137,0.065) 0%, transparent 72%)'
    : 'radial-gradient(ellipse 58% 46% at 88% 92%, rgba(226,51,137,0.095) 0%, transparent 74%)';

  const staticFallbackBg = isDay
    ? 'radial-gradient(circle at 78% 24%, rgba(26, 28, 38, 0.06) 0%, transparent 48%), linear-gradient(165deg, #EAE7E0 0%, #F4F2EE 58%, #EAE7E0 100%)'
    : 'radial-gradient(circle at 78% 24%, rgba(226, 51, 137, 0.08) 0%, transparent 48%), linear-gradient(165deg, #07070A 0%, #0E0E14 60%, #07070A 100%)';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{ background: !enableWebGL ? staticFallbackBg : undefined }}
    >
      {enableWebGL && <div ref={mountRef} className="absolute inset-0 h-full w-full" />}
      <div className="absolute inset-0" style={{ backgroundImage: perimeterGlowStyle }} />
    </div>
  );
}

export default GlobalScene;
