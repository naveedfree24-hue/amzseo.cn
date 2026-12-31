import { Component, Suspense, lazy, useEffect, type ComponentType, type ErrorInfo, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext.tsx';
import { I18nProvider } from './i18n/I18nContext.tsx';
import { isSupportedLocale } from './i18n/locales.ts';
import { SiteLayout } from './components/layout/SiteLayout.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { NotFoundPage } from './pages/LegalAndNotFoundPages.tsx';

function lazyWithRetry<T extends ComponentType<unknown>>(loader: () => Promise<{ default: T }>) {
  return lazy(async () => {
    try {
      return await loader();
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
      return await loader();
    }
  });
}

const CheckerPage = lazyWithRetry(() => import('./pages/CheckerAndAuditPage.tsx').then((m) => ({ default: m.CheckerPage })));
const AuditResultsPage = lazyWithRetry(() => import('./pages/CheckerAndAuditPage.tsx').then((m) => ({ default: m.AuditResultsPage })));
const ToolsPage = lazyWithRetry(() => import('./pages/ToolsPage.tsx').then((m) => ({ default: m.ToolsPage })));
const ToolDetailPage = lazyWithRetry(() => import('./pages/ToolsPage.tsx').then((m) => ({ default: m.ToolDetailPage })));
const BlogHomePage = lazyWithRetry(() => import('./pages/BlogPages.tsx').then((m) => ({ default: m.BlogHomePage })));
const BlogCategoryPage = lazyWithRetry(() => import('./pages/BlogPages.tsx').then((m) => ({ default: m.BlogCategoryPage })));
const BlogArticlePage = lazyWithRetry(() => import('./pages/BlogPages.tsx').then((m) => ({ default: m.BlogArticlePage })));
const PricingPage = lazyWithRetry(() => import('./pages/ServicesAndPricingPages.tsx').then((m) => ({ default: m.PricingPage })));
const ServicesPage = lazyWithRetry(() => import('./pages/ServicesAndPricingPages.tsx').then((m) => ({ default: m.ServicesPage })));
const AboutPage = lazyWithRetry(() => import('./pages/AboutPortfolioAndContactPages.tsx').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazyWithRetry(() => import('./pages/AboutPortfolioAndContactPages.tsx').then((m) => ({ default: m.ContactPage })));
const FaqPage = lazyWithRetry(() => import('./pages/AboutPortfolioAndContactPages.tsx').then((m) => ({ default: m.FaqPage })));
const PrivacyPage = lazyWithRetry(() => import('./pages/LegalAndNotFoundPages.tsx').then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazyWithRetry(() => import('./pages/LegalAndNotFoundPages.tsx').then((m) => ({ default: m.TermsPage })));
const CookiePolicyPage = lazyWithRetry(() => import('./pages/LegalAndNotFoundPages.tsx').then((m) => ({ default: m.CookiePolicyPage })));
const DisclaimerPage = lazyWithRetry(() => import('./pages/LegalAndNotFoundPages.tsx').then((m) => ({ default: m.DisclaimerPage })));
const DataSourcesPage = lazyWithRetry(() => import('./pages/TransparencyPages.tsx').then((m) => ({ default: m.DataSourcesPage })));
const BotInfoPage = lazyWithRetry(() => import('./pages/TransparencyPages.tsx').then((m) => ({ default: m.BotInfoPage })));
const DashboardPage = lazyWithRetry(() => import('./pages/DashboardPage.tsx').then((m) => ({ default: m.DashboardPage })));

class RouteErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error boundary prevents uncaught chunk crashes from blanking out the UI
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] bg-[#F5EFE1] dark:bg-[#0B1120] flex items-center justify-center px-4">
          <div className="max-w-md w-full bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 text-center space-y-4">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">Page Module Refresh Required</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              A new version or temporary connection hiccup prevented loading this view. Reload to continue cleanly.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function PageFallback() {
  return <div className="min-h-[60vh] bg-[#F5EFE1] dark:bg-[#0B1120]" aria-busy="true" />;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function LocaleRoutes() {
  return (
    <SiteLayout>
      <RouteErrorBoundary>
        <Suspense fallback={<PageFallback />}>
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
            <Route path="/data-sources" element={<DataSourcesPage />} />
            <Route path="/bot" element={<BotInfoPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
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
            <Route
              path="/"
              element={
                <SiteLayout>
                  <HomePage />
                </SiteLayout>
              }
            />
            <Route path="/en" element={<Navigate to="/" replace />} />
            <Route path="/en/" element={<Navigate to="/" replace />} />
            <Route path="/:locale/*" element={<LocaleRoutes />} />
            <Route
              path="*"
              element={
                <SiteLayout>
                  <NotFoundPage />
                </SiteLayout>
              }
            />
          </Routes>
        </I18nProvider>
      </AppProvider>
    </BrowserRouter>
  );
}
