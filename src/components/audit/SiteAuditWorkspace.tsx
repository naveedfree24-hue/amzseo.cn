import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileDown,
  Info,
  Loader2,
  RefreshCw,
  Search,
  Wrench,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext.tsx';
import { useAppContext } from '../../context/AppContext.tsx';
import { recordLocalSiteAudit } from '../../lib/workspace/localWorkspace.ts';
import { ScoreRing } from './ScoreRing.tsx';
import type {
  SiteAuditComparison,
  SiteAuditIssueGroup,
  SiteAuditProgressEvent,
  SiteAuditResult,
} from '../../types/siteAudit.ts';

const HISTORY_STORAGE_KEY = 'naviseo_site_audit_history_v1';

interface StoredSiteAuditSummary {
  id: string;
  domain: string;
  rootUrl: string;
  finishedAt: string;
  overallScore: number;
  pagesCrawled: number;
  issueCodes: string[];
}

function loadSiteAuditHistory(): StoredSiteAuditSummary[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

function saveSiteAuditToHistory(audit: SiteAuditResult): SiteAuditComparison | null {
  if (typeof window === 'undefined') return null;
  const currentHistory = loadSiteAuditHistory();
  const prev = currentHistory.find((h) => h.domain === audit.domain);
  let comparison: SiteAuditComparison | null = null;
  const currentCodes = new Set(audit.issues.map((i) => i.code));

  if (prev && prev.id !== audit.id) {
    const prevCodes = new Set(prev.issueCodes);
    comparison = {
      previousAuditId: prev.id,
      previousAuditedAt: prev.finishedAt,
      previousScore: prev.overallScore,
      scoreDelta: audit.scoreBreakdown.overallScore - prev.overallScore,
      pagesDelta: audit.pagesCrawled - prev.pagesCrawled,
      newIssueCodes: Array.from(currentCodes).filter((c) => !prevCodes.has(c)),
      fixedIssueCodes: Array.from(prevCodes).filter((c) => !currentCodes.has(c)),
    };
  }

  const nextEntry: StoredSiteAuditSummary = {
    id: audit.id,
    domain: audit.domain,
    rootUrl: audit.rootUrl,
    finishedAt: audit.finishedAt,
    overallScore: audit.scoreBreakdown.overallScore,
    pagesCrawled: audit.pagesCrawled,
    issueCodes: Array.from(currentCodes),
  };

  const merged = [nextEntry, ...currentHistory.filter((h) => h.domain !== audit.domain)].slice(0, 20);
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // ignore quota error
  }
  return comparison;
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const s = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function formatAgeLabel(finishedAt: string, cachedAgeMinutes?: number): string {
  if (cachedAgeMinutes && cachedAgeMinutes > 0) {
    if (cachedAgeMinutes < 60) return `Cached ${cachedAgeMinutes}m ago`;
    const hrs = Math.round(cachedAgeMinutes / 60);
    return `Cached ${hrs}h ago`;
  }
  const diffSec = Math.max(0, Math.round((Date.now() - new Date(finishedAt).getTime()) / 1000));
  if (diffSec < 60) return 'Checked just now';
  if (diffSec < 3600) return `Checked ${Math.round(diffSec / 60)}m ago`;
  return `Checked ${Math.round(diffSec / 3600)}h ago`;
}

function SeverityLabel({ severity }: { severity: 'critical' | 'warning' | 'notice' }) {
  if (severity === 'critical') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        Critical
      </span>
    );
  }
  if (severity === 'warning') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        Warning
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
      <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      Notice
    </span>
  );
}

interface ProgressRow {
  url: string;
  statusCode: number;
  title: string | null;
  responseTimeMs: number;
}

export function SiteAuditWorkspace({
  initialUrl = '',
  compactHero = false,
  onAuditComplete,
}: {
  initialUrl?: string;
  compactHero?: boolean;
  onAuditComplete?: (audit: SiteAuditResult) => void;
}) {
  const { localePath } = useI18n();
  const { authToken } = useAppContext();
  const [searchParams] = useSearchParams();
  const queryUrl = searchParams.get('url') || '';
  const [urlInput, setUrlInput] = useState(initialUrl || queryUrl);

  useEffect(() => {
    if (queryUrl && !urlInput) {
      setUrlInput(queryUrl);
    }
  }, [queryUrl]); // eslint-disable-line react-hooks/exhaustive-deps
  const [maxPages, setMaxPages] = useState<number>(12);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [progressRows, setProgressRows] = useState<ProgressRow[]>([]);
  const [progressCount, setProgressCount] = useState<{ done: number; total: number }>({ done: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SiteAuditResult | null>(null);
  const [comparison, setComparison] = useState<SiteAuditComparison | null>(null);
  const [showFormula, setShowFormula] = useState(false);
  const [issueFilter, setIssueFilter] = useState<'all' | 'critical' | 'warning' | 'notice'>('all');
  const [expandedIssues, setExpandedIssues] = useState<Set<string>>(new Set());
  const [pageSearch, setPageSearch] = useState('');
  const [pageFilter, setPageFilter] = useState<'all' | 'issues' | 'errors' | 'orphans' | 'thin'>('all');
  const [sortBy, setSortBy] = useState<'issues' | 'status' | 'words' | 'depth'>('issues');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [pdfBusy, setPdfBusy] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  const runCrawl = async (e?: React.FormEvent, opts?: { overrideUrl?: string; skipCache?: boolean }) => {
    if (e) e.preventDefault();
    const target = (opts?.overrideUrl ?? urlInput).trim();
    if (!target) {
      setError('Enter a public domain or URL (for example https://example.com).');
      return;
    }
    if (opts?.overrideUrl) setUrlInput(opts.overrideUrl);

    setError(null);
    setLoading(true);
    setProgressRows([]);
    setProgressCount({ done: 0, total: maxPages });
    setStatusMessage('Connecting to NaviseoBot crawler...');

    try {
      const res = await fetch('/api/site-audit/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: target,
          maxPages,
          skipCache: Boolean(opts?.skipCache),
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok) {
        const txt = await res.text();
        let errMsg = `Site audit failed (HTTP ${res.status}).`;
        try {
          const parsed = JSON.parse(txt);
          if (typeof parsed.error === 'string' && parsed.error) errMsg = parsed.error;
        } catch {
          // keep fallback
        }
        throw new Error(errMsg);
      }

      if (contentType.includes('application/x-ndjson') && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let completedResult: SiteAuditResult | null = null;

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            let event: SiteAuditProgressEvent;
            try {
              event = JSON.parse(trimmed) as SiteAuditProgressEvent;
            } catch {
              continue;
            }
            if (event.type === 'status') {
              setStatusMessage(event.message);
            } else if (event.type === 'site_checks') {
              setStatusMessage(`Found ${event.pagesDiscovered} URL(s). Crawling pages...`);
              setProgressCount((prev) => ({
                done: prev.done,
                total: Math.max(1, Math.min(maxPages, event.pagesDiscovered)),
              }));
            } else if (event.type === 'page_done') {
              setProgressCount({ done: event.index, total: Math.max(event.index, event.total) });
              setProgressRows((prev) => [
                {
                  url: event.url,
                  statusCode: event.statusCode,
                  title: event.title,
                  responseTimeMs: event.responseTimeMs,
                },
                ...prev.slice(0, 9),
              ]);
            } else if (event.type === 'complete') {
              completedResult = event.result;
            } else if (event.type === 'error') {
              throw new Error(event.message);
            }
          }
        }

        if (!completedResult) {
          throw new Error('The crawl stream ended unexpectedly before finishing.');
        }
        setResult(completedResult);
        setComparison(saveSiteAuditToHistory(completedResult));
        recordLocalSiteAudit(completedResult);
        if (authToken) {
          fetch('/api/dashboard/site-audits', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
            body: JSON.stringify({ siteAudit: completedResult }),
          }).catch(() => {});
        }
        setExpandedIssues(new Set(completedResult.top5Fixes.slice(0, 1).map((i) => i.id)));
        onAuditComplete?.(completedResult);
      } else {
        // Fallback if host buffered JSON
        const data = await res.json();
        const audit = (data.siteAudit || data.result) as SiteAuditResult | undefined;
        if (!audit) throw new Error('Unexpected response format from site audit API.');
        setResult(audit);
        setComparison(saveSiteAuditToHistory(audit));
        recordLocalSiteAudit(audit);
        if (authToken) {
          fetch('/api/dashboard/site-audits', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
            body: JSON.stringify({ siteAudit: audit }),
          }).catch(() => {});
        }
        setExpandedIssues(new Set(audit.top5Fixes.slice(0, 1).map((i) => i.id)));
        onAuditComplete?.(audit);
      }

      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete site audit.');
    } finally {
      setLoading(false);
      setStatusMessage('');
    }
  };

  const toggleIssue = (id: string) => {
    setExpandedIssues((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filteredIssues = useMemo(() => {
    if (!result) return [];
    if (issueFilter === 'all') return result.issues;
    return result.issues.filter((i) => i.severity === issueFilter);
  }, [result, issueFilter]);

  const filteredPages = useMemo(() => {
    if (!result) return [];
    const q = pageSearch.trim().toLowerCase();
    const rows = result.pages.filter((p) => {
      if (q && !p.finalUrl.toLowerCase().includes(q) && !(p.title || '').toLowerCase().includes(q)) {
        return false;
      }
      if (pageFilter === 'issues') return p.issuesCount > 0;
      if (pageFilter === 'errors') return p.statusCode >= 400 || p.statusCode === 0;
      if (pageFilter === 'orphans') return p.isOrphan;
      if (pageFilter === 'thin') return p.thinContent;
      return true;
    });
    const dir = sortDir === 'asc' ? 1 : -1;
    rows.sort((a, b) => {
      if (sortBy === 'status') return (a.statusCode - b.statusCode) * dir;
      if (sortBy === 'words') return (a.wordCount - b.wordCount) * dir;
      if (sortBy === 'depth') return (a.clickDepth - b.clickDepth) * dir;
      return (a.issuesCount - b.issuesCount) * dir;
    });
    return rows;
  }, [result, pageSearch, pageFilter, sortBy, sortDir]);

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir(col === 'status' ? 'asc' : 'desc');
    }
  };

  const exportCsv = () => {
    if (!result) return;
    const headers = [
      'URL',
      'Status',
      'Indexable',
      'Indexability Reason',
      'Title',
      'Title Chars',
      'Title Px',
      'Meta Description Chars',
      'H1 Count',
      'Word Count',
      'Click Depth',
      'In Sitemap',
      'Orphan',
      'Issues Count',
      'Response Time (ms)',
      'Compression',
    ];
    const lines = [
      headers.map(escapeCsvCell).join(','),
      ...result.pages.map((p) =>
        [
          p.finalUrl,
          p.statusCode,
          p.indexable ? 'Yes' : 'No',
          p.indexabilityReason,
          p.title || '',
          p.titleLength,
          p.titlePixelWidth,
          p.metaDescriptionLength,
          p.h1Count,
          p.wordCount,
          p.clickDepth,
          p.inSitemap ? 'Yes' : 'No',
          p.isOrphan ? 'Yes' : 'No',
          p.issuesCount,
          p.responseTimeMs,
          p.compression,
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `naviseo-site-audit-${result.domain}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadPdf = async () => {
    if (!result || pdfBusy) return;
    setPdfBusy(true);
    try {
      const res = await fetch('/api/reports/site-audit-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteAudit: result }),
      });
      if (!res.ok) throw new Error('Could not generate PDF report.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `naviseo-site-audit-${result.domain}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF download failed.');
    } finally {
      setPdfBusy(false);
    }
  };

  const quickSites = [
    { label: 'naviseo.org', url: 'https://naviseo.org' },
    { label: '2qrcode.com', url: 'https://2qrcode.com' },
    { label: 'example.com', url: 'https://example.com' },
  ];

  const renderIssueCard = (issue: SiteAuditIssueGroup, indexLabel?: string) => {
    const isOpen = expandedIssues.has(issue.id);
    return (
      <div
        key={issue.id}
        className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-xl p-4 sm:p-5 transition-colors hover:border-[#C7B48E] dark:hover:border-slate-600"
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              {indexLabel && <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{indexLabel}</span>}
              <SeverityLabel severity={issue.severity} />
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-medium text-slate-600 dark:text-slate-300">
                {issue.affectedCount} {issue.affectedCount === 1 ? 'item' : 'items'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Impact {issue.impactScore}</span>
            </div>
            <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">{issue.title}</h4>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{issue.whyItMatters}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {issue.fixToolId && (
              <Link
                to={localePath(`/tools/${issue.fixToolId}`)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Fix it</span>
              </Link>
            )}
            {issue.guideSlug && (
              <Link
                to={localePath(`/blog/${issue.guideSlug}`)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DFD3B8] dark:border-slate-700 bg-[#F5EFE1] dark:bg-[#0B1120] hover:bg-[#E5D9BD] dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>Learn</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => toggleIssue(issue.id)}
              aria-expanded={isOpen}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold hover:bg-[#E5D9BD] dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{isOpen ? 'Hide details' : 'Details'}</span>
              {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {isOpen && (
          <div className="mt-4 pt-4 border-t border-[#EAE0C9] dark:border-slate-800 space-y-3 text-sm">
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">How to fix</p>
              <ol className="list-decimal list-inside space-y-1 text-slate-600 dark:text-slate-300">
                {issue.howToFixSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                Affected URLs &amp; evidence ({issue.affectedUrls.length})
              </p>
              <div className="max-h-56 overflow-y-auto divide-y divide-[#EAE0C9] dark:divide-slate-800 border border-[#DFD3B8] dark:border-slate-800 rounded-lg bg-[#F5EFE1] dark:bg-[#0B1120]">
                {issue.affectedUrls.map((item, i) => (
                  <div key={`${item.url}-${i}`} className="px-3 py-2 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <span className="font-mono text-slate-900 dark:text-slate-100 break-all">{item.url}</span>
                    <span className="text-slate-600 dark:text-slate-300 shrink-0 sm:max-w-[42%] sm:text-right">{item.evidence}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Search Box */}
      <div className={compactHero ? '' : 'bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-2xl p-5 sm:p-6'}>
        <form onSubmit={(e) => runCrawl(e)} className="flex flex-col md:flex-row items-stretch gap-3">
          <div className="relative flex-1 flex items-center">
            <Search className="w-5 h-5 text-[#1D4ED8] dark:text-blue-400 absolute left-3.5 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              inputMode="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Enter domain or URL (e.g. https://naviseo.org)"
              aria-label="Website domain or URL to audit"
              disabled={loading}
              className="w-full pl-11 pr-9 py-3.5 text-base text-slate-900 dark:text-slate-100 bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] placeholder:text-slate-400 dark:text-slate-500"
            />
            {urlInput && !loading && (
              <button
                type="button"
                onClick={() => setUrlInput('')}
                aria-label="Clear URL"
                className="absolute right-3 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <select
            value={maxPages}
            onChange={(e) => setMaxPages(Number(e.target.value))}
            disabled={loading}
            aria-label="Pages to crawl"
            className="px-3.5 py-3 text-sm font-medium text-slate-900 dark:text-slate-100 bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] md:w-52 shrink-0"
          >
            <option value={8}>Quick (8 pages)</option>
            <option value={12}>Edge max (12 pages)</option>
            <option value={25}>Standard (25 pages)</option>
            <option value={100}>Full (100 pages)</option>
          </select>

          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 min-h-[48px] cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Crawling...</span>
              </>
            ) : (
              <>
                <span>Run Site Audit</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            <span>Try:</span>
            {quickSites.map((s) => (
              <button
                key={s.url}
                type="button"
                disabled={loading}
                onClick={() => runCrawl(undefined, { overrideUrl: s.url })}
                className="font-mono font-semibold text-slate-800 dark:text-slate-200 hover:underline cursor-pointer disabled:opacity-50"
              >
                {s.label}
              </button>
            ))}
          </div>
          <span>Real live crawl via NaviseoBot/1.0 · Respects robots.txt · Zero fake metrics</span>
        </div>

        {/* Live Streaming Progress */}
        {loading && (
          <div className="mt-5 pt-4 border-t border-[#EAE0C9] dark:border-slate-800 space-y-3" role="status" aria-live="polite">
            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="font-medium text-slate-900 dark:text-slate-100">{statusMessage || 'Scanning website...'}</span>
              <span className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                {progressCount.done} / {progressCount.total} pages
              </span>
            </div>
            <div className="h-2 w-full bg-[#E8DEC5] dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1D4ED8] transition-transform duration-200 origin-left"
                style={{
                  transform: `scaleX(${Math.max(0.08, progressCount.total ? progressCount.done / progressCount.total : 0.15)})`,
                }}
              />
            </div>
            {progressRows.length > 0 && (
              <div className="max-h-40 overflow-y-auto divide-y divide-[#EAE0C9] dark:divide-slate-800 border border-[#DFD3B8] dark:border-slate-800 rounded-lg bg-[#F5EFE1] dark:bg-[#0B1120] text-xs">
                {progressRows.map((row, idx) => (
                  <div key={`${row.url}-${idx}`} className="px-3 py-1.5 flex items-center justify-between gap-3">
                    <div className="min-w-0 truncate">
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 mr-2 tabular-nums">
                        {row.statusCode}
                      </span>
                      <span className="font-mono text-slate-600 dark:text-slate-300">{row.url}</span>
                    </div>
                    <span className="tabular-nums text-slate-500 dark:text-slate-400 shrink-0">{row.responseTimeMs}ms</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => runCrawl(undefined, { skipCache: true })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FCF8EE] border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}
      </div>

      {/* Results Dashboard */}
      {result && (
        <div ref={resultsRef} className="space-y-8 scroll-mt-20">
          {/* Summary Header */}
          <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-2xl p-6 sm:p-8">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                <ScoreRing
                  score={result.scoreBreakdown.overallScore}
                  size={136}
                  grade={result.scoreBreakdown.grade}
                  label={`Grade ${result.scoreBreakdown.grade}`}
                />
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{result.dataSourceLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatAgeLabel(result.finishedAt, result.cachedAgeMinutes)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{(result.durationMs / 1000).toFixed(1)}s</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 font-display break-all">
                    {result.domain}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl tabular-nums">
                    Crawled <strong>{result.pagesCrawled}</strong> of <strong>{result.pagesDiscovered}</strong> discovered pages ·{' '}
                    <span className="text-red-700 font-semibold">{result.summary.criticalGroups} critical</span> ·{' '}
                    <span className="text-amber-800 font-semibold">{result.summary.warningGroups} warning</span> ·{' '}
                    <span className="text-slate-600 dark:text-slate-300 font-semibold">{result.summary.noticeGroups} notice</span>
                  </p>
                  {comparison && (
                    <p className="text-xs text-slate-800 dark:text-slate-200 font-medium tabular-nums">
                      vs previous audit ({new Date(comparison.previousAuditedAt).toLocaleDateString()}):{' '}
                      <span
                        className={
                          comparison.scoreDelta > 0
                            ? 'text-emerald-700 font-bold'
                            : comparison.scoreDelta < 0
                              ? 'text-red-700 font-bold'
                              : ''
                        }
                      >
                        {comparison.scoreDelta > 0 ? `+${comparison.scoreDelta}` : comparison.scoreDelta} points
                      </span>{' '}
                      · {comparison.fixedIssueCodes.length} fixed · {comparison.newIssueCodes.length} new
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => runCrawl(undefined, { overrideUrl: result.rootUrl, skipCache: true })}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#DFD3B8] dark:border-slate-700 bg-[#F5EFE1] dark:bg-[#0B1120] hover:bg-[#E5D9BD] dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Re-audit live
                </button>
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#DFD3B8] dark:border-slate-700 bg-[#F5EFE1] dark:bg-[#0B1120] hover:bg-[#E5D9BD] dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={downloadPdf}
                  disabled={pdfBusy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {pdfBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
                  Download PDF
                </button>
              </div>
            </div>

            {result.truncatedNote && (
              <p className="mt-5 pt-4 border-t border-[#EAE0C9] dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <strong>Crawl scope note:</strong> {result.truncatedNote}
              </p>
            )}

            {/* Transparent Formula Toggle */}
            <div className="mt-5 pt-4 border-t border-[#EAE0C9] dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowFormula((v) => !v)}
                className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{showFormula ? 'Hide score formula & pillar breakdown' : 'How is this score calculated? (transparent formula)'}</span>
                {showFormula ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showFormula && (
                <div className="mt-4 space-y-4">
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{result.scoreBreakdown.formulaExplanation}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    {result.scoreBreakdown.pillars.map((p) => (
                      <div key={p.key} className="p-3 rounded-lg bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-800">
                        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                          <span>Weight {p.weightPercent}%</span>
                          <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">{p.score}/100</span>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">{p.label}</p>
                        <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300 leading-snug">{p.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Site-Level Checks */}
          <section className="space-y-3">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">Site-level technical checks</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
              {[
                {
                  label: 'robots.txt',
                  ok: result.siteChecks.robotsTxt.exists,
                  detail: result.siteChecks.robotsTxt.note,
                },
                {
                  label: 'XML Sitemap',
                  ok: result.siteChecks.sitemap.found,
                  detail: result.siteChecks.sitemap.note,
                },
                {
                  label: 'Custom 404 status',
                  ok: result.siteChecks.custom404.returns404,
                  detail: result.siteChecks.custom404.note,
                },
                {
                  label: 'Favicon & HTTPS',
                  ok: result.siteChecks.favicon.present && result.siteChecks.httpsRedirect.redirectsToHttps !== false,
                  detail: `Favicon ${result.siteChecks.favicon.present ? 'found' : 'missing'} · ${result.siteChecks.httpsRedirect.note}`,
                },
              ].map((check) => (
                <div key={check.label} className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-xl p-4 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm">{check.label}</span>
                    {check.ok === true ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Pass
                      </span>
                    ) : check.ok === false ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" /> Fix
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Unchecked</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{check.detail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Fix These 5 First */}
          {result.top5Fixes.length > 0 && (
            <section className="space-y-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">Fix these 5 first</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Ranked by severity multiplied by number of affected pages or items.
                </p>
              </div>
              <div className="space-y-3">
                {result.top5Fixes.map((issue, idx) => renderIssueCard(issue, `0${idx + 1}.`))}
              </div>
            </section>
          )}

          {/* All Issues Grouped */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">All detected issues</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {result.summary.confirmedBrokenLinks} confirmed broken links · {result.summary.unverifiedLinks} unverified (403/timeout, never penalized)
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-[#E8DEC5] dark:bg-slate-800 rounded-lg self-start">
                {(
                  [
                    ['all', `All (${result.issues.length})`],
                    ['critical', `Critical (${result.summary.criticalGroups})`],
                    ['warning', `Warning (${result.summary.warningGroups})`],
                    ['notice', `Notice (${result.summary.noticeGroups})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setIssueFilter(key)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      issueFilter === key
                        ? 'bg-[#FCF8EE] dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {filteredIssues.length === 0 ? (
              <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-xl p-6 text-sm text-slate-600 dark:text-slate-300">
                No issues in this category across the crawled pages.
              </div>
            ) : (
              <div className="space-y-3">{filteredIssues.map((issue) => renderIssueCard(issue))}</div>
            )}
          </section>

          {/* Pages Table */}
          <section className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">Crawled pages ({filteredPages.length})</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {result.summary.indexablePages} indexable · {result.summary.orphanPages} orphan · {result.summary.thinPages} thin (&lt;300 words)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={pageSearch}
                  onChange={(e) => setPageSearch(e.target.value)}
                  placeholder="Filter URL or title..."
                  aria-label="Filter crawled pages"
                  className="px-3 py-1.5 text-xs bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
                <div className="flex items-center gap-1 p-1 bg-[#E8DEC5] dark:bg-slate-800 rounded-lg">
                  {(
                    [
                      ['all', 'All'],
                      ['issues', 'Issues'],
                      ['errors', 'Errors'],
                      ['orphans', 'Orphans'],
                      ['thin', 'Thin'],
                    ] as const
                  ).map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setPageFilter(k)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                        pageFilter === k ? 'bg-[#FCF8EE] dark:bg-slate-900 text-slate-900 dark:text-slate-100' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead className="bg-[#E8DEC5] dark:bg-slate-800 border-b border-[#DFD3B8] dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <tr>
                    <th className="py-3 px-4 sticky left-0 bg-[#E8DEC5] dark:bg-slate-800 z-10">URL</th>
                    <th className="py-3 px-3 text-right">
                      <button type="button" onClick={() => toggleSort('status')} className="inline-flex items-center gap-1 cursor-pointer">
                        Status <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-3">Title &amp; pixel width</th>
                    <th className="py-3 px-3 text-right">
                      <button type="button" onClick={() => toggleSort('issues')} className="inline-flex items-center gap-1 cursor-pointer">
                        Issues <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-3 text-right">
                      <button type="button" onClick={() => toggleSort('words')} className="inline-flex items-center gap-1 cursor-pointer">
                        Words <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-3 text-right">
                      <button type="button" onClick={() => toggleSort('depth')} className="inline-flex items-center gap-1 cursor-pointer">
                        Depth <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE0C9] dark:divide-slate-800 text-xs">
                  {filteredPages.map((p) => (
                    <tr key={p.finalUrl} className="hover:bg-[#EFE6D2] dark:hover:bg-slate-800/60 transition-colors">
                      <td className="py-2.5 px-4 max-w-[280px] sticky left-0 bg-[#FCF8EE] dark:bg-slate-900 hover:bg-[#EFE6D2] dark:hover:bg-slate-800/60">
                        <a
                          href={p.finalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-slate-900 dark:text-slate-100 hover:text-[#1D4ED8] dark:hover:text-blue-400 inline-flex items-center gap-1 truncate max-w-[260px]"
                        >
                          <span className="truncate">{p.finalUrl.replace(/^https?:\/\//i, '')}</span>
                          <ExternalLink className="w-3 h-3 shrink-0 opacity-60" aria-hidden="true" />
                        </a>
                        {!p.indexable && (
                          <div className="text-[11px] text-amber-800 mt-0.5">{p.indexabilityReason}</div>
                        )}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono font-semibold tabular-nums ${
                          p.statusCode >= 400
                            ? 'text-red-700'
                            : p.statusCode >= 300
                              ? 'text-amber-800'
                              : 'text-emerald-700'
                        }`}
                      >
                        {p.statusCode}
                      </td>
                      <td className="py-2.5 px-3 max-w-[260px]">
                        <p className="text-slate-900 dark:text-slate-100 truncate">{p.title || '— Missing title —'}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {p.titleLength} chars · {p.titlePixelWidth}/600 Arial px
                        </p>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {p.issuesCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">{p.wordCount}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">{p.clickDepth}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Honesty Notice */}
          <div className="bg-[#E8DEC5] dark:bg-slate-800/70 border border-[#DFD3B8] dark:border-slate-800 rounded-xl p-4 sm:p-5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <strong className="text-slate-900 dark:text-slate-100">What is not included here (honest data policy):</strong> Google clicks,
            impressions, average rankings, and keyword CTR are <em>Not available</em> until you connect your own Google
            Search Console property (planned in the next phase). Naviseo never estimates traffic, domain authority, or
            hidden backlink counts. Read our{' '}
            <Link to={localePath('/data-sources')} className="font-semibold text-[#1D4ED8] dark:text-blue-400 underline">
              Data Sources &amp; Transparency Policy
            </Link>
            .
          </div>
        </div>
      )}
    </div>
  );
}
