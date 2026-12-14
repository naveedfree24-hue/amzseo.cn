import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext.tsx';
import { I18nProvider } from './i18n/I18nContext.tsx';
import { isSupportedLocale } from './i18n/locales.ts';
import { SiteLayout } from './components/layout/SiteLayout.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { AuditResultsPage, CheckerPage } from './pages/CheckerAndAuditPage.tsx';
import { ToolDetailPage, ToolsPage } from './pages/ToolsPage.tsx';
import { BlogArticlePage, BlogCategoryPage, BlogHomePage } from './pages/BlogPages.tsx';
import { PricingPage, ServicesPage } from './pages/ServicesAndPricingPages.tsx';
import { AboutPage, ContactPage, FaqPage } from './pages/AboutPortfolioAndContactPages.tsx';
import {
  CookiePolicyPage,
  DisclaimerPage,
  NotFoundPage,
  PrivacyPage,
  TermsPage,
} from './pages/LegalAndNotFoundPages.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function getDefaultLocalePath(): string {
  try {
    const saved = window.localStorage.getItem('naviseo_preferred_locale') ?? undefined;
    if (isSupportedLocale(saved)) return `/${saved}`;
  } catch {
    // ignore storage access issues
  }
  return '/en';
}

function LocaleRoutes() {
  return (
    <SiteLayout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/checker" element={<CheckerPage />} />
        <Route path="/audit" element={<AuditResultsPage />} />
        <Route path="/tools" element={<ToolsPage />} />
        <Route path="/tools/:toolSlug" element={<ToolDetailPage />} />
        <Route path="/blog" element={<BlogHomePage />} />
        <Route path="/blog/category/:categorySlug" element={<BlogCategoryPage />} />
        <Route path="/blog/:slug" element={<BlogArticlePage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/cookies" element={<CookiePolicyPage />} />
        <Route path="/disclaimer" element={<DisclaimerPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </SiteLayout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AppProvider>
        <I18nProvider>
          <Routes>
            <Route path="/" element={<Navigate to={getDefaultLocalePath()} replace />} />
            <Route path="/:locale/*" element={<LocaleRoutes />} />
            <Route path="*" element={<Navigate to={getDefaultLocalePath()} replace />} />
          </Routes>
        </I18nProvider>
      </AppProvider>
    </BrowserRouter>
  );
}
