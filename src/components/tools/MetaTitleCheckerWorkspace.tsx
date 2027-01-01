import { useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Link2,
  Loader2,
  Monitor,
  Smartphone,
} from 'lucide-react';
import {
  MAX_BULK_META_ROWS,
  analyzeBulkMetaRows,
  analyzeKeywordVisibility,
  analyzeMetaDescription,
  analyzeMetaTitle,
  bulkMetaResultsToCsv,
  parseBulkMetaRows,
  type MetaFieldAnalysis,
} from '../../lib/seo/metaTitleChecker.ts';

interface LiveFetchResult {
  finalUrl?: string;
  status?: number;
  botBlocked?: boolean;
  title?: string;
  description?: string;
}

const EXAMPLES = [
  {
    label: 'Good title',
    url: 'https://naviseo.org/en/tools/meta-title-checker',
    title: 'Meta Title Checker – Pixel Width & SERP Preview | Naviseo',
    description:
      'Check your meta title length in pixels and characters, fetch any live page title, and preview desktop and mobile Google truncation. Free, no sign-up.',
    keyword: 'meta title checker',
  },
  {
    label: 'Wide letters',
    url: 'https://example.com/winter-wedding',
    title: 'WWWW Winter Wedding Wonders, Warm Venues & Welcome Ideas',
    description:
      'Plan a warm winter wedding with venue ideas, guest comfort tips, photo timing, and a practical checklist for couples and planners.',
    keyword: 'winter wedding',
  },
  {
    label: 'Too long',
    url: 'https://example.com/complete-guide',
    title: 'Complete Technical SEO Audit Guide and Checklist for Small Business Websites in 2026',
    description:
      'Learn how to audit titles, descriptions, headings, canonicals, internal links, structured data, and crawl access with a practical step-by-step technical SEO checklist.',
    keyword: 'technical seo audit',
  },
  {
    label: 'Too short',
    url: 'https://example.com/services',
    title: 'Services',
    description: 'Our services.',
    keyword: 'services',
  },
];

const BULK_SAMPLE = [
  'https://example.com/ | Example Home Page Title for Search Results | A clear homepage description that explains the offer, audience, and next step for visitors.',
  'https://example.com/about | Example Home Page Title for Search Results | Meet the team, story, values, and experience behind the company and its customer work.',
  'https://example.com/pricing | Pricing Plans and Packages | Compare simple monthly plans, included features, support options, and setup details before you choose.',
  'https://example.com/blog/long-title | Complete Technical SEO Audit Guide and Checklist for Small Business Websites in 2026 |',
  'https://example.com/contact | Contact |',
  'https://example.com/services | Services for Growing Local Businesses | Practical services for local businesses that want clearer pages, stronger trust, and more enquiries.',
].join('\n');

function initialParam(name: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  return new URLSearchParams(window.location.search).get(name) || fallback;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlightKeyword(text: string, keyword: string): ReactNode {
  const cleanKeyword = keyword.trim();
  if (!cleanKeyword) return text;
  const parts = text.split(new RegExp(`(${escapeRegExp(cleanKeyword)})`, 'ig'));
  if (parts.length === 1) return text;
  return parts.map((part, index) =>
    part.toLocaleLowerCase() === cleanKeyword.toLocaleLowerCase() ? (
      <strong key={`${part}-${index}`} className="font-bold">
        {part}
      </strong>
    ) : (
      <span key={`${part}-${index}`}>{part}</span>
    )
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function verdictClasses(analysis: MetaFieldAnalysis): string {
  if (analysis.tone === 'good') return 'bg-emerald-50 border-emerald-300 text-emerald-800';
  if (analysis.tone === 'missing') return 'bg-red-50 border-red-300 text-red-800';
  return 'bg-amber-50 border-amber-300 text-amber-900';
}

function barClasses(analysis: MetaFieldAnalysis): string {
  if (analysis.tone === 'good') return 'bg-emerald-600';
  if (analysis.tone === 'missing') return 'bg-red-500';
  return 'bg-amber-500';
}

function FieldMeter({
  label,
  analysis,
  device,
}: {
  label: string;
  analysis: MetaFieldAnalysis;
  device: 'desktop' | 'mobile';
}) {
  const px = device === 'desktop' ? analysis.desktopPx : analysis.mobilePx;
  const limit = device === 'desktop' ? analysis.desktopLimitPx : analysis.mobileLimitPx;
  const cutText = device === 'desktop' ? analysis.desktopCutText : analysis.mobileCutText;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
        <span className="font-semibold text-slate-700 dark:text-slate-300">{label}</span>
        <span className="text-slate-600 dark:text-slate-400">
          {analysis.chars} chars · {px} / {limit}px
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[#E8DEC5] dark:bg-slate-800" aria-hidden="true">
        <div
          className={`h-full rounded-full transition-all ${barClasses(analysis)}`}
          style={{ width: `${Math.min(100, limit ? (px / limit) * 100 : 0)}%` }}
        />
      </div>
      {cutText && (
        <p className="text-xs text-amber-800 dark:text-amber-300">
          Likely cut on {device}: <span className="font-semibold">“{cutText}”</span>
        </p>
      )}
    </div>
  );
}

export function MetaTitleCheckerWorkspace() {
  const [url, setUrl] = useState(() => initialParam('u', EXAMPLES[0].url));
  const [title, setTitle] = useState(() => initialParam('t', EXAMPLES[0].title));
  const [description, setDescription] = useState(() => initialParam('d', EXAMPLES[0].description));
  const [keyword, setKeyword] = useState(() => initialParam('k', EXAMPLES[0].keyword));
  const [bulkText, setBulkText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveResult, setLiveResult] = useState<LiveFetchResult | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const requestSeqRef = useRef(0);

  const titleAnalysis = useMemo(() => analyzeMetaTitle(title), [title]);
  const descriptionAnalysis = useMemo(() => analyzeMetaDescription(description), [description]);
  const keywordVisibility = useMemo(
    () => analyzeKeywordVisibility(keyword, titleAnalysis, descriptionAnalysis),
    [keyword, titleAnalysis, descriptionAnalysis]
  );
  const bulkRows = useMemo(() => parseBulkMetaRows(bulkText), [bulkText]);
  const bulkResults = useMemo(() => analyzeBulkMetaRows(bulkRows), [bulkRows]);
  const bulkSummary = useMemo(
    () => ({
      pages: bulkResults.length,
      duplicateTitles: bulkResults.filter((row) => row.issues.includes('Duplicate title')).length,
      tooLong: bulkResults.filter((row) => row.issues.some((issue) => issue.includes('too long'))).length,
      missing: bulkResults.filter((row) => row.issues.some((issue) => issue.startsWith('Missing'))).length,
    }),
    [bulkResults]
  );

  let displayHost = 'example.com';
  let displayBreadcrumb = 'example.com';
  try {
    const parsed = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    displayHost = parsed.hostname.replace(/^www\./, '');
    const parts = parsed.pathname.split('/').filter(Boolean);
    displayBreadcrumb = parts.length ? `${displayHost} › ${parts.slice(0, 3).join(' › ')}` : displayHost;
  } catch {
    // Keep the neutral preview host while the user is typing.
  }

  const copyText = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      setError('Copy was blocked by the browser. Select the text and copy it manually.');
    }
  };

  const titleTag = `<title>${escapeHtml(title.trim() || 'Your Page Title')}</title>`;
  const descriptionTag = `<meta name="description" content="${escapeHtml(description.trim() || 'Your meta description')}" />`;

  const copyShareLink = async () => {
    const shareUrl = new URL(window.location.href);
    shareUrl.search = '';
    if (title.trim()) shareUrl.searchParams.set('t', title.trim());
    if (description.trim()) shareUrl.searchParams.set('d', description.trim());
    if (url.trim()) shareUrl.searchParams.set('u', url.trim());
    if (keyword.trim()) shareUrl.searchParams.set('k', keyword.trim());
    await copyText('share', shareUrl.toString());
  };

  const fetchLivePage = async () => {
    const rawTarget = url.trim();
    if (!rawTarget) {
      setError('Enter a public page URL first.');
      return;
    }
    const target = /^https?:\/\//i.test(rawTarget) ? rawTarget : `https://${rawTarget}`;
    const seq = ++requestSeqRef.current;
    setUrl(target);
    setLoading(true);
    setError(null);
    setLiveResult(null);

    try {
      const response = await fetch('/api/tools/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'page_tags', url: target }),
      });
      const rawBody = await response.text();
      let data: LiveFetchResult & { error?: string } = {};
      try {
        data = JSON.parse(rawBody) as LiveFetchResult & { error?: string };
      } catch {
        throw new Error(
          response.status === 404 || response.status === 405
            ? 'Live fetch is not active on this host. Draft checking still works in your browser.'
            : `Live fetch returned an unexpected response (HTTP ${response.status}).`
        );
      }
      if (!response.ok) throw new Error(data.error || 'Failed to fetch the live page.');
      if (seq !== requestSeqRef.current) return;

      setLiveResult(data);
      if (data.finalUrl) setUrl(data.finalUrl);
      if (typeof data.title === 'string') setTitle(data.title);
      if (typeof data.description === 'string') setDescription(data.description);
    } catch (err) {
      if (seq === requestSeqRef.current) {
        setError(err instanceof Error ? err.message : 'Live fetch failed.');
      }
    } finally {
      if (seq === requestSeqRef.current) setLoading(false);
    }
  };

  const loadExample = (example: (typeof EXAMPLES)[number]) => {
    requestSeqRef.current += 1;
    setLoading(false);
    setError(null);
    setLiveResult(null);
    setUrl(example.url);
    setTitle(example.title);
    setDescription(example.description);
    setKeyword(example.keyword);
  };

  const downloadBulkCsv = () => {
    const blob = new Blob([bulkMetaResultsToCsv(bulkResults)], { type: 'text/csv;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = 'naviseo-meta-title-bulk-check.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#DFD3B8] bg-[#F5EFE1] p-4 dark:border-slate-700 dark:bg-[#0B1120] sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Check a live page or draft your snippet
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Pixel width is measured with real Arial glyphs
              {titleAnalysis.method === 'canvas' ? ' in your browser canvas' : ' using Arial width ratios'}.
              Google has no fixed character limit; these budgets show likely truncation.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example.label}
                type="button"
                onClick={() => loadExample(example)}
                className="rounded-md border border-[#DFD3B8] bg-[#FCF8EE] px-2.5 py-1 text-xs font-semibold text-slate-800 transition-colors hover:bg-[#E8DEC5] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {example.label}
              </button>
            ))}
          </div>
        </div>

        <form
          className="mt-4 flex flex-col gap-3 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            void fetchLivePage();
          }}
        >
          <label className="sr-only" htmlFor="meta-title-live-url">
            Live page URL
          </label>
          <input
            id="meta-title-live-url"
            type="text"
            inputMode="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://example.com/page"
            className="min-w-0 flex-1 rounded-lg border border-[#D0C0A0] bg-[#FCF8EE] px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {loading ? 'Fetching…' : 'Fetch live title'}
          </button>
        </form>

        {liveResult && (
          <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">
            Fetched {liveResult.finalUrl || url}
            {liveResult.status ? ` · HTTP ${liveResult.status}` : ''}
            {liveResult.botBlocked ? ' · The site showed a bot challenge, so tags may be incomplete.' : ''}
          </p>
        )}
        {error && (
          <div className="mt-3 flex gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-900" role="alert">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-5">
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="meta-title-input" className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Title tag
              </label>
              <span className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${verdictClasses(titleAnalysis)}`}>
                {titleAnalysis.verdict}
              </span>
            </div>
            <input
              id="meta-title-input"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                  void copyText('both', `${titleTag}\n${descriptionTag}`);
                }
              }}
              placeholder="Write a clear, descriptive page title…"
              className="w-full rounded-lg border border-[#D0C0A0] bg-[#FCF8EE] px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <FieldMeter label="Desktop title" analysis={titleAnalysis} device="desktop" />
              <FieldMeter label="Mobile title" analysis={titleAnalysis} device="mobile" />
            </div>
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="meta-description-input" className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Meta description
              </label>
              <span className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${verdictClasses(descriptionAnalysis)}`}>
                {descriptionAnalysis.verdict}
              </span>
            </div>
            <textarea
              id="meta-description-input"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                  void copyText('both', `${titleTag}\n${descriptionTag}`);
                }
              }}
              placeholder="Summarize the page benefit in one clear search snippet…"
              className="w-full rounded-lg border border-[#D0C0A0] bg-[#FCF8EE] px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <FieldMeter label="Desktop description" analysis={descriptionAnalysis} device="desktop" />
              <FieldMeter label="Mobile description" analysis={descriptionAnalysis} device="mobile" />
            </div>
          </div>

          <div>
            <label htmlFor="meta-title-keyword" className="mb-2 block text-sm font-semibold text-slate-900 dark:text-slate-100">
              Main keyword <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <input
              id="meta-title-keyword"
              type="text"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="meta title checker"
              className="w-full rounded-lg border border-[#D0C0A0] bg-[#FCF8EE] px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            {keywordVisibility && (
              <p className="mt-2 flex gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {keywordVisibility.visibleOnDesktopTitle && keywordVisibility.visibleOnMobileTitle ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                )}
                <span>{keywordVisibility.message}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void copyText('title', titleTag)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFD3B8] bg-[#E8DEC5] px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {copied === 'title' ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
              {copied === 'title' ? 'Copied' : 'Copy title tag'}
            </button>
            <button
              type="button"
              onClick={() => void copyText('description', descriptionTag)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFD3B8] bg-[#E8DEC5] px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {copied === 'description' ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
              {copied === 'description' ? 'Copied' : 'Copy description tag'}
            </button>
            <button
              type="button"
              onClick={() => void copyText('both', `${titleTag}\n${descriptionTag}`)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFD3B8] bg-[#E8DEC5] px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {copied === 'both' ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
              {copied === 'both' ? 'Copied' : 'Copy both'}
            </button>
            <button
              type="button"
              onClick={() => void copyShareLink()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFD3B8] bg-[#FCF8EE] px-3 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-[#E8DEC5] dark:border-slate-700 dark:bg-slate-900 dark:text-blue-400 dark:hover:bg-slate-800"
            >
              {copied === 'share' ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Link2 className="h-3.5 w-3.5" />}
              {copied === 'share' ? 'Share link copied' : 'Copy share link'}
            </button>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Tip: press Ctrl/⌘ + Enter in the title or description to copy both tags.</p>
        </div>

        <div className="space-y-4" aria-label="Google search result previews">
          <div className="overflow-hidden rounded-xl border border-[#DFD3B8] bg-white p-5 text-slate-900 shadow-sm">
            <div className="mb-3 flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Monitor className="h-3.5 w-3.5" aria-hidden="true" /> Desktop preview
              </span>
              <span className="font-mono tabular-nums">title max {titleAnalysis.desktopLimitPx}px</span>
            </div>
            <div className="truncate text-xs text-slate-600">{displayBreadcrumb}</div>
            <div className="break-words text-[20px] leading-snug text-[#1a0dab]" style={{ fontFamily: 'Arial, sans-serif' }}>
              {highlightKeyword(titleAnalysis.desktopDisplayText || 'Your page title preview appears here', keyword)}
            </div>
            <div className="break-words text-[14px] leading-relaxed text-[#4d5156]" style={{ fontFamily: 'Arial, sans-serif' }}>
              {highlightKeyword(
                descriptionAnalysis.desktopDisplayText ||
                  'Write a helpful meta description so visitors understand what they will find before clicking.',
                keyword
              )}
            </div>
          </div>

          <div className="max-w-[400px] overflow-hidden rounded-xl border border-[#DFD3B8] bg-white p-4 text-slate-900 shadow-sm">
            <div className="mb-3 flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" /> Mobile preview
              </span>
              <span className="font-mono tabular-nums">title max {titleAnalysis.mobileLimitPx}px</span>
            </div>
            <div className="truncate text-xs text-slate-600">{displayBreadcrumb}</div>
            <div className="break-words text-[18px] leading-snug text-[#1a0dab]" style={{ fontFamily: 'Arial, sans-serif' }}>
              {highlightKeyword(titleAnalysis.mobileDisplayText || 'Your mobile title preview appears here', keyword)}
            </div>
            <div className="break-words text-[13px] leading-relaxed text-[#4d5156]" style={{ fontFamily: 'Arial, sans-serif' }}>
              {highlightKeyword(
                descriptionAnalysis.mobileDisplayText || 'Keep key phrases early for smaller mobile search snippets.',
                keyword
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[#DFD3B8] bg-[#F5EFE1] p-4 text-xs leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-300">
            <p className="font-bold text-slate-900 dark:text-slate-100">How to read this</p>
            <p className="mt-1">
              Characters alone mislead: wide letters such as W and M use much more space than i or l. Put the main topic early,
              keep each title unique, and treat the pixel budgets as truncation guidance—not a Google ranking rule.
            </p>
            <p className="mt-2 text-slate-500 dark:text-slate-400">Preview host: {displayHost}</p>
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-[#DFD3B8] bg-[#F5EFE1] p-4 dark:border-slate-700 dark:bg-[#0B1120] sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">Bulk title & description check</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Paste up to {MAX_BULK_META_ROWS} rows as <span className="font-mono">URL | Title | Description</span>.
              This checks the pasted text in your browser; it does not fetch those URLs.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setBulkText(BULK_SAMPLE)}
              className="rounded-md border border-[#DFD3B8] bg-[#FCF8EE] px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-[#E8DEC5] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Load sample
            </button>
            <button
              type="button"
              onClick={() => setBulkText('')}
              className="rounded-md border border-[#DFD3B8] bg-[#FCF8EE] px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-[#E8DEC5] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={!bulkResults.length}
              onClick={downloadBulkCsv}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" /> Download CSV
            </button>
          </div>
        </div>

        <label className="sr-only" htmlFor="meta-title-bulk-input">
          Bulk rows: URL, title, description
        </label>
        <textarea
          id="meta-title-bulk-input"
          rows={6}
          value={bulkText}
          onChange={(event) => setBulkText(event.target.value)}
          placeholder={'https://example.com/ | Page Title | Page description...\nhttps://example.com/about | About Page Title | About page description...'}
          className="mt-4 w-full rounded-lg border border-[#D0C0A0] bg-[#FCF8EE] px-4 py-3 font-mono text-xs leading-relaxed text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />

        {bulkResults.length > 0 && (
          <>
            <div className="mt-4 grid grid-cols-2 gap-3 text-center tabular-nums sm:grid-cols-4">
              {[
                ['Pages', bulkSummary.pages],
                ['Duplicate titles', bulkSummary.duplicateTitles],
                ['Too long', bulkSummary.tooLong],
                ['Missing fields', bulkSummary.missing],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-[#DFD3B8] bg-[#FCF8EE] p-3 dark:border-slate-700 dark:bg-slate-900">
                  <p className="text-lg font-bold text-slate-900 dark:text-white">{value}</p>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 max-h-80 overflow-auto rounded-xl border border-[#DFD3B8] bg-[#FCF8EE] dark:border-slate-700 dark:bg-slate-900">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="sticky top-0 bg-[#E8DEC5] text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                  <tr>
                    <th className="px-3 py-2 font-semibold">URL</th>
                    <th className="px-3 py-2 font-semibold">Title</th>
                    <th className="px-3 py-2 font-semibold">Title px</th>
                    <th className="px-3 py-2 font-semibold">Description</th>
                    <th className="px-3 py-2 font-semibold">Issues</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE0C9] dark:divide-slate-800">
                  {bulkResults.map((row, index) => (
                    <tr key={`${row.url}-${index}`} className="align-top">
                      <td className="max-w-[180px] break-all px-3 py-2 font-mono text-[11px] text-[#1D4ED8] dark:text-blue-400">
                        {row.url || '—'}
                      </td>
                      <td className="max-w-[240px] px-3 py-2 text-slate-800 dark:text-slate-200">{row.title || '—'}</td>
                      <td className="px-3 py-2 tabular-nums text-slate-700 dark:text-slate-300">{row.titleDesktopPx}</td>
                      <td className="max-w-[260px] px-3 py-2 text-slate-700 dark:text-slate-300">{row.description || '—'}</td>
                      <td className="px-3 py-2">
                        {row.issues.length ? (
                          <span className="font-semibold text-amber-800 dark:text-amber-300">{row.issues.join(', ')}</span>
                        ) : (
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">OK</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
