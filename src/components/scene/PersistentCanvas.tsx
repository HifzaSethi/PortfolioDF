import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLocation } from 'react-router-dom';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { useIntro } from '../intro/IntroContext';
import { DfSculptureScene } from './DfSculptureScene';
import { useSceneStatus } from './SceneContext';

gsap.registerPlugin(ScrollTrigger);

export function PersistentCanvas() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<DfSculptureScene | null>(null);

  const { pathname } = useLocation();
  const { theme } = useTheme();
  const { isActive: introActive, introWebGLDisposed } = useIntro();
  const reducedMotion = useReducedMotion();
  const { webglSupported, webglFailed, markSceneReady, markWebglFailed } = useSceneStatus();

  const isAdmin = pathname.startsWith('/admin');
  const shouldMountWebGL =
    !isAdmin &&
    !introActive &&
    introWebGLDisposed &&
    webglSupported &&
    !webglFailed &&
    !reducedMotion;

  const themeRef = useRef(theme);
  const pathnameRef = useRef(pathname);
  const reducedRef = useRef(reducedMotion);
  themeRef.current = theme;
  pathnameRef.current = pathname;
  reducedRef.current = reducedMotion;

  // Create/destroy the single WebGL renderer cleanly (zero scene recreation on route/theme changes)
  useEffect(() => {
    if (!shouldMountWebGL) {
      markSceneReady(false);
      return;
    }

    const container = hostRef.current;
    if (!container) return;

    const engine = DfSculptureScene.create({
      container,
      theme: themeRef.current,
      pathname: pathnameRef.current,
      reducedMotion: reducedRef.current,
      onReady: () => markSceneReady(true),
      onUnavailable: () => markWebglFailed(),
    });

    if (!engine) return;
    sceneRef.current = engine;

    const startMs = performance.now();
    let lastTickMs = startMs;

    const onTick = () => {
      const now = performance.now();
      const elapsedSec = (now - startMs) * 0.001;
      const dtSec = (now - lastTickMs) * 0.001;
      lastTickMs = now;
      engine.tick(elapsedSec, dtSec);
    };

    gsap.ticker.add(onTick);

    const onVisibilityChange = () => {
      engine.setPaused(document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        engine.resize();
      }, 60);
    };
    window.addEventListener('resize', onResize, { passive: true });

    const finePointerMq = window.matchMedia('(pointer: fine)');
    const onPointerMove = (e: PointerEvent) => {
      if (!finePointerMq.matches) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
      engine.setPointer(nx, ny);
    };
    const onPointerLeave = () => engine.setPointer(0, 0);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);

    return () => {
      window.clearTimeout(resizeTimer);
      gsap.ticker.remove(onTick);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      engine.dispose();
      sceneRef.current = null;
      markSceneReady(false);
    };
  }, [shouldMountWebGL, markSceneReady, markWebglFailed]);

  // Sync theme updates without recreating renderer
  useEffect(() => {
    sceneRef.current?.setTheme(theme);
  }, [theme]);

  // Sync reduced motion updates
  useEffect(() => {
    sceneRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  // Coordinate ScrollTrigger scroll progress across current public route
  useEffect(() => {
    if (!shouldMountWebGL || !sceneRef.current) return;
    const engine = sceneRef.current;

    const getNormalizedScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      return Math.max(0, Math.min(1, window.scrollY / maxScroll));
    };

    engine.setRoute(pathname, getNormalizedScroll());

    const onWindowScroll = () => {
      engine.setScrollProgress(getNormalizedScroll());
    };
    window.addEventListener('scroll', onWindowScroll, { passive: true });

    const st = ScrollTrigger.create({
      id: `df-sculpture-${pathname}`,
      start: 0,
      end: 'max',
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        engine.setScrollProgress(self.progress);
      },
    });

    // Defer one refresh so Suspense lazy routes register full height cleanly
    const refreshId = window.setTimeout(() => {
      ScrollTrigger.refresh();
      engine.setScrollProgress(getNormalizedScroll());
    }, 120);

    return () => {
      window.clearTimeout(refreshId);
      window.removeEventListener('scroll', onWindowScroll);
      st.kill();
    };
  }, [pathname, shouldMountWebGL]);

  if (!shouldMountWebGL) return null;

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="df-sculpture-layer pointer-events-none fixed inset-0 z-[5] overflow-hidden"
    />
  );
}
