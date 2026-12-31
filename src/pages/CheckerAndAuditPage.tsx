import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuditInputBar } from '../components/audit/AuditInputBar.tsx';
import { AuditReportView } from '../components/audit/AuditReportView.tsx';
import { PageCheckerEditor } from '../components/audit/PageCheckerEditor.tsx';
import { SiteAuditWorkspace } from '../components/audit/SiteAuditWorkspace.tsx';
import { Breadcrumbs, buildBreadcrumbJsonLd } from '../components/layout/Breadcrumbs.tsx';
import { useAppContext } from '../context/AppContext.tsx';
import { useI18n, usePageSeoMeta } from '../i18n/I18nContext.tsx';

export function CheckerPage() {
  const { locale, t, localePath } = useI18n();
  const { activeAudit, anonymousHistory, setActiveAudit } = useAppContext();
  const origin = typeof window !== 'undefined' ? window.location.origin.replace(/\/$/, '') : 'https://naviseo.org';

  const checkerJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'SoftwareApplication',
          name: `${t.checkerUi.title} – naviseo.org`,
          applicationCategory: 'SEOApplication',
          operatingSystem: 'Web',
          url: `${origin}/${locale}/checker`,
          description: t.checkerUi.subtitle,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
        },
        buildBreadcrumbJsonLd(origin, [
          { name: t.nav.home, path: `/${locale}` },
          { name: t.nav.checker, path: `/${locale}/checker` },
        ]),
      ],
    }),
    [locale, origin, t.checkerUi.subtitle, t.checkerUi.title, t.nav.checker, t.nav.home]
  );

  usePageSeoMeta({
    title: `${t.checkerUi.title} & Meta Title Pixel Checker | Naviseo`,
    description: t.checkerUi.subtitle,
    jsonLd: checkerJsonLd,
  });

  return (
    <div className="bg-[#F5EFE1] dark:bg-[#0B1120] min-h-screen py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <Breadcrumbs items={[{ label: t.nav.home, to: localePath('/') }, { label: t.nav.checker }]} />
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white font-display tracking-tight">
              {t.checkerUi.title}
            </h1>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
              {t.checkerUi.subtitle}
            </p>
            <div className="mt-6">
              <AuditInputBar onAuditComplete={(a) => setActiveAudit(a)} />
            </div>
          </div>
          <Link
            to={localePath('/audit')}
            className="inline-flex items-center justify-center px-4 h-11 rounded-xl border border-[#D0C0A0] dark:border-slate-700 bg-[#FCF8EE] dark:bg-slate-900 hover:bg-[#EFE6D2] dark:hover:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            Need a multi-page Site Audit?
          </Link>
        </div>

        {/* Module B — Live SERP & Social Snippet Editor (Real Canvas Arial Pixel Width) */}
        <PageCheckerEditor
          initialUrl={activeAudit?.finalUrl || 'https://naviseo.org/'}
          initialTitle={activeAudit?.metrics.title || ''}
          initialDescription={activeAudit?.metrics.metaDescription || ''}
          initialOgImage={activeAudit?.metrics.openGraph?.image || null}
        />

        {activeAudit && (
          <AuditReportView
            audit={activeAudit}
            onRunAnother={() => {
              setActiveAudit(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {anonymousHistory.length > 0 && (
          <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white font-display">{t.checkerUi.recentAudits}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.checkerUi.localStorageNote}</p>
            <div className="mt-4 divide-y divide-[#EAE0C9] dark:divide-slate-800">
              {anonymousHistory.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 dark:text-white truncate">{item.finalUrl}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{new Date(item.auditedAt).toLocaleString()}</p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-bold tabular-nums text-slate-900 dark:text-white">{item.overallScore}/100</span>
                    <button
                      type="button"
                      onClick={() => setActiveAudit(item.audit)}
                      className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      {t.checkerUi.viewReport}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <section className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white font-display">
            Audit Methodology, Scope Limitations &amp; Privacy
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white mb-1">Verifiable HTML &amp; Header Analysis</h3>
              <p>
                Audits inspect live HTTP responses, redirects, robots.txt, X-Robots-Tag headers, titles, descriptions, headings, canonicals, alt attributes, sampled links, and JSON-LD across 5 weighted pillars.
              </p>
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white mb-1">HTML Fetch vs. Browser Rendering</h3>
              <p>
                Audits analyze initial server-returned HTML rather than executing client JavaScript. Any external check blocked by a firewall or timeout is transparently marked Unverified and excluded from category penalties.
              </p>
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white mb-1">Zero Raw HTML Storage</h3>
              <p>
                Public pages are inspected on demand without storing raw target webpage HTML. Read our{' '}
                <Link to={localePath('/data-sources')} className="font-semibold text-[#1D4ED8] dark:text-blue-400 underline">
                  Data Sources Policy
                </Link>
                .
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export function AuditResultsPage() {
  const { t, localePath } = useI18n();
  const { activeAudit, setActiveAudit } = useAppContext();
  const [mode, setMode] = useState<'site' | 'single'>(activeAudit ? 'single' : 'site');

  usePageSeoMeta({
    title: activeAudit ? `Audit Report: ${activeAudit.finalUrl} | naviseo.org` : 'Free Website Site Audit | naviseo.org',
    description: 'Run a live multi-page SEO site audit with transparent scoring, Fix-this-5-first priorities, CSV export, and PDF report.',
    noindex: true,
  });

  return (
    <div className="bg-[#F5EFE1] dark:bg-[#0B1120] min-h-screen py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Breadcrumbs items={[{ label: t.nav.home, to: localePath('/') }, { label: 'Site Audit' }]} />
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white font-display tracking-tight">
              Website Site Audit
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Crawl pages live, see top 5 fixes ranked by impact, and export CSV or PDF reports.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#E8DEC5] dark:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setMode('site')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'site'
                  ? 'bg-[#FCF8EE] dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Multi-page Site Audit
            </button>
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'single'
                  ? 'bg-[#FCF8EE] dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Single-page Report
            </button>
          </div>
        </div>

        {mode === 'site' ? (
          <SiteAuditWorkspace />
        ) : (
          <div className="space-y-6">
            <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 max-w-3xl">
              <AuditInputBar onAuditComplete={(audit) => setActiveAudit(audit)} />
            </div>
            {activeAudit ? (
              <AuditReportView
                audit={activeAudit}
                onRunAnother={() => setActiveAudit(null)}
              />
            ) : (
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {t.checkerUi.noAuditYet}{' '}
                <Link to={localePath('/checker')} className="text-[#1D4ED8] dark:text-blue-400 font-semibold hover:underline">
                  {t.nav.checker}
                </Link>
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
