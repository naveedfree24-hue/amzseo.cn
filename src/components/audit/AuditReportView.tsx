import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  BookmarkCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  HelpCircle,
  Info,
  ListChecks,
  RotateCcw,
  Share2,
} from 'lucide-react';
import type { AuditCategoryId, AuditIssueItem, AuditResult } from '../../types/seo.ts';
import { useI18n } from '../../i18n/I18nContext.tsx';
import { trackAnalyticsEvent } from '../../lib/analytics/tracker.ts';
import { ScoreRing } from './ScoreRing.tsx';

function getToolRouteForIssue(issueCode: string): { slug: string; label: string } | null {
  if (issueCode.startsWith('TITLE_')) return { slug: 'meta-title-checker', label: 'Open Meta Title Checker' };
  if (issueCode.startsWith('META_DESC_')) return { slug: 'meta-description-checker', label: 'Open Meta Description Checker' };
  if (issueCode.startsWith('H1_') || issueCode === 'HEADING_HIERARCHY') {
    return { slug: 'heading-hierarchy-checker', label: 'Open Heading Hierarchy Analyzer' };
  }
  if (issueCode.startsWith('CANONICAL_')) return { slug: 'canonical-checker', label: 'Open Canonical URL Checker' };
  if (issueCode.startsWith('ROBOTS_NOINDEX') || issueCode === 'VIEWPORT_MISSING') {
    return { slug: 'meta-robots-checker', label: 'Open Meta Robots & Indexability Checker' };
  }
  if (issueCode.startsWith('ROBOTS_TXT') || issueCode === 'ROBOTS_SITEMAP_MISSING') {
    return { slug: 'robots-txt-viewer', label: 'Open Robots.txt Viewer' };
  }
  if (issueCode === 'REDIRECT_CHAIN' || issueCode === 'HTTP_STATUS_ERROR' || issueCode === 'HTTPS_MISSING') {
    return { slug: 'redirect-checker', label: 'Open Redirect Checker' };
  }
  if (issueCode === 'IMAGES_MISSING_ALT') return { slug: 'image-alt-checker', label: 'Open Image Alt Checker' };
  if (issueCode === 'BROKEN_LINKS_DETECTED' || issueCode === 'MALFORMED_LINKS' || issueCode === 'LINKS_NONE') {
    return { slug: 'broken-link-checker', label: 'Open Broken Link Checker' };
  }
  if (issueCode.startsWith('JSONLD_')) return { slug: 'schema-validator', label: 'Open Schema Markup Validator' };
  if (issueCode.startsWith('OG_')) return { slug: 'open-graph-checker', label: 'Open Open Graph Checker' };
  if (issueCode === 'CONTENT_THIN') return { slug: 'word-counter', label: 'Open Word Counter' };
  return null;
}

function getPriorityRank(issue: AuditIssueItem): number {
  const label =
    issue.priorityLabel ??
    (issue.severity === 'critical' ? 'High Priority' : issue.severity === 'warning' ? 'Medium Priority' : 'Low Priority');
  if (label === 'High Priority') return 0;
  if (label === 'Medium Priority') return 1;
  return 2;
}

function getPriorityLabel(issue: AuditIssueItem): 'High Priority' | 'Medium Priority' | 'Low Priority' {
  if (issue.priorityLabel) return issue.priorityLabel;
  if (issue.severity === 'critical') return 'High Priority';
  if (issue.severity === 'warning') return 'Medium Priority';
  return 'Low Priority';
}

function SeverityIcon({ issue }: { issue: AuditIssueItem }) {
  if (issue.status === 'pass') {
    return <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />;
  }
  if (issue.status === 'unable_to_verify' || issue.status === 'not_applicable') {
    return <HelpCircle className="w-5 h-5 text-slate-500 shrink-0" aria-hidden="true" />;
  }
  if (issue.severity === 'critical') {
    return <AlertCircle className="w-5 h-5 text-red-600 shrink-0" aria-hidden="true" />;
  }
  if (issue.severity === 'warning') {
    return <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />;
  }
  return <Info className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />;
}

function statusBadgeLabel(issue: AuditIssueItem, t: ReturnType<typeof useI18n>['t']): string {
  if (issue.status === 'pass') return t.audit.passed;
  if (issue.status === 'unable_to_verify') return t.audit.unverified;
  if (issue.status === 'not_applicable') return 'Optional Notice';
  if (issue.severity === 'critical') return t.audit.critical;
  if (issue.severity === 'warning') return t.audit.warnings;
  return 'Info';
}

export function AuditReportView({
  audit,
  onRunAnother,
  isSample = false,
}: {
  audit: AuditResult;
  onRunAnother?: () => void;
  isSample?: boolean;
}) {
  const { t, localePath } = useI18n();
  const [filter, setFilter] = useState<'all' | 'issues' | 'passed' | AuditCategoryId>('all');
  const [expandedCodes, setExpandedCodes] = useState<Record<string, boolean>>({});
  const [activeInspectionTab, setActiveInspectionTab] = useState<
    'headings' | 'images' | 'links' | 'schema' | 'social'
  >('headings');
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);
  const [completedPlanCodes, setCompletedPlanCodes] = useState<Record<string, boolean>>({});

  const planStorageKey = `naviseo_plan_done_v1:${audit.finalUrl}`;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(planStorageKey);
      if (raw) {
        setCompletedPlanCodes(JSON.parse(raw) as Record<string, boolean>);
      } else {
        setCompletedPlanCodes({});
      }
    } catch {
      setCompletedPlanCodes({});
    }
  }, [planStorageKey]);

  const togglePlanTask = (issueCode: string) => {
    setCompletedPlanCodes((prev) => {
      const next = { ...prev, [issueCode]: !prev[issueCode] };
      try {
        window.localStorage.setItem(planStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const toggleIssue = (code: string) => {
    setExpandedCodes((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    setPdfError(null);
    try {
      const { generateAuditPdfBytes } = await import('../../lib/reports/pdfGenerator.ts');
      const pdfBytes = await generateAuditPdfBytes(audit);
      const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const host = new URL(audit.finalUrl).hostname.replace(/[^a-zA-Z0-9.-]/g, '_');
      a.href = url;
      a.download = `naviseo-org-${host}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      trackAnalyticsEvent('report_download');
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'Unable to generate PDF report in this browser.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleShareReport = async () => {
    const topIssues = audit.issues
      .filter((i) => i.status !== 'pass' && i.status !== 'not_applicable')
      .slice(0, 5)
      .map((i) => `- [${getPriorityLabel(i)}] ${i.title}: ${i.howToFix}`)
      .join('\n');
    const summaryText = [
      `SEO Audit Report for ${audit.finalUrl}`,
      `Overall Technical Health Score: ${audit.overallScore}/100 (${audit.summary.passedCount} passed, ${audit.summary.criticalCount} critical, ${audit.summary.warningCount} warnings)`,
      topIssues ? `Top Priority Fixes:\n${topIssues}` : 'All verifiable checks passed.',
      `Generated with naviseo.org Free SEO Checker`,
    ].join('\n\n');

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedShare(true);
      trackAnalyticsEvent('report_shared');
      window.setTimeout(() => setCopiedShare(false), 2500);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const actionPlanItems = audit.issues
    .filter((item) => item.status !== 'pass' && item.status !== 'unable_to_verify' && item.issueCode !== 'IMAGES_NONE')
    .sort((a, b) => getPriorityRank(a) - getPriorityRank(b));

  const completedPlanCount = actionPlanItems.filter((item) => completedPlanCodes[item.issueCode]).length;

  const filteredIssues = audit.issues.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'issues') return item.status !== 'pass' && item.status !== 'not_applicable';
    if (filter === 'passed') return item.status === 'pass';
    return item.category === filter;
  });

  const m = audit.metrics;

  const categoryLabel = (id: AuditCategoryId, fallback: string) => {
    switch (id) {
      case 'technical':
        return t.audit.technical;
      case 'onpage':
        return t.audit.onpage;
      case 'indexability':
        return t.audit.indexability;
      case 'images_links':
        return t.audit.imagesLinks;
      case 'structured_social':
        return t.audit.structuredSocial;
      default:
        return fallback;
    }
  };

  return (
    <div className="space-y-8">
      {/* Header Card */}
      <div className="bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 min-w-0">
            {isSample && (
              <p className="text-xs font-semibold text-[#92400E]">{t.sections.sampleLabel}</p>
            )}
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-bold text-[#2A180D] break-all font-display">
                {audit.finalUrl}
              </h2>
              <a
                href={audit.finalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#6B442A] hover:text-[#3D2516]"
                aria-label="Open audited webpage"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B442A] tabular-nums">
              <span>{new Date(audit.auditedAt).toLocaleString()}</span>
              <span aria-hidden="true">·</span>
              <span>HTTP {m.httpStatus}</span>
              <span aria-hidden="true">·</span>
              <span>{m.responseTimeMs} ms</span>
              <span aria-hidden="true">·</span>
              <span>{Math.round(m.pageSizeBytes / 1024)} KB HTML</span>
              <span aria-hidden="true">·</span>
              <span>{m.wordCount} words</span>
            </div>
          </div>

          {!isSample && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                className="px-4 py-2.5 rounded-lg bg-[#3D2516] hover:bg-[#53321E] text-[#FFFDF8] text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>{downloadingPdf ? '...' : t.audit.downloadPdf}</span>
              </button>
              <button
                type="button"
                onClick={handleShareReport}
                className="px-4 py-2.5 rounded-lg bg-[#FAF5EC] border border-[#6B442A] hover:bg-[#F3EAD9] text-[#3D2516] text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedShare ? <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" /> : <Share2 className="w-4 h-4" aria-hidden="true" />}
                <span>{copiedShare ? 'Summary Copied' : 'Share Report'}</span>
              </button>
              <Link
                to={localePath('/dashboard')}
                className="px-4 py-2.5 rounded-lg bg-[#FAF5EC] border border-[#CBB89D] hover:border-[#6B442A] text-[#3D2516] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <BookmarkCheck className="w-4 h-4 text-[#92400E]" aria-hidden="true" />
                <span>Save Report</span>
              </Link>
              {onRunAnother && (
                <button
                  type="button"
                  onClick={onRunAnother}
                  className="px-4 py-2.5 rounded-lg bg-[#FAF5EC] border border-[#6B442A] hover:bg-[#F3EAD9] text-[#3D2516] text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>{t.audit.runAnother}</span>
                </button>
              )}
              <Link
                to={localePath('/services')}
                className="px-4 py-2.5 rounded-lg bg-[#F3EAD9] text-[#3D2516] border border-[#CBB89D] hover:bg-[#E7D8BE] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <span>{t.audit.requestHelp}</span>
              </Link>
            </div>
          )}
        </div>

        {pdfError && (
          <div role="alert" className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            {pdfError}
          </div>
        )}

        {/* Score Overview + Category Breakdown */}
        <div className="mt-8 pt-8 border-t border-[#E7D8BE] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-4 flex flex-col items-center justify-center p-6 bg-[#FAF5EC] rounded-xl border border-[#6B442A]/50">
            <ScoreRing score={audit.overallScore} label={t.audit.overallScore} />
            <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2 text-xs text-[#5C3D2E] tabular-nums">
              <span>{t.audit.passed}: <strong className="text-emerald-700">{audit.summary.passedCount}</strong></span>
              <span>{t.audit.critical}: <strong className="text-red-700">{audit.summary.criticalCount}</strong></span>
              <span>{t.audit.warnings}: <strong className="text-amber-700">{audit.summary.warningCount}</strong></span>
              <span>{t.audit.unverified}: <strong className="text-[#3D2516]">{audit.summary.unverifiedCount}</strong></span>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {audit.categories.map((cat) => {
                const s = cat.score ?? 0;
                const barColor =
                  cat.score === null
                    ? 'bg-[#CBB89D]'
                    : s >= 80
                      ? 'bg-emerald-600'
                      : s >= 55
                        ? 'bg-amber-600'
                        : 'bg-red-600';
                return (
                  <div key={cat.id} className="p-4 rounded-xl border border-[#CBB89D] bg-[#FFFDF8]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#2A180D]">{categoryLabel(cat.id, cat.name)}</span>
                      <span className="text-sm font-bold tabular-nums text-[#2A180D]">
                        {cat.score !== null ? `${cat.score}/100` : t.audit.unverified}
                      </span>
                    </div>
                    <div className="mt-2 h-2 bg-[#F3EAD9] rounded-full overflow-hidden">
                      <div className={`h-full ${barColor} rounded-full`} style={{ width: `${cat.score ?? 0}%` }} />
                    </div>
                    <p className="mt-2 text-xs text-[#6B442A] leading-relaxed">
                      {cat.weightPercentage}% · {cat.calculationExplanation}
                    </p>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-[#6B442A] leading-relaxed">
              {audit.scoringFormulaExplanation} Scores reflect observable HTML and HTTP hygiene only and do not predict or guarantee Google search rankings.
            </p>
          </div>
        </div>
      </div>

      {/* Signature Feature: Your Website Improvement Plan (Prioritized Checklist) */}
      <section className="bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7D8BE] pb-5">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#92400E]">
              <ListChecks className="w-4 h-4" aria-hidden="true" />
              <span>Prioritized Action Plan · Saved Per URL</span>
            </div>
            <h3 className="mt-1 text-xl font-bold text-[#2A180D] font-display">Your Website Improvement Plan</h3>
            <p className="mt-1 text-xs text-[#5C3D2E]">
              Work through High Priority crawl and metadata fixes first. Effort durations are estimates for typical CMS/code updates.
            </p>
          </div>

          {actionPlanItems.length > 0 && (
            <div className="bg-[#FAF5EC] border border-[#CBB89D] rounded-xl px-4 py-3 min-w-[200px]">
              <div className="flex items-center justify-between text-xs font-semibold text-[#2A180D] tabular-nums">
                <span>Checklist Progress</span>
                <span>{completedPlanCount} / {actionPlanItems.length}</span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-[#EADEC9] overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all"
                  style={{ width: `${Math.round((completedPlanCount / actionPlanItems.length) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {actionPlanItems.length === 0 ? (
          <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>
              All verifiable technical, on-page, indexability, and link checks passed on this page. Re-run after future updates to keep standards clean.
            </span>
          </div>
        ) : (
          <div className="space-y-4">
            {actionPlanItems.map((item) => {
              const priority = getPriorityLabel(item);
              const done = Boolean(completedPlanCodes[item.issueCode]);
              const toolHelper = getToolRouteForIssue(item.issueCode);
              const badgeColor =
                priority === 'High Priority'
                  ? 'bg-red-50 text-red-800 border-red-200'
                  : priority === 'Medium Priority'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-slate-100 text-slate-700 border-slate-200';
              return (
                <div
                  key={`plan-${item.issueCode}`}
                  className={`p-4 sm:p-5 rounded-xl border transition-colors ${
                    done ? 'bg-emerald-50/50 border-emerald-200' : 'bg-[#FAF5EC] border-[#CBB89D]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() => togglePlanTask(item.issueCode)}
                        className="mt-1 w-4 h-4 accent-[#3D2516] rounded cursor-pointer shrink-0"
                      />
                      <div>
                        <p className={`text-sm font-bold ${done ? 'line-through text-[#6B442A]' : 'text-[#2A180D]'}`}>
                          {item.title}
                        </p>
                        <p className="text-xs text-[#5C3D2E] mt-1">{item.whyItMatters}</p>
                      </div>
                    </label>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold ${badgeColor}`}>
                        {priority}
                      </span>
                      {item.estimatedEffort && (
                        <span className="px-2.5 py-1 rounded-md bg-[#FFFDF8] border border-[#CBB89D] text-[11px] font-medium text-[#5C3D2E]">
                          {item.estimatedEffort}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 ms-7 space-y-2.5 text-xs text-[#3D2516]">
                    <p>
                      <strong className="text-[#2A180D]">Affected URL: </strong>
                      <span className="font-mono break-all text-[#5C3D2E]">{item.affectedUrl || audit.finalUrl}</span>
                    </p>
                    <p>
                      <strong className="text-[#2A180D]">How to Fix: </strong>
                      <span>{item.howToFix}</span>
                    </p>
                    {item.correctExample && (
                      <div className="p-3 rounded-lg bg-[#FFFDF8] border border-[#CBB89D]">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-[#92400E] mb-1">
                          Example of Correct Implementation
                        </p>
                        <pre className="font-mono text-[11px] text-[#2A180D] whitespace-pre-wrap break-all">
                          {item.correctExample}
                        </pre>
                      </div>
                    )}
                    {toolHelper && (
                      <Link
                        to={localePath(`/tools/${toolHelper.slug}`)}
                        className="inline-flex items-center gap-1.5 font-semibold text-[#92400E] hover:text-[#3D2516] underline"
                      >
                        <span>{toolHelper.label}</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Detailed Findings with Expandable Recommendations */}
      <div className="bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#E7D8BE]">
          <div>
            <h3 className="text-lg font-bold text-[#2A180D] font-display">{t.audit.checksTab}</h3>
            <p className="text-sm text-[#6B442A] mt-1">{t.audit.evidence} · {t.audit.whyItMatters} · {t.audit.howToFix}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3EAD9] rounded-lg border border-[#CBB89D]">
            {[
              { id: 'all', label: `${t.audit.allFilter} (${audit.issues.length})` },
              {
                id: 'issues',
                label: `Issues & Notices (${audit.summary.failedCount + audit.summary.partialCount + audit.summary.unverifiedCount})`,
              },
              { id: 'passed', label: `${t.audit.passed} (${audit.summary.passedCount})` },
              { id: 'technical', label: t.audit.technical },
              { id: 'onpage', label: t.audit.onpage },
              { id: 'indexability', label: t.audit.indexability },
              { id: 'images_links', label: t.audit.imagesLinks },
              { id: 'structured_social', label: t.audit.structuredSocial },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as typeof filter)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id ? 'bg-[#3D2516] text-[#FFFDF8] shadow-sm' : 'text-[#5C3D2E] hover:text-[#2A180D]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[#E7D8BE]">
          {filteredIssues.map((issue) => {
            const open = Boolean(expandedCodes[issue.issueCode]);
            return (
              <div key={issue.issueCode} className="py-4">
                <button
                  type="button"
                  onClick={() => toggleIssue(issue.issueCode)}
                  aria-expanded={open}
                  className="w-full flex items-start justify-between gap-4 text-start py-1 cursor-pointer group"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <SeverityIcon issue={issue} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#2A180D] group-hover:text-[#92400E] transition-colors">
                        {issue.title}
                      </p>
                      <p className="text-xs text-[#6B442A] mt-0.5">
                        {statusBadgeLabel(issue, t)} · {categoryLabel(issue.category, issue.category)} · {issue.description}
                      </p>
                    </div>
                  </div>
                  <span className="text-[#6B442A] shrink-0 mt-0.5">
                    {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </span>
                </button>

                {open && (
                  <div className="mt-3 ms-8 p-4 rounded-xl bg-[#FAF5EC] border border-[#6B442A]/50 space-y-2.5 text-xs text-[#3D2516]">
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5C3D2E]">
                      <span>
                        <strong className="text-[#2A180D]">Priority: </strong>
                        {getPriorityLabel(issue)}
                      </span>
                      {issue.estimatedEffort && (
                        <span>
                          <strong className="text-[#2A180D]">Effort: </strong>
                          {issue.estimatedEffort}
                        </span>
                      )}
                      <span>
                        <strong className="text-[#2A180D]">Affected URL: </strong>
                        <span className="font-mono break-all">{issue.affectedUrl || audit.finalUrl}</span>
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#2A180D]">{t.audit.evidence}: </span>
                      <span className="font-mono break-all text-[#5C3D2E]">{issue.evidence}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#2A180D]">{t.audit.whyItMatters}: </span>
                      <span>{issue.whyItMatters}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#2A180D]">{t.audit.howToFix}: </span>
                      <span>{issue.howToFix}</span>
                    </div>
                    {issue.correctExample && (
                      <div className="p-3 rounded-lg bg-[#FFFDF8] border border-[#CBB89D]">
                        <span className="font-semibold text-[#92400E] block mb-1">Example of Correct Implementation:</span>
                        <pre className="font-mono text-[11px] text-[#2A180D] whitespace-pre-wrap break-all">
                          {issue.correctExample}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Extracted Technical Elements Explorer */}
      <div className="bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E7D8BE]">
          <h3 className="text-lg font-bold text-[#2A180D] font-display">{t.audit.overviewTab}</h3>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3EAD9] rounded-lg border border-[#CBB89D]">
            {[
              { id: 'headings', label: `${t.audit.headingsTab} (${m.h1Count + m.h2Count + m.h3Count})` },
              { id: 'images', label: `${t.audit.imagesTab} (${m.totalImages})` },
              { id: 'links', label: `${t.audit.linksTab} (${m.internalLinksCount + m.externalLinksCount})` },
              { id: 'schema', label: `${t.audit.schemaTab} (${m.structuredDataBlocks.length})` },
              { id: 'social', label: t.audit.metadataTab },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveInspectionTab(tab.id as typeof activeInspectionTab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeInspectionTab === tab.id ? 'bg-[#3D2516] text-[#FFFDF8] shadow-sm' : 'text-[#5C3D2E] hover:text-[#2A180D]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          {activeInspectionTab === 'headings' && (
            <div className="space-y-2">
              {m.headings.length === 0 ? (
                <p className="text-sm text-[#6B442A]">No H1, H2, or H3 headings were extracted from the HTML.</p>
              ) : (
                m.headings.map((h, idx) => (
                  <div key={idx} className="flex items-baseline gap-3 py-2 border-b border-[#E7D8BE] text-sm">
                    <span className="font-mono text-xs font-semibold text-[#92400E] w-8 shrink-0">{h.level}</span>
                    <span className="text-[#2A180D]">{h.text}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {activeInspectionTab === 'images' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#CBB89D] text-[#6B442A]">
                    <th className="py-2 pe-4 font-semibold">Image Source</th>
                    <th className="py-2 pe-4 font-semibold">Alt Attribute</th>
                    <th className="py-2 font-semibold text-right">Dimensions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7D8BE]">
                  {m.imagesSample.length === 0 ? (
                    <tr><td colSpan={3} className="py-4 text-[#6B442A]">No images found.</td></tr>
                  ) : (
                    m.imagesSample.map((img, i) => (
                      <tr key={i} className="hover:bg-[#FAF5EC]">
                        <td className="py-2.5 pe-4 font-mono text-[#3D2516] max-w-xs truncate">{img.src}</td>
                        <td className="py-2.5 pe-4 text-[#3D2516]">
                          {!img.hasAltAttribute ? (
                            <span className="text-red-700 font-medium">Missing alt</span>
                          ) : img.isEmptyAlt ? (
                            <span className="text-[#6B442A]">Empty alt=""</span>
                          ) : (
                            img.alt
                          )}
                        </td>
                        <td className="py-2.5 text-right tabular-nums text-[#5C3D2E]">
                          {img.hasDimensions ? `${img.width}×${img.height}` : 'Not set'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeInspectionTab === 'links' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#CBB89D] text-[#6B442A]">
                    <th className="py-2 pe-4 font-semibold">URL</th>
                    <th className="py-2 pe-4 font-semibold">Type</th>
                    <th className="py-2 font-semibold text-right">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7D8BE]">
                  {m.linksSample.length === 0 ? (
                    <tr><td colSpan={3} className="py-4 text-[#6B442A]">No links extracted.</td></tr>
                  ) : (
                    m.linksSample.map((lnk, i) => (
                      <tr key={i} className="hover:bg-[#FAF5EC]">
                        <td className="py-2.5 pe-4 font-mono text-[#3D2516] max-w-sm truncate">{lnk.url}</td>
                        <td className="py-2.5 pe-4 text-[#5C3D2E] capitalize">{lnk.type}</td>
                        <td className="py-2.5 text-right tabular-nums font-medium">
                          {lnk.verificationStatus === 'verified_ok' && (
                            <span className="text-emerald-700">Verified HTTP {lnk.httpStatus}</span>
                          )}
                          {lnk.verificationStatus === 'confirmed_broken' && (
                            <span className="text-red-700">Broken HTTP {lnk.httpStatus}</span>
                          )}
                          {lnk.verificationStatus === 'unverified' && (
                            <span className="text-[#6B442A]">{lnk.errorNote || 'Unverified'}</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeInspectionTab === 'schema' && (
            <div className="space-y-3">
              {m.structuredDataBlocks.length === 0 ? (
                <p className="text-sm text-[#6B442A]">No JSON-LD structured data blocks found.</p>
              ) : (
                m.structuredDataBlocks.map((b) => (
                  <div key={b.index} className="p-4 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] text-xs">
                    <p className="font-semibold text-[#2A180D]">
                      Block #{b.index} · {b.validJson ? `Valid JSON (${b.types.join(', ') || 'Generic'})` : `Invalid JSON: ${b.error}`}
                    </p>
                    <pre className="mt-2 font-mono text-[#5C3D2E] whitespace-pre-wrap break-all">{b.rawPreview}</pre>
                  </div>
                ))
              )}
            </div>
          )}

          {activeInspectionTab === 'social' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] space-y-2">
                <p className="font-semibold text-[#2A180D] text-sm">Document Head Metadata</p>
                <p><span className="text-[#6B442A]">Title:</span> {m.title || 'Missing'}</p>
                <p><span className="text-[#6B442A]">Meta Description:</span> {m.metaDescription || 'Missing'}</p>
                <p><span className="text-[#6B442A]">Canonical:</span> {m.canonicals.join(', ') || 'Missing'}</p>
                <p><span className="text-[#6B442A]">HTML lang:</span> {m.htmlLang || 'Missing'}</p>
                <p><span className="text-[#6B442A]">Robots Meta:</span> {m.robotsMeta || 'Not specified'}</p>
              </div>
              <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] space-y-2">
                <p className="font-semibold text-[#2A180D] text-sm">Open Graph & Twitter Cards</p>
                <p><span className="text-[#6B442A]">og:title:</span> {m.openGraph.title || 'Missing'}</p>
                <p><span className="text-[#6B442A]">og:description:</span> {m.openGraph.description || 'Missing'}</p>
                <p><span className="text-[#6B442A]">og:image:</span> {m.openGraph.image || 'Missing'}</p>
                <p><span className="text-[#6B442A]">og:url:</span> {m.openGraph.url || 'Missing'}</p>
                <p><span className="text-[#6B442A]">twitter:card:</span> {m.twitterCard || 'Not specified'}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Honest Scope Disclaimer */}
      <p className="text-xs text-[#6B442A] leading-relaxed">{audit.disclaimer}</p>
    </div>
  );
}
