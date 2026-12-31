import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, CheckCircle2, Copy, Download, ExternalLink, HelpCircle, Info, Loader2, Search, Wrench, X } from 'lucide-react';
import { getToolById, SEO_TOOLS_CATALOG, type SeoToolDef } from '../content/toolsCatalog.ts';
import { getToolGuideDetails } from '../content/toolDetailsGuide.ts';
import { getArticleBySlug } from '../content/blogData.ts';
import { useI18n, usePageSeoMeta } from '../i18n/I18nContext.tsx';
import { TOOL_CATEGORY_ORDER, translateToolCategory, type ToolCategory } from '../i18n/locales.ts';
import { Breadcrumbs, buildBreadcrumbJsonLd } from '../components/layout/Breadcrumbs.tsx';
import { PageCheckerEditor } from '../components/audit/PageCheckerEditor.tsx';
import { KeywordDensityWorkspace } from '../components/tools/KeywordDensityWorkspace.tsx';
import { ExtendedSeoToolsWorkspace, type ToolInspectMode } from '../components/tools/ExtendedSeoToolsWorkspace.tsx';
import { BACKLINK_CHECKER_FAQS, BacklinkCheckerWorkspace } from '../components/tools/BacklinkCheckerWorkspace.tsx';
import { ADVANCED_TOOL_IDS, AdvancedSeoToolsWorkspace } from '../components/tools/AdvancedSeoToolsWorkspace.tsx';

const OVERLAP_ADVANCED_LINK: Record<string, { targetId: string; label: string }> = {
  'keyword-density': { targetId: 'keyword-density-checker', label: 'Advanced version' },
  'page-speed-checker': { targetId: 'core-web-vitals-checker', label: 'Core Web Vitals view' },
};

const HONEST_TOOL_SUBTITLES: Record<string, string> = {
  'keyword-search-volume-checker': 'Real demand signals — no invented search volumes.',
  'ai-meta-title-generator': 'Template-based meta title ideas — instant & free.',
  'ai-meta-description-generator': 'Template-based meta description ideas — instant & free.',
};

function shortBenefitLine(summary: string): string {
  const clean = summary.trim();
  if (clean.length <= 90) return clean;
  return `${clean.slice(0, 87).replace(/\s+\S*$/, '')}…`;
}

function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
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
      className="px-3 py-1.5 rounded-lg bg-[#E8DEC5] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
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

function getDefaultToolUrl(toolId: string): string {
  switch (toolId) {
    case 'redirect-checker':
      return 'http://wikipedia.org';
    case 'xml-sitemap-viewer':
      return 'https://2qrcode.com/sitemap.xml';
    case 'schema-validator':
      return 'https://schema.org';
    case 'broken-link-checker':
    case 'internal-external-link-extractor':
      return 'https://www.w3.org';
    case 'robots-txt-viewer':
    case 'hreflang-checker':
    default:
      return 'https://www.wikipedia.org';
  }
}

function getToolQuickSamples(mode: ToolInspectMode, toolId: string): string[] {
  if (mode === 'redirects') {
    return ['http://wikipedia.org', 'http://example.com', 'https://wikipedia.org'];
  }
  if (mode === 'sitemap') {
    return ['https://2qrcode.com/sitemap.xml', 'https://schema.org/sitemap.xml', 'https://www.sitemaps.org/sitemap.xml'];
  }
  if (mode === 'links' || mode === 'broken_links') {
    return ['https://www.w3.org', 'https://schema.org', 'https://www.wikipedia.org'];
  }
  if (toolId === 'schema-validator') {
    return ['https://schema.org', 'https://www.wikipedia.org', 'https://www.w3.org'];
  }
  return ['https://www.wikipedia.org', 'https://www.w3.org', 'https://schema.org'];
}

const SAMPLE_WORD_COUNTER_TEXT = `Technical SEO audits inspect how search crawlers access, render, and index every public URL on your website. Start with clean HTTP 200 status codes, verified canonical tags, and an accurate XML sitemap.

When writing articles and product pages, structure headings sequentially from one clear H1 down to H2 and H3 subtopics. Keep meta descriptions concise so search snippets stay readable on both desktop and mobile screens.`;

function ToolInteractiveWorkspace({ activeTool }: { activeTool: SeoToolDef }) {
  const { t } = useI18n();
  const [inspectUrl, setInspectUrl] = useState(() => getDefaultToolUrl(activeTool.id));
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [inspectResult, setInspectResult] = useState<Record<string, unknown> | null>(null);
  const [ogImgError, setOgImgError] = useState(false);
  const [serpDevice, setSerpDevice] = useState<'desktop' | 'mobile'>('desktop');
  const requestSeqRef = useRef(0);

  useEffect(() => {
    requestSeqRef.current += 1;
    setInspectLoading(false);
    setInspectError(null);
    setInspectResult(null);
    setOgImgError(false);
    setInspectUrl(getDefaultToolUrl(activeTool.id));
  }, [activeTool.id]);

  const runServerInspect = async (mode: ToolInspectMode, overrideUrl?: string) => {
    const rawTarget = (overrideUrl ?? inspectUrl).trim();
    if (!rawTarget) {
      setInspectError('Please enter a public website URL to inspect (e.g. https://www.wikipedia.org).');
      return;
    }
    const target = /^https?:\/\//i.test(rawTarget) ? rawTarget : `https://${rawTarget}`;
    const seq = ++requestSeqRef.current;
    setInspectUrl(overrideUrl ? overrideUrl : target);
    setInspectLoading(true);
    setInspectError(null);
    setInspectResult(null);
    setOgImgError(false);
    try {
      const res = await fetch('/api/tools/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, url: target }),
      });
      if (seq !== requestSeqRef.current) return;
      const rawBody = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(rawBody);
      } catch {
        if (res.status === 404 || res.status === 405) {
          throw new Error(
            `Live inspection backend (/api/tools/inspect) is not active on this host (HTTP ${res.status}). Deploy with Cloudflare Pages Functions, Netlify Functions, or the Node server.`
          );
        }
        throw new Error(`Inspection returned an unexpected non-JSON response (HTTP ${res.status}).`);
      }
      if (!res.ok) {
        throw new Error(typeof data.error === 'string' && data.error ? data.error : 'Failed to inspect URL.');
      }
      if (seq !== requestSeqRef.current) return;
      setInspectResult(data);
      if (mode === 'page_tags') {
        if (typeof data.title === 'string' && data.title.trim()) {
          setTitleInput(data.title);
        }
        if (typeof data.description === 'string' && data.description.trim()) {
          setDescInput(data.description);
        }
        if (typeof data.finalUrl === 'string') {
          setSerpUrl(data.finalUrl);
        }
        if (Array.isArray(data.jsonLd) && typeof data.jsonLd[0] === 'string' && data.jsonLd[0].trim()) {
          try {
            setJsonLdInput(JSON.stringify(JSON.parse(data.jsonLd[0]), null, 2));
          } catch {
            setJsonLdInput(data.jsonLd[0]);
          }
        }
      }
    } catch (err) {
      if (seq === requestSeqRef.current) {
        setInspectError(err instanceof Error ? err.message : 'Request failed.');
      }
    } finally {
      if (seq === requestSeqRef.current) {
        setInspectLoading(false);
      }
    }
  };

  const [titleInput, setTitleInput] = useState('Technical SEO Audit Guide & Free Checker | naviseo.org');
  const [descInput, setDescInput] = useState(
    'Inspect live HTML metadata, headings, broken links, canonical tags, and structured data free on naviseo.org with zero third-party APIs.'
  );
  const [serpUrl, setSerpUrl] = useState('https://naviseo.org/en/tools/serp-snippet-preview');
  const [rawText, setRawText] = useState(
    'Search engine optimization starts with clean HTML structure, fast server responses, clear title tags, and accessible image alt attributes.'
  );
  const [jsonLdInput, setJsonLdInput] = useState(
    '{\n  "@context": "https://schema.org",\n  "@type": "WebApplication",\n  "name": "naviseo.org"\n}'
  );

  const [utmBase, setUtmBase] = useState('https://naviseo.org/en/tools');
  const [utmSource, setUtmSource] = useState('newsletter');
  const [utmMedium, setUtmMedium] = useState('email');
  const [utmCampaign, setUtmCampaign] = useState('technical_audit_guide');
  const [utmTerm, setUtmTerm] = useState('');
  const [utmContent, setUtmContent] = useState('');
  const [slugTitle, setSlugTitle] = useState('How to Fix Missing Image Alt Text in 2026!');
  const [stripStopWords, setStripStopWords] = useState(true);
  const [sitemapUrlsText, setSitemapUrlsText] = useState(
    'https://naviseo.org/en\nhttps://naviseo.org/en/tools\nhttps://naviseo.org/en/blog'
  );
  const [sitemapFreq, setSitemapFreq] = useState('weekly');
  const [robotsAgent, setRobotsAgent] = useState('*');
  const [robotsDisallow, setRobotsDisallow] = useState('/dashboard/\n/api/');
  const [robotsSitemap, setRobotsSitemap] = useState('https://naviseo.org/sitemap.xml');
  const [kwListText, setKwListText] = useState(
    'how to fix truncated meta title tags, https://naviseo.org/en/tools/meta-title-checker, High\ncheck xml sitemap returning 404, https://naviseo.org/en/tools/xml-sitemap-viewer, High\nvalidate json ld schema markup syntax, https://naviseo.org/en/tools/schema-validator, Medium'
  );
  const [outlineTopic, setOutlineTopic] = useState('Technical SEO Audit for E-commerce Websites');
  const [outlineIntent, setOutlineIntent] = useState<'how-to' | 'checklist' | 'comparison'>('how-to');
  const [outlineAudience, setOutlineAudience] = useState('E-commerce founders & developers');

  const wordMetrics = useMemo(() => {
    const trimmed = rawText.trim();
    const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
    const sentences = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0) : [];
    const paragraphs = trimmed ? trimmed.split(/\n+/).filter((p) => p.trim().length > 0) : [];
    const readingMins = words.length === 0 ? 0 : Math.max(1, Math.ceil(words.length / 200));

    return {
      wordCount: words.length,
      charCount: rawText.length,
      charNoSpaces: rawText.replace(/\s+/g, '').length,
      sentenceCount: sentences.length,
      paragraphCount: paragraphs.length,
      readingMins,
    };
  }, [rawText]);

  const utmState = useMemo(() => {
    try {
      const cleanedBase = utmBase.trim();
      if (!cleanedBase) return { valid: false, url: 'Enter a destination base URL (e.g. https://naviseo.org/en/tools)' };
      const u = new URL(/^https?:\/\//i.test(cleanedBase) ? cleanedBase : `https://${cleanedBase}`);
      if (!u.hostname.includes('.')) return { valid: false, url: 'Enter a valid base URL (e.g. https://naviseo.org/en/tools)' };
      const norm = (val: string) => val.trim().toLowerCase().replace(/\s+/g, '_');
      if (utmSource.trim()) u.searchParams.set('utm_source', norm(utmSource));
      if (utmMedium.trim()) u.searchParams.set('utm_medium', norm(utmMedium));
      if (utmCampaign.trim()) u.searchParams.set('utm_campaign', norm(utmCampaign));
      if (utmTerm.trim()) u.searchParams.set('utm_term', norm(utmTerm));
      if (utmContent.trim()) u.searchParams.set('utm_content', norm(utmContent));
      return { valid: true, url: u.toString() };
    } catch {
      return { valid: false, url: 'Enter a valid base URL (e.g. https://naviseo.org/en/tools)' };
    }
  }, [utmBase, utmSource, utmMedium, utmCampaign, utmTerm, utmContent]);
  const generatedUtmUrl = utmState.url;

  const generatedSlug = useMemo(() => {
    const stop = new Set(['a', 'an', 'the', 'in', 'on', 'at', 'to', 'for', 'of', 'and', 'or', 'is']);
    const tokens = slugTitle
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const filtered = stripStopWords ? tokens.filter((t) => !stop.has(t)) : tokens;
    return (filtered.length > 0 ? filtered : tokens).join('-');
  }, [slugTitle, stripStopWords]);

  const sitemapParsedUrls = useMemo(
    () =>
      sitemapUrlsText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => /^https?:\/\//i.test(l)),
    [sitemapUrlsText]
  );

  const generatedSitemapXml = useMemo(() => {
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
    const entries = sitemapParsedUrls
      .map(
        (u) =>
          `  <url>\n    <loc>${esc(u)}</loc>\n    <changefreq>${sitemapFreq}</changefreq>\n  </url>`
      )
      .join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>`;
  }, [sitemapParsedUrls, sitemapFreq]);

  const generatedRobotsTxt = useMemo(() => {
    const disallows = robotsDisallow
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((p) => `Disallow: ${p.startsWith('/') ? p : `/${p}`}`);
    return [
      `User-agent: ${robotsAgent.trim() || '*'}`,
      'Allow: /',
      ...disallows,
      robotsSitemap.trim() ? `Sitemap: ${robotsSitemap.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }, [robotsAgent, robotsDisallow, robotsSitemap]);

  const kwRowsCount = useMemo(
    () =>
      kwListText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean).length,
    [kwListText]
  );

  const generatedCsvTemplate = useMemo(() => {
    const header = 'Target Keyword,Target URL,Priority,Baseline Position,Current Position,Last Checked Date,Search Console Notes';
    const rows = kwListText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => {
        const [kw = '', url = '', prio = 'Medium'] = line.split(',').map((s) => s.trim());
        const safe = (v: string) => `"${v.replace(/"/g, '""')}"`;
        return `${safe(kw)},${safe(url)},${safe(prio)},,,${safe(new Date().toISOString().slice(0, 10))},`;
      });
    return [header, ...rows].join('\n');
  }, [kwListText]);

  const generatedOutline = useMemo(() => {
    const topic = outlineTopic.trim() || 'Website SEO Optimization';
    const aud = outlineAudience.trim() || 'website owners';
    if (outlineIntent === 'checklist') {
      return {
        h1: `${topic}: Complete Technical Checklist`,
        sections: [
          { h2: `Why ${topic} Matters for ${aud}`, h3s: ['Core Business & Crawling Impact', 'Common Pitfalls to Avoid'] },
          { h2: 'Pre-Audit Preparation & Baseline Verification', h3s: ['Verify HTTP Status & HTTPS', 'Check Robots & Canonical Rules'] },
          { h2: 'Step-by-Step Verification Checklist', h3s: ['On-Page Metadata & Headings', 'Media, Alt Text & Internal Links', 'Structured Data Validation'] },
          { h2: 'Post-Fix Validation & Ongoing Monitoring', h3s: ['Re-testing Updated Templates', 'Frequently Asked Questions'] },
        ],
      };
    }
    if (outlineIntent === 'comparison') {
      return {
        h1: `${topic}: Key Approaches & Trade-Offs Compared`,
        sections: [
          { h2: `Overview for ${aud}`, h3s: ['Evaluation Criteria', 'When Each Approach Fits Best'] },
          { h2: 'Side-by-Side Technical Comparison', h3s: ['Implementation Complexity', 'Crawl & Indexability Behavior', 'Maintenance Overhead'] },
          { h2: 'Recommended Decision Framework', h3s: ['Small Sites vs Large Catalogs', 'Next Action Steps'] },
        ],
      };
    }
    return {
      h1: `How to Implement ${topic}`,
      sections: [
        { h2: `Understanding ${topic}`, h3s: [`What ${aud} Need to Know`, 'Prerequisites & Tools Required'] },
        { h2: 'Step 1: Inspect Current Setup & Identify Gaps', h3s: ['Checking Live HTML Signals', 'Prioritizing High-Impact Fixes'] },
        { h2: 'Step 2: Apply Technical & On-Page Improvements', h3s: ['Updating Metadata & Semantic Hierarchy', 'Validating Clean Canonical & Link Paths'] },
        { h2: 'Step 3: Verify Changes & Avoid Regressions', h3s: ['Common Mistakes to Double-Check', 'Frequently Asked Questions'] },
      ],
    };
  }, [outlineTopic, outlineIntent, outlineAudience]);

  const outlineMarkdown = useMemo(() => {
    const lines = [`# ${generatedOutline.h1}`, ''];
    for (const sec of generatedOutline.sections) {
      lines.push(`## ${sec.h2}`);
      for (const h3 of sec.h3s) {
        lines.push(`### ${h3}`);
      }
      lines.push('');
    }
    return lines.join('\n').trim();
  }, [generatedOutline]);

  const jsonLdValidation = useMemo(() => {
    try {
      const parsed = JSON.parse(jsonLdInput);
      const types: string[] = [];
      const walk = (n: unknown) => {
        if (!n || typeof n !== 'object') return;
        if (Array.isArray(n)) return n.forEach(walk);
        const o = n as Record<string, unknown>;
        if (typeof o['@type'] === 'string') types.push(o['@type']);
        if (Array.isArray(o['@type'])) o['@type'].forEach((v) => typeof v === 'string' && types.push(v));
        if (o['@graph']) walk(o['@graph']);
      };
      walk(parsed);
      return { valid: true, types, error: null };
    } catch (err) {
      return { valid: false, types: [], error: err instanceof Error ? err.message : 'Invalid JSON' };
    }
  }, [jsonLdInput]);

  const renderServerFetchBar = (mode: ToolInspectMode, buttonLabel: string) => {
    const samples = getToolQuickSamples(mode, activeTool.id);
    return (
      <div className="mb-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runServerInspect(mode);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            inputMode="url"
            value={inspectUrl}
            onChange={(e) => setInspectUrl(e.target.value)}
            placeholder={getDefaultToolUrl(activeTool.id)}
            aria-label="Target URL to inspect"
            className="flex-1 px-4 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={inspectLoading}
            className="px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {inspectLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{inspectLoading ? 'Fetching...' : buttonLabel}</span>
          </button>
        </form>
        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#1D4ED8] dark:text-blue-400 font-medium">{t.toolsUi.quickSampleLabel}</span>
          {samples.map((sample) => (
            <button
              key={sample}
              type="button"
              disabled={inspectLoading}
              onClick={() => runServerInspect(mode, sample)}
              className="px-2.5 py-1 rounded-md bg-[#E8DEC5] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200 font-mono text-[11px] font-semibold cursor-pointer transition-colors"
            >
              {sample.replace(/^https?:\/\//, '')}
            </button>
          ))}
        </div>
        {inspectError && (
          <div className="mt-3 p-3 rounded-lg bg-red-50 border border-red-300 text-xs text-red-900">
            {inspectError}
          </div>
        )}
        {inspectResult?.botBlocked === true && (
          <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-300 text-xs text-amber-950">
            Heads up: The target website responded with an automated bot firewall challenge (HTTP {String(inspectResult.status || 403)}), so its page HTML tags may be hidden from automated requests.
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      {activeTool.id === 'meta-title-checker' && (
        <div className="space-y-5">
          {renderServerFetchBar('page_tags', 'Fetch Live Page Title')}
          {inspectResult && typeof inspectResult.title === 'string' && (
            <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 text-sm space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[#1D4ED8] dark:text-blue-400">Fetched from {String(inspectResult.finalUrl)} (HTTP {String(inspectResult.status)})</p>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                    inspectResult.title.length >= 30 && inspectResult.title.length <= 60
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : inspectResult.title.length === 0
                        ? 'bg-red-50 border-red-300 text-red-800'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                  }`}
                >
                  {inspectResult.title.length === 0
                    ? 'Missing'
                    : inspectResult.title.length >= 30 && inspectResult.title.length <= 60
                      ? 'Fits Typical Width'
                      : inspectResult.title.length > 60
                        ? 'May Truncate'
                        : 'Brief Title'}
                </span>
              </div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">{inspectResult.title || '(No <title> element found)'}</p>
              <p className="text-xs tabular-nums text-slate-600 dark:text-slate-300">
                {inspectResult.title.length} characters · ~{Math.round(inspectResult.title.length * 8.6)}px estimated display width
              </p>
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">Test or Draft a Title Tag</label>
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              className="w-full px-4 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
              <span className={titleInput.length >= 30 && titleInput.length <= 60 ? 'text-emerald-700 font-semibold' : 'text-[#1D4ED8] dark:text-blue-400 font-semibold'}>
                {titleInput.length} characters · ~{Math.round(titleInput.length * 8.6)}px est. ({titleInput.length === 0 ? 'Empty' : titleInput.length < 30 ? 'Brief — ensure it is descriptive' : titleInput.length > 60 ? 'May truncate on narrower displays' : 'Typically fits without ellipsis'})
              </span>
              <CopyButton text={`<title>${titleInput}</title>`} label="Copy HTML" />
            </div>
          </div>
          <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 space-y-1.5">
            <p className="font-bold text-slate-900 dark:text-slate-100">How Google Evaluates Title Length (Editorial Guidance)</p>
            <ul className="list-disc ps-5 space-y-1 text-slate-600 dark:text-slate-300">
              <li>Google has <strong>no fixed title character limit</strong> and no mandatory 30–60 or 50–60 character ranking rule.</li>
              <li>Search results truncate titles based on <strong>available container display width</strong> (pixels) on the user&apos;s screen.</li>
              <li>Place <strong>important words naturally and early</strong> so your topic stays clear even on narrower mobile cards.</li>
              <li>Write <strong>descriptive, unique titles</strong> for every page; the character and pixel estimates above are practical editorial guidance, not Google ranking requirements.</li>
            </ul>
          </div>
        </div>
      )}

      {activeTool.id === 'meta-description-checker' && (
        <div className="space-y-5">
          {renderServerFetchBar('page_tags', 'Fetch Live Meta Description')}
          {inspectResult && typeof inspectResult.description === 'string' && (
            <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 text-sm space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[#1D4ED8] dark:text-blue-400">Fetched from {String(inspectResult.finalUrl)} (HTTP {String(inspectResult.status)})</p>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                    inspectResult.description.length >= 120 && inspectResult.description.length <= 160
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : inspectResult.description.length === 0
                        ? 'bg-red-50 border-red-300 text-red-800'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                  }`}
                >
                  {inspectResult.description.length === 0
                    ? 'Missing'
                    : inspectResult.description.length >= 120 && inspectResult.description.length <= 160
                      ? 'Ideal Range'
                      : inspectResult.description.length > 160
                        ? 'Over 160 Chars'
                        : 'Short Description'}
                </span>
              </div>
              <p className="text-slate-900 dark:text-slate-100">{inspectResult.description || '(No meta description tag declared on this URL — use the editor below to draft one.)'}</p>
              <p className="text-xs tabular-nums text-slate-600 dark:text-slate-300">{inspectResult.description.length} characters</p>
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">Draft Meta Description</label>
            <textarea
              rows={3}
              value={descInput}
              onChange={(e) => setDescInput(e.target.value)}
              className="w-full px-4 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
              <span className={descInput.length >= 120 && descInput.length <= 160 ? 'text-emerald-700 font-semibold' : 'text-[#1D4ED8] dark:text-blue-400 font-semibold'}>
                {descInput.length} / 160 characters ({descInput.length < 120 ? 'Could be more descriptive' : descInput.length > 160 ? 'Likely truncated' : 'Ideal range'})
              </span>
              <CopyButton text={`<meta name="description" content="${descInput.replace(/"/g, '&quot;')}" />`} label="Copy Tag" />
            </div>
          </div>
        </div>
      )}

      {activeTool.id === 'h1-checker' && (
        <div className="space-y-4">
          {renderServerFetchBar('page_tags', 'Inspect Live H1 Tags')}
          {inspectResult && Array.isArray(inspectResult.h1s) && (
            <div className="p-5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  Found {inspectResult.h1s.length} H1 heading(s) on {String(inspectResult.finalUrl)}
                </p>
                <span
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold border ${
                    inspectResult.h1s.length === 1
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : inspectResult.h1s.length === 0
                        ? 'bg-red-50 border-red-300 text-red-800'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                  }`}
                >
                  {inspectResult.h1s.length === 1
                    ? 'Healthy: Single H1'
                    : inspectResult.h1s.length === 0
                      ? 'Missing H1'
                      : 'Warning: Multiple H1s'}
                </span>
              </div>
              {inspectResult.h1s.length === 0 ? (
                <p className="text-xs text-red-800">
                  No &lt;h1&gt; element detected in the raw HTML response. If this site renders purely via client-side JavaScript, verify SSR/pre-rendering.
                </p>
              ) : (
                <ul className="space-y-1.5 text-sm text-slate-900 dark:text-slate-100">
                  {(inspectResult.h1s as string[]).map((h, i) => (
                    <li key={i} className="font-mono text-xs bg-[#FCF8EE] dark:bg-slate-900 p-2.5 rounded-lg border border-[#DFD3B8] dark:border-slate-700">
                      H1 #{i + 1} ({h.length} chars): {h}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {activeTool.id === 'word-counter' && (
        <div className="space-y-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100">Paste Article or Page Copy</label>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setRawText(SAMPLE_WORD_COUNTER_TEXT)}
                  className="px-2.5 py-1 rounded-md bg-[#E8DEC5] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200 font-medium cursor-pointer"
                >
                  Load Sample Article
                </button>
                <button
                  type="button"
                  onClick={() => setRawText('')}
                  className="px-2.5 py-1 rounded-md bg-[#FCF8EE] dark:bg-slate-900 hover:bg-[#E5D9BD] dark:hover:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700 text-[#1D4ED8] dark:text-blue-400 font-medium cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>
            <textarea
              rows={7}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste your article, landing page copy, or product description..."
              className="w-full px-4 py-3 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 tabular-nums">
            {[
              { label: 'Words', val: wordMetrics.wordCount },
              { label: 'Characters', val: wordMetrics.charCount },
              { label: 'No Spaces', val: wordMetrics.charNoSpaces },
              { label: 'Sentences', val: wordMetrics.sentenceCount },
              { label: 'Paragraphs', val: wordMetrics.paragraphCount },
              { label: 'Read Time', val: `${wordMetrics.readingMins} min` },
            ].map((stat) => (
              <div key={stat.label} className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                <p className="text-xs text-[#1D4ED8] dark:text-blue-400">{stat.label}</p>
                <p className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100 font-display">{stat.val}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {(activeTool.id === 'keyword-density-checker' || activeTool.id === 'keyword-density') && (
        <KeywordDensityWorkspace
          key={activeTool.id}
          mode={activeTool.id === 'keyword-density' ? 'calculator' : 'checker'}
        />
      )}

      {activeTool.id === 'robots-txt-viewer' && (
        <div>
          {renderServerFetchBar('robots', 'Fetch robots.txt')}
          {inspectResult && inspectResult.notFound === true && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950">
              No <span className="font-mono">robots.txt</span> file found at{' '}
              <span className="font-mono break-all">{String(inspectResult.url)}</span> (HTTP{' '}
              {String(inspectResult.status)}). Crawlers treat a missing robots.txt as unconstrained access.
            </div>
          )}
          {inspectResult && inspectResult.notFound !== true && typeof inspectResult.content === 'string' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs tabular-nums">
                <div className="p-3 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                  <p className="text-[#1D4ED8] dark:text-blue-400">HTTP Status</p>
                  <p className="mt-0.5 font-bold text-slate-900 dark:text-slate-100">HTTP {String(inspectResult.status)} OK</p>
                </div>
                <div className="p-3 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                  <p className="text-[#1D4ED8] dark:text-blue-400">User-Agent Directives</p>
                  <p className="mt-0.5 font-bold text-slate-900 dark:text-slate-100">
                    {Array.isArray(inspectResult.userAgents) && inspectResult.userAgents.length > 0
                      ? (inspectResult.userAgents as string[]).slice(0, 4).join(', ')
                      : 'None'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                  <p className="text-[#1D4ED8] dark:text-blue-400">Declared Sitemaps</p>
                  <p className="mt-0.5 font-bold text-slate-900 dark:text-slate-100">
                    {Array.isArray(inspectResult.sitemaps) ? inspectResult.sitemaps.length : 0} URL(s)
                  </p>
                </div>
              </div>
              {Array.isArray(inspectResult.sitemaps) && inspectResult.sitemaps.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 text-xs space-y-1">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Sitemap Directives Found:</p>
                  {(inspectResult.sitemaps as string[]).map((sm, idx) => (
                    <p key={idx} className="font-mono text-[#1D4ED8] dark:text-blue-400 break-all">{sm}</p>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                <span className="truncate font-mono">{String(inspectResult.url)}</span>
                <CopyButton text={inspectResult.content} label="Copy robots.txt" />
              </div>
              <pre className="p-4 rounded-xl bg-slate-950 text-white text-xs font-mono overflow-x-auto max-h-96">
                {inspectResult.content || '(Empty robots.txt)'}
              </pre>
            </div>
          )}
        </div>
      )}

      {activeTool.id === 'xml-sitemap-viewer' && (
        <div>
          {renderServerFetchBar('sitemap', 'Fetch & Parse XML Sitemap')}
          {inspectResult && Array.isArray(inspectResult.urls) && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    Parsed {String(inspectResult.totalUrlsParsed)} URL(s) from {String(inspectResult.url)}
                  </p>
                  <p className="text-xs text-[#1D4ED8] dark:text-blue-400">
                    Format: {inspectResult.isSitemapIndex ? 'XML Sitemap Index (<sitemapindex>)' : 'Standard URL Set (<urlset>)'}
                    {typeof inspectResult.discoveredVia === 'string' && inspectResult.discoveredVia !== 'direct'
                      ? ` · Auto-discovered via ${inspectResult.discoveredVia}`
                      : ''}
                  </p>
                </div>
                {inspectResult.urls.length > 0 && (
                  <CopyButton text={(inspectResult.urls as string[]).join('\n')} label="Copy URL List" />
                )}
              </div>
              {inspectResult.urls.length === 0 ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950">
                  Valid XML document loaded, but 0 &lt;loc&gt; entries were found inside &lt;url&gt; or &lt;sitemap&gt; tags.
                </div>
              ) : (
                <div className="max-h-80 overflow-y-auto border border-[#DFD3B8] dark:border-slate-700 rounded-xl divide-y divide-[#DFD3B8] dark:divide-slate-800 text-xs font-mono bg-[#F5EFE1] dark:bg-[#0B1120]">
                  {(inspectResult.urls as string[]).map((u, idx) => (
                    <div key={idx} className="px-4 py-2 flex items-center justify-between gap-3">
                      <span className="truncate text-slate-900 dark:text-slate-100">{u}</span>
                      <a href={u} target="_blank" rel="noopener noreferrer" aria-label={`Open ${u}`} className="text-[#1D4ED8] dark:text-blue-400 shrink-0">
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activeTool.id === 'canonical-checker' && (
        <div>
          {renderServerFetchBar('page_tags', 'Check Canonical URL')}
          {inspectResult && typeof inspectResult.finalUrl === 'string' && (() => {
            const finalStr = String(inspectResult.finalUrl);
            const rawCanonical = String(inspectResult.canonical || '');
            const resolvedStr = String(inspectResult.resolvedCanonical || rawCanonical);
            const isMissing = !rawCanonical;
            const norm = (s: string) => s.replace(/\/$/, '');
            const isSelfMatch = !isMissing && norm(finalStr) === norm(resolvedStr);
            return (
              <div className="p-5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 space-y-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">Canonical Evaluation</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-md text-xs font-semibold border ${
                      isMissing
                        ? 'bg-red-50 border-red-300 text-red-800'
                        : isSelfMatch
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                  >
                    {isMissing
                      ? 'Missing Canonical Tag'
                      : isSelfMatch
                        ? 'Self-Referencing Match'
                        : 'Points to Different URL'}
                  </span>
                </div>
                <p><span className="text-[#1D4ED8] dark:text-blue-400">Inspected Final URL:</span> <span className="font-mono text-xs break-all">{finalStr}</span></p>
                <p><span className="text-[#1D4ED8] dark:text-blue-400">Declared Canonical:</span> <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 break-all">{rawCanonical || 'Missing'}</span></p>
                {rawCanonical && resolvedStr && resolvedStr !== rawCanonical && (
                  <p><span className="text-[#1D4ED8] dark:text-blue-400">Resolved Absolute Target:</span> <span className="font-mono text-xs text-[#1D4ED8] dark:text-blue-400 break-all">{resolvedStr}</span></p>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {activeTool.id === 'open-graph-checker' && (
        <div>
          {renderServerFetchBar('page_tags', 'Inspect Open Graph Tags')}
          {inspectResult && inspectResult.og && typeof inspectResult.og === 'object' ? (() => {
            const ogData = inspectResult.og as Record<string, string>;
            const previewImg = String(inspectResult.resolvedOgImage || ogData.image || '');
            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 space-y-2 text-xs">
                  <p className="font-semibold text-slate-900 dark:text-slate-100 pb-1 border-b border-[#DFD3B8] dark:border-slate-800">Extracted Social Metadata</p>
                  {Object.entries(ogData).map(([k, v]) => (
                    <p key={k} className="flex items-start gap-2">
                      <span className={`font-semibold shrink-0 ${v ? 'text-emerald-700' : 'text-red-700'}`}>
                        {v ? 'OK' : 'Missing'}
                      </span>
                      <span>
                        <strong className="text-slate-900 dark:text-slate-100">og:{k}:</strong>{' '}
                        <span className="text-slate-600 dark:text-slate-300 break-all">{v || 'Not declared'}</span>
                      </span>
                    </p>
                  ))}
                </div>
                <div className="border border-[#DFD3B8] dark:border-slate-800 rounded-xl overflow-hidden bg-[#FCF8EE] dark:bg-slate-900">
                  {previewImg && !ogImgError ? (
                    <img
                      src={previewImg}
                      alt={ogData.title || 'Open Graph preview'}
                      onError={() => setOgImgError(true)}
                      className="w-full h-44 object-cover border-b border-[#DFD3B8] dark:border-slate-800"
                    />
                  ) : (
                    <div className="w-full h-32 bg-[#E8DEC5] dark:bg-slate-800 border-b border-[#DFD3B8] dark:border-slate-800 flex items-center justify-center text-xs text-[#1D4ED8] dark:text-blue-400 px-4 text-center">
                      {previewImg ? 'Remote host blocks external preview image embedding' : 'No og:image / twitter:image declared'}
                    </div>
                  )}
                  <div className="p-4">
                    <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400 uppercase truncate">{String(inspectResult.finalUrl)}</p>
                    <p className="mt-1 font-bold text-slate-900 dark:text-slate-100 text-sm">{ogData.title || 'No og:title'}</p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{ogData.description || 'No og:description'}</p>
                  </div>
                </div>
              </div>
            );
          })() : null}
        </div>
      )}

      {activeTool.id === 'schema-validator' && (
        <div className="space-y-5">
          {renderServerFetchBar('page_tags', 'Extract JSON-LD from URL')}
          {inspectResult && Array.isArray(inspectResult.jsonLd) && (
            <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 text-xs space-y-2">
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                Found {inspectResult.jsonLd.length} JSON-LD script block(s) on {String(inspectResult.finalUrl)}.
              </p>
              {inspectResult.jsonLd.length === 0 ? (
                <p className="text-[#1D4ED8] dark:text-blue-400">
                  No &lt;script type="application/ld+json"&gt; blocks were declared on this URL. Try schema.org or paste JSON-LD directly below.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {(inspectResult.jsonLd as string[]).map((block, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setJsonLdInput(block)}
                      className="px-3 py-1.5 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 hover:bg-[#E5D9BD] dark:hover:bg-slate-800 border border-[#D0C0A0] dark:border-slate-700 text-slate-800 dark:text-slate-200 font-semibold cursor-pointer"
                    >
                      Load Block #{idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100">JSON-LD Markup</label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setJsonLdInput(
                      JSON.stringify(
                        {
                          '@context': 'https://schema.org',
                          '@type': 'FAQPage',
                          mainEntity: [
                            {
                              '@type': 'Question',
                              name: 'What does naviseo.org inspect?',
                              acceptedAnswer: {
                                '@type': 'Answer',
                                text: 'naviseo.org audits live technical SEO, headings, canonicals, sitemaps, and structured data.',
                              },
                            },
                          ],
                        },
                        null,
                        2
                      )
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#F5EFE1] dark:bg-[#0B1120] hover:bg-[#E5D9BD] dark:hover:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Load FAQ Sample
                </button>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      setJsonLdInput(JSON.stringify(JSON.parse(jsonLdInput), null, 2));
                    } catch {
                      // keep text for user to inspect parse error
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#E8DEC5] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Format JSON
                </button>
                <CopyButton text={jsonLdInput} label="Copy JSON-LD" />
              </div>
            </div>
            <textarea
              rows={7}
              value={jsonLdInput}
              onChange={(e) => setJsonLdInput(e.target.value)}
              className="w-full px-4 py-3 text-xs font-mono bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
            <div className={`mt-3 p-3.5 rounded-xl border text-xs ${jsonLdValidation.valid ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-red-50 border-red-300 text-red-900'}`}>
              {jsonLdValidation.valid
                ? `Valid JSON-LD syntax. Detected @type: ${jsonLdValidation.types.join(', ') || 'None declared'}.`
                : `JSON Parse Error: ${jsonLdValidation.error}`}
            </div>
          </div>
        </div>
      )}

      {activeTool.id === 'serp-snippet-preview' && (
        <div className="space-y-5">
          {renderServerFetchBar('page_tags', 'Import Live Title & Meta')}
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Page Title ({titleInput.length} chars · ~{Math.round(titleInput.length * 8.6)}px est. editorial guide)
              </label>
              <input type="text" value={titleInput} onChange={(e) => setTitleInput(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Display URL</label>
              <input type="text" value={serpUrl} onChange={(e) => setSerpUrl(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Meta Description ({descInput.length} / {serpDevice === 'mobile' ? 120 : 160} chars)
              </label>
              <textarea rows={2} value={descInput} onChange={(e) => setDescInput(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center p-1 bg-[#E8DEC5] dark:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700 rounded-lg text-xs">
              {(['desktop', 'mobile'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setSerpDevice(mode)}
                  className={`px-3 py-1 rounded-md font-semibold capitalize cursor-pointer ${
                    serpDevice === mode ? 'bg-[#1D4ED8] text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {mode} Preview
                </button>
              ))}
            </div>
            <CopyButton
              text={`<title>${titleInput}</title>\n<meta name="description" content="${descInput.replace(/"/g, '&quot;')}" />`}
              label="Copy HTML Meta"
            />
          </div>

          <div className={`p-5 rounded-xl border border-[#DFD3B8] dark:border-slate-800 bg-[#FCF8EE] ${serpDevice === 'mobile' ? 'max-w-sm' : 'max-w-2xl'}`}>
            <p className="text-[11px] uppercase tracking-wider text-[#1D4ED8] dark:text-blue-400 mb-2">{serpDevice} Search Snippet Preview</p>
            <p className="text-xs text-slate-700 truncate">{serpUrl}</p>
            <p className="text-lg text-blue-800 font-medium leading-snug mt-0.5">
              {titleInput.length > 60 ? titleInput.slice(0, 57) + '...' : titleInput}
            </p>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              {(() => {
                const limit = serpDevice === 'mobile' ? 120 : 160;
                return descInput.length > limit ? descInput.slice(0, limit - 3) + '...' : descInput;
              })()}
            </p>
            <p className="mt-2 text-[11px] text-[#1D4ED8] dark:text-blue-400">
              Editorial display estimate only: Google truncates titles based on available container width and has no fixed character limit.
            </p>
          </div>
        </div>
      )}

      {activeTool.id === 'redirect-checker' && (
        <div>
          {renderServerFetchBar('redirects', 'Trace Redirects')}
          {inspectResult && typeof inspectResult.finalUrl === 'string' && (() => {
            const hops = Array.isArray(inspectResult.hops)
              ? (inspectResult.hops as Array<{ url: string; status: number }>)
              : [];
            return (
              <div className="space-y-3 text-xs">
                <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 break-all">
                      Final URL: {String(inspectResult.finalUrl)}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 tabular-nums">
                      HTTP {String(inspectResult.finalStatus)} · {hops.length} redirect hop(s) · {String(inspectResult.responseTimeMs)} ms
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border ${
                      hops.length <= 1
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                  >
                    {hops.length === 0 ? 'Direct (0 Hops)' : hops.length === 1 ? 'Single Hop OK' : `Chain (${hops.length} Hops)`}
                  </span>
                </div>
                {hops.length > 0 && (
                  <div className="space-y-2">
                    {hops.map((hop, i) => (
                      <div key={i} className="p-3 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 font-mono break-all">
                        Hop {i + 1}: HTTP {hop.status} → {hop.url}
                      </div>
                    ))}
                    <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-300 font-mono text-emerald-900 break-all">
                      Final Destination: HTTP {String(inspectResult.finalStatus)} → {String(inspectResult.finalUrl)}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {activeTool.id === 'broken-link-checker' && (
        <div className="space-y-4">
          {renderServerFetchBar('broken_links', 'Scan Sampled Page Links')}
          {inspectResult && Array.isArray(inspectResult.results) && (() => {
            const rows = inspectResult.results as Array<{
              url: string;
              anchor?: string;
              internal: boolean;
              httpStatus: number | null;
              state: string;
              note?: string;
            }>;
            const okCount = rows.filter((r) => r.state === 'ok').length;
            const brokenCount = rows.filter((r) => r.state === 'broken').length;
            const unverifiedCount = rows.filter((r) => r.state === 'unverified').length;
            return (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                  <div className="p-3 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className="text-[#1D4ED8] dark:text-blue-400">Sampled Links</p>
                    <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">{rows.length}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300">
                    <p className="text-emerald-800">Healthy (2xx/3xx)</p>
                    <p className="mt-0.5 text-lg font-bold text-emerald-900">{okCount}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-red-50 border border-red-300">
                    <p className="text-red-800">Broken (404/410/5xx)</p>
                    <p className="mt-0.5 text-lg font-bold text-red-900">{brokenCount}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-300">
                    <p className="text-amber-900">Unverified (Bot Shield)</p>
                    <p className="mt-0.5 text-lg font-bold text-amber-950">{unverifiedCount}</p>
                  </div>
                </div>
                {rows.length === 0 ? (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950">
                    No static &lt;a href&gt; HTTP links were found on {String(inspectResult.finalUrl)}. Pages built purely as client-side JavaScript SPAs may not expose links in initial HTML.
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-[#D0C0A0] dark:border-slate-700 rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F5EFE1] dark:bg-[#0B1120] border-b border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200">
                        <tr>
                          <th className="py-2.5 px-4 font-semibold">URL</th>
                          <th className="py-2.5 px-4 font-semibold">Scope</th>
                          <th className="py-2.5 px-4 font-semibold text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#DFD3B8] dark:divide-slate-800">
                        {rows.map((r, i) => (
                          <tr key={i}>
                            <td className="py-2.5 px-4 font-mono max-w-xs truncate" title={r.url}>{r.url}</td>
                            <td className="py-2.5 px-4">{r.internal ? 'Internal' : 'External'}</td>
                            <td className="py-2.5 px-4 text-right font-semibold tabular-nums">
                              {r.state === 'ok' && <span className="text-emerald-700">OK ({r.httpStatus})</span>}
                              {r.state === 'broken' && <span className="text-red-700">Broken ({r.httpStatus})</span>}
                              {r.state === 'unverified' && (
                                <span className="text-[#1D4ED8] dark:text-blue-400">
                                  {r.httpStatus ? `Unverified (HTTP ${r.httpStatus})` : r.note || 'Unverified'}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {activeTool.id === 'image-alt-checker' && (
        <div className="space-y-4">
          {renderServerFetchBar('page_tags', 'Inspect Images on Page')}
          {inspectResult && Array.isArray(inspectResult.images) && (() => {
            const imgs = inspectResult.images as Array<{ src: string; alt: string | null; width: string; height: string }>;
            const missingAlt = imgs.filter((img) => img.alt === null).length;
            const missingDims = imgs.filter((img) => !img.width || !img.height).length;
            return (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs tabular-nums">
                  <div className="p-3 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className="text-[#1D4ED8] dark:text-blue-400">Images Sampled</p>
                    <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">{imgs.length}</p>
                  </div>
                  <div className={`p-3 rounded-xl border ${missingAlt > 0 ? 'bg-red-50 border-red-300' : 'bg-emerald-50 border-emerald-300'}`}>
                    <p className={missingAlt > 0 ? 'text-red-800' : 'text-emerald-800'}>Missing alt Attributes</p>
                    <p className={`mt-0.5 text-lg font-bold ${missingAlt > 0 ? 'text-red-900' : 'text-emerald-900'}`}>{missingAlt}</p>
                  </div>
                  <div className={`p-3 rounded-xl border ${missingDims > 0 ? 'bg-amber-50 border-amber-300' : 'bg-emerald-50 border-emerald-300'}`}>
                    <p className={missingDims > 0 ? 'text-amber-900' : 'text-emerald-800'}>Missing Width/Height</p>
                    <p className={`mt-0.5 text-lg font-bold ${missingDims > 0 ? 'text-amber-950' : 'text-emerald-900'}`}>{missingDims}</p>
                  </div>
                </div>
                {imgs.length === 0 ? (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950">
                    No &lt;img&gt; elements were found in the static HTML response for {String(inspectResult.finalUrl)}. Try https://www.w3.org or https://www.wikipedia.org.
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-[#D0C0A0] dark:border-slate-700 rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F5EFE1] dark:bg-[#0B1120] border-b border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200">
                        <tr>
                          <th className="py-2.5 px-4 font-semibold">Image Src</th>
                          <th className="py-2.5 px-4 font-semibold">Alt Text</th>
                          <th className="py-2.5 px-4 font-semibold text-right">Size Attrs</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#DFD3B8] dark:divide-slate-800">
                        {imgs.map((img, i) => (
                          <tr key={i}>
                            <td className="py-2.5 px-4 font-mono max-w-xs truncate" title={img.src}>{img.src || '(no src)'}</td>
                            <td className="py-2.5 px-4">
                              {img.alt === null ? (
                                <span className="text-red-700 font-semibold">Missing alt</span>
                              ) : img.alt === '' ? (
                                <span className="text-[#1D4ED8] dark:text-blue-400">Empty alt="" (decorative)</span>
                              ) : (
                                img.alt
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-right tabular-nums">
                              {img.width && img.height ? `${img.width}×${img.height}` : <span className="text-amber-800">Missing</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {activeTool.id === 'utm-url-builder' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Destination URL</label>
              <input type="text" inputMode="url" value={utmBase} onChange={(e) => setUtmBase(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">utm_source</label>
              <input type="text" value={utmSource} onChange={(e) => setUtmSource(e.target.value)} placeholder="newsletter, linkedin, google" className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">utm_medium</label>
              <input type="text" value={utmMedium} onChange={(e) => setUtmMedium(e.target.value)} placeholder="email, social, cpc" className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">utm_campaign</label>
              <input type="text" value={utmCampaign} onChange={(e) => setUtmCampaign(e.target.value)} placeholder="spring_launch_2026" className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">utm_term (optional)</label>
              <input type="text" value={utmTerm} onChange={(e) => setUtmTerm(e.target.value)} placeholder="technical seo audit" className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">utm_content (optional)</label>
              <input type="text" value={utmContent} onChange={(e) => setUtmContent(e.target.value)} placeholder="header_cta" className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg" />
            </div>
          </div>
          <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 flex flex-wrap items-center justify-between gap-4">
            <span className={`font-mono text-xs break-all min-w-0 flex-1 ${utmState.valid ? 'text-slate-900 dark:text-slate-100' : 'text-red-800'}`}>
              {generatedUtmUrl}
            </span>
            {utmState.valid && <CopyButton text={generatedUtmUrl} />}
          </div>
        </div>
      )}

      {activeTool.id === 'slug-generator' && (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Page or Article Title</label>
            <input type="text" value={slugTitle} onChange={(e) => setSlugTitle(e.target.value)} className="w-full px-3.5 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer">
              <input type="checkbox" checked={stripStopWords} onChange={(e) => setStripStopWords(e.target.checked)} />
              <span>Remove common English stop words</span>
            </label>
            <span className="text-xs font-mono text-[#1D4ED8] dark:text-blue-400 tabular-nums">
              {generatedSlug ? generatedSlug.split('-').length : 0} word(s) · {generatedSlug.length} chars
            </span>
          </div>
          <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="font-mono text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 break-all min-w-0 flex-1">/{generatedSlug}</span>
              <CopyButton text={generatedSlug} />
            </div>
            <p className="text-xs font-mono text-[#1D4ED8] dark:text-blue-400 break-all">https://naviseo.org/blog/{generatedSlug}</p>
          </div>
        </div>
      )}

      {activeTool.id === 'xml-sitemap-generator' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">One Canonical URL per Line</label>
                <span className="text-[11px] font-mono text-[#1D4ED8] dark:text-blue-400 tabular-nums">{sitemapParsedUrls.length} valid URL(s)</span>
              </div>
              <textarea rows={4} value={sitemapUrlsText} onChange={(e) => setSitemapUrlsText(e.target.value)} className="w-full px-3.5 py-2 text-xs font-mono bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg" />
            </div>
            <div className="w-full sm:w-44">
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Changefreq</label>
              <select value={sitemapFreq} onChange={(e) => setSitemapFreq(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg">
                <option value="daily">daily</option>
                <option value="weekly">weekly</option>
                <option value="monthly">monthly</option>
              </select>
            </div>
          </div>
          <pre className="p-4 rounded-xl bg-slate-950 text-white text-xs font-mono overflow-x-auto">{generatedSitemapXml}</pre>
          <div className="flex flex-wrap items-center gap-3">
            <CopyButton text={generatedSitemapXml} label="Copy XML" />
            <button
              type="button"
              onClick={() => downloadTextFile('sitemap.xml', generatedSitemapXml, 'application/xml')}
              className="px-3.5 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download sitemap.xml</span>
            </button>
          </div>
        </div>
      )}

      {activeTool.id === 'robots-txt-generator' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#1D4ED8] dark:text-blue-400 font-medium">Presets:</span>
            <button
              type="button"
              onClick={() => {
                setRobotsAgent('*');
                setRobotsDisallow('/dashboard/\n/api/');
              }}
              className="px-2.5 py-1 rounded-md bg-[#E8DEC5] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200 font-medium cursor-pointer"
            >
              Standard SaaS
            </button>
            <button
              type="button"
              onClick={() => {
                setRobotsAgent('*');
                setRobotsDisallow('/wp-admin/\n/wp-login.php\n/?s=');
              }}
              className="px-2.5 py-1 rounded-md bg-[#E8DEC5] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200 font-medium cursor-pointer"
            >
              WordPress Site
            </button>
            <button
              type="button"
              onClick={() => {
                setRobotsAgent('*');
                setRobotsDisallow('/cart/\n/checkout/\n/account/');
              }}
              className="px-2.5 py-1 rounded-md bg-[#E8DEC5] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200 font-medium cursor-pointer"
            >
              E-Commerce Store
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">User-agent</label>
              <input type="text" value={robotsAgent} onChange={(e) => setRobotsAgent(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Sitemap URL</label>
              <input type="text" value={robotsSitemap} onChange={(e) => setRobotsSitemap(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Disallowed Paths (one per line)</label>
              <textarea rows={3} value={robotsDisallow} onChange={(e) => setRobotsDisallow(e.target.value)} className="w-full px-3.5 py-2 text-xs font-mono bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg" />
            </div>
          </div>
          <pre className="p-4 rounded-xl bg-slate-950 text-white text-xs font-mono overflow-x-auto">{generatedRobotsTxt}</pre>
          <div className="flex flex-wrap items-center gap-3">
            <CopyButton text={generatedRobotsTxt} label="Copy robots.txt" />
            <button
              type="button"
              onClick={() => downloadTextFile('robots.txt', generatedRobotsTxt)}
              className="px-3.5 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download robots.txt</span>
            </button>
          </div>
        </div>
      )}

      {activeTool.id === 'keyword-tracking-template' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
            <p>
              Generates a clean CSV spreadsheet template for tracking keyword targets alongside your Google Search Console exports (no third-party ranking APIs required).
            </p>
            <span className="font-mono font-semibold text-[#1D4ED8] dark:text-blue-400 tabular-nums">{kwRowsCount} row(s)</span>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Entries (Keyword, Target URL, Priority per line)</label>
            <textarea rows={4} value={kwListText} onChange={(e) => setKwListText(e.target.value)} className="w-full px-3.5 py-2 text-xs font-mono bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg" />
          </div>
          <pre className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 text-xs font-mono overflow-x-auto">{generatedCsvTemplate}</pre>
          <div className="flex flex-wrap items-center gap-3">
            <CopyButton text={generatedCsvTemplate} label="Copy CSV" />
            <button
              type="button"
              onClick={() => downloadTextFile('keyword-tracking-template.csv', generatedCsvTemplate, 'text/csv')}
              className="px-3.5 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download CSV Template</span>
            </button>
          </div>
        </div>
      )}

      {activeTool.id === 'content-outline-generator' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Primary Topic</label>
              <input type="text" value={outlineTopic} onChange={(e) => setOutlineTopic(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Format Template</label>
              <select value={outlineIntent} onChange={(e) => setOutlineIntent(e.target.value as 'how-to' | 'checklist' | 'comparison')} className="w-full px-3 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg">
                <option value="how-to">How-To Guide</option>
                <option value="checklist">Audit Checklist</option>
                <option value="comparison">Comparison Guide</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Target Audience</label>
              <input type="text" value={outlineAudience} onChange={(e) => setOutlineAudience(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg" />
            </div>
          </div>
          <div className="p-5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 space-y-3">
            <p className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">H1: {generatedOutline.h1}</p>
            {generatedOutline.sections.map((sec, idx) => (
              <div key={idx} className="ps-3 border-s-2 border-[#D0C0A0] dark:border-slate-700 space-y-1">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">H2: {sec.h2}</p>
                {sec.h3s.map((sub, j) => (
                  <p key={j} className="text-xs text-slate-600 dark:text-slate-300 ps-4">H3: {sub}</p>
                ))}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <CopyButton text={outlineMarkdown} label="Copy Markdown Outline" />
            <button
              type="button"
              onClick={() => downloadTextFile('seo-content-outline.md', outlineMarkdown, 'text/markdown;charset=utf-8')}
              className="px-3.5 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download outline.md</span>
            </button>
          </div>
        </div>
      )}

      {activeTool.id === 'backlink-checker' ? (
        <BacklinkCheckerWorkspace />
      ) : ADVANCED_TOOL_IDS.has(activeTool.id) ? (
        <AdvancedSeoToolsWorkspace key={activeTool.id} toolId={activeTool.id} />
      ) : (
        <ExtendedSeoToolsWorkspace
          key={activeTool.id}
          toolId={activeTool.id}
          renderServerFetchBar={renderServerFetchBar}
          inspectResult={inspectResult}
        />
      )}
    </div>
  );
}

export function ToolsPage() {
  const { locale, t, localePath } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategoryParam = searchParams.get('category');
  const validInitialCategory: 'All' | ToolCategory =
    initialCategoryParam && TOOL_CATEGORY_ORDER.includes(initialCategoryParam as ToolCategory)
      ? (initialCategoryParam as ToolCategory)
      : 'All';
  const [categoryFilter, setCategoryFilter] = useState<'All' | ToolCategory>(validInitialCategory);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const param = searchParams.get('category');
    if (param && TOOL_CATEGORY_ORDER.includes(param as ToolCategory)) {
      setCategoryFilter(param as ToolCategory);
    } else if (!param) {
      setCategoryFilter('All');
    }
  }, [searchParams]);

  const queryTool = searchParams.get('tool');
  if (queryTool && getToolById(queryTool)) {
    return <Navigate to={localePath(`/tools/${queryTool}`)} replace />;
  }

  const origin = typeof window !== 'undefined' ? window.location.origin.replace(/\/$/, '') : 'https://naviseo.org';
  const toolsJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: t.toolsUi.directoryTitle,
          description: t.toolsUi.directorySubtitle,
          url: `${origin}/${locale}/tools`,
        },
        buildBreadcrumbJsonLd(origin, [
          { name: t.nav.home, path: `/${locale}` },
          { name: t.nav.tools, path: `/${locale}/tools` },
        ]),
      ],
    }),
    [locale, origin, t.nav.home, t.nav.tools, t.toolsUi.directorySubtitle, t.toolsUi.directoryTitle]
  );

  usePageSeoMeta({
    title: t.toolsUi.directoryTitle,
    description: t.toolsUi.directorySubtitle,
    jsonLd: toolsJsonLd,
  });

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleCatalog = SEO_TOOLS_CATALOG.filter((item) => {
    const matchesCat =
      categoryFilter === 'All' ||
      item.category === categoryFilter ||
      Boolean(item.secondaryCategories?.includes(categoryFilter));
    if (!matchesCat) return false;
    if (!normalizedQuery) return true;
    return (
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.summary.toLowerCase().includes(normalizedQuery) ||
      item.id.toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div className="bg-[#F5EFE1] dark:bg-[#0B1120] min-h-screen py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <Breadcrumbs items={[{ label: t.nav.home, to: localePath('/') }, { label: t.nav.tools }]} />

        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 dark:text-white font-display tracking-tight">
            {SEO_TOOLS_CATALOG.length + 1} Free SEO Tools
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300">
            Fast, honest browser and live HTML checks with zero invented scores or sign-up walls.
          </p>
          <div className="relative max-w-xl mx-auto pt-2">
            <Search className="w-4 h-4 text-slate-400 absolute start-4 top-[calc(50%+4px)] -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${SEO_TOOLS_CATALOG.length + 1} tools...`}
              aria-label={`Search ${SEO_TOOLS_CATALOG.length + 1} SEO tools`}
              className="w-full ps-11 pe-10 h-12 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute end-3 top-[calc(50%+4px)] -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sticky Category Navigation Sidebar (collapsible row on mobile) */}
          <aside className="lg:col-span-3 lg:sticky lg:top-24 space-y-1">
            <p className="hidden lg:block px-3 pb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Categories
            </p>
            <div className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
              {(['All', ...TOOL_CATEGORY_ORDER] as const).map((cat) => {
                const count =
                  cat === 'All'
                    ? SEO_TOOLS_CATALOG.length
                    : SEO_TOOLS_CATALOG.filter(
                        (item) => item.category === cat || Boolean(item.secondaryCategories?.includes(cat))
                      ).length;
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategoryFilter(cat);
                      const next = new URLSearchParams(searchParams);
                      if (cat === 'All') next.delete('category');
                      else next.set('category', cat);
                      setSearchParams(next, { replace: true });
                    }}
                    className={`px-3 py-2 rounded-lg text-sm font-medium text-left whitespace-nowrap shrink-0 flex items-center justify-between gap-3 transition-colors cursor-pointer tabular-nums ${
                      active
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-400 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-[#E5D9BD] dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span>{cat === 'All' ? 'All tools' : translateToolCategory(cat, t)}</span>
                    <span className="text-xs text-slate-400 dark:text-slate-500">{count}</span>
                  </button>
                );
              })}
            </div>

            <div className="hidden lg:block mt-6 p-4 rounded-2xl bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 space-y-2.5">
              <p className="text-xs font-bold text-slate-900 dark:text-white">Flagship Analyzer</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Check titles, speed, links, schema, and crawlability all at once.
              </p>
              <Link
                to={localePath('/audit')}
                className="inline-flex items-center justify-center w-full h-10 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold transition-colors"
              >
                Run full site audit
              </Link>
            </div>
          </aside>

          {/* Clean 3-Column Tool Grid */}
          <div className="lg:col-span-9">
            {visibleCatalog.length === 0 ? (
              <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-10 text-center space-y-4">
                <p className="text-base font-semibold text-slate-900 dark:text-white">{t.toolsUi.noToolsMatch}</p>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('All');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                >
                  Show all tools
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {visibleCatalog.map((tool) => {
                  const overlap = OVERLAP_ADVANCED_LINK[tool.id];
                  const benefit = HONEST_TOOL_SUBTITLES[tool.id] ?? shortBenefitLine(tool.summary);
                  return (
                    <div
                      key={tool.id}
                      className="group bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 hover:border-[#1D4ED8] dark:hover:border-blue-500 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors"
                    >
                      <Link to={localePath(`/tools/${tool.id}`)} className="block space-y-2">
                        <Wrench className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400" aria-hidden="true" />
                        <h2 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 font-display leading-snug">
                          {tool.name}
                        </h2>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {benefit}
                        </p>
                      </Link>
                      <div className="pt-3 border-t border-[#EAE0C9] dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                        {overlap ? (
                          <Link
                            to={localePath(`/tools/${overlap.targetId}`)}
                            className="font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                          >
                            <span>{overlap.label}</span>
                            <ArrowRight className="w-3 h-3" aria-hidden="true" />
                          </Link>
                        ) : (
                          <Link
                            to={localePath(`/tools/${tool.id}`)}
                            className="font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                          >
                            <span>Use tool</span>
                            <ArrowRight className="w-3 h-3" aria-hidden="true" />
                          </Link>
                        )}
                        <span className="text-slate-500 dark:text-slate-400 font-medium">Free</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ToolDetailPage() {
  const { toolSlug } = useParams();
  const { locale, t, localePath } = useI18n();
  const tool = getToolById(toolSlug);
  const guideDetails = useMemo(() => (tool ? getToolGuideDetails(tool) : null), [tool]);
  const origin = typeof window !== 'undefined' ? window.location.origin.replace(/\/$/, '') : 'https://naviseo.org';

  const toolDetailJsonLd = useMemo(() => {
    if (!tool || !guideDetails) return undefined;
    const toolUrl = `${origin}/${locale}/tools/${tool.id}`;
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'SoftwareApplication',
          name: `${tool.name} – naviseo.org`,
          url: toolUrl,
          applicationCategory: 'SEOApplication',
          operatingSystem: 'Web',
          description: tool.metaDescription,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
          author: { '@type': 'Person', name: 'Naveed Afzal', url: `${origin}/${locale}/about` },
        },
        buildBreadcrumbJsonLd(origin, [
          { name: t.nav.home, path: `/${locale}` },
          { name: t.nav.tools, path: `/${locale}/tools` },
          { name: tool.name, path: `/${locale}/tools/${tool.id}` },
        ]),
        {
          '@type': 'FAQPage',
          mainEntity: (tool.id === 'backlink-checker' ? BACKLINK_CHECKER_FAQS : guideDetails.faqs).map((faq) => ({
            '@type': 'Question',
            name: faq.q,
            acceptedAnswer: { '@type': 'Answer', text: faq.a },
          })),
        },
      ],
    };
  }, [guideDetails, locale, origin, t.nav.home, t.nav.tools, tool]);

  usePageSeoMeta({
    title: tool ? tool.metaTitle : 'SEO Tool Not Found',
    description: tool ? tool.metaDescription : 'Explore 45 free SEO tools (SEO Checker + 44 dedicated tools) on naviseo.org.',
    noindex: !tool,
    jsonLd: toolDetailJsonLd,
  });

  if (!tool || !guideDetails) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-display">SEO Tool Not Found</h1>
        <Link to={localePath('/tools')} className="mt-4 inline-block text-sm font-semibold text-[#1D4ED8] dark:text-blue-400">
          {t.toolsUi.backToDirectory}
        </Link>
      </div>
    );
  }

  const currentIdx = SEO_TOOLS_CATALOG.findIndex((item) => item.id === tool.id);
  const prevTool = currentIdx > 0 ? SEO_TOOLS_CATALOG[currentIdx - 1] : SEO_TOOLS_CATALOG[SEO_TOOLS_CATALOG.length - 1];
  const nextTool = currentIdx < SEO_TOOLS_CATALOG.length - 1 ? SEO_TOOLS_CATALOG[currentIdx + 1] : SEO_TOOLS_CATALOG[0];

  const relatedArticles = tool.relatedBlogSlugs
    .map((slug) => getArticleBySlug(slug))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));
  const companions = tool.companionToolIds
    .map((id) => getToolById(id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  if (tool.id === 'backlink-checker') {
    return <BacklinkCheckerWorkspace />;
  }

  return (
    <div className="bg-[#F5EFE1] dark:bg-[#0B1120] min-h-screen py-10 sm:py-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Breadcrumbs
            items={[
              { label: t.nav.home, to: localePath('/') },
              { label: t.nav.tools, to: localePath('/tools') },
              { label: tool.name },
            ]}
          />
          <Link
            to={localePath('/tools')}
            className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.toolsUi.backToDirectory}</span>
          </Link>
        </div>

        {/* Tool Header & Working Workspace Immediately Above the Fold */}
        <section className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="border-b border-[#DFD3B8] dark:border-slate-800 pb-5 flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {translateToolCategory(tool.category, t)} · {tool.usesServerFetch ? t.toolsUi.liveFetchBadge : t.toolsUi.browserLocalBadge} · Free
              </p>
              <h1 className="mt-1.5 text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white font-display tracking-tight">
                {tool.name}
              </h1>
              <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
                {HONEST_TOOL_SUBTITLES[tool.id] ?? tool.summary}
              </p>
            </div>
            <Link
              to={localePath('/audit')}
              className="px-4 h-11 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start transition-colors"
            >
              <span>Run a full site audit — free</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {tool.id === 'meta-title-checker' ? (
            <div className="space-y-6">
              <PageCheckerEditor
                initialUrl="https://naviseo.org/"
                initialTitle="Free SEO Checker & 45 Technical Audit Tools | Naviseo"
                initialDescription="Inspect live HTML metadata, headings, broken links, canonical tags, and structured data free on naviseo.org with zero fake scores."
              />
              <ToolInteractiveWorkspace activeTool={tool} />
            </div>
          ) : (
            <ToolInteractiveWorkspace activeTool={tool} />
          )}
        </section>

        {/* Dedicated Usage & Site Impact Explanations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">
              {t.toolsUi.bestWayToUseTitle}: {tool.name}
            </h2>
            <ol className="space-y-3 text-sm text-slate-800 dark:text-slate-200">
              {tool.bestWayToUse.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-blue-400 mt-0.5 shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">
              {t.toolsUi.howItImprovesTitle}
            </h2>
            <ul className="space-y-3 text-sm text-slate-800 dark:text-slate-200">
              {tool.howItImprovesSite.map((benefit, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-1 shrink-0" />
                  <span className="leading-relaxed">{benefit}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Who Can Use This Tool */}
        <section className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">
            Who Can Use {tool.name}?
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm text-slate-800 dark:text-slate-200">
            {(tool.whoCanUse && tool.whoCanUse.length > 0
              ? tool.whoCanUse
              : [
                  'Website owners & bloggers running quick self-service checks without paid suites.',
                  'Technical SEO specialists verifying live page signals before and after deployments.',
                  'Developers auditing templates, status codes, and semantic HTML directly.',
                  'Agencies & freelancers preparing clear client audit summaries and next steps.',
                ]
            ).map((audience, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 leading-relaxed">
                {audience}
              </div>
            ))}
          </div>
        </section>

        {/* Example Input, Common Problems, Solutions & Limitations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">Worked Example &amp; Output Interpretation</h2>
            <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#1D4ED8] dark:text-blue-400">Example Input</p>
              <p className="mt-1 font-mono text-xs text-slate-900 dark:text-slate-100 whitespace-pre-wrap break-words">{guideDetails.exampleInput}</p>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">What the Output Shows</p>
              <p className="mt-1 text-sm text-slate-800 dark:text-slate-200 leading-relaxed">{guideDetails.exampleOutputExplanation}</p>
            </div>
            <div className="pt-3 border-t border-[#EAE0C9] dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400" />
                <span>Scope &amp; Technical Limitations</span>
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc list-inside">
                {guideDetails.limitations.map((lim, i) => (
                  <li key={i}>{lim}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">Common Problems &amp; Practical Fixes</h2>
            <div className="space-y-4">
              {guideDetails.commonProblems.map((item, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 space-y-1.5">
                  <p className="text-xs font-bold text-[#1D4ED8] dark:text-blue-400 flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <span>{item.problem}</span>
                  </p>
                  <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                    <strong className="text-emerald-800">Fix: </strong>
                    {item.solution}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Technical Specifications Reference Table */}
        <section className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 sm:p-8">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display mb-4">{t.toolsUi.specsTitle}</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono border border-[#D0C0A0] dark:border-slate-700">
              <thead className="bg-[#E8DEC5] dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-b border-[#D0C0A0] dark:border-slate-700">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Metric</th>
                  <th className="py-2.5 px-4 font-semibold">Target / Spec</th>
                  <th className="py-2.5 px-4 font-semibold">Engineering Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFD3B8] dark:divide-slate-800">
                {tool.specsTable.map((row) => (
                  <tr key={row.metric}>
                    <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-slate-100">{row.metric}</td>
                    <td className="py-2.5 px-4 text-[#1D4ED8] dark:text-blue-400">{row.target}</td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300 font-sans">{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Tool-Specific Frequently Asked Questions (matching FAQPage JSON-LD) */}
        <section className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[#1D4ED8] dark:text-blue-400" />
            <span>{tool.name} — Frequently Asked Questions</span>
          </h2>
          <div className="space-y-3">
            {guideDetails.faqs.map((faq, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{faq.q}</h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Related Guides & Companion Tools */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {companions.length > 0 && (
            <section className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">{t.toolsUi.companionToolsTitle}</h2>
              <div className="mt-4 space-y-3">
                {companions.map((comp) => (
                  <Link
                    key={comp.id}
                    to={localePath(`/tools/${comp.id}`)}
                    className="block p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 hover:border-[#C7B48E] dark:hover:border-slate-600"
                  >
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{comp.name}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{comp.summary}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {relatedArticles.length > 0 && (
            <section className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">{t.toolsUi.relatedGuidesTitle}</h2>
              <div className="mt-4 space-y-3">
                {relatedArticles.map((art) => (
                  <Link
                    key={art.slug}
                    to={localePath(`/blog/${art.slug}`)}
                    className="block p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 hover:border-[#C7B48E] dark:hover:border-slate-600"
                  >
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{locale === 'fr' ? art.frTitle : art.title}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
                      {locale === 'fr' ? art.frMetaDescription : art.metaDescription}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Companion Sister Platform Backlink */}
        <section className="bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#1D4ED8] dark:text-blue-400">Sister Platform</p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
              Need free static QR codes for your URLs, menus, GPS locations, or campaigns?
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              Visit 2QRCode, our companion free QR code generator for clean, permanent SVG and PNG codes.
            </p>
          </div>
          <a
            href="https://2qrcode.com"
            target="_blank"
            rel="noopener"
            className="px-4 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            <span>Open 2QRCode.com</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </section>

        {/* Seamless Prev / Next Tool Navigation */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <Link
            to={localePath(`/tools/${prevTool.id}`)}
            className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 hover:border-[#C7B48E] dark:hover:border-slate-600 rounded-2xl p-5 flex items-center justify-between gap-4 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#1D4ED8] dark:text-blue-400">{t.toolsUi.prevTool}</p>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{prevTool.name}</p>
            </div>
          </Link>
          <Link
            to={localePath(`/tools/${nextTool.id}`)}
            className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 hover:border-[#C7B48E] dark:hover:border-slate-600 rounded-2xl p-5 flex items-center justify-between gap-4 text-end transition-colors"
          >
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#1D4ED8] dark:text-blue-400">{t.toolsUi.nextTool}</p>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{nextTool.name}</p>
            </div>
            <ArrowRight className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
          </Link>
        </div>
      </div>
    </div>
  );
}
