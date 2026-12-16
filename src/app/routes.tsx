import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Skeleton } from '../components/ui/Skeleton';

const HomePage = lazy(() => import('../pages/HomePage'));
const AboutPage = lazy(() => import('../pages/AboutPage'));
const ServicesPage = lazy(() => import('../pages/ServicesPage'));
const IntelligencePage = lazy(() => import('../pages/IntelligencePage'));
const PerformanceMarketingPage = lazy(() => import('../pages/PerformanceMarketingPage'));
const SearchIntelligencePage = lazy(() => import('../pages/SearchIntelligencePage'));
const GrowthMarketingPage = lazy(() => import('../pages/GrowthMarketingPage'));
const DigitalTransformationPage = lazy(() => import('../pages/DigitalTransformationPage'));
const StudioPage = lazy(() => import('../pages/StudioPage'));
const IndustriesPage = lazy(() => import('../pages/IndustriesPage'));
const HospitalityPage = lazy(() => import('../pages/HospitalityPage'));
const ContactPage = lazy(() => import('../pages/ContactPage'));
const PrivacyPage = lazy(() => import('../pages/PrivacyPage'));
const CookiesPage = lazy(() => import('../pages/CookiesPage'));
const AdminPage = lazy(() => import('../pages/AdminPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

export function AppRoutes() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/services/intelligence" element={<IntelligencePage />} />
        <Route path="/services/performance-marketing" element={<PerformanceMarketingPage />} />
        <Route path="/services/search-intelligence" element={<SearchIntelligencePage />} />
        <Route path="/services/growth-marketing" element={<GrowthMarketingPage />} />
        <Route path="/services/digital-transformation" element={<DigitalTransformationPage />} />
        <Route path="/studio" element={<StudioPage />} />
        <Route path="/industries" element={<IndustriesPage />} />
        <Route path="/hospitality" element={<HospitalityPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage lang="en" />} />
        <Route path="/cookies" element={<CookiesPage />} />

        {/* Arabic (/ar/...) mirror routes */}
        <Route path="/ar" element={<HomePage />} />
        <Route path="/ar/about" element={<AboutPage />} />
        <Route path="/ar/services" element={<ServicesPage />} />
        <Route path="/ar/services/intelligence" element={<IntelligencePage />} />
        <Route path="/ar/services/performance-marketing" element={<PerformanceMarketingPage />} />
        <Route path="/ar/services/search-intelligence" element={<SearchIntelligencePage />} />
        <Route path="/ar/services/growth-marketing" element={<GrowthMarketingPage />} />
        <Route path="/ar/services/digital-transformation" element={<DigitalTransformationPage />} />
        <Route path="/ar/studio" element={<StudioPage />} />
        <Route path="/ar/industries" element={<IndustriesPage />} />
        <Route path="/ar/hospitality" element={<HospitalityPage />} />
        <Route path="/ar/contact" element={<ContactPage />} />
        <Route path="/ar/privacy" element={<PrivacyPage lang="ar" />} />
        <Route path="/ar/cookies" element={<CookiesPage lang="ar" />} />

        <Route path="/admin" element={<AdminPage />} />

        {/* Legacy WordPress path redirects */}
        <Route path="/contact-us" element={<Navigate to="/contact" replace />} />
        <Route path="/coming-soon" element={<Navigate to="/" replace />} />
        <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
        <Route path="/privacy-policy-ar" element={<Navigate to="/ar/privacy" replace />} />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
