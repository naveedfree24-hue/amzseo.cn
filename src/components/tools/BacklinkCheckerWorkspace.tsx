import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Flag,
  History,
  Info,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';

type BacklinkMatchMode = 'domain' | 'exact_url';
type BacklinkStatus = 'live' | 'redirected_live' | 'missing' | 'broken_source' | 'blocked' | 'non_html' | 'error';
type AnchorCategory = 'branded' | 'keyword' | 'naked_url' | 'generic' | 'image_alt' | 'empty' | 'contextual';
type LinkPlacement = 'content' | 'nav_header' | 'sidebar' | 'footer' | 'other';
type FollowType = 'follow' | 'nofollow' | 'sponsored' | 'ugc' | 'mixed';

interface BacklinkResultItem {
  sourceUrl: string;
  sourceFinalUrl: string;
  referringDomain: string;
  status: BacklinkStatus;
  statusLabel: string;
  httpStatus: number | null;
  redirectCount: number;
  latencyMs: number;
  sourceTitle: string;
  sourceRobots: string;
  sourceNoindex: boolean;
  sourceCanonical: string;
  sourceCanonicalMismatch: boolean;
  totalExternalLinksOnPage: number;
  matchesFoundOnPage: number;
  targetHref: string;
  anchorText: string;
  imageAlt: string;
  linkType: 'text' | 'image' | 'mixed' | 'empty';
  anchorCategory: AnchorCategory;
  rel: string;
  followType: FollowType;
  targetBlank: boolean;
  placement: LinkPlacement;
  contextSnippet: string;
  riskFlags: string[];
  errorMessage?: string;
}

interface TargetReadinessReport {
  requestedUrl: string;
  finalUrl: string;
  hostname: string;
  apexDomain: string;
  httpStatus: number | null;
  title: string;
  h1: string;
  canonical: string;
  canonicalSelfMatch: boolean | null;
  robotsMeta: string;
  xRobotsTag: string;
  isNoindex: boolean;
  internalLinksCount: number;
  externalLinksCount: number;
  externalNofollowCount: number;
  externalSponsoredCount: number;
  latencyMs: number;
  errorMessage?: string;
  discoveryQueries: Array<{ label: string; query: string; searchUrl: string }>;
}

interface DistributionBucket {
  key: string;
  label: string;
  count: number;
  percent: number;
}

interface BacklinkCheckSummary {
  totalChecked: number;
  liveCount: number;
  redirectedLiveCount: number;
  missingCount: number;
  brokenCount: number;
  blockedCount: number;
  uniqueReferringDomains: number;
  followCount: number;
  nofollowCount: number;
  sponsoredCount: number;
  ugcCount: number;
  noindexSourceCount: number;
  contentPlacementCount: number;
  avgLatencyMs: number;
}

interface BacklinkCheckResponse {
  checkedAt: string;
  matchMode: BacklinkMatchMode;
  includeSubdomains: boolean;
  targetAudit: TargetReadinessReport;
  results: BacklinkResultItem[];
  summary: BacklinkCheckSummary;
  anchorDistribution: DistributionBucket[];
  relDistribution: DistributionBucket[];
  placementDistribution: DistributionBucket[];
  insights: string[];
}

interface SavedSnapshot {
  id: string;
  savedAt: string;
  targetApex: string;
  targetUrl: string;
  referringUrls: string[];
  items: Array<{
    sourceUrl: string;
    status: BacklinkStatus;
    httpStatus: number | null;
    rel: string;
    followType: FollowType;
    anchorText: string;
    targetHref: string;
  }>;
}

interface SnapshotDiffEntry {
  sourceUrl: string;
  changeType: 'lost' | 'new' | 'rel_changed' | 'anchor_changed' | 'status_changed';
  detail: string;
}

const SNAPSHOT_STORAGE_KEY = 'naviseo_backlink_snapshots_v1';
const MAX_URLS = 25;

const RISK_FLAG_LABELS: Record<string, string> = {
  source_noindex: 'Source noindex',
  source_canonical_mismatch: 'Canonical mismatch',
  source_redirected: 'Source redirected',
  high_outbound_density: '>100 ext. links',
  insecure_http_target: 'HTTP (non-HTTPS)',
  sitewide_template_placement: 'Footer/sidebar link',
  sponsored_or_ugc: 'Sponsored/UGC',
  nofollow_only: 'Nofollow',
  missing_link: 'Link missing',
  source_error: 'Source error',
};

const ANCHOR_LABELS: Record<AnchorCategory, string> = {
  branded: 'Branded',
  keyword: 'Keyword',
  naked_url: 'Naked URL',
  generic: 'Generic',
  image_alt: 'Image Alt',
  empty: 'Empty',
  contextual: 'Contextual',
};

const PLACEMENT_LABELS: Record<LinkPlacement, string> = {
  content: 'In-Content',
  nav_header: 'Header / Nav',
  sidebar: 'Sidebar',
  footer: 'Footer',
  other: 'General DOM',
};

function safeHttpHref(raw: string): string | null {
  try {
    const u = new URL(raw);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString();
    return null;
  } catch {
    return null;
  }
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  return `"${str.replace(/"/g, '""')}"`;
}

function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function parseUrlsFromCsvOrText(raw: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  const urlRegex = /https?:\/\/[^\s"',;<>]+/gi;
  const matches = raw.match(urlRegex) || [];

  for (const m of matches) {
    const cleaned = m.replace(/[),.;]+$/, '');
    if (!seen.has(cleaned)) {
      seen.add(cleaned);
      found.push(cleaned);
      if (found.length >= MAX_URLS) break;
    }
  }
  if (found.length === 0) {
    for (const line of raw.split(/\r?\n/)) {
      const firstCell = line.split(/[,\t;]/)[0]?.replace(/^"|"$/g, '').trim();
      if (firstCell && /^[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(firstCell)) {
        const withProto = `https://${firstCell}`;
        if (!seen.has(withProto)) {
          seen.add(withProto);
          found.push(withProto);
          if (found.length >= MAX_URLS) break;
        }
      }
    }
  }
  return found;
}

function loadSnapshots(): SavedSnapshot[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SNAPSHOT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

function persistSnapshots(snaps: SavedSnapshot[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(snaps.slice(0, 12)));
  } catch {
    // ignore storage quota errors
  }
}

function computeSnapshotDiff(baseline: SavedSnapshot, current: BacklinkCheckResponse): SnapshotDiffEntry[] {
  const baseMap = new Map(baseline.items.map((item) => [item.sourceUrl, item]));
  const currMap = new Map(current.results.map((item) => [item.sourceUrl, item]));
  const diffs: SnapshotDiffEntry[] = [];

  for (const curr of current.results) {
    const prev = baseMap.get(curr.sourceUrl);
    const currLive = curr.status === 'live' || curr.status === 'redirected_live';
    if (!prev) {
      diffs.push({
        sourceUrl: curr.sourceUrl,
        changeType: 'new',
        detail: currLive ? `Newly checked live backlink (${curr.rel || 'follow'})` : `Newly checked (${curr.statusLabel})`,
      });
      continue;
    }
    const prevLive = prev.status === 'live' || prev.status === 'redirected_live';
    if (prevLive && !currLive) {
      diffs.push({
        sourceUrl: curr.sourceUrl,
        changeType: 'lost',
        detail: `Was Live (HTTP ${prev.httpStatus ?? '—'}) → now ${curr.statusLabel}`,
      });
    } else if (!prevLive && currLive) {
      diffs.push({
        sourceUrl: curr.sourceUrl,
        changeType: 'new',
        detail: `Recovered: was ${prev.status} → now Live (${curr.rel || 'follow'})`,
      });
    } else if (prevLive && currLive) {
      if (prev.followType !== curr.followType || prev.rel !== curr.rel) {
        diffs.push({
          sourceUrl: curr.sourceUrl,
          changeType: 'rel_changed',
          detail: `Rel changed: "${prev.rel || 'follow'}" → "${curr.rel || 'follow'}"`,
        });
      }
      if (prev.anchorText !== curr.anchorText) {
        diffs.push({
          sourceUrl: curr.sourceUrl,
          changeType: 'anchor_changed',
          detail: `Anchor changed: "${prev.anchorText || '(empty)'}" → "${curr.anchorText || '(empty)'}"`,
        });
      }
    } else if (prev.status !== curr.status) {
      diffs.push({
        sourceUrl: curr.sourceUrl,
        changeType: 'status_changed',
        detail: `Status changed: ${prev.status} → ${curr.statusLabel}`,
      });
    }
  }

  for (const prev of baseline.items) {
    if (!currMap.has(prev.sourceUrl)) {
      diffs.push({
        sourceUrl: prev.sourceUrl,
        changeType: 'status_changed',
        detail: 'Not included in latest verification batch.',
      });
    }
  }

  return diffs;
}

function CopyTextButton({ text, label = 'Copy', className = '' }: { text: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };
  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`px-3 py-1.5 rounded-lg bg-[#F3EAD9] hover:bg-[#E7D8BE] border border-[#CBB89D] text-[#3D2516] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${className}`}
    >
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
}

function StatusBadge({ status, label }: { status: BacklinkStatus; label: string }) {
  const styles: Record<BacklinkStatus, string> = {
    live: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    redirected_live: 'bg-amber-50 text-amber-800 border-amber-200',
    missing: 'bg-rose-50 text-rose-800 border-rose-200',
    broken_source: 'bg-rose-50 text-rose-800 border-rose-200',
    blocked: 'bg-slate-100 text-slate-700 border-slate-300',
    non_html: 'bg-slate-100 text-slate-700 border-slate-300',
    error: 'bg-rose-50 text-rose-800 border-rose-200',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-semibold whitespace-nowrap ${styles[status]}`}>
      {status === 'live' ? (
        <CheckCircle2 className="w-3 h-3" />
      ) : (
        <AlertTriangle className="w-3 h-3" />
      )}
      {label}
    </span>
  );
}

export function BacklinkCheckerWorkspace() {
  const [activeTab, setActiveTab] = useState<'verify' | 'monitor' | 'readiness'>('verify');
  const [targetUrl, setTargetUrl] = useState('https://www.w3.org');
  const [brandTermsInput, setBrandTermsInput] = useState('W3C');
  const [keywordTermsInput, setKeywordTermsInput] = useState('web standards, accessibility, html');
  const [matchMode, setMatchMode] = useState<BacklinkMatchMode>('domain');
  const [includeSubdomains, setIncludeSubdomains] = useState(true);
  const [referringText, setReferringText] = useState(
    'https://www.sitemaps.org/protocol.html\nhttps://schema.org/\nhttps://developer.mozilla.org/en-US/docs/Web/HTML/Element/a'
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<BacklinkCheckResponse | null>(null);

  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'missing' | 'issues'>('all');
  const [relFilter, setRelFilter] = useState<'all' | 'follow' | 'nofollow' | 'sponsored' | 'ugc'>('all');
  const [placementFilter, setPlacementFilter] = useState<'all' | LinkPlacement>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  const [disavowSet, setDisavowSet] = useState<Set<string>>(() => new Set());
  const [disavowMode, setDisavowMode] = useState<'domain' | 'url'>('domain');
  const [showDisavowBox, setShowDisavowBox] = useState(false);

  const [snapshots, setSnapshots] = useState<SavedSnapshot[]>(() => loadSnapshots());
  const [selectedSnapshotId, setSelectedSnapshotId] = useState<string | null>(null);
  const [snapshotNotice, setSnapshotNotice] = useState<string | null>(null);
  const [csvImportNotice, setCsvImportNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const requestSeqRef = useRef(0);

  const parsedReferringUrls = useMemo(() => {
    const lines = referringText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const out: string[] = [];
    const seen = new Set<string>();
    for (const line of lines) {
      const normalized = /^https?:\/\//i.test(line) ? line : `https://${line}`;
      if (!seen.has(normalized)) {
        seen.add(normalized);
        out.push(normalized);
      }
      if (out.length >= MAX_URLS) break;
    }
    return out;
  }, [referringText]);

  useEffect(() => {
    if (snapshots.length > 0 && !selectedSnapshotId) {
      setSelectedSnapshotId(snapshots[0].id);
    }
  }, [snapshots, selectedSnapshotId]);

  const runVerification = async (overrideUrls?: string[], overrideTarget?: string) => {
    const finalTarget = (overrideTarget ?? targetUrl).trim();
    if (!finalTarget) {
      setError('Please enter your target domain or page URL.');
      return;
    }
    const sourceUrls = overrideUrls ?? parsedReferringUrls;
    const seq = ++requestSeqRef.current;
    setLoading(true);
    setError(null);
    setSnapshotNotice(null);

    const brandTerms = brandTermsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const keywordTerms = keywordTermsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await fetch('/api/tools/backlink-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUrl: /^https?:\/\//i.test(finalTarget) ? finalTarget : `https://${finalTarget}`,
          referringUrls: sourceUrls.slice(0, MAX_URLS),
          brandTerms,
          keywordTerms,
          matchMode,
          includeSubdomains,
        }),
      });
      if (seq !== requestSeqRef.current) return;
      const rawText = await res.text();
      let payload: Record<string, unknown> = {};
      try {
        payload = JSON.parse(rawText);
      } catch {
        throw new Error(
          res.status === 404
            ? 'Backlink check API (/api/tools/backlink-check) is unavailable on this static host.'
            : `Unexpected non-JSON response (HTTP ${res.status}).`
        );
      }
      if (!res.ok) {
        throw new Error(typeof payload.error === 'string' ? payload.error : 'Backlink verification failed.');
      }
      setReport(payload as unknown as BacklinkCheckResponse);
      setExpandedRow(null);
      if (sourceUrls.length === 0) {
        setActiveTab('readiness');
      }
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      setError(err instanceof Error ? err.message : 'Unable to verify backlinks.');
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  };

  const handleCsvFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvImportNotice(null);
    try {
      const text = await file.text();
      const urls = parseUrlsFromCsvOrText(text);
      if (urls.length === 0) {
        setCsvImportNotice('No valid public HTTP/HTTPS URLs were found in that file.');
      } else {
        setReferringText(urls.join('\n'));
        setCsvImportNotice(`Imported ${urls.length} unique URL${urls.length === 1 ? '' : 's'} locally from ${file.name} (file stayed in your browser).`);
      }
    } catch {
      setCsvImportNotice('Unable to read the selected file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveSnapshot = () => {
    if (!report) return;
    const snap: SavedSnapshot = {
      id: `${Date.now()}`,
      savedAt: new Date().toISOString(),
      targetApex: report.targetAudit.apexDomain,
      targetUrl: report.targetAudit.finalUrl,
      referringUrls: report.results.map((r) => r.sourceUrl),
      items: report.results.map((r) => ({
        sourceUrl: r.sourceUrl,
        status: r.status,
        httpStatus: r.httpStatus,
        rel: r.rel,
        followType: r.followType,
        anchorText: r.anchorText,
        targetHref: r.targetHref,
      })),
    };
    const next = [snap, ...snapshots.filter((s) => s.id !== snap.id)].slice(0, 12);
    setSnapshots(next);
    setSelectedSnapshotId(snap.id);
    persistSnapshots(next);
    setSnapshotNotice(`Snapshot saved locally for ${snap.targetApex} (${snap.items.length} URLs).`);
  };

  const handleDeleteSnapshot = (id: string) => {
    const next = snapshots.filter((s) => s.id !== id);
    setSnapshots(next);
    persistSnapshots(next);
    if (selectedSnapshotId === id) {
      setSelectedSnapshotId(next[0]?.id ?? null);
    }
  };

  const toggleDisavow = (item: BacklinkResultItem) => {
    const key = disavowMode === 'domain' ? `domain:${item.referringDomain}` : item.sourceUrl;
    setDisavowSet((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const disavowFileText = useMemo(() => {
    const lines = [
      `# Google Search Console Disavow File generated by naviseo.org`,
      `# Target: ${report?.targetAudit.finalUrl || targetUrl}`,
      `# Generated: ${new Date().toISOString().slice(0, 10)}`,
      `# Review carefully before uploading to Google Search Console Disavow Tool.`,
      '',
      ...Array.from(disavowSet),
    ];
    return lines.join('\n');
  }, [disavowSet, report, targetUrl]);

  const filteredResults = useMemo(() => {
    if (!report) return [];
    const q = searchTerm.trim().toLowerCase();
    return report.results.filter((row) => {
      if (statusFilter === 'live' && row.status !== 'live' && row.status !== 'redirected_live') return false;
      if (statusFilter === 'missing' && row.status !== 'missing') return false;
      if (
        statusFilter === 'issues' &&
        row.status !== 'broken_source' &&
        row.status !== 'blocked' &&
        row.status !== 'error' &&
        row.status !== 'non_html'
      ) {
        return false;
      }
      if (relFilter === 'follow' && row.followType !== 'follow') return false;
      if (relFilter === 'nofollow' && !/\bnofollow\b/i.test(row.rel)) return false;
      if (relFilter === 'sponsored' && !/\bsponsored\b/i.test(row.rel)) return false;
      if (relFilter === 'ugc' && !/\bugc\b/i.test(row.rel)) return false;
      if (placementFilter !== 'all' && row.placement !== placementFilter) return false;
      if (q) {
        const hay = `${row.referringDomain} ${row.sourceUrl} ${row.anchorText} ${row.imageAlt} ${row.targetHref} ${row.rel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [report, statusFilter, relFilter, placementFilter, searchTerm]);

  const exportCsv = () => {
    if (!filteredResults.length) return;
    const headers = [
      'Status',
      'HTTP Code',
      'Referring Domain',
      'Source URL',
      'Final Source URL',
      'Target URL',
      'Rel',
      'Follow Type',
      'Anchor Text',
      'Image Alt',
      'Anchor Category',
      'Placement',
      'Matches On Page',
      'Source Robots',
      'Source Canonical Mismatch',
      'Total External Links',
      'Risk Flags',
      'Context Snippet',
      'Latency ms',
    ];
    const rows = filteredResults.map((r) => [
      r.statusLabel,
      r.httpStatus ?? '',
      r.referringDomain,
      r.sourceUrl,
      r.sourceFinalUrl,
      r.targetHref,
      r.rel,
      r.followType,
      r.anchorText,
      r.imageAlt,
      ANCHOR_LABELS[r.anchorCategory],
      PLACEMENT_LABELS[r.placement],
      r.matchesFoundOnPage,
      r.sourceRobots,
      r.sourceCanonicalMismatch ? 'Yes' : 'No',
      r.totalExternalLinksOnPage,
      r.riskFlags.join('; '),
      r.contextSnippet,
      r.latencyMs,
    ]);
    const csv = [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))].join('\n');
    downloadTextFile('backlink-audit.csv', csv, 'text/csv;charset=utf-8');
  };

  const markdownSummary = useMemo(() => {
    if (!report) return '';
    const lines = [
      `## Backlink Verification Summary — ${report.targetAudit.apexDomain}`,
      `- Checked: ${report.checkedAt.slice(0, 16).replace('T', ' ')} UTC`,
      `- URLs Verified: ${report.summary.totalChecked} | Live: ${report.summary.liveCount} | Unique Domains: ${report.summary.uniqueReferringDomains}`,
      `- Follow: ${report.summary.followCount} | Nofollow: ${report.summary.nofollowCount} | Sponsored: ${report.summary.sponsoredCount} | UGC: ${report.summary.ugcCount}`,
      `- Missing: ${report.summary.missingCount} | Broken: ${report.summary.brokenCount} | Blocked/Error: ${report.summary.blockedCount}`,
      '',
      ...report.insights.map((ins) => `- ${ins}`),
    ];
    return lines.join('\n');
  }, [report]);

  const activeBaseline = useMemo(
    () => snapshots.find((s) => s.id === selectedSnapshotId) ?? null,
    [snapshots, selectedSnapshotId]
  );

  const snapshotDiffs = useMemo(() => {
    if (!activeBaseline || !report) return [];
    return computeSnapshotDiff(activeBaseline, report);
  }, [activeBaseline, report]);

  const loadSampleBatch = () => {
    setTargetUrl('https://www.w3.org');
    setBrandTermsInput('W3C');
    setKeywordTermsInput('web standards, accessibility, html');
    setReferringText(
      'https://www.sitemaps.org/protocol.html\nhttps://schema.org/\nhttps://developer.mozilla.org/en-US/docs/Web/HTML/Element/a'
    );
    setCsvImportNotice(null);
  };

  const followRatio =
    report && report.summary.liveCount > 0
      ? Math.round((report.summary.followCount / report.summary.liveCount) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {/* Workflow Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#CBB89D] pb-3">
        {[
          { id: 'verify' as const, label: 'Bulk Live Verifier & Anchor Audit' },
          { id: 'monitor' as const, label: `Snapshot Monitor (${snapshots.length})` },
          { id: 'readiness' as const, label: 'Target Readiness & Discovery' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#3D2516] text-[#FAF5EC] border-[#3D2516]'
                : 'bg-[#FFFDF8] text-[#5C3D2E] border-[#CBB89D] hover:border-[#6B442A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Input Form (always accessible on Verify tab) */}
      {activeTab === 'verify' && (
        <div className="space-y-6">
          <div className="bg-[#FAF5EC] border border-[#CBB89D] rounded-xl p-5 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="bl-target-url" className="block text-xs font-semibold text-[#3D2516] mb-1.5">
                  Target Domain or Landing Page URL
                </label>
                <input
                  id="bl-target-url"
                  type="url"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="https://yourdomain.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#6B442A] rounded-lg text-[#2A180D] focus:outline-none focus:ring-2 focus:ring-[#92400E]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="bl-match-mode" className="block text-xs font-semibold text-[#3D2516] mb-1.5">
                    Match Scope
                  </label>
                  <select
                    id="bl-match-mode"
                    value={matchMode}
                    onChange={(e) => setMatchMode(e.target.value as BacklinkMatchMode)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#6B442A] rounded-lg text-[#2A180D]"
                  >
                    <option value="domain">Domain Match</option>
                    <option value="exact_url">Exact URL Match</option>
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#3D2516] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeSubdomains}
                      disabled={matchMode === 'exact_url'}
                      onChange={(e) => setIncludeSubdomains(e.target.checked)}
                      className="rounded border-[#6B442A]"
                    />
                    Include subdomains
                  </label>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="bl-brand-terms" className="block text-xs font-semibold text-[#3D2516] mb-1.5">
                  Brand Terms <span className="font-normal text-[#7D6352]">(comma-separated, for anchor classification)</span>
                </label>
                <input
                  id="bl-brand-terms"
                  type="text"
                  value={brandTermsInput}
                  onChange={(e) => setBrandTermsInput(e.target.value)}
                  placeholder="e.g. naviseo, Naveed Afzal"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#CBB89D] rounded-lg text-[#2A180D]"
                />
              </div>
              <div>
                <label htmlFor="bl-keyword-terms" className="block text-xs font-semibold text-[#3D2516] mb-1.5">
                  Target Keywords <span className="font-normal text-[#7D6352]">(detects exact/partial-match anchor ratio)</span>
                </label>
                <input
                  id="bl-keyword-terms"
                  type="text"
                  value={keywordTermsInput}
                  onChange={(e) => setKeywordTermsInput(e.target.value)}
                  placeholder="e.g. seo checker, technical seo audit"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#CBB89D] rounded-lg text-[#2A180D]"
                />
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label htmlFor="bl-source-urls" className="text-xs font-semibold text-[#3D2516]">
                  Referring Page URLs to Live-Verify ({parsedReferringUrls.length}/{MAX_URLS} max per run)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.txt"
                    onChange={handleCsvFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1 rounded border border-[#CBB89D] bg-white hover:bg-[#F3EAD9] text-[11px] font-semibold text-[#3D2516] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" /> Import GSC / CSV
                  </button>
                  <button
                    type="button"
                    onClick={loadSampleBatch}
                    className="px-2.5 py-1 rounded border border-[#CBB89D] bg-white hover:bg-[#F3EAD9] text-[11px] font-semibold text-[#6B442A] cursor-pointer"
                  >
                    Load Live Test URLs
                  </button>
                  <button
                    type="button"
                    onClick={() => setReferringText('')}
                    className="px-2.5 py-1 rounded border border-[#CBB89D] bg-white hover:bg-[#F3EAD9] text-[11px] font-medium text-[#7D6352] cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>
              <textarea
                id="bl-source-urls"
                rows={4}
                value={referringText}
                onChange={(e) => setReferringText(e.target.value)}
                placeholder="Paste one referring webpage URL per line (or import a Google Search Console Links CSV export)."
                className="w-full px-3.5 py-2.5 text-xs font-mono bg-white border border-[#6B442A] rounded-lg text-[#2A180D] focus:outline-none focus:ring-2 focus:ring-[#92400E]"
              />
              {csvImportNotice && (
                <p className="mt-1.5 text-xs text-[#6B442A] font-medium">{csvImportNotice}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-[#7D6352] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                Live server fetch (up to 5 concurrent requests, 6.5s timeout each). CSV file imports stay in your browser.
              </p>
              <button
                type="button"
                disabled={loading}
                onClick={() => runVerification()}
                className="px-5 py-2.5 rounded-lg bg-[#3D2516] hover:bg-[#6B442A] disabled:opacity-60 text-[#FAF5EC] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                <span>
                  {loading
                    ? 'Verifying Live Backlinks...'
                    : parsedReferringUrls.length > 0
                      ? `Verify ${parsedReferringUrls.length} Backlink${parsedReferringUrls.length === 1 ? '' : 's'}`
                      : 'Audit Target Readiness'}
                </span>
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
                {error}
              </div>
            )}
            {snapshotNotice && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                {snapshotNotice}
              </div>
            )}
          </div>

          {/* Results Dashboard */}
          {report && (
            <div className="space-y-6">
              {/* Summary KPIs */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-white border border-[#CBB89D]">
                  <p className="text-xs text-[#7D6352] font-medium">Live Verified Links</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-800 tabular-nums">
                    {report.summary.liveCount}
                    <span className="text-sm font-normal text-[#7D6352]"> / {report.summary.totalChecked}</span>
                  </p>
                  <p className="text-[11px] text-[#7D6352] mt-0.5">
                    {report.summary.redirectedLiveCount} redirected source
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white border border-[#CBB89D]">
                  <p className="text-xs text-[#7D6352] font-medium">Unique Ref. Domains</p>
                  <p className="mt-1 text-2xl font-bold text-[#2A180D] tabular-nums">
                    {report.summary.uniqueReferringDomains}
                  </p>
                  <p className="text-[11px] text-[#7D6352] mt-0.5">
                    Avg latency: {report.summary.avgLatencyMs} ms
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white border border-[#CBB89D]">
                  <p className="text-xs text-[#7D6352] font-medium">Follow Ratio (Editorial)</p>
                  <p className="mt-1 text-2xl font-bold text-[#6B442A] tabular-nums">{followRatio}%</p>
                  <p className="text-[11px] text-[#7D6352] mt-0.5">
                    {report.summary.followCount} follow · {report.summary.nofollowCount} nofollow
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white border border-[#CBB89D]">
                  <p className="text-xs text-[#7D6352] font-medium">Missing / Issues</p>
                  <p className="mt-1 text-2xl font-bold text-rose-800 tabular-nums">
                    {report.summary.missingCount + report.summary.brokenCount + report.summary.blockedCount}
                  </p>
                  <p className="text-[11px] text-[#7D6352] mt-0.5">
                    {report.summary.missingCount} lost · {report.summary.brokenCount} 4xx/5xx · {report.summary.blockedCount} blocked
                  </p>
                </div>
              </div>

              {/* Distribution Breakdowns */}
              {report.summary.liveCount > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {[
                    { title: 'Rel Qualification', items: report.relDistribution, barColor: 'bg-[#6B442A]' },
                    { title: 'Anchor Categories', items: report.anchorDistribution.filter((b) => b.count > 0), barColor: 'bg-[#92400E]' },
                    { title: 'DOM Placement', items: report.placementDistribution.filter((b) => b.count > 0), barColor: 'bg-emerald-700' },
                  ].map((group) => (
                    <div key={group.title} className="p-4 rounded-xl bg-white border border-[#CBB89D] space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#3D2516]">{group.title}</h3>
                      {group.items.map((b) => (
                        <div key={b.key} className="space-y-1">
                          <div className="flex items-center justify-between text-xs text-[#3D2516]">
                            <span>{b.label}</span>
                            <span className="font-mono tabular-nums text-[#7D6352]">
                              {b.count} ({b.percent}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#F3EAD9] overflow-hidden">
                            <div className={`h-full rounded-full ${group.barColor}`} style={{ width: `${b.percent}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {/* Actionable Audit Insights */}
              {report.insights.length > 0 && (
                <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#3D2516] inline-flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-[#92400E]" /> Audit Observations (Deterministic Signals)
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[#3D2516]">
                    {report.insights.map((ins, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1 w-1.5 h-1.5 rounded-full bg-[#92400E] shrink-0" />
                        <span>{ins}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Export & Snapshot Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={exportCsv}
                    disabled={filteredResults.length === 0}
                    className="px-3 py-1.5 rounded-lg bg-[#3D2516] hover:bg-[#6B442A] disabled:opacity-50 text-[#FAF5EC] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Export CSV ({filteredResults.length})
                  </button>
                  <CopyTextButton text={markdownSummary} label="Copy Summary" />
                  <button
                    type="button"
                    onClick={handleSaveSnapshot}
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#F3EAD9] border border-[#6B442A] text-[#3D2516] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" /> Save Snapshot
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDisavowBox((v) => !v)}
                    className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-900 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" /> Disavow List ({disavowSet.size})
                  </button>
                </div>
              </div>

              {/* Disavow File Drawer */}
              {showDisavowBox && (
                <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold text-rose-900">Google Search Console Disavow Generator</h3>
                      <p className="text-[11px] text-rose-800">
                        Only disavow domains you have manually reviewed for spam or unnatural paid schemes.
                      </p>
                    </div>
                    <select
                      value={disavowMode}
                      onChange={(e) => setDisavowMode(e.target.value as 'domain' | 'url')}
                      className="px-2.5 py-1 text-xs bg-white border border-rose-300 rounded text-[#2A180D]"
                    >
                      <option value="domain">Flag by domain:</option>
                      <option value="url">Flag by exact URL</option>
                    </select>
                  </div>
                  <pre className="p-3 rounded-lg bg-[#26160C] text-[#FAF5EC] text-[11px] font-mono overflow-x-auto max-h-40">
                    {disavowFileText}
                  </pre>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={disavowSet.size === 0}
                      onClick={() => downloadTextFile('disavow.txt', disavowFileText)}
                      className="px-3 py-1.5 rounded-lg bg-rose-900 hover:bg-rose-800 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> Download disavow.txt
                    </button>
                    <CopyTextButton text={disavowFileText} label="Copy File" />
                    <button
                      type="button"
                      onClick={() => setDisavowSet(new Set())}
                      className="px-3 py-1.5 rounded-lg bg-white border border-rose-300 text-rose-900 text-xs font-medium cursor-pointer"
                    >
                      Clear Flags
                    </button>
                  </div>
                </div>
              )}

              {/* Filters & Table */}
              {report.results.length > 0 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                      aria-label="Filter by status"
                      className="px-2.5 py-1.5 text-xs bg-white border border-[#CBB89D] rounded-lg text-[#2A180D]"
                    >
                      <option value="all">All Statuses</option>
                      <option value="live">Live Only</option>
                      <option value="missing">Missing / Lost</option>
                      <option value="issues">Broken / Blocked</option>
                    </select>
                    <select
                      value={relFilter}
                      onChange={(e) => setRelFilter(e.target.value as typeof relFilter)}
                      aria-label="Filter by rel attribute"
                      className="px-2.5 py-1.5 text-xs bg-white border border-[#CBB89D] rounded-lg text-[#2A180D]"
                    >
                      <option value="all">All Rel Types</option>
                      <option value="follow">Follow Only</option>
                      <option value="nofollow">Nofollow</option>
                      <option value="sponsored">Sponsored</option>
                      <option value="ugc">UGC</option>
                    </select>
                    <select
                      value={placementFilter}
                      onChange={(e) => setPlacementFilter(e.target.value as typeof placementFilter)}
                      aria-label="Filter by placement"
                      className="px-2.5 py-1.5 text-xs bg-white border border-[#CBB89D] rounded-lg text-[#2A180D]"
                    >
                      <option value="all">All Placements</option>
                      <option value="content">In-Content / Article</option>
                      <option value="nav_header">Header / Nav</option>
                      <option value="sidebar">Sidebar</option>
                      <option value="footer">Footer</option>
                    </select>
                    <input
                      type="search"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Filter domain, anchor, or URL..."
                      aria-label="Filter results"
                      className="flex-1 min-w-[180px] px-3 py-1.5 text-xs bg-white border border-[#CBB89D] rounded-lg text-[#2A180D]"
                    />
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-[#6B442A] bg-white">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#3D2516] text-[#FAF5EC]">
                        <tr>
                          <th className="px-3 py-2.5 font-semibold">Status</th>
                          <th className="px-3 py-2.5 font-semibold">Referring Page</th>
                          <th className="px-3 py-2.5 font-semibold">Anchor & Type</th>
                          <th className="px-3 py-2.5 font-semibold">Rel</th>
                          <th className="px-3 py-2.5 font-semibold">Placement</th>
                          <th className="px-3 py-2.5 font-semibold">Flags</th>
                          <th className="px-3 py-2.5 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EADEC9]">
                        {filteredResults.map((row) => {
                          const isExpanded = expandedRow === row.sourceUrl;
                          const disavowKey = disavowMode === 'domain' ? `domain:${row.referringDomain}` : row.sourceUrl;
                          const isFlagged = disavowSet.has(disavowKey);
                          const safeSource = safeHttpHref(row.sourceFinalUrl || row.sourceUrl);
                          const safeTarget = row.targetHref ? safeHttpHref(row.targetHref) : null;
                          return (
                            <tr key={row.sourceUrl} className="align-top hover:bg-[#FAF5EC]/70">
                              <td className="px-3 py-3">
                                <StatusBadge status={row.status} label={row.statusLabel} />
                                <p className="mt-1 font-mono text-[10px] text-[#7D6352]">
                                  HTTP {row.httpStatus ?? '—'} · {row.latencyMs}ms
                                </p>
                              </td>
                              <td className="px-3 py-3 max-w-[230px]">
                                <p className="font-semibold text-[#2A180D] break-all">
                                  {row.referringDomain || row.sourceUrl}
                                </p>
                                {safeSource && (
                                  <a
                                    href={safeSource}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[11px] font-mono text-[#6B442A] hover:underline break-all inline-flex items-center gap-1"
                                  >
                                    <span className="line-clamp-1">{row.sourceUrl}</span>
                                    <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                                  </a>
                                )}
                                {row.matchesFoundOnPage > 1 && (
                                  <p className="text-[10px] text-[#92400E] mt-0.5">
                                    {row.matchesFoundOnPage} matching links on page
                                  </p>
                                )}
                              </td>
                              <td className="px-3 py-3 max-w-[210px]">
                                {row.status === 'live' || row.status === 'redirected_live' ? (
                                  <>
                                    <p className="font-medium text-[#2A180D] break-words">
                                      {row.anchorText || (row.imageAlt ? `[img alt] ${row.imageAlt}` : '(empty anchor)')}
                                    </p>
                                    <p className="text-[10px] text-[#7D6352] mt-0.5">
                                      {ANCHOR_LABELS[row.anchorCategory]} · {row.linkType}
                                    </p>
                                  </>
                                ) : (
                                  <span className="text-[#7D6352] italic">
                                    {row.errorMessage || 'No matching link found'}
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-3 font-mono text-[11px] text-[#3D2516] whitespace-nowrap">
                                {row.rel || '—'}
                              </td>
                              <td className="px-3 py-3 text-[11px] text-[#3D2516] whitespace-nowrap">
                                {row.status === 'live' || row.status === 'redirected_live'
                                  ? PLACEMENT_LABELS[row.placement]
                                  : '—'}
                              </td>
                              <td className="px-3 py-3 max-w-[160px]">
                                <div className="flex flex-wrap gap-1">
                                  {row.riskFlags.length === 0 ? (
                                    <span className="text-[10px] text-emerald-700 font-medium">Clean</span>
                                  ) : (
                                    row.riskFlags.map((flag) => (
                                      <span
                                        key={flag}
                                        className="px-1.5 py-0.5 rounded bg-[#F3EAD9] text-[#5C3D2E] text-[10px] font-medium"
                                      >
                                        {RISK_FLAG_LABELS[flag] || flag}
                                      </span>
                                    ))
                                  )}
                                </div>
                              </td>
                              <td className="px-3 py-3 text-right whitespace-nowrap space-x-1">
                                {row.referringDomain && (
                                  <button
                                    type="button"
                                    onClick={() => toggleDisavow(row)}
                                    title={isFlagged ? 'Remove from disavow list' : 'Flag for disavow.txt'}
                                    className={`px-2 py-1 rounded border text-[10px] font-semibold cursor-pointer ${
                                      isFlagged
                                        ? 'bg-rose-900 text-white border-rose-900'
                                        : 'bg-white text-[#5C3D2E] border-[#CBB89D] hover:border-rose-400'
                                    }`}
                                  >
                                    {isFlagged ? 'Flagged' : 'Disavow'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setExpandedRow(isExpanded ? null : row.sourceUrl)}
                                  className="px-2 py-1 rounded border border-[#CBB89D] bg-white hover:bg-[#FAF5EC] text-[#3D2516] text-[10px] font-semibold inline-flex items-center gap-0.5 cursor-pointer"
                                >
                                  Details {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                        {filteredResults.length === 0 && (
                          <tr>
                            <td colSpan={7} className="px-4 py-8 text-center text-xs text-[#7D6352]">
                              No backlinks match your current filters.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>

                    {/* Expanded Detail Panel */}
                    {expandedRow && (() => {
                      const row = filteredResults.find((r) => r.sourceUrl === expandedRow);
                      if (!row) return null;
                      const safeTarget = row.targetHref ? safeHttpHref(row.targetHref) : null;
                      return (
                        <div className="p-4 bg-[#FAF5EC] border-t border-[#6B442A] space-y-2 text-xs text-[#3D2516]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-bold text-[#2A180D]">
                              Deep Context: {row.referringDomain || row.sourceUrl}
                            </p>
                            <button
                              type="button"
                              onClick={() => setExpandedRow(null)}
                              className="text-[11px] font-semibold text-[#6B442A] hover:underline cursor-pointer"
                            >
                              Close
                            </button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <p><span className="font-semibold">Page Title:</span> {row.sourceTitle || '—'}</p>
                              <p><span className="font-semibold">Robots / X-Robots:</span> {row.sourceRobots || 'Indexable (none declared)'}</p>
                              <p>
                                <span className="font-semibold">Canonical:</span>{' '}
                                {row.sourceCanonical || 'None declared'}
                                {row.sourceCanonicalMismatch ? ' (Points elsewhere!)' : ''}
                              </p>
                              <p><span className="font-semibold">External Out-Links on Page:</span> {row.totalExternalLinksOnPage}</p>
                            </div>
                            <div>
                              <p className="break-all">
                                <span className="font-semibold">Exact Target Href:</span>{' '}
                                {safeTarget ? (
                                  <a href={safeTarget} target="_blank" rel="noopener noreferrer" className="underline text-[#6B442A] font-mono">
                                    {safeTarget}
                                  </a>
                                ) : (
                                  '—'
                                )}
                              </p>
                              <p><span className="font-semibold">Target _blank:</span> {row.targetBlank ? 'Yes' : 'No'}</p>
                              {row.imageAlt && <p><span className="font-semibold">Image Alt:</span> {row.imageAlt}</p>}
                              {row.contextSnippet && (
                                <p className="mt-1 p-2 rounded bg-white border border-[#CBB89D] italic text-[#3D2516]">
                                  “{row.contextSnippet}”
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Snapshot Monitor */}
      {activeTab === 'monitor' && (
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#2A180D]">Browser-Saved Backlink Snapshots & Drift Monitor</h3>
              <p className="text-xs text-[#5C3D2E]">
                Compare a live verification run against a saved baseline to catch lost links, flipped rel attributes, or anchor text changes. Saved in your browser’s localStorage.
              </p>
            </div>
            {activeBaseline && (
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setTargetUrl(activeBaseline.targetUrl);
                  setReferringText(activeBaseline.referringUrls.join('\n'));
                  setActiveTab('verify');
                  runVerification(activeBaseline.referringUrls, activeBaseline.targetUrl);
                }}
                className="px-4 py-2 rounded-lg bg-[#3D2516] hover:bg-[#6B442A] text-[#FAF5EC] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Re-verify Baseline URLs
              </button>
            )}
          </div>

          {snapshots.length === 0 ? (
            <div className="p-8 rounded-xl border border-dashed border-[#CBB89D] bg-white text-center text-xs text-[#7D6352]">
              No snapshots saved yet. Run a verification batch on the first tab and click <strong>Save Snapshot</strong>.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 space-y-2">
                {snapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                      selectedSnapshotId === snap.id
                        ? 'bg-[#FFFDF8] border-[#6B442A]'
                        : 'bg-white border-[#CBB89D]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedSnapshotId(snap.id)}
                      className="text-left flex-1 cursor-pointer"
                    >
                      <p className="text-xs font-bold text-[#2A180D]">{snap.targetApex}</p>
                      <p className="text-[11px] text-[#7D6352]">
                        {snap.savedAt.slice(0, 16).replace('T', ' ')} UTC · {snap.items.length} URLs
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSnapshot(snap.id)}
                      aria-label={`Delete snapshot for ${snap.targetApex}`}
                      className="p-1.5 text-[#7D6352] hover:text-rose-800 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="lg:col-span-7 p-4 rounded-xl bg-white border border-[#CBB89D] space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#3D2516]">
                  Snapshot Change Report
                </h4>
                {!report ? (
                  <p className="text-xs text-[#7D6352]">
                    Run a live verification (or click <strong>Re-verify Baseline URLs</strong>) to compare changes against this snapshot.
                  </p>
                ) : snapshotDiffs.length === 0 ? (
                  <p className="text-xs text-emerald-800 font-medium inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Zero changes detected compared to this baseline snapshot.
                  </p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {snapshotDiffs.map((diff, idx) => (
                      <li key={idx} className="p-2.5 rounded-lg bg-[#FAF5EC] border border-[#EADEC9]">
                        <p className="font-semibold text-[#2A180D] break-all">{diff.sourceUrl}</p>
                        <p className="text-[11px] text-[#6B442A] mt-0.5">{diff.detail}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Target Readiness & Discovery */}
      {activeTab === 'readiness' && (
        <div className="space-y-5">
          {!report ? (
            <div className="p-6 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-xl">
                <h3 className="text-sm font-bold text-[#2A180D]">Check Target Readiness & Find Real Referring URLs</h3>
                <p className="text-xs text-[#5C3D2E] mt-1">
                  Inspect your target URL’s live HTTP status, canonical tag, and robots indexability—and generate Google/Bing discovery queries to pull real referring pages into the Bulk Verifier.
                </p>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => runVerification([])}
                className="px-4 py-2 rounded-lg bg-[#3D2516] hover:bg-[#6B442A] text-[#FAF5EC] text-xs font-semibold cursor-pointer"
              >
                {loading ? 'Checking Target...' : 'Run Target Check'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-white border border-[#CBB89D] space-y-2 text-xs text-[#3D2516]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#2A180D]">Target Page Signals</h3>
                  <p><span className="font-semibold">Final URL:</span> <span className="font-mono break-all">{report.targetAudit.finalUrl}</span></p>
                  <p><span className="font-semibold">HTTP Status:</span> {report.targetAudit.httpStatus ?? 'Error'} ({report.targetAudit.latencyMs}ms)</p>
                  <p><span className="font-semibold">Title:</span> {report.targetAudit.title || '—'}</p>
                  <p><span className="font-semibold">H1:</span> {report.targetAudit.h1 || '—'}</p>
                  <p>
                    <span className="font-semibold">Canonical:</span>{' '}
                    <span className="font-mono break-all">{report.targetAudit.canonical || 'None declared'}</span>
                    {report.targetAudit.canonicalSelfMatch === true && ' (Self-referencing)'}
                    {report.targetAudit.canonicalSelfMatch === false && ' (Mismatch)'}
                  </p>
                  <p>
                    <span className="font-semibold">Indexability:</span>{' '}
                    {report.targetAudit.isNoindex ? 'Blocked (noindex detected)' : 'Indexable'}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white border border-[#CBB89D] space-y-2 text-xs text-[#3D2516]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#2A180D]">Outbound Footprint</h3>
                  <p><span className="font-semibold">Internal Links:</span> {report.targetAudit.internalLinksCount}</p>
                  <p><span className="font-semibold">External Links:</span> {report.targetAudit.externalLinksCount}</p>
                  <p><span className="font-semibold">External Nofollow:</span> {report.targetAudit.externalNofollowCount}</p>
                  <p><span className="font-semibold">External Sponsored:</span> {report.targetAudit.externalSponsoredCount}</p>
                  <div className="pt-2 border-t border-[#EADEC9]">
                    <p className="font-semibold text-[#6B442A]">Best Free Source for Real Inbound Backlinks:</p>
                    <p className="mt-1 text-[#5C3D2E]">
                      In <strong>Google Search Console</strong>, open <strong>Links → External links → More → Export external links</strong>, then upload that CSV in Tab 1 to live-verify every referring URL.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#2A180D]">
                  Live Brand-Mention & Discovery Queries for {report.targetAudit.apexDomain}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {report.targetAudit.discoveryQueries.map((dq) => (
                    <div key={dq.label} className="p-3 rounded-lg bg-white border border-[#CBB89D] space-y-2">
                      <p className="text-xs font-semibold text-[#2A180D]">{dq.label}</p>
                      <code className="block text-[11px] text-[#6B442A] bg-[#FAF5EC] px-2 py-1 rounded break-all">
                        {dq.query}
                      </code>
                      <a
                        href={dq.searchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#92400E] hover:underline"
                      >
                        Open search <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Honest Transparency & Comparison Table */}
      <div className="pt-4 border-t border-[#EADEC9] space-y-3">
        <h3 className="text-sm font-bold text-[#2A180D] font-display">
          How naviseo.org Backlink Checker Compares to Linko, Linkody & Linkio
        </h3>
        <div className="overflow-x-auto rounded-xl border border-[#CBB89D] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF5EC] text-[#3D2516] border-b border-[#CBB89D]">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Capability</th>
                <th className="px-3 py-2.5 font-semibold">naviseo.org Backlink Checker</th>
                <th className="px-3 py-2.5 font-semibold">Linkody / Linkio / Linko-style Tools</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EADEC9] text-[#3D2516]">
              <tr>
                <td className="px-3 py-2 font-semibold">Live HTML Verification</td>
                <td className="px-3 py-2">Free, real-time batch fetch (up to 25 URLs/run, concurrent)</td>
                <td className="px-3 py-2">Typically paid subscription required after trial</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-semibold">Anchor Category Ratios</td>
                <td className="px-3 py-2">Deterministic Branded, Keyword, Naked URL, Generic, Image Alt, Contextual</td>
                <td className="px-3 py-2">Linkio specializes in this (paid plans); Linko.me is mainly short links/QR</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-semibold">DOM Placement & Context</td>
                <td className="px-3 py-2">Detects Article/Main vs. Nav, Sidebar, Footer + exact surrounding snippet</td>
                <td className="px-3 py-2">Varies; often limited to raw anchor & link status</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-semibold">Source Robots & Canonical</td>
                <td className="px-3 py-2">Checks meta robots, X-Robots-Tag, canonical mismatch & ext. link density</td>
                <td className="px-3 py-2">Frequently summarized behind opaque third-party scores</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-semibold">Lost / Drift Alerts & Disavow</td>
                <td className="px-3 py-2">Browser-saved snapshot diff + Google Search Console disavow.txt export</td>
                <td className="px-3 py-2">24/7 cloud email alerts on paid Linkody plans</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-semibold">Web-Wide Link Discovery</td>
                <td className="px-3 py-2">No proprietary web index (use GSC CSV import or search operators)</td>
                <td className="px-3 py-2">Ahrefs/Semrush/DataForSEO maintain massive paid crawlers</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-[#7D6352]">
          Note: naviseo.org never displays fabricated Domain Authority (DA/DR), spam scores, or invented backlink counts. Every metric shown comes directly from the live HTTP response and parsed HTML of each URL you inspect.
        </p>
      </div>
    </div>
  );
}
