import { Fragment, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Flag,
  Globe,
  History,
  Info,
  Link2,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext.tsx';

type BacklinkScope = 'domain_subdomains' | 'domain_exact' | 'exact_url';
type AnchorCategory = 'branded' | 'keyword' | 'naked_url' | 'generic' | 'image_alt' | 'empty' | 'contextual';
type LinkPlacement = 'content' | 'nav_header' | 'sidebar' | 'footer' | 'other';
type BacklinkStatus = 'live' | 'redirected_live' | 'missing' | 'broken_source' | 'blocked' | 'non_html' | 'error';
type FollowType = 'follow' | 'nofollow' | 'sponsored' | 'ugc' | 'mixed';

interface UnifiedBacklinkRow {
  id: string;
  sourceUrl: string;
  referringDomain: string;
  referringIp: string;
  originBadge: string;
  title: string;
  targetHref: string;
  anchorText: string;
  anchorCategory: string;
  relLabel: 'Follow' | 'Nofollow' | 'Sponsored' | 'UGC' | 'Missing' | 'Blocked' | 'Error';
  relRaw: string;
  placement: string;
  httpStatus: number | null;
  status: string;
  contextSnippet: string;
  sourceRobots: string;
  sourceNoindex: boolean;
  sourceCanonicalMismatch: boolean;
  totalExternalLinksOnPage: number;
  matchesFoundOnPage: number;
  latencyMs: number;
  riskFlags: string[];
  metaNote: string;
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

interface AuthorityMetric {
  score: number;
  label: string;
  isExternalRank: boolean;
  provider: string;
  globalRank: number | null;
  breakdown: string[];
}

interface BacklinkResultItem {
  sourceUrl: string;
  status: BacklinkStatus;
  httpStatus: number | null;
  rel: string;
  followType: FollowType;
  anchorText: string;
  targetHref: string;
}

interface FullBacklinkAnalysisResponse {
  checkedAt: string;
  scope: BacklinkScope;
  dataMode?: 'full_web_index' | 'public_citations_sample';
  dataProviderLabel?: string;
  authority: AuthorityMetric;
  discovery: {
    wikipediaCount: number;
    hackerNewsTotalHits: number;
    githubTotalHits?: number;
    stackExchangeCount?: number;
    wikidataCount?: number;
    sourceStats?: Array<{ source: string; returnedCount: number; totalHits: number; ok: boolean }>;
    sourcesQueried: string[];
    sourcesSucceeded: string[];
    totalDiscovered: number;
  };
  targetIp: string;
  uniqueReferringIps: number;
  targetAudit: TargetReadinessReport;
  results: BacklinkResultItem[];
  summary: {
    liveCount: number;
    totalChecked: number;
  };
  unifiedRows: UnifiedBacklinkRow[];
  combinedSummary: {
    totalBacklinksFound: number;
    uniqueReferringDomains: number;
    uniqueReferringIps: number;
    followCount: number;
    nofollowCount: number;
    sponsoredOrUgcCount: number;
    liveVerifiedCount: number;
    missingOrErrorCount: number;
    followPercent: number;
  };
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
  rows: Array<{
    sourceUrl: string;
    relLabel: UnifiedBacklinkRow['relLabel'];
    httpStatus: number | null;
    anchorText: string;
    status: string;
  }>;
}

interface SnapshotDiffEntry {
  sourceUrl: string;
  changeType: 'lost' | 'new' | 'rel_changed' | 'anchor_changed' | 'status_changed';
  detail: string;
}

const SNAPSHOT_STORAGE_KEY = 'naviseo_backlink_snapshots_v2';
const MAX_CUSTOM_URLS = 25;
const PAGE_SIZE = 10;

const SAMPLE_DOMAINS = ['w3.org', 'schema.org', 'canva.com', 'sejda.com', 'pdf.org'];

const SCOPE_OPTIONS: Array<{ value: BacklinkScope; shortLabel: string; hint: string }> = [
  { value: 'domain_subdomains', shortLabel: '*.domain.com/*', hint: 'Domain with subdomains' },
  { value: 'domain_exact', shortLabel: 'domain.com/*', hint: 'Domain without subdomains' },
  { value: 'exact_url', shortLabel: 'URL', hint: 'Exact URL' },
];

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

export const BACKLINK_CHECKER_FAQS: Array<{ q: string; a: string }> = [
  {
    q: 'Is this Backlink Checker free to use?',
    a: 'Yes. You can analyze domains, inspect public Wikipedia and Hacker News citations, live-verify up to 25 custom or Google Search Console CSV URLs per run, compare a competitor domain, save local snapshots, and export CSV or disavow.txt files free with no signup.',
  },
  {
    q: 'How do I check backlinks for my website?',
    a: 'Enter your domain or page URL in the analyzer bar, pick a scope (domain with subdomains, main domain only, or exact URL), and click Analyze. For your complete private link list, export Links > External links from Google Search Console and import the CSV under the Custom URLs tab to live-verify every link.',
  },
  {
    q: 'Can I check competitor backlinks?',
    a: 'Yes. You can enter any competitor domain in the main analyzer bar—or open the Competitor Gap tab after running your own site to compare Referring Domains, Referring IPs, Follow ratios, Readiness/Rank scores, and overlapping citation domains side by side.',
  },
  {
    q: 'What is the difference between backlinks and referring domains?',
    a: 'Backlinks count individual linking pages or hyperlinks pointing to your target, while referring domains count unique websites behind those links. Ten unique sites linking once each typically represent stronger citation diversity than one site linking ten times.',
  },
  {
    q: 'How is the Readiness Score calculated when no external rank key is configured?',
    a: 'We never invent proprietary Authority Scores. When an external OpenPageRank key is not configured on the server, the 0–100 Link Readiness Score sums transparent deterministic checks: HTTPS (+12), HTTP 200 (+18), indexable page (+15), self-referencing canonical (+10), title (+7), H1 (+8), real public or verified citations (up to +20), and editorial follow ratio (up to +10).',
  },
  {
    q: 'Are nofollow backlinks bad for SEO?',
    a: 'No. Since 2019 Google has treated rel="nofollow" as a hint rather than a strict directive. Natural link profiles include nofollow links from Wikipedia, social platforms, directories, and media references that still bring referral visitors and brand awareness.',
  },
  {
    q: 'Should I disavow spammy backlinks?',
    a: 'In most cases, no. Google recommends using the Disavow Links Tool only if you have a considerable number of spammy, artificial, or low-quality links AND they have caused (or are likely to cause) a manual action. Always review every flagged domain manually before uploading disavow.txt.',
  },
  {
    q: 'Do I need an account to run backlink checks?',
    a: 'No account or credit card is required to use the Backlink Checker, import CSV files, compare competitors, or export reports. Saved snapshot history is stored locally in your own browser via localStorage.',
  },
  {
    q: 'How is this different from Semrush, Ahrefs, or Moz?',
    a: 'Enterprise SEO suites maintain massive multi-billion-page commercial crawl indexes behind paid subscriptions. naviseo.org focuses on fast, honest real-time verification: it queries live free public citation APIs (EN/FR/DE/ES Wikipedia and Hacker News), resolves real server IPs, and directly fetches up to 25 referring pages to confirm HTTP status, rel attributes, DOM placement, and anchor text right now.',
  },
  {
    q: "Why can't I see all of my site's backlinks automatically?",
    a: 'Newer or smaller websites may have zero Wikipedia or Hacker News citations yet, and we refuse to fabricate fake backlink rows. To inspect every link Google has discovered for your verified site, export the free CSV report from Google Search Console and drop it into our Custom URLs / GSC CSV tab for live verification.',
  },
  {
    q: 'What are rel="sponsored" and rel="ugc" links?',
    a: 'Google introduced rel="sponsored" for paid placements, ads, or affiliate links, and rel="ugc" for user-generated content such as forum posts and comments (like Hacker News submissions). Using accurate attributes keeps your link profile transparent and compliant with Google spam policies.',
  },
];

const METRIC_CARDS = [
  {
    title: 'Link Readiness / Rank',
    badge: 'FREE',
    desc: 'Transparent 0–100 deterministic score from real HTTPS, HTTP 200, canonical, heading, and citation signals—or real OpenPageRank when enabled.',
  },
  {
    title: 'Referring Domains',
    badge: 'FREE',
    desc: 'Unique apex websites citing your domain or URL. Stronger signal of citation diversity than raw link count alone.',
  },
  {
    title: 'Top Backlinks Table',
    badge: 'FREE',
    desc: 'Paginated list of real Wikipedia, Hacker News, and live-verified referring URLs with inline Analyze buttons.',
  },
  {
    title: 'Anchor Text Audit',
    badge: 'FREE',
    desc: 'Exact clickable words linking to you, categorized into Branded, Keyword, Naked URL, Generic, Image Alt, or Contextual.',
  },
  {
    title: 'Follow, Nofollow & UGC',
    badge: 'FREE',
    desc: 'Crisp badges showing whether each verified link is editorial Follow or carries nofollow, sponsored, or ugc attributes.',
  },
  {
    title: 'Backlinks Found',
    badge: 'FREE',
    desc: 'Total real public citations discovered plus custom or GSC-imported referring pages fetched live.',
  },
  {
    title: 'Referring IPs (DNS)',
    badge: 'FREE',
    desc: 'Count of unique IP addresses resolved live via DNS behind referring hosts—helps spot concentrated networks.',
  },
  {
    title: 'CSV & Disavow Export',
    badge: 'FREE',
    desc: 'Download filtered CSV audits, save browser snapshots to track lost links, and generate reviewable disavow.txt files.',
  },
];

const REPORT_TIPS = [
  {
    title: 'Benchmark your Readiness Score against competitors',
    body: 'Run your own domain first, then run 2–3 sites ranking above you in the Competitor Gap tab. Comparing Referring Domains, Follow %, and technical HTTP/canonical hygiene highlights where the biggest gap sits.',
  },
  {
    title: 'Prioritize unique referring domains over raw counts',
    body: 'One site linking to you 50 times from a footer is far less helpful than 15 relevant independent domains referencing your guides, data, or tools inside their main content.',
  },
  {
    title: 'Study your top linking pages',
    body: 'Click through each referring URL in the Top Backlinks table to see what angle earned the citation—whether it was a free tool, original checklist, or clear specification reference—and create more resources like it.',
  },
  {
    title: 'Keep anchor text natural and varied',
    body: 'Healthy profiles mix brand names, bare URLs, page titles, and natural phrases. Use the Anchor Categories breakdown after importing your GSC CSV to spot over-repeated exact-match commercial phrases.',
  },
  {
    title: 'Do not panic about nofollow or UGC links',
    body: 'Wikipedia uses nofollow and Hacker News uses ugc by policy, yet both still drive qualified readers, brand searches, and editorial discovery. Judge source relevance before the rel attribute.',
  },
  {
    title: 'Verify live status of older links',
    body: 'Links decay when publishers redesign pages or migrate URLs. Paste your highest-value legacy links into the Custom URLs tab to catch HTTP 404s, redirects, or silently removed mentions.',
  },
  {
    title: 'Inspect DOM placement & source indexability',
    body: 'Expand any live-verified row to check whether the link sits in main article content versus a footer/sidebar, and confirm the referring page itself is not blocked by a noindex directive.',
  },
  {
    title: 'Save a snapshot after every campaign',
    body: 'Use Save Snapshot to store your baseline locally in your browser. When you re-verify next month, the Snapshot Monitor flags newly lost links, rel attribute flips, and changed anchor text.',
  },
];

const SIBLING_TOOLS = [
  {
    to: '/checker',
    title: 'Full Website SEO Checker',
    desc: 'Audit technical SEO, metadata, indexability, headings, images, and Schema JSON-LD on one page.',
    icon: ShieldCheck,
  },
  {
    to: '/tools/internal-external-link-extractor',
    title: 'Internal & External Link Extractor',
    desc: 'Extract every anchor, rel attribute, and link target from any live webpage into CSV.',
    icon: Link2,
  },
  {
    to: '/tools/broken-link-checker',
    title: 'Broken Link Checker',
    desc: 'Scan a page for HTTP 4xx/5xx dead links and broken internal navigation before Google crawls them.',
    icon: AlertTriangle,
  },
  {
    to: '/tools/redirect-checker',
    title: 'Redirect Chain Checker',
    desc: 'Trace HTTP 301/302/307/308 hops, detect loops, and confirm final HTTPS destination codes.',
    icon: RefreshCw,
  },
  {
    to: '/tools/canonical-checker',
    title: 'Canonical URL Checker',
    desc: 'Verify self-referencing canonicals, relative path mistakes, and duplicate URL consolidation.',
    icon: FileCode2,
  },
  {
    to: '/tools/hreflang-tag-generator',
    title: 'Hreflang Tag Generator',
    desc: 'Build reciprocal HTML and XML sitemap hreflang annotations for multilingual websites.',
    icon: Globe,
  },
  {
    to: '/tools/utm-url-builder',
    title: 'UTM URL Builder for GA4',
    desc: 'Create clean, lowercase GA4 campaign tracking URLs with QR-ready exports and checks.',
    icon: BarChart3,
  },
  {
    to: '/tools/robots-txt-generator',
    title: 'Robots.txt Generator',
    desc: 'Generate clean crawler directives, AI bot rules, and XML sitemap references offline.',
    icon: SlidersHorizontal,
  },
];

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

function normalizeInputUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function parseUrlsFromCsvOrText(raw: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  const matches = raw.match(/https?:\/\/[^\s"',;<>]+/gi) || [];
  for (const m of matches) {
    const cleaned = m.replace(/[),.;]+$/, '');
    if (!seen.has(cleaned)) {
      seen.add(cleaned);
      found.push(cleaned);
      if (found.length >= MAX_CUSTOM_URLS) break;
    }
  }
  if (found.length === 0) {
    for (const line of raw.split(/\r?\n/)) {
      const cell = line.split(/[,\t;]/)[0]?.replace(/^"|"$/g, '').trim();
      if (cell && /^[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(cell)) {
        const withProto = `https://${cell}`;
        if (!seen.has(withProto)) {
          seen.add(withProto);
          found.push(withProto);
          if (found.length >= MAX_CUSTOM_URLS) break;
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

function computeSnapshotDiff(baseline: SavedSnapshot, current: FullBacklinkAnalysisResponse): SnapshotDiffEntry[] {
  const baseMap = new Map(baseline.rows.map((r) => [r.sourceUrl, r]));
  const currMap = new Map(current.unifiedRows.map((r) => [r.sourceUrl, r]));
  const diffs: SnapshotDiffEntry[] = [];

  for (const curr of current.unifiedRows) {
    const prev = baseMap.get(curr.sourceUrl);
    const currOk = curr.relLabel === 'Follow' || curr.relLabel === 'Nofollow' || curr.relLabel === 'Sponsored' || curr.relLabel === 'UGC';
    if (!prev) {
      diffs.push({
        sourceUrl: curr.sourceUrl,
        changeType: 'new',
        detail: `New citation found (${curr.relLabel}, ${curr.originBadge})`,
      });
      continue;
    }
    const prevOk = prev.relLabel === 'Follow' || prev.relLabel === 'Nofollow' || prev.relLabel === 'Sponsored' || prev.relLabel === 'UGC';
    if (prevOk && !currOk) {
      diffs.push({
        sourceUrl: curr.sourceUrl,
        changeType: 'lost',
        detail: `Was ${prev.relLabel} → now ${curr.relLabel}`,
      });
    } else if (!prevOk && currOk) {
      diffs.push({
        sourceUrl: curr.sourceUrl,
        changeType: 'new',
        detail: `Recovered: was ${prev.relLabel} → now ${curr.relLabel}`,
      });
    } else if (prev.relLabel !== curr.relLabel) {
      diffs.push({
        sourceUrl: curr.sourceUrl,
        changeType: 'rel_changed',
        detail: `Rel changed: ${prev.relLabel} → ${curr.relLabel}`,
      });
    }
    if (prev.anchorText !== curr.anchorText && currOk) {
      diffs.push({
        sourceUrl: curr.sourceUrl,
        changeType: 'anchor_changed',
        detail: `Anchor changed: "${prev.anchorText || '(empty)'}" → "${curr.anchorText || '(empty)'}"`,
      });
    }
  }

  for (const prev of baseline.rows) {
    if (!currMap.has(prev.sourceUrl)) {
      diffs.push({
        sourceUrl: prev.sourceUrl,
        changeType: 'status_changed',
        detail: 'Not present in latest analysis batch.',
      });
    }
  }
  return diffs;
}

function formatCompactUrl(raw: string): string {
  try {
    const u = new URL(raw);
    const path = u.pathname === '/' ? '' : u.pathname;
    const shortPath = path.length > 34 ? `${path.slice(0, 34)}…` : path;
    return `${u.hostname.replace(/^www\./i, '')}${shortPath}`;
  } catch {
    return raw.length > 48 ? `${raw.slice(0, 48)}…` : raw;
  }
}

function RelPill({ label }: { label: UnifiedBacklinkRow['relLabel'] }) {
  const styles: Record<UnifiedBacklinkRow['relLabel'], string> = {
    Follow: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Nofollow: 'bg-rose-50 text-rose-800 border-rose-200',
    Sponsored: 'bg-amber-50 text-amber-800 border-amber-200',
    UGC: 'bg-sky-50 text-sky-800 border-sky-200',
    Missing: 'bg-rose-100 text-rose-900 border-rose-300',
    Blocked: 'bg-[#E8DEC5] text-slate-700 border-[#D0C0A0]',
    Error: 'bg-rose-50 text-rose-800 border-rose-200',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${styles[label]}`}>
      {label}
    </span>
  );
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
      className={`px-3 py-1.5 rounded-lg bg-[#E8DEC5] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${className}`}
    >
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
}

function AnalyzerBar({
  value,
  onChange,
  scope,
  onScopeChange,
  onSubmit,
  loading,
  dark = false,
  inputId,
}: {
  value: string;
  onChange: (val: string) => void;
  scope: BacklinkScope;
  onScopeChange: (val: BacklinkScope) => void;
  onSubmit: (e: FormEvent) => void;
  loading: boolean;
  dark?: boolean;
  inputId: string;
}) {
  return (
    <form
      onSubmit={onSubmit}
      className={`w-full max-w-3xl mx-auto rounded-2xl p-1.5 flex flex-col sm:flex-row items-stretch gap-1.5 shadow-sm border-2 ${
        dark ? 'bg-[#FCF8EE] dark:bg-slate-900 border-[#1D4ED8] dark:border-blue-500' : 'bg-[#FCF8EE] border-[#D0C0A0] dark:border-slate-700'
      }`}
    >
      <div className="flex-1 flex items-center px-3 min-w-0">
        <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 mr-2.5" aria-hidden="true" />
        <label htmlFor={inputId} className="sr-only">
          Enter a domain or URL
        </label>
        <input
          id={inputId}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Enter a domain or URL (e.g. w3.org)"
          autoComplete="off"
          spellCheck={false}
          className="w-full py-2.5 bg-transparent text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:text-slate-500 focus:outline-none"
        />
      </div>
      <div className="hidden sm:block w-px bg-slate-200 dark:bg-slate-700 my-1.5" aria-hidden="true" />
      <div className="sm:w-64 px-2 flex items-center border-t sm:border-t-0 border-[#DFD3B8] dark:border-slate-800">
        <label htmlFor={`${inputId}-scope`} className="sr-only">
          Analysis scope
        </label>
        <select
          id={`${inputId}-scope`}
          value={scope}
          onChange={(e) => onScopeChange(e.target.value as BacklinkScope)}
          className="w-full py-2 bg-transparent text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
        >
          {SCOPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.shortLabel} — {opt.hint}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        disabled={loading}
        className="px-6 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
        <span>{loading ? 'Analyzing…' : 'Analyze'}</span>
      </button>
    </form>
  );
}

export function BacklinkCheckerWorkspace() {
  const { localePath } = useI18n();
  const [domainInput, setDomainInput] = useState('w3.org');
  const [scope, setScope] = useState<BacklinkScope>('domain_subdomains');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<FullBacklinkAnalysisResponse | null>(null);
  const [showScoreBreakdown, setShowScoreBreakdown] = useState(false);

  // Table pagination & filters
  const [rowFilter, setRowFilter] = useState<'all' | 'live' | 'follow' | 'nofollow' | 'issues'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [viewAll, setViewAll] = useState(false);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  // Disavow builder
  const [disavowSet, setDisavowSet] = useState<Set<string>>(() => new Set());
  const [disavowMode, setDisavowMode] = useState<'domain' | 'url'>('domain');
  const [showDisavowBox, setShowDisavowBox] = useState(false);

  // Power Tools tabs
  const [activePowerTab, setActivePowerTab] = useState<'custom' | 'competitor' | 'monitor' | 'discovery' | null>(null);
  const [customUrlsText, setCustomUrlsText] = useState(
    'https://www.sitemaps.org/protocol.html\nhttps://schema.org/\nhttps://developer.mozilla.org/en-US/docs/Web/HTML/Element/a'
  );
  const [brandTermsInput, setBrandTermsInput] = useState('');
  const [keywordTermsInput, setKeywordTermsInput] = useState('');
  const [csvNotice, setCsvNotice] = useState<string | null>(null);

  // Competitor comparison
  const [competitorInput, setCompetitorInput] = useState('schema.org');
  const [competitorLoading, setCompetitorLoading] = useState(false);
  const [competitorError, setCompetitorError] = useState<string | null>(null);
  const [competitorReport, setCompetitorReport] = useState<FullBacklinkAnalysisResponse | null>(null);

  // Local snapshots
  const [snapshots, setSnapshots] = useState<SavedSnapshot[]>(() => loadSnapshots());
  const [selectedSnapshotId, setSelectedSnapshotId] = useState<string | null>(null);
  const [snapshotNotice, setSnapshotNotice] = useState<string | null>(null);

  // Editorial FAQ accordion
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resultsTopRef = useRef<HTMLDivElement | null>(null);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    if (snapshots.length > 0 && !selectedSnapshotId) {
      setSelectedSnapshotId(snapshots[0].id);
    }
  }, [snapshots, selectedSnapshotId]);

  const parsedCustomUrls = useMemo(() => {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const raw of customUrlsText.split(/\r?\n/)) {
      const clean = raw.trim();
      if (!clean) continue;
      const norm = normalizeInputUrl(clean);
      if (!seen.has(norm)) {
        seen.add(norm);
        out.push(norm);
        if (out.length >= MAX_CUSTOM_URLS) break;
      }
    }
    return out;
  }, [customUrlsText]);

  const runAnalysis = async (opts?: { target?: string; nextScope?: BacklinkScope; customUrls?: string[]; scroll?: boolean }) => {
    const rawTarget = (opts?.target ?? domainInput).trim();
    const target = normalizeInputUrl(rawTarget);
    if (!target) {
      setError('Please enter a valid domain or webpage URL.');
      return;
    }
    const chosenScope = opts?.nextScope ?? scope;
    if (opts?.target) setDomainInput(opts.target);
    if (opts?.nextScope) setScope(opts.nextScope);

    const seq = ++requestSeqRef.current;
    setLoading(true);
    setError(null);
    setSnapshotNotice(null);
    setShowScoreBreakdown(false);

    try {
      const res = await fetch('/api/tools/backlink-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUrl: target,
          scope: chosenScope,
          customReferringUrls: opts?.customUrls ?? [],
          brandTerms: brandTermsInput.split(',').map((s) => s.trim()).filter(Boolean),
          keywordTerms: keywordTermsInput.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      });
      if (seq !== requestSeqRef.current) return;
      const rawText = await res.text();
      let payload: Record<string, unknown> = {};
      try {
        payload = JSON.parse(rawText);
      } catch {
        throw new Error(
          res.status === 404 || res.status === 405
            ? `Backlink analysis backend (/api/tools/backlink-analyze) is not active on this host (HTTP ${res.status}). Deploy with Cloudflare Pages Functions, Netlify Functions, or the Node server.`
            : `Unexpected response from server (HTTP ${res.status}).`
        );
      }
      if (!res.ok) {
        throw new Error(typeof payload.error === 'string' ? payload.error : 'Backlink analysis failed.');
      }
      setReport(payload as unknown as FullBacklinkAnalysisResponse);
      setPage(1);
      setViewAll(false);
      setExpandedRow(null);
      if (opts?.scroll !== false && typeof window !== 'undefined') {
        requestAnimationFrame(() => {
          resultsTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      setError(err instanceof Error ? err.message : 'Unable to analyze backlinks right now.');
    } finally {
      if (seq === requestSeqRef.current) setLoading(false);
    }
  };

  const runCompetitorCompare = async () => {
    const compTarget = normalizeInputUrl(competitorInput);
    if (!compTarget) {
      setCompetitorError('Enter a competitor domain to compare.');
      return;
    }
    setCompetitorLoading(true);
    setCompetitorError(null);
    try {
      const res = await fetch('/api/tools/backlink-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUrl: compTarget,
          scope,
          customReferringUrls: [],
        }),
      });
      const raw = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(raw);
      } catch {
        throw new Error(
          res.status === 404 || res.status === 405
            ? `Backlink analysis backend (/api/tools/backlink-analyze) is not active on this host (HTTP ${res.status}).`
            : `Unexpected response (HTTP ${res.status}).`
        );
      }
      if (!res.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Competitor check failed.');
      setCompetitorReport(data as unknown as FullBacklinkAnalysisResponse);
    } catch (err) {
      setCompetitorError(err instanceof Error ? err.message : 'Unable to fetch competitor metrics.');
    } finally {
      setCompetitorLoading(false);
    }
  };

  const handleHeroSubmit = (e: FormEvent) => {
    e.preventDefault();
    runAnalysis({ scroll: true });
  };

  const handleCsvUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvNotice(null);
    try {
      const text = await file.text();
      const urls = parseUrlsFromCsvOrText(text);
      if (urls.length === 0) {
        setCsvNotice('No valid public HTTP/HTTPS URLs were found in that file.');
      } else {
        setCustomUrlsText(urls.join('\n'));
        setCsvNotice(`Imported ${urls.length} unique URL${urls.length === 1 ? '' : 's'} locally from ${file.name}.`);
      }
    } catch {
      setCsvNotice('Unable to read the selected file.');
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
      rows: report.unifiedRows.map((r) => ({
        sourceUrl: r.sourceUrl,
        relLabel: r.relLabel,
        httpStatus: r.httpStatus,
        anchorText: r.anchorText,
        status: r.status,
      })),
    };
    const next = [snap, ...snapshots.filter((s) => s.id !== snap.id)].slice(0, 12);
    setSnapshots(next);
    setSelectedSnapshotId(snap.id);
    persistSnapshots(next);
    setSnapshotNotice(`Saved snapshot locally for ${snap.targetApex} (${snap.rows.length} rows).`);
    setActivePowerTab('monitor');
  };

  const handleDeleteSnapshot = (id: string) => {
    const next = snapshots.filter((s) => s.id !== id);
    setSnapshots(next);
    persistSnapshots(next);
    if (selectedSnapshotId === id) setSelectedSnapshotId(next[0]?.id ?? null);
  };

  const toggleDisavow = (row: UnifiedBacklinkRow) => {
    const key = disavowMode === 'domain' ? `domain:${row.referringDomain}` : row.sourceUrl;
    setDisavowSet((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const disavowText = useMemo(() => {
    const lines = [
      '# Google Search Console Disavow File generated by naviseo.org',
      `# Target: ${report?.targetAudit.finalUrl || domainInput}`,
      `# Generated: ${new Date().toISOString().slice(0, 10)}`,
      '# Only submit after manually reviewing each domain for spam or unnatural schemes.',
      '',
      ...Array.from(disavowSet),
    ];
    return lines.join('\n');
  }, [disavowSet, domainInput, report]);

  const filteredRows = useMemo(() => {
    if (!report) return [];
    const q = searchTerm.trim().toLowerCase();
    return report.unifiedRows.filter((row) => {
      if (rowFilter === 'live' && !(row.httpStatus && row.httpStatus >= 200 && row.httpStatus < 400 && row.relLabel !== 'Missing')) {
        return false;
      }
      if (rowFilter === 'follow' && row.relLabel !== 'Follow') return false;
      if (rowFilter === 'nofollow' && row.relLabel !== 'Nofollow' && row.relLabel !== 'UGC' && row.relLabel !== 'Sponsored') return false;
      if (rowFilter === 'issues' && row.relLabel !== 'Missing' && row.relLabel !== 'Error' && row.relLabel !== 'Blocked') return false;
      if (q) {
        const hay = `${row.referringDomain} ${row.sourceUrl} ${row.title} ${row.anchorText} ${row.originBadge} ${row.referringIp}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [report, rowFilter, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleRows = viewAll ? filteredRows : filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const exportCsv = () => {
    if (!filteredRows.length) return;
    const headers = [
      'Origin',
      'Referring Domain',
      'Referring IP',
      'Source URL',
      'Page Title',
      'Target Href',
      'Anchor Text',
      'Anchor Category',
      'Rel',
      'HTTP Status',
      'Placement',
      'Latency ms',
      'Risk Flags',
      'Notes',
    ];
    const rows = filteredRows.map((r) => [
      r.originBadge,
      r.referringDomain,
      r.referringIp,
      r.sourceUrl,
      r.title,
      r.targetHref,
      r.anchorText,
      ANCHOR_LABELS[r.anchorCategory as AnchorCategory] || r.anchorCategory,
      r.relLabel,
      r.httpStatus ?? '',
      PLACEMENT_LABELS[r.placement as LinkPlacement] || r.placement,
      r.latencyMs,
      r.riskFlags.join('; '),
      r.metaNote,
    ]);
    const csv = [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))].join('\n');
    downloadTextFile(`${report?.targetAudit.apexDomain || 'backlinks'}-audit.csv`, csv, 'text/csv;charset=utf-8');
  };

  const markdownSummary = useMemo(() => {
    if (!report) return '';
    return [
      `## Backlink Check: ${report.targetAudit.apexDomain}`,
      `- ${report.authority.label}: ${report.authority.score}/100 (${report.authority.provider})`,
      `- Referring Domains: ${report.combinedSummary.uniqueReferringDomains} | Backlinks Found: ${report.combinedSummary.totalBacklinksFound} | Referring IPs: ${report.combinedSummary.uniqueReferringIps}`,
      `- Follow Ratio: ${report.combinedSummary.followPercent}% (${report.combinedSummary.followCount} follow, ${report.combinedSummary.nofollowCount} nofollow, ${report.combinedSummary.sponsoredOrUgcCount} sponsored/ugc)`,
      '',
      ...report.insights.map((ins) => `- ${ins}`),
    ].join('\n');
  }, [report]);

  const activeBaseline = useMemo(
    () => snapshots.find((s) => s.id === selectedSnapshotId) ?? null,
    [snapshots, selectedSnapshotId]
  );

  const snapshotDiffs = useMemo(() => {
    if (!activeBaseline || !report) return [];
    return computeSnapshotDiff(activeBaseline, report);
  }, [activeBaseline, report]);

  const sharedCompetitorDomains = useMemo(() => {
    if (!report || !competitorReport) return { shared: [] as string[], competitorOnly: [] as string[] };
    const ownSet = new Set(report.unifiedRows.map((r) => r.referringDomain.toLowerCase()));
    const compSet = new Set(competitorReport.unifiedRows.map((r) => r.referringDomain.toLowerCase()));
    const shared: string[] = [];
    const competitorOnly: string[] = [];
    for (const d of compSet) {
      if (ownSet.has(d)) shared.push(d);
      else competitorOnly.push(d);
    }
    return { shared, competitorOnly };
  }, [report, competitorReport]);

  return (
    <div className="bg-[#F5EFE1] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* 1. CLEAN SINGLE-INPUT HERO SECTION */}
      <section className="relative bg-gradient-to-b from-[#FCF8EE] via-[#F5EFE1] to-[#F5EFE1] dark:from-slate-900 dark:via-[#0B1120] dark:to-[#0B1120] border-b border-[#DFD3B8] dark:border-slate-800 pt-10 pb-12 sm:pt-14 sm:pb-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
            <Link to={localePath('/')} className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to={localePath('/tools')} className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline">Tools</Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#1D4ED8] dark:text-blue-400">Free Backlink Checker</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-bold font-display tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
              <span className="inline-flex items-center px-3.5 py-0.5 mr-2 rounded-full border-2 border-emerald-700 bg-emerald-50 text-emerald-800 align-middle text-2xl sm:text-4xl">
                Free
              </span>
              Backlink Checker &amp; Analysis Tool
            </h1>
            <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              See real public citations, unique referring IPs, live anchor text, and follow/nofollow attributes in seconds. Zero fake scores, zero signup.
            </p>
          </div>

          <AnalyzerBar
            inputId="bl-hero-domain"
            value={domainInput}
            onChange={setDomainInput}
            scope={scope}
            onScopeChange={setScope}
            onSubmit={handleHeroSubmit}
            loading={loading}
          />

          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[#1D4ED8] dark:text-blue-400">
            <span className="font-medium">Try it on:</span>
            {SAMPLE_DOMAINS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => runAnalysis({ target: sample, scroll: true })}
                className="px-3 py-1 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 hover:bg-[#E5D9BD] dark:hover:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700 hover:border-[#C7B48E] dark:hover:border-slate-600 font-semibold text-slate-800 dark:text-slate-200 cursor-pointer transition-colors"
              >
                {sample}
              </button>
            ))}
          </div>

          {error && (
            <div className="max-w-2xl mx-auto p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 font-medium text-left flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            Live checks against Wikipedia (10 languages), Wikidata, GitHub, Stack Exchange, Hacker News, DNS IPs &amp; direct HTTP fetch. CSV imports stay in your browser.
          </p>
        </div>
      </section>

      {/* 2. EXECUTIVE REPORT DASHBOARD (appears immediately on analysis) */}
      <div ref={resultsTopRef} className="scroll-mt-6">
        {report && (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
            {/* Title row */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-slate-100">
                    Backlink Check:{' '}
                    <span className="text-emerald-800">{report.targetAudit.apexDomain}</span>
                  </h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                      report.dataMode === 'full_web_index'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                  >
                    {report.dataMode === 'full_web_index'
                      ? 'Full Web Index (DataForSEO Live)'
                      : 'Public Citations Sample'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Scope: <strong className="text-slate-800 dark:text-slate-200">{SCOPE_OPTIONS.find((s) => s.value === report.scope)?.hint}</strong> · Checked{' '}
                  {report.checkedAt.slice(0, 16).replace('T', ' ')} UTC · Sources: {report.discovery.sourcesSucceeded.join(', ') || 'Direct HTTP only'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActivePowerTab('custom');
                    document.getElementById('backlink-power-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 hover:bg-[#E5D9BD] dark:hover:bg-slate-800 border border-[#D0C0A0] dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import GSC CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActivePowerTab('competitor');
                    document.getElementById('backlink-power-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Compare Competitor</span>
                </button>
              </div>
            </div>

            {report.dataMode !== 'full_web_index' && (
              <div className="rounded-xl bg-amber-50/90 border border-amber-300 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950">
                <div className="flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong>Why this count is smaller than Semrush/Backlinko:</strong> Sites like <span className="font-mono">sejda.com</span> (20K+) or <span className="font-mono">pdf.org</span> (7K+) have thousands of links across the private web. Free public APIs only expose verified exact-domain citations (Wikipedia, Wikidata, GitHub, Stack Exchange, Hacker News)—never random noise or fake numbers. For your complete link list, import your free <strong>Google Search Console CSV</strong> or connect a server-side <strong>DataForSEO</strong> backlink index key.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActivePowerTab('custom');
                    document.getElementById('backlink-power-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Import GSC CSV
                </button>
              </div>
            )}

            {/* 5-KPI Executive Strip */}
            <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#DFD3B8] dark:divide-slate-800">
                <div className="p-5">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {report.dataMode === 'full_web_index'
                        ? 'Domain Rank'
                        : report.authority.isExternalRank
                          ? 'OpenPageRank'
                          : 'Readiness Score'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowScoreBreakdown((v) => !v)}
                      title="See how this score is calculated"
                      className="text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      {showScoreBreakdown ? 'Hide' : 'Why?'}
                    </button>
                  </div>
                  <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums font-display">
                    {report.authority.score}
                    <span className="text-sm font-normal text-slate-500 dark:text-slate-400">/100</span>
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {report.dataMode === 'full_web_index' ? 'Referring Domains' : 'Public Domains'}
                  </p>
                  <p className="mt-2 text-3xl font-bold text-[#1D4ED8] dark:text-blue-400 tabular-nums font-display">
                    {report.combinedSummary.uniqueReferringDomains.toLocaleString('en-US')}
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {report.dataMode === 'full_web_index' ? 'Total Backlinks' : 'Public Citations'}
                  </p>
                  <p className="mt-2 text-3xl font-bold text-[#1D4ED8] dark:text-blue-400 tabular-nums font-display">
                    {report.combinedSummary.totalBacklinksFound.toLocaleString('en-US')}
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {report.dataMode === 'full_web_index' ? 'Referring IPs' : 'Verified IPs'}
                  </p>
                  <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums font-display">
                    {report.combinedSummary.uniqueReferringIps.toLocaleString('en-US')}
                  </p>
                </div>
                <div className="p-5 col-span-2 sm:col-span-1">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Follow Ratio</p>
                  <p className="mt-2 text-3xl font-bold text-emerald-800 tabular-nums font-display">
                    {report.combinedSummary.followPercent}%
                  </p>
                </div>
              </div>
              {showScoreBreakdown && (
                <div className="border-t border-[#DFD3B8] dark:border-slate-800 bg-[#F5EFE1] dark:bg-[#0B1120] px-5 py-3.5 text-xs text-slate-800 dark:text-slate-200 space-y-1">
                  <p className="font-bold text-slate-900 dark:text-slate-100">
                    {report.authority.label} · {report.authority.provider}
                  </p>
                  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-slate-600 dark:text-slate-300">
                    {report.authority.breakdown.map((line, i) => (
                      <li key={i} className="inline-flex items-center gap-1">
                        <Check className="w-3 h-3 text-emerald-700" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Secondary 3-column target audit strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700">
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">HTTP &amp; Speed</p>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {report.targetAudit.httpStatus ? `HTTP ${report.targetAudit.httpStatus}` : 'Unreachable'}
                  <span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400">{report.targetAudit.latencyMs} ms</span>
                </p>
                <p className="mt-0.5 text-[11px] font-mono text-[#1D4ED8] dark:text-blue-400">
                  {report.targetAudit.finalUrl.startsWith('https://') ? 'HTTPS' : 'HTTP'} · IP {report.targetIp}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700">
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Indexability &amp; Canonical</p>
                <p className={`mt-1 text-lg font-bold ${report.targetAudit.isNoindex ? 'text-rose-800' : 'text-emerald-800'}`}>
                  {report.targetAudit.isNoindex ? 'Noindex Detected' : 'Indexable'}
                </p>
                <p className="mt-0.5 text-[11px] text-[#1D4ED8] dark:text-blue-400">
                  Canonical:{' '}
                  {report.targetAudit.canonicalSelfMatch === true
                    ? 'Self-referencing match'
                    : report.targetAudit.canonical
                      ? 'Points to another URL'
                      : 'Not declared'}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700">
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Links on Target Page</p>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {report.targetAudit.internalLinksCount} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">internal</span> ·{' '}
                  {report.targetAudit.externalLinksCount} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">external</span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#1D4ED8] dark:text-blue-400">
                  {report.targetAudit.externalNofollowCount} nofollow · {report.targetAudit.externalSponsoredCount} sponsored
                </p>
              </div>
            </div>

            {/* LIVE PUBLIC DISCOVERY VOLUME STRIP */}
            {Array.isArray(report.discovery.sourceStats) && report.discovery.sourceStats.length > 0 && (
              <div className="rounded-2xl bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                      Live Public Discovery Volume ({report.discovery.sourcesSucceeded.length}/{report.discovery.sourceStats.length} sources online)
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                      Real citations fetched live without paid keys or invented Authority Scores. For your complete private link list (like Semrush/GSC), import your free Google Search Console CSV below.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActivePowerTab('custom');
                      document.getElementById('backlink-power-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800/60 bg-[#F5EFE1] dark:bg-[#0B1120] hover:bg-[#E5D9BD] dark:hover:bg-slate-800 text-[#1D4ED8] dark:text-blue-400 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" /> Import GSC CSV
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {report.discovery.sourceStats.map((st) => (
                    <div
                      key={st.source}
                      className={`px-3 py-2 rounded-xl border text-xs ${
                        st.totalHits > 0
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                          : 'bg-[#F5EFE1] dark:bg-[#0B1120] border-[#DFD3B8] dark:border-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <p className="text-[10px] font-semibold truncate">{st.source}</p>
                      <p className="text-base font-bold font-mono tabular-nums mt-0.5">
                        {st.ok ? st.totalHits.toLocaleString('en-US') : '—'}
                      </p>
                      <p className="text-[10px] opacity-80">
                        {!st.ok ? 'Timeout' : st.totalHits > st.returnedCount ? `${st.returnedCount} shown` : 'real hits'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TOP BACKLINKS TABLE CARD */}
            <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="p-5 sm:p-6 border-b border-[#DFD3B8] dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-bold font-display text-slate-900 dark:text-slate-100">Top Backlinks</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    Real external pages citing <strong className="text-slate-900 dark:text-slate-100">{report.targetAudit.apexDomain}</strong> discovered via Wikipedia (10 languages), Wikidata, GitHub, Stack Exchange, Hacker News, or your live-verified URL batch.{' '}
                    <Link to={localePath('/blog/backlink-checker-guide-verify-live-links-anchors-and-disavow')} className="text-[#1D4ED8] dark:text-blue-400 hover:underline font-semibold">
                      Learn more about backlinks.
                    </Link>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={filteredRows.length === 0}
                    onClick={exportCsv}
                    className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Export CSV
                  </button>
                  <CopyTextButton text={markdownSummary} label="Copy Summary" />
                  <button
                    type="button"
                    onClick={handleSaveSnapshot}
                    className="px-3 py-1.5 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 hover:bg-[#E5D9BD] dark:hover:bg-slate-800 border border-[#D0C0A0] dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" /> Save Snapshot
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDisavowBox((v) => !v)}
                    className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-900 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" /> disavow.txt ({disavowSet.size})
                  </button>
                </div>
              </div>

              {showDisavowBox && (
                <div className="p-4 bg-rose-50/70 border-b border-rose-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-rose-900">Google Search Console Disavow Generator</p>
                      <p className="text-[11px] text-rose-800">
                        Only disavow domains after manual review for unnatural or spammy link schemes.
                      </p>
                    </div>
                    <select
                      value={disavowMode}
                      onChange={(e) => setDisavowMode(e.target.value as 'domain' | 'url')}
                      className="px-2.5 py-1 text-xs bg-[#FCF8EE] dark:bg-slate-950 border border-rose-300 dark:border-rose-800 rounded text-slate-900 dark:text-slate-100"
                    >
                      <option value="domain">Flag by domain:</option>
                      <option value="url">Flag by exact URL</option>
                    </select>
                  </div>
                  <pre className="p-3 rounded-lg bg-slate-950 text-white text-[11px] font-mono overflow-x-auto max-h-36">
                    {disavowText}
                  </pre>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={disavowSet.size === 0}
                      onClick={() => downloadTextFile('disavow.txt', disavowText)}
                      className="px-3 py-1.5 rounded-lg bg-rose-900 hover:bg-rose-800 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> Download disavow.txt
                    </button>
                    <CopyTextButton text={disavowText} label="Copy File" />
                    <button
                      type="button"
                      onClick={() => setDisavowSet(new Set())}
                      className="px-3 py-1.5 rounded-lg bg-[#FCF8EE] border border-rose-300 text-rose-900 text-xs font-medium cursor-pointer"
                    >
                      Clear Flags
                    </button>
                  </div>
                </div>
              )}

              {report.unifiedRows.length > 0 ? (
                <>
                  {/* Filter bar */}
                  <div className="px-5 py-3 bg-[#F5EFE1] dark:bg-[#0B1120] border-b border-[#DFD3B8] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'all', label: `All (${report.unifiedRows.length})` },
                          { id: 'live', label: `Live Verified (${report.combinedSummary.liveVerifiedCount})` },
                          { id: 'follow', label: `Follow (${report.combinedSummary.followCount})` },
                          { id: 'nofollow', label: `Nofollow/UGC (${report.combinedSummary.nofollowCount + report.combinedSummary.sponsoredOrUgcCount})` },
                          { id: 'issues', label: `Issues (${report.combinedSummary.missingOrErrorCount})` },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            setRowFilter(f.id);
                            setPage(1);
                          }}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                            rowFilter === f.id
                              ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                              : 'bg-[#FCF8EE] dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-[#DFD3B8] dark:border-slate-700 hover:border-[#C7B48E] dark:hover:border-slate-600'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="search"
                      value={searchTerm}
                      onChange={(e) => {
                        setSearchTerm(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Filter domain, anchor, or IP…"
                      aria-label="Filter backlinks"
                      className="w-full sm:w-56 px-3 py-1.5 text-xs bg-[#FCF8EE] dark:bg-slate-950 border border-[#DFD3B8] dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  {/* Clean Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#E8DEC5] dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-b border-[#DFD3B8] dark:border-slate-700">
                        <tr>
                          <th className="px-5 py-3 font-semibold">Referring page</th>
                          <th className="px-4 py-3 font-semibold whitespace-nowrap">Source / Status</th>
                          <th className="px-4 py-3 font-semibold">Anchor text</th>
                          <th className="px-4 py-3 font-semibold text-right">Rel</th>
                          <th className="px-4 py-3 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE0C9] dark:divide-slate-800">
                        {visibleRows.map((row) => {
                          const isExpanded = expandedRow === row.id;
                          const safeSource = safeHttpHref(row.sourceUrl);
                          const safeTarget = safeHttpHref(row.targetHref);
                          const disavowKey = disavowMode === 'domain' ? `domain:${row.referringDomain}` : row.sourceUrl;
                          const isFlagged = disavowSet.has(disavowKey);
                          return (
                            <Fragment key={row.id}>
                              <tr className="hover:bg-[#EFE6D2] dark:hover:bg-slate-800/60 transition-colors">
                                <td className="px-5 py-3.5 max-w-[340px]">
                                  <div className="flex items-center justify-between gap-3">
                                    <div className="min-w-0">
                                      {safeSource ? (
                                        <a
                                          href={safeSource}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline inline-flex items-center gap-1 break-all"
                                        >
                                          <span className="truncate max-w-[260px]">{formatCompactUrl(row.sourceUrl)}</span>
                                          <ExternalLink className="w-3 h-3 shrink-0" />
                                        </a>
                                      ) : (
                                        <span className="font-semibold text-slate-900 dark:text-slate-100 break-all">{formatCompactUrl(row.sourceUrl)}</span>
                                      )}
                                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[280px]">{row.title}</p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => runAnalysis({ target: row.referringDomain, scroll: true })}
                                      className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 hover:text-[#1D4ED8] dark:hover:text-blue-400 underline underline-offset-2 shrink-0 cursor-pointer"
                                    >
                                      Analyze
                                    </button>
                                  </div>
                                </td>
                                <td className="px-4 py-3.5 whitespace-nowrap">
                                  <span
                                    className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded-md border ${
                                      row.originBadge === 'DataForSEO Index'
                                        ? 'bg-emerald-100 border-emerald-400 text-emerald-950'
                                        : row.originBadge.startsWith('GitHub')
                                          ? 'bg-[#E8DEC5] border-[#D0C0A0] text-slate-800'
                                          : row.originBadge.startsWith('Stack') || row.originBadge.startsWith('Super') || row.originBadge.startsWith('Server')
                                            ? 'bg-amber-50 border-amber-300 text-amber-900'
                                            : row.originBadge.startsWith('Hacker')
                                              ? 'bg-orange-50 border-orange-300 text-orange-900'
                                              : row.originBadge === 'Wikidata'
                                                ? 'bg-sky-50 border-sky-300 text-sky-900'
                                                : row.originBadge === 'Live Verified'
                                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                                  : 'bg-[#F5EFE1] dark:bg-[#0B1120] border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200'
                                    }`}
                                  >
                                    {row.originBadge}
                                  </span>
                                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                                    {row.httpStatus ? `HTTP ${row.httpStatus}` : row.status} · {row.referringIp}
                                  </p>
                                </td>
                                <td className="px-4 py-3.5 max-w-[230px]">
                                  <p className="font-medium text-slate-900 dark:text-slate-100 line-clamp-2">{row.anchorText}</p>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {ANCHOR_LABELS[row.anchorCategory as AnchorCategory] || row.anchorCategory} ·{' '}
                                    {PLACEMENT_LABELS[row.placement as LinkPlacement] || row.placement}
                                  </p>
                                </td>
                                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                  <RelPill label={row.relLabel} />
                                </td>
                                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => toggleDisavow(row)}
                                      title={isFlagged ? 'Remove from disavow list' : 'Flag for disavow review'}
                                      className={`p-1.5 rounded border cursor-pointer ${
                                        isFlagged
                                          ? 'bg-rose-800 text-white border-rose-800'
                                          : 'bg-[#FCF8EE] text-[#1D4ED8] dark:text-blue-400 border-[#DFD3B8] dark:border-slate-700 hover:border-rose-700'
                                      }`}
                                    >
                                      <Flag className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setExpandedRow(isExpanded ? null : row.id)}
                                      aria-label={isExpanded ? 'Collapse details' : 'Expand details'}
                                      className="p-1.5 rounded border border-[#DFD3B8] dark:border-slate-700 bg-[#FCF8EE] dark:bg-slate-900 hover:bg-[#E5D9BD] dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
                                    >
                                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                              {isExpanded && (
                                <tr key={`${row.id}-details`} className="bg-[#F5EFE1] dark:bg-[#0B1120]">
                                  <td colSpan={5} className="px-5 py-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-800 dark:text-slate-200">
                                      <div className="space-y-1.5">
                                        <p>
                                          <strong className="text-slate-900 dark:text-slate-100">Target URL cited:</strong>{' '}
                                          {safeTarget ? (
                                            <a href={safeTarget} target="_blank" rel="noopener noreferrer" className="font-mono text-[#1D4ED8] dark:text-blue-400 hover:underline break-all">
                                              {row.targetHref}
                                            </a>
                                          ) : (
                                            <span className="font-mono break-all">{row.targetHref || '—'}</span>
                                          )}
                                        </p>
                                        <p>
                                          <strong className="text-slate-900 dark:text-slate-100">Rel attribute:</strong>{' '}
                                          <code className="px-1.5 py-0.5 rounded bg-[#E8DEC5] dark:bg-slate-800 font-mono text-[11px]">{row.relRaw}</code>
                                          {row.matchesFoundOnPage > 1 ? ` · ${row.matchesFoundOnPage} matching links on page` : ''}
                                        </p>
                                        <p>
                                          <strong className="text-slate-900 dark:text-slate-100">Meta note:</strong> {row.metaNote}
                                        </p>
                                        {row.sourceRobots && (
                                          <p>
                                            <strong className="text-slate-900 dark:text-slate-100">Source robots:</strong>{' '}
                                            <span className={row.sourceNoindex ? 'text-rose-800 font-semibold' : ''}>{row.sourceRobots}</span>
                                          </p>
                                        )}
                                      </div>
                                      <div className="space-y-2">
                                        {row.contextSnippet && (
                                          <div>
                                            <p className="font-bold text-slate-900 dark:text-slate-100 mb-1">Surrounding context snippet</p>
                                            <p className="p-2.5 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 text-[11px] leading-relaxed italic text-slate-600 dark:text-slate-300">
                                              “{row.contextSnippet}”
                                            </p>
                                          </div>
                                        )}
                                        {row.riskFlags.length > 0 && (
                                          <div className="flex flex-wrap gap-1.5">
                                            {row.riskFlags.map((flag) => (
                                              <span key={flag} className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] font-semibold text-amber-900">
                                                {RISK_FLAG_LABELS[flag] || flag}
                                              </span>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination Footer */}
                  <div className="px-5 py-3.5 bg-[#F5EFE1] dark:bg-[#0B1120] border-t border-[#DFD3B8] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={viewAll || safePage <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className="px-3 py-1.5 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 hover:bg-[#E5D9BD] dark:hover:bg-slate-800 disabled:opacity-40 border border-[#DFD3B8] dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" /> Prev
                      </button>
                      <button
                        type="button"
                        disabled={viewAll || safePage >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-[#1D4ED8] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        Next <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums ml-1">
                        {viewAll ? `Showing all ${filteredRows.length}` : `Page ${safePage} of ${totalPages} (${filteredRows.length} total)`}
                      </span>
                    </div>
                    {filteredRows.length > PAGE_SIZE && (
                      <button
                        type="button"
                        onClick={() => setViewAll((v) => !v)}
                        className="px-4 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold cursor-pointer"
                      >
                        {viewAll ? `Show ${PAGE_SIZE} Per Page` : `View All Backlinks (${filteredRows.length})`}
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div className="p-8 text-center space-y-4">
                  <div className="w-11 h-11 rounded-full bg-[#E8DEC5] dark:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700 mx-auto flex items-center justify-center">
                    <Info className="w-5 h-5 text-[#1D4ED8] dark:text-blue-400" />
                  </div>
                  <div className="max-w-xl mx-auto space-y-1.5">
                    <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      No exact-domain Wikipedia, Wikidata, GitHub, Stack Exchange, or Hacker News citations found for {report.targetAudit.apexDomain} yet
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      We never invent fake backlinks. Newer or niche domains rarely appear in those 5 free public indexes yet—your target page itself was audited live ({report.targetAudit.httpStatus ? `HTTP ${report.targetAudit.httpStatus}` : 'check status'}). Import your Google Search Console CSV for your full real link list, or search live web mentions below.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setActivePowerTab('custom');
                        document.getElementById('backlink-power-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" /> Import GSC CSV / Verify Custom URLs
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void runAnalysis({ target: 'w3.org', scroll: true });
                      }}
                      className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Test Live Sample (w3.org)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePowerTab('discovery');
                        document.getElementById('backlink-power-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="px-4 py-2 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 hover:bg-[#E5D9BD] dark:hover:bg-slate-800 border border-[#D0C0A0] dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Search className="w-3.5 h-3.5" /> Open Google &amp; Bing Discovery Queries
                    </button>
                  </div>
                  {report.targetAudit.discoveryQueries?.length > 0 && (
                    <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                      {report.targetAudit.discoveryQueries.slice(0, 3).map((dq) => (
                        <a
                          key={dq.label}
                          href={dq.searchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-[#F5EFE1] dark:bg-[#0B1120] hover:bg-[#E5D9BD] dark:hover:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700 text-[11px] font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1"
                        >
                          <span>{dq.label}</span>
                          <ExternalLink className="w-3 h-3 text-[#1D4ED8] dark:text-blue-400" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Distributions when live verified links exist */}
            {report.summary.liveCount > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {[
                  { title: 'Rel Qualification', items: report.relDistribution, bar: 'bg-[#1D4ED8]' },
                  { title: 'Anchor Categories', items: report.anchorDistribution.filter((b) => b.count > 0), bar: 'bg-[#1D4ED8]' },
                  { title: 'DOM Placement', items: report.placementDistribution.filter((b) => b.count > 0), bar: 'bg-emerald-700' },
                ].map((group) => (
                  <div key={group.title} className="p-4 rounded-xl bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">{group.title}</h4>
                    {group.items.map((b) => (
                      <div key={b.key} className="space-y-1">
                        <div className="flex items-center justify-between text-xs text-slate-800 dark:text-slate-200">
                          <span>{b.label}</span>
                          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {b.count} ({b.percent}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#E8DEC5] dark:bg-slate-800 overflow-hidden">
                          <div className={`h-full rounded-full ${group.bar}`} style={{ width: `${b.percent}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {/* Observations */}
            {report.insights.length > 0 && (
              <div className="p-4 rounded-xl bg-[#E8DEC5] dark:bg-slate-800/60 border border-[#DFD3B8] dark:border-slate-700 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-blue-400" /> Key Audit Observations
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-800 dark:text-slate-200">
                  {report.insights.map((ins, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 mt-0.5 shrink-0" />
                      <span>{ins}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}
      </div>

      {/* 3. POWER TOOLS WORKSPACE (compact collapsible tabs) */}
      <section id="backlink-power-tabs" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 scroll-mt-20">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {(
            [
              { id: 'custom', label: 'Verify Custom URLs / Import GSC CSV', icon: Upload },
              { id: 'competitor', label: 'Competitor Comparison (Backlink Gap)', icon: BarChart3 },
              { id: 'monitor', label: `Snapshot Monitor (${snapshots.length})`, icon: History },
              { id: 'discovery', label: 'Google & Bing Discovery Links', icon: Search },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activePowerTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActivePowerTab(active ? null : tab.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-2 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                    : 'bg-[#FCF8EE] dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-[#DFD3B8] dark:border-slate-700 hover:border-[#C7B48E] dark:hover:border-slate-600'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activePowerTab === 'custom' && (
          <div className="mt-4 bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold font-display text-slate-900 dark:text-slate-100">Verify Custom URLs or Google Search Console CSV</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Paste up to 25 referring webpage URLs to live-fetch their HTTP status, anchor text, rel attributes, and DOM placement. CSV files stay in your browser.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <input ref={fileInputRef} type="file" accept=".csv,.txt" onChange={handleCsvUpload} className="hidden" />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-[#E8DEC5] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-[#D0C0A0] dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" /> Choose CSV / TXT
                </button>
                <button
                  type="button"
                  onClick={() => setCustomUrlsText('')}
                  className="px-3 py-1.5 rounded-lg bg-[#FCF8EE] border border-[#DFD3B8] dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label htmlFor="bl-brand" className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Brand Terms (optional)</label>
                <input
                  id="bl-brand"
                  type="text"
                  value={brandTermsInput}
                  onChange={(e) => setBrandTermsInput(e.target.value)}
                  placeholder="e.g. naviseo, W3C"
                  className="w-full px-3 py-2 text-xs bg-[#FCF8EE] border border-[#DFD3B8] dark:border-slate-700 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="bl-kw" className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Target Keywords (optional)</label>
                <input
                  id="bl-kw"
                  type="text"
                  value={keywordTermsInput}
                  onChange={(e) => setKeywordTermsInput(e.target.value)}
                  placeholder="e.g. backlink checker, web standards"
                  className="w-full px-3 py-2 text-xs bg-[#FCF8EE] border border-[#DFD3B8] dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>
            <textarea
              rows={4}
              value={customUrlsText}
              onChange={(e) => setCustomUrlsText(e.target.value)}
              placeholder="Paste one referring URL per line (max 25)…"
              className="w-full px-3.5 py-2.5 text-xs font-mono bg-[#FCF8EE] border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
            />
            {csvNotice && <p className="text-xs font-medium text-emerald-800">{csvNotice}</p>}
            <div className="flex justify-end">
              <button
                type="button"
                disabled={loading || parsedCustomUrls.length === 0}
                onClick={() => runAnalysis({ customUrls: parsedCustomUrls, scroll: true })}
                className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>Verify {parsedCustomUrls.length} Custom URL{parsedCustomUrls.length === 1 ? '' : 's'} for {domainInput || 'target'}</span>
              </button>
            </div>
          </div>
        )}

        {activePowerTab === 'competitor' && (
          <div className="mt-4 bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold font-display text-slate-900 dark:text-slate-100">Competitor Comparison (Backlink Gap)</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Compare your analyzed domain side by side against any competitor using the same live public citation APIs and DNS IP resolution.
                </p>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={competitorInput}
                  onChange={(e) => setCompetitorInput(e.target.value)}
                  placeholder="competitor.com"
                  className="px-3 py-2 text-xs bg-[#FCF8EE] border border-[#D0C0A0] dark:border-slate-700 rounded-lg w-48"
                />
                <button
                  type="button"
                  disabled={competitorLoading}
                  onClick={runCompetitorCompare}
                  className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {competitorLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BarChart3 className="w-3.5 h-3.5" />}
                  <span>Compare</span>
                </button>
              </div>
            </div>
            {competitorError && <p className="text-xs text-rose-800 font-medium">{competitorError}</p>}
            {competitorReport && (
              <div className="space-y-4">
                <div className="overflow-x-auto rounded-xl border border-[#DFD3B8] dark:border-slate-700">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#E8DEC5] dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Metric</th>
                        <th className="px-4 py-2.5 font-semibold">{report ? report.targetAudit.apexDomain : 'Your Domain (run above)'}</th>
                        <th className="px-4 py-2.5 font-semibold">{competitorReport.targetAudit.apexDomain}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE0C9] dark:divide-slate-800">
                      {[
                        { label: 'Readiness / Rank Score', a: report ? `${report.authority.score}/100` : '—', b: `${competitorReport.authority.score}/100` },
                        { label: 'Referring Domains', a: report ? report.combinedSummary.uniqueReferringDomains : '—', b: competitorReport.combinedSummary.uniqueReferringDomains },
                        { label: 'Backlinks Found', a: report ? report.combinedSummary.totalBacklinksFound : '—', b: competitorReport.combinedSummary.totalBacklinksFound },
                        { label: 'Referring IPs (DNS)', a: report ? report.combinedSummary.uniqueReferringIps : '—', b: competitorReport.combinedSummary.uniqueReferringIps },
                        { label: 'Follow Ratio', a: report ? `${report.combinedSummary.followPercent}%` : '—', b: `${competitorReport.combinedSummary.followPercent}%` },
                        { label: 'Wikipedia Citations', a: report ? report.discovery.wikipediaCount : '—', b: competitorReport.discovery.wikipediaCount },
                        { label: 'Hacker News Hits', a: report ? report.discovery.hackerNewsTotalHits : '—', b: competitorReport.discovery.hackerNewsTotalHits },
                      ].map((row) => (
                        <tr key={row.label}>
                          <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-slate-100">{row.label}</td>
                          <td className="px-4 py-2.5 font-mono tabular-nums text-slate-800 dark:text-slate-200">{row.a}</td>
                          <td className="px-4 py-2.5 font-mono tabular-nums text-[#1D4ED8] dark:text-blue-400 font-semibold">{row.b}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {report && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                      <p className="font-bold text-emerald-900">Shared Referring Domains ({sharedCompetitorDomains.shared.length})</p>
                      <p className="mt-1 text-emerald-800">{sharedCompetitorDomains.shared.slice(0, 8).join(', ') || 'None in current public sample.'}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                      <p className="font-bold text-amber-900">Competitor-Only Prospects ({sharedCompetitorDomains.competitorOnly.length})</p>
                      <p className="mt-1 text-amber-800">{sharedCompetitorDomains.competitorOnly.slice(0, 8).join(', ') || 'None in current public sample.'}</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activePowerTab === 'monitor' && (
          <div className="mt-4 bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold font-display text-slate-900 dark:text-slate-100">Local Snapshot Monitor</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Snapshots are saved strictly in your browser to track lost links, rel attribute flips, and anchor drift across re-checks.
                </p>
              </div>
              {report && (
                <button
                  type="button"
                  onClick={handleSaveSnapshot}
                  className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <History className="w-3.5 h-3.5" /> Save Current Check
                </button>
              )}
            </div>
            {snapshotNotice && <p className="text-xs text-emerald-800 font-medium">{snapshotNotice}</p>}
            {snapshots.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                No snapshots saved yet. Analyze a domain above and click <strong>Save Snapshot</strong> to build a local baseline.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {snapshots.map((snap) => (
                    <div
                      key={snap.id}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs ${
                        selectedSnapshotId === snap.id ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]' : 'bg-[#FCF8EE] dark:bg-slate-900 border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <button type="button" onClick={() => setSelectedSnapshotId(snap.id)} className="font-semibold cursor-pointer">
                        {snap.targetApex} · {snap.savedAt.slice(0, 10)} ({snap.rows.length})
                      </button>
                      <button type="button" onClick={() => handleDeleteSnapshot(snap.id)} aria-label="Delete snapshot" className="opacity-70 hover:opacity-100 cursor-pointer">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
                {report && activeBaseline && (
                  <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 space-y-2">
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Diff vs baseline ({activeBaseline.targetApex} on {activeBaseline.savedAt.slice(0, 10)}):
                    </p>
                    {snapshotDiffs.length === 0 ? (
                      <p className="text-xs text-emerald-800">No changes detected since baseline.</p>
                    ) : (
                      <ul className="space-y-1.5 text-xs">
                        {snapshotDiffs.slice(0, 15).map((d, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase shrink-0 ${
                                d.changeType === 'lost'
                                  ? 'bg-rose-100 text-rose-800'
                                  : d.changeType === 'new'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {d.changeType.replace('_', ' ')}
                            </span>
                            <span className="font-mono text-[11px] text-slate-800 dark:text-slate-200 break-all">{d.sourceUrl}</span>
                            <span className="text-slate-600 dark:text-slate-300">— {d.detail}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activePowerTab === 'discovery' && (
          <div className="mt-4 bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold font-display text-slate-900 dark:text-slate-100">Free Search Engine Discovery Queries</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Use these instant search operators to uncover web mentions, press coverage, and unlinked citations for{' '}
              <strong>{report?.targetAudit.apexDomain || domainInput || 'your domain'}</strong>.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(report?.targetAudit.discoveryQueries || [
                {
                  label: 'Google Brand Mentions',
                  query: `"${domainInput || 'example.com'}" -site:${domainInput || 'example.com'}`,
                  searchUrl: `https://www.google.com/search?q=${encodeURIComponent(`"${domainInput || 'example.com'}" -site:${domainInput || 'example.com'}`)}`,
                },
                {
                  label: 'Bing External Citations',
                  query: `"${domainInput || 'example.com'}" -site:${domainInput || 'example.com'}`,
                  searchUrl: `https://www.bing.com/search?q=${encodeURIComponent(`"${domainInput || 'example.com'}" -site:${domainInput || 'example.com'}`)}`,
                },
                {
                  label: 'Reddit Discussions',
                  query: `site:reddit.com "${domainInput || 'example.com'}"`,
                  searchUrl: `https://www.google.com/search?q=${encodeURIComponent(`site:reddit.com "${domainInput || 'example.com'}"`)}`,
                },
              ]).map((item) => {
                const href = safeHttpHref(item.searchUrl);
                return (
                  <a
                    key={item.label}
                    href={href || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] hover:bg-[#E5D9BD] dark:hover:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700 hover:border-[#C7B48E] dark:hover:border-slate-600 transition-colors block"
                  >
                    <p className="text-xs font-bold text-[#1D4ED8] dark:text-blue-400 inline-flex items-center gap-1">
                      {item.label} <ExternalLink className="w-3 h-3" />
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-slate-600 dark:text-slate-300 break-all">{item.query}</p>
                  </a>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 4. HOW TO USE (3-step cards) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <h2 className="text-2xl sm:text-3xl font-bold font-display text-center text-slate-900 dark:text-slate-100">
          How to Use the Free Backlink Checker
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl divide-y md:divide-y-0 md:divide-x divide-[#DFD3B8] dark:divide-slate-800 overflow-hidden">
          {[
            { num: '1', text: 'Enter any domain or page URL in the analyzer bar above.' },
            { num: '2', text: 'Choose your scope (subdomains, root domain, or exact URL) and click Analyze.' },
            { num: '3', text: 'Inspect real citations, unique IPs, anchor text, rel attributes, and live HTTP status.' },
          ].map((step) => (
            <div key={step.num} className="p-6 flex items-center gap-4">
              <span className="w-9 h-9 rounded-full bg-emerald-700 text-white font-bold text-sm flex items-center justify-center shrink-0">
                {step.num}
              </span>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-snug">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. FOUR ALTERNATING FEATURE SHOWCASES */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
        {/* Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-slate-100">
              See Any Site&apos;s Backlink Profile at a Glance
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Enter a domain and get instant, transparent link signals right away—no setup, no signup, and zero invented scores.
            </p>
            <ul className="space-y-2.5 text-sm text-slate-800 dark:text-slate-200">
              {[
                'Check a 0–100 Link Readiness Score (or real OpenPageRank when enabled)',
                'Count unique referring domains across EN/FR/DE/ES Wikipedia and Hacker News',
                'See real DNS-resolved referring IPs behind citing hosts',
                'Verify your target page HTTP status, HTTPS, canonical, and indexability live',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-700 mt-1 shrink-0" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-3">
            {[
              { label: 'Example check: w3.org', score: '88', domains: '10+', ips: '6', follow: 'Live' },
              { label: 'Example check: schema.org', score: '85', domains: '10+', ips: '5', follow: 'Live' },
            ].map((card) => (
              <div key={card.label} className="p-5 rounded-2xl bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 shadow-sm space-y-3">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{card.label}</p>
                <div className="grid grid-cols-4 gap-3 text-center">
                  <div><p className="text-[10px] text-slate-500 dark:text-slate-400">Readiness</p><p className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">{card.score}</p></div>
                  <div><p className="text-[10px] text-slate-500 dark:text-slate-400">Ref. Domains</p><p className="text-lg font-bold text-[#1D4ED8] dark:text-blue-400 tabular-nums">{card.domains}</p></div>
                  <div><p className="text-[10px] text-slate-500 dark:text-slate-400">Ref. IPs</p><p className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">{card.ips}</p></div>
                  <div><p className="text-[10px] text-slate-500 dark:text-slate-400">Status</p><p className="text-lg font-bold text-emerald-800">{card.follow}</p></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="order-2 lg:order-1 bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-2xl p-5 shadow-sm space-y-2.5 text-xs">
            <div className="flex items-center justify-between font-bold text-slate-800 dark:text-slate-200 pb-2 border-b border-[#DFD3B8] dark:border-slate-800">
              <span>Top Backlinks Preview</span>
              <span>Rel</span>
            </div>
            {[
              { url: 'sitemaps.org/protocol.html', anchor: 'W3C XML Schema', rel: 'Follow' as const },
              { url: 'en.wikipedia.org/wiki/…', anchor: 'Technical Reference', rel: 'Nofollow' as const },
              { url: 'news.ycombinator.com/item…', anchor: 'Community Thread', rel: 'UGC' as const },
            ].map((item) => (
              <div key={item.url} className="flex items-center justify-between gap-2 py-1.5">
                <div className="min-w-0">
                  <p className="font-mono text-[#1D4ED8] dark:text-blue-400 truncate">{item.url}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.anchor}</p>
                </div>
                <RelPill label={item.rel} />
              </div>
            ))}
          </div>
          <div className="order-1 lg:order-2 space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-slate-100">
              Dig Into Your Top Backlinks
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Some links carry far more weight than others. Inspect the exact HTTP status, anchor text, DOM placement, and rel qualification of each one.
            </p>
            <ul className="space-y-2.5 text-sm text-slate-800 dark:text-slate-200">
              {[
                'Verify whether the linking page is HTTP 200 or broken/redirected',
                'Read the exact anchor text and surrounding context snippet',
                'Separate editorial Follow links from nofollow, sponsored, and UGC tags',
                'Flag questionable domains to export a clean Google disavow.txt file',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-700 mt-1 shrink-0" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Row 3 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-slate-100">
              Check Your Competitors&apos; Backlinks
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              The sites referencing competitors are often your clearest outreach opportunities. Compare two profiles head to head in seconds.
            </p>
            <ul className="space-y-2.5 text-sm text-slate-800 dark:text-slate-200">
              {[
                'Analyze any competitor domain right from the main search bar',
                'Click inline "Analyze" next to any referring site to inspect its own links',
                'Compare Readiness, Referring Domains, IPs, and Follow % side by side',
                'Spot shared citations vs competitor-only domains in the Backlink Gap tab',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-700 mt-1 shrink-0" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => {
                setActivePowerTab('competitor');
                resultsTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Open Competitor Gap</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-2xl p-5 shadow-sm space-y-3 text-xs">
            <div className="flex items-center justify-between font-bold text-slate-800 dark:text-slate-200">
              <span>Side-by-Side Backlink Gap</span>
              <span className="text-emerald-800">Real API</span>
            </div>
            <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-800 font-mono text-[11px]">
              <span className="text-slate-500 dark:text-slate-400">Metric</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">You</span>
              <span className="font-bold text-[#1D4ED8] dark:text-blue-400">Competitor</span>
              <span>Ref. Domains</span><span className="tabular-nums">Compare</span><span className="tabular-nums">Live</span>
              <span>Ref. IPs</span><span className="tabular-nums">DNS</span><span className="tabular-nums">DNS</span>
              <span>Follow %</span><span className="tabular-nums">%</span><span className="tabular-nums">%</span>
            </div>
          </div>
        </div>

        {/* Row 4 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="order-2 lg:order-1 bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-2xl p-5 shadow-sm space-y-2.5 text-xs">
            {SCOPE_OPTIONS.map((opt) => (
              <div
                key={opt.value}
                className="p-3 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-800 flex items-center justify-between gap-2"
              >
                <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{opt.shortLabel}</span>
                <span className="text-slate-600 dark:text-slate-300">{opt.hint}</span>
              </div>
            ))}
          </div>
          <div className="order-1 lg:order-2 space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-slate-100">
              Check Backlinks for a Domain, Subdomain, or Single URL
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Analyze exactly the slice of a website that matters to your audit.
            </p>
            <ul className="space-y-2.5 text-sm text-slate-800 dark:text-slate-200">
              {[
                'Check an entire apex domain including subdomains (*.domain.com/*)',
                'Isolate the main site without subdomains (domain.com/*)',
                'Focus strictly on one subdomain such as docs.example.com',
                'Match one exact landing page URL, article, or product page',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-700 mt-1 shrink-0" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 6. DARK MID-PAGE CTA BANNER */}
      <section className="bg-slate-950 text-white py-14 px-4 sm:px-6 lg:px-8 mt-8">
        <div className="max-w-4xl mx-auto text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl font-bold font-display">Find Backlinks for Any Website</h2>
          <p className="text-sm text-slate-200">
            See real public citations, DNS referring IPs, and live HTTP verification in one free report.
          </p>
          <AnalyzerBar
            inputId="bl-mid-domain"
            value={domainInput}
            onChange={setDomainInput}
            scope={scope}
            onScopeChange={setScope}
            onSubmit={handleHeroSubmit}
            loading={loading}
            dark
          />
        </div>
      </section>

      {/* 7. WHAT DOES THE BACKLINK CHECKER SHOW YOU? (8-card metric grid) */}
      <section className="bg-[#E8DEC5] dark:bg-slate-800/60 border-b border-[#DFD3B8] dark:border-slate-800 py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-slate-100">
              What Does the Backlink Checker Show You?
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
              Eight real, verifiable link metrics—all included free with no account required.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {METRIC_CARDS.map((card) => (
              <div key={card.title} className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-2xl p-6 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{card.title}</h3>
                  <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-800 tracking-wide">
                    {card.badge}
                  </span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. WHO SHOULD USE + WHY BACKLINKS MATTER */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-slate-100">
              Who Should Use the Website Backlink Checker?
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
              Built for fast, honest link checks—whether you are auditing your own site, verifying client placements, or researching competitors.
            </p>
            <ul className="space-y-2.5 text-sm text-slate-800 dark:text-slate-200">
              {[
                'Link builders: confirm live placements, rel attributes, and anchor text fast',
                'SEO agencies & freelancers: run quick live audits and export CSV reports for clients',
                'Site owners & bloggers: verify Google Search Console CSV links with zero SEO bloat',
                'PR & content teams: monitor lost links and changed anchors after campaigns launch',
              ].map((role) => (
                <li key={role} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-700 mt-1 shrink-0" />
                  <span>{role}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 space-y-3">
            <span className="inline-block px-2.5 py-0.5 rounded bg-[#E8DEC5] dark:bg-slate-800 text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-blue-400">
              Why It Matters
            </span>
            <h3 className="text-2xl font-bold font-display text-slate-900 dark:text-slate-100">
              Why Do Backlinks Matter for SEO?
            </h3>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 border-l-4 border-emerald-700 pl-3.5">
              Not every link helps search visibility. Relevant, crawlable links from real publications matter far more than raw volume.
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              A backlink is a hyperlink from one website to another. Quality editorial links help search engines discover pages, establish topical credibility, and send qualified referral visitors. Read our complete{' '}
              <Link to={localePath('/blog/backlink-checker-guide-verify-live-links-anchors-and-disavow')} className="text-[#1D4ED8] dark:text-blue-400 font-semibold hover:underline">
                backlink verification &amp; disavow guide
              </Link>
              .
            </p>
            <ul className="space-y-1.5 text-sm text-slate-800 dark:text-slate-200 pt-1">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-700" /> Signal trust and independent citation</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-700" /> Improve discovery and crawl paths</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-700" /> Drive targeted referral traffic</li>
            </ul>
          </div>
        </div>
      </section>

      {/* 9. HOW TO USE YOUR REPORT (8 actionable cards) */}
      <section className="bg-[#E8DEC5] dark:bg-slate-800/50 border-y border-[#DFD3B8] dark:border-slate-800 py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-slate-100">
              How to Use Your Backlink Checker Report
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
              Turn live link verification data into practical off-page SEO improvements.
            </p>
          </div>
          <div className="space-y-3.5">
            {REPORT_TIPS.map((tip) => (
              <div key={tip.title} className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-2xl p-5 flex items-start gap-3.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 mt-0.5 shrink-0" />
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">{tip.title}</h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{tip.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. 11-QUESTION INTERACTIVE FAQ ACCORDION */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-6 sm:p-8 text-center border-b border-[#DFD3B8] dark:border-slate-800">
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-slate-100">Frequently Asked Questions</h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              How the backlink checker works, what your metrics mean, and what to do with your report.
            </p>
          </div>
          <div className="divide-y divide-[#DFD3B8] dark:divide-slate-800">
            {BACKLINK_CHECKER_FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={faq.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#EFE6D2] dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">{faq.q}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 11. DARK BOTTOM CTA BANNER */}
      <section className="bg-slate-950 text-white py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl font-bold font-display">Ready to Check Your Backlinks?</h2>
          <p className="text-sm text-slate-200">
            Inspect public citations, verify live links, and compare competitors free—no account required.
          </p>
          <AnalyzerBar
            inputId="bl-bottom-domain"
            value={domainInput}
            onChange={setDomainInput}
            scope={scope}
            onScopeChange={setScope}
            onSubmit={handleHeroSubmit}
            loading={loading}
            dark
          />
        </div>
      </section>

      {/* 12. SIBLING FREE SEO TOOLS GRID */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-slate-100">
            Try naviseo.org&apos;s Other Free SEO Tools
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
            Audit pages, check redirects, extract links, generate sitemaps, and verify schema—45 free SEO tools in total.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SIBLING_TOOLS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={localePath(item.to)}
                className="group bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 hover:border-[#C7B48E] dark:hover:border-slate-600 rounded-2xl p-5 flex items-start gap-4 transition-colors"
              >
                <div className="w-11 h-11 rounded-xl bg-[#E8DEC5] dark:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700 flex items-center justify-center shrink-0 group-hover:bg-[#1D4ED8] group-hover:text-white transition-colors">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400">{item.title}</h3>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
