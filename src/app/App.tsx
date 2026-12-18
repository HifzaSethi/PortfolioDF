import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ConsentBanner } from '../components/consent/ConsentBanner';
import { IntroProvider } from '../components/intro/IntroContext';
import { IntroOverlay } from '../components/intro/IntroOverlay';
import { ConsentProvider } from '../context/ConsentContext';
import { ContentProvider } from '../context/ContentContext';
import { ThemeProvider } from '../hooks/useTheme';
import { LanguageProvider } from '../i18n/useLanguage';
import { applyInternalTrafficParam, initAnalyticsListeners } from '../lib/analytics';
import { ErrorBoundary } from './ErrorBoundary';
import { Layout } from './Layout';
import { AppRoutes } from './routes';

function AppShell() {
  useEffect(() => {
    applyInternalTrafficParam();
    return initAnalyticsListeners();
  }, []);

  return (
    <>
      <div id="app-shell">
        <Layout>
          <AppRoutes />
        </Layout>
      </div>
      <IntroOverlay />
      <ConsentBanner />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ConsentProvider>
          <ContentProvider>
            <IntroProvider>
              <BrowserRouter>
                <LanguageProvider>
                  <AppShell />
                </LanguageProvider>
              </BrowserRouter>
            </IntroProvider>
          </ContentProvider>
        </ConsentProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
