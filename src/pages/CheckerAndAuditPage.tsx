import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuditInputBar } from '../components/audit/AuditInputBar.tsx';
import { AuditReportView } from '../components/audit/AuditReportView.tsx';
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
    title: `${t.checkerUi.title} – naviseo.org`,
    description: t.checkerUi.subtitle,
    jsonLd: checkerJsonLd,
  });

  return (
    <div className="bg-[#FAF5EC] min-h-screen py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div>
          <Breadcrumbs items={[{ label: t.nav.home, to: localePath('/') }, { label: t.nav.checker }]} />
          <div className="max-w-3xl">
            <h1 className="text-3xl sm:text-4xl font-bold text-[#2A1A10] font-display tracking-tight">
              {t.checkerUi.title}
            </h1>
            <p className="mt-3 text-base text-[#5C4332]">
              {t.checkerUi.subtitle}
            </p>
            <div className="mt-6">
              <AuditInputBar onAuditComplete={(a) => setActiveAudit(a)} />
            </div>
          </div>
        </div>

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
          <div className="bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6">
            <h2 className="text-lg font-bold text-[#2A1A10] font-display">{t.checkerUi.recentAudits}</h2>
            <p className="text-xs text-[#7D6352] mt-1">{t.checkerUi.localStorageNote}</p>
            <div className="mt-4 divide-y divide-[#EADEC9]">
              {anonymousHistory.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-[#2A1A10] truncate">{item.finalUrl}</p>
                    <p className="text-xs text-[#7D6352] tabular-nums">{new Date(item.auditedAt).toLocaleString()}</p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-bold tabular-nums text-[#2A1A10]">{item.overallScore}/100</span>
                    <button
                      type="button"
                      onClick={() => setActiveAudit(item.audit)}
                      className="text-xs font-semibold text-[#6B442A] hover:text-[#3D2516] cursor-pointer underline"
                    >
                      {t.checkerUi.viewReport}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Audit Scope, HTML vs JS-SPA Methodology & Privacy Notice */}
        <section className="bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 sm:p-8 space-y-3">
          <h2 className="text-lg font-bold text-[#2A1A10] font-display">
            Audit Methodology, Scope Limitations &amp; Privacy
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-[#5C4332] leading-relaxed">
            <div>
              <h3 className="font-bold text-[#2A1A10] mb-1">Verifiable HTML &amp; Header Analysis</h3>
              <p>
                Audits inspect live HTTP responses, redirects, robots.txt, X-Robots-Tag headers, titles, descriptions, headings, canonicals, alt attributes, sampled links, and JSON-LD across 5 weighted pillars.
              </p>
            </div>
            <div>
              <h3 className="font-bold text-[#2A1A10] mb-1">HTML Fetch vs. Browser Rendering</h3>
              <p>
                Audits analyze initial server-returned HTML (matching raw crawler HTML fetches) rather than executing client JavaScript. Any external check blocked by a firewall or timeout is transparently marked Unverified and excluded from category penalties.
              </p>
            </div>
            <div>
              <h3 className="font-bold text-[#2A1A10] mb-1">Zero Raw HTML Storage</h3>
              <p>
                Public pages are inspected on demand without storing raw target webpage HTML. Anonymous recent history stays solely in your browser localStorage unless you create a signed-in workspace account.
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
  const [showNewInput, setShowNewInput] = useState(false);

  // Never index user-submitted audit result pages
  usePageSeoMeta({
    title: activeAudit ? `Audit Report: ${activeAudit.finalUrl} | naviseo.org` : 'SEO Audit Results | naviseo.org',
    description: 'Detailed technical and on-page SEO audit report.',
    noindex: true,
  });

  return (
    <div className="bg-[#FAF5EC] min-h-screen py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {(!activeAudit || showNewInput) && (
          <div className="bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 sm:p-8 max-w-3xl">
            <h1 className="text-2xl font-bold text-[#2A1A10] font-display">{t.hero.runAudit}</h1>
            <p className="mt-2 text-sm text-[#5C4332]">
              {t.checkerUi.subtitle}
            </p>
            <div className="mt-5">
              <AuditInputBar
                onAuditComplete={(audit) => {
                  setActiveAudit(audit);
                  setShowNewInput(false);
                }}
              />
            </div>
          </div>
        )}

        {activeAudit ? (
          <AuditReportView
            audit={activeAudit}
            onRunAnother={() => setShowNewInput(true)}
          />
        ) : (
          <div className="text-sm text-[#5C4332]">
            {t.checkerUi.noAuditYet}{' '}
            <Link to={localePath('/checker')} className="text-[#6B442A] font-semibold hover:underline">
              {t.nav.checker}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
