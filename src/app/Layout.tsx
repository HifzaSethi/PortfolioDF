import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { LiquidCursor } from '../components/effects/LiquidCursor';
import { useIntro } from '../components/intro/IntroContext';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { ScrollProgressBar } from '../components/layout/ScrollProgressBar';
import { PersistentCanvas } from '../components/scene/PersistentCanvas';
import { SceneProvider } from '../components/scene/SceneContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useInteractionPolish } from '../hooks/useSpotlight';
import { mountSmoothScroll } from '../lib/smoothScroll';
import { RouteTransition } from './RouteTransition';
import { ScrollManager } from './ScrollManager';

const LazyChatWidget = lazy(() => import('../components/chat/ChatWidget'));

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  useInteractionPolish();
  const { isActive } = useIntro();
  const { pathname } = useLocation();
  const reducedMotion = useReducedMotion();

  const isAdmin = pathname.startsWith('/admin');
  const showChatWidget = !isActive && !isAdmin;

  useEffect(() => {
    const cleanup = mountSmoothScroll({
      disabled: isAdmin || isActive || reducedMotion,
    });
    return cleanup;
  }, [isAdmin, isActive, reducedMotion]);

  return (
    <SceneProvider>
      <div className="flex min-h-screen flex-col df-surface-page text-[var(--text-primary)]">
        <PersistentCanvas />
        <LiquidCursor />
        <ScrollProgressBar />
        <ScrollManager />
        <Header />
        <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
          <RouteTransition>{children}</RouteTransition>
        </main>
        <Footer />
        {showChatWidget && (
          <Suspense fallback={null}>
            <LazyChatWidget />
          </Suspense>
        )}
      </div>
    </SceneProvider>
  );
}
