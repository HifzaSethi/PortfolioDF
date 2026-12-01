import { lazy, Suspense, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useIntro } from '../components/intro/IntroContext';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { ScrollProgressBar } from '../components/layout/ScrollProgressBar';
import { useInteractionPolish } from '../hooks/useSpotlight';
import { isSupabaseConfigured } from '../lib/supabase';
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
  const showChatWidget = isSupabaseConfigured() && !isActive && !pathname.startsWith('/admin');

  return (
    <div className="flex min-h-screen flex-col df-surface-page text-[var(--text-primary)]">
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
  );
}
