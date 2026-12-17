import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useIntro } from '../components/intro/IntroContext';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { ScrollProgressBar } from '../components/layout/ScrollProgressBar';
import { useConsent } from '../context/ConsentContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useInteractionPolish } from '../hooks/useSpotlight';
import { mountSmoothScroll } from '../lib/smoothScroll';
import { RouteTransition } from './RouteTransition';
import { ScrollManager } from './ScrollManager';

const LazyChatWidget = lazy(() => import('../components/chat/ChatWidget'));
const LazyLiquidCursor = lazy(() =>
  import('../components/effects/LiquidCursor').then((m) => ({ default: m.LiquidCursor }))
);
const LazyGlobalFieldBackdrop = lazy(
  () => import('../components/three/DfHeroFieldBackdrop')
);

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  useInteractionPolish();
  const { isActive } = useIntro();
  const { consent } = useConsent();
  const { pathname } = useLocation();
  const reducedMotion = useReducedMotion();
  const [cursorReady, setCursorReady] = useState(false);

  const isAdmin = pathname.startsWith('/admin');
  const showChatWidget = !isActive && !isAdmin && consent.functional;

  useEffect(() => {
    if (
      isAdmin ||
      isActive ||
      reducedMotion ||
      typeof window === 'undefined' ||
      !window.matchMedia('(any-hover: hover) and (any-pointer: fine)').matches
    ) {
      setCursorReady(false);
      return;
    }

    const rafId = window.requestAnimationFrame(() => {
      setCursorReady(true);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isAdmin, isActive, reducedMotion]);

  useEffect(() => {
    const cleanup = mountSmoothScroll({
      disabled: isAdmin || isActive || reducedMotion,
    });
    return cleanup;
  }, [isAdmin, isActive, reducedMotion]);

  return (
    <div className="relative flex min-h-screen flex-col df-surface-page text-[var(--text-primary)]">
      {!isAdmin && (
        <Suspense fallback={null}>
          <LazyGlobalFieldBackdrop placement="global" />
        </Suspense>
      )}
      <div className="relative z-10 flex min-h-screen flex-col">
        {cursorReady && (
          <Suspense fallback={null}>
            <LazyLiquidCursor />
          </Suspense>
        )}
        <ScrollProgressBar />
        <ScrollManager />
        <Header />
        <main id="main-content" tabIndex={-1} className="flex-1 outline-none pt-[var(--header-height)]">
          <RouteTransition>{children}</RouteTransition>
        </main>
        <Footer />
        {showChatWidget && (
          <Suspense fallback={null}>
            <LazyChatWidget />
          </Suspense>
        )}
      </div>
    </div>
  );
}
