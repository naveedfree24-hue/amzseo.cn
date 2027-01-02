import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumbs, buildBreadcrumbJsonLd } from '../components/layout/Breadcrumbs.tsx';
import { useI18n, usePageSeoMeta } from '../i18n/I18nContext.tsx';

function LegalShell({
  title,
  updated,
  path,
  children,
}: {
  title: string;
  updated: string;
  path: string;
  children: React.ReactNode;
}) {
  const { locale, t, localePath } = useI18n();
  void locale;
  void path;
  return (
    <div className="bg-[#F5EFE1] dark:bg-[#0B1120] min-h-screen py-14 sm:py-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: t.nav.home, to: localePath('/') }, { label: title }]} />
        <article className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-7 sm:p-10 space-y-5 shadow-sm">
          <header className="border-b border-[#EAE0C9] dark:border-slate-800 pb-5">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 font-display">{title}</h1>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">Last updated: {updated}</p>
          </header>
          <div className="space-y-4 text-sm text-slate-800 dark:text-slate-200 leading-relaxed">{children}</div>
        </article>
      </div>
    </div>
  );
}

function useLegalBreadcrumbLd(title: string, slug: string) {
  const { locale, t } = useI18n();
  const origin = typeof window !== 'undefined' ? window.location.origin.replace(/\/$/, '') : 'https://naviseo.org';
  return useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          name: `${title} | naviseo.org`,
          url: `${origin}/${locale}/${slug}`,
        },
        buildBreadcrumbJsonLd(origin, [
          { name: t.nav.home, path: `/${locale}` },
          { name: title, path: `/${locale}/${slug}` },
        ]),
      ],
    }),
    [locale, origin, slug, t.nav.home, title]
  );
}

export function PrivacyPage() {
  const { t } = useI18n();
  const jsonLd = useLegalBreadcrumbLd(t.footer.privacy, 'privacy');
  usePageSeoMeta({
    title: `${t.footer.privacy} | naviseo.org`,
    description: 'How naviseo.org collects, processes, and protects personal and technical audit data.',
    jsonLd,
  });
  return (
    <LegalShell title={t.footer.privacy} updated="2026-12-15" path="/privacy">
      <p>naviseo.org respects visitor privacy. Basic anonymous website audits (€0 plan) and standalone browser-local SEO tools do not require account registration.</p>
      <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 pt-2">1. Data Collected &amp; Retention</h2>
      <p>When you submit a public URL for live inspection, our server fetches only that public webpage and does not store raw target HTML. Client-side utilities run strictly inside your browser memory without uploading text or files. If you create an account or submit a consultation enquiry, we store your name, email address, and project/enquiry metadata in our SQLite database until you delete your projects or request removal via contact@naviseo.org.</p>
      <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 pt-2">2. Passwords &amp; Security</h2>
      <p>Account passwords are salted and hashed with cryptographic scrypt before storage. We never store plaintext passwords or sell personal information to third parties.</p>
      <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 pt-2">3. Advertising Readiness</h2>
      <p>We use Google Analytics 4 (measurement ID G-0EW9TP1EN9) with Consent Mode v2: analytics and advertising storage are denied by default until consent is granted. No third-party advertising scripts are loaded by default. Should Google AdSense be enabled in the future following publisher approval, an explicit consent notice will be provided.</p>
    </LegalShell>
  );
}

export function TermsPage() {
  const { t } = useI18n();
  const jsonLd = useLegalBreadcrumbLd(t.footer.terms, 'terms');
  usePageSeoMeta({
    title: `${t.footer.terms} | naviseo.org`,
    description: 'Terms of use for naviseo.org tools, audit reports, Free (10 websites), Pro (€9.99/mo), and Unlimited (€29/mo) workspace plans.',
    jsonLd,
  });
  return (
    <LegalShell title={t.footer.terms} updated="2026-12-15" path="/terms">
      <p>By using naviseo.org, you agree to submit only public website URLs that you own or are authorized to inspect for legitimate diagnostic purposes.</p>
      <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 pt-2">1. Acceptable Use</h2>
      <p>Automated abuse, denial-of-service attempts, or probing internal/restricted network endpoints is strictly prohibited and blocked by server-side validation and rate limits.</p>
      <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 pt-2">2. Plans &amp; Consulting Services</h2>
      <p>The Free plan includes up to 10 saved websites at €0 forever, the Pro plan expands capacity to 100 websites at €9.99/month, and the Unlimited plan (€29/month) supports unlimited saved websites. Custom human-reviewed audit packages (from €99) are governed by written scope confirmation.</p>
    </LegalShell>
  );
}

export function CookiePolicyPage() {
  const { t } = useI18n();
  const jsonLd = useLegalBreadcrumbLd(t.footer.cookies, 'cookies');
  usePageSeoMeta({
    title: `${t.footer.cookies} | naviseo.org`,
    description: 'Information about browser storage and cookie usage on naviseo.org.',
    jsonLd,
  });
  return (
    <LegalShell title={t.footer.cookies} updated="2026-12-15" path="/cookies">
      <p>naviseo.org operates without invasive tracking cookies. Anonymous audit history may be saved locally inside your browser’s localStorage for your convenience and can be cleared at any time.</p>
      <p>We use Google Analytics 4 (measurement ID G-0EW9TP1EN9) with Consent Mode v2: analytics and advertising storage are denied by default until consent is granted. Advertising cookies are not active unless and until third-party advertising is approved and explicitly consented to by the visitor.</p>
    </LegalShell>
  );
}

export function DisclaimerPage() {
  const { t } = useI18n();
  const jsonLd = useLegalBreadcrumbLd(t.footer.disclaimer, 'disclaimer');
  usePageSeoMeta({
    title: `${t.footer.disclaimer} | naviseo.org`,
    description: 'Important scope limitations and SEO ranking disclaimers for naviseo.org.',
    jsonLd,
  });
  return (
    <LegalShell title={t.footer.disclaimer} updated="2026-12-15" path="/disclaimer">
      <p>naviseo.org provides technical and on-page HTML diagnostics based on live webpage responses. Technical audit scores reflect adherence to structural web standards and do not guarantee search engine rankings, organic traffic volume, or revenue outcomes.</p>
      <p>naviseo.org operates without external paid SEO API dependencies; if affiliate links are introduced in editorial guides in the future, they will be clearly disclosed.</p>
    </LegalShell>
  );
}

export function NotFoundPage() {
  const { t, localePath } = useI18n();
  usePageSeoMeta({ title: '404 – Page Not Found | naviseo.org', description: 'The requested page could not be found.', noindex: true });

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 bg-[#F5EFE1] dark:bg-[#0B1120]">
      <div className="max-w-md text-center space-y-4 bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-8">
        <p className="text-5xl font-extrabold text-slate-800 dark:text-slate-200 font-display tabular-nums">404</p>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-display">Page Not Found</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          The page you requested does not exist or may have moved. Use our free SEO checker or browse our 44 dedicated tools (45 total SEO tools) below.
        </p>
        <div className="pt-2 flex items-center justify-center gap-3">
          <Link to={localePath('/')} className="px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold">
            {t.nav.home}
          </Link>
          <Link to={localePath('/tools')} className="px-5 py-2.5 rounded-lg bg-[#E8DEC5] dark:bg-slate-800 border border-[#D0C0A0] dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs font-semibold">
            {t.nav.tools}
          </Link>
        </div>
      </div>
    </div>
  );
}
