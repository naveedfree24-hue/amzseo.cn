import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuditInputBar } from '../components/audit/AuditInputBar.tsx';
import { AuditReportView } from '../components/audit/AuditReportView.tsx';
import { useAppContext } from '../context/AppContext.tsx';
import { useI18n, usePageSeoMeta } from '../i18n/I18nContext.tsx';

export function CheckerPage() {
  const { t } = useI18n();
  const { activeAudit, anonymousHistory, setActiveAudit } = useAppContext();

  usePageSeoMeta({
    title: `${t.checkerUi.title} – naviseo.org`,
    description: t.checkerUi.subtitle,
  });

  return (
    <div className="bg-[#FAF5EC] min-h-screen py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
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
