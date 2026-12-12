import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Copy, Download, ExternalLink, Loader2, Search, X } from 'lucide-react';
import { getToolById, SEO_TOOLS_CATALOG, type SeoToolDef } from '../content/toolsCatalog.ts';
import { getArticleBySlug } from '../content/blogData.ts';
import { useI18n, usePageSeoMeta } from '../i18n/I18nContext.tsx';
import { translateToolCategory } from '../i18n/locales.ts';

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
      className="px-3 py-1.5 rounded-lg bg-[#F3EAD9] hover:bg-[#E7D8BE] border border-[#CBB89D] text-[#3D2516] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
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

function ToolInteractiveWorkspace({ activeTool }: { activeTool: SeoToolDef }) {
  const { t } = useI18n();
  const [inspectUrl, setInspectUrl] = useState('https://example.com');
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [inspectResult, setInspectResult] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    setInspectError(null);
    setInspectResult(null);
  }, [activeTool.id]);

  const runServerInspect = async (
    mode: 'robots' | 'sitemap' | 'redirects' | 'page_tags' | 'broken_links',
    overrideUrl?: string
  ) => {
    const target = overrideUrl ?? inspectUrl;
    if (overrideUrl) setInspectUrl(overrideUrl);
    setInspectLoading(true);
    setInspectError(null);
    setInspectResult(null);
    try {
      const res = await fetch('/api/tools/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, url: target }),
      });
      const rawBody = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(rawBody);
      } catch {
        throw new Error(`Inspection returned an unexpected non-JSON response (HTTP ${res.status}).`);
      }
      if (!res.ok) {
        throw new Error(typeof data.error === 'string' && data.error ? data.error : 'Failed to inspect URL.');
      }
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
      }
    } catch (err) {
      setInspectError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setInspectLoading(false);
    }
  };

  const [titleInput, setTitleInput] = useState('Technical SEO Audit Guide & Free Checker | amzseo.cn');
  const [descInput, setDescInput] = useState('Inspect live HTML metadata, headings, broken links, canonical tags, and structured data free on amzseo.cn with zero third-party APIs.');
  const [serpUrl, setSerpUrl] = useState('https://amzseo.cn/en/tools/serp-snippet-preview');
  const [rawText, setRawText] = useState('Search engine optimization starts with clean HTML structure, fast server responses, clear title tags, and accessible image alt attributes.');
  const [jsonLdInput, setJsonLdInput] = useState('{\n  "@context": "https://schema.org",\n  "@type": "WebApplication",\n  "name": "amzseo.cn"\n}');

  const [utmBase, setUtmBase] = useState('https://amzseo.cn/en/tools');
  const [utmSource, setUtmSource] = useState('newsletter');
  const [utmMedium, setUtmMedium] = useState('email');
  const [utmCampaign, setUtmCampaign] = useState('technical_audit_guide');
  const [slugTitle, setSlugTitle] = useState('How to Fix Missing Image Alt Text in 2026!');
  const [stripStopWords, setStripStopWords] = useState(true);
  const [sitemapUrlsText, setSitemapUrlsText] = useState('https://amzseo.cn/en\nhttps://amzseo.cn/en/tools\nhttps://amzseo.cn/en/blog');
  const [sitemapFreq, setSitemapFreq] = useState('weekly');
  const [robotsAgent, setRobotsAgent] = useState('*');
  const [robotsDisallow, setRobotsDisallow] = useState('/dashboard/\n/api/');
  const [robotsSitemap, setRobotsSitemap] = useState('https://amzseo.cn/sitemap.xml');
  const [kwListText, setKwListText] = useState('how to fix truncated meta title tags, https://amzseo.cn/en/tools/meta-title-checker, High\ncheck xml sitemap returning 404, https://amzseo.cn/en/tools/xml-sitemap-viewer, High\nvalidate json ld schema markup syntax, https://amzseo.cn/en/tools/schema-validator, Medium');
  const [outlineTopic, setOutlineTopic] = useState('Technical SEO Audit for E-commerce Websites');
  const [outlineIntent, setOutlineIntent] = useState<'how-to' | 'checklist' | 'comparison'>('how-to');
  const [outlineAudience, setOutlineAudience] = useState('E-commerce founders & developers');

  const wordMetrics = useMemo(() => {
    const trimmed = rawText.trim();
    const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
    const sentences = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0) : [];
    const paragraphs = trimmed ? trimmed.split(/\n+/).filter((p) => p.trim().length > 0) : [];
    const readingMins = Math.max(1, Math.ceil(words.length / 200));

    const stopWords = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'you', 'are', 'can', 'not', 'have', 'into', 'how', 'what', 'when', 'use']);
    const cleanWords = words.map((w) => w.toLowerCase().replace(/[^a-z0-9\u00C0-\u024F-]/gi, '')).filter((w) => w.length >= 2 && !stopWords.has(w));

    const freq = new Map<string, number>();
    for (const w of cleanWords) freq.set(w, (freq.get(w) ?? 0) + 1);

    const bigrams = new Map<string, number>();
    for (let i = 0; i < cleanWords.length - 1; i++) {
      const pair = `${cleanWords[i]} ${cleanWords[i + 1]}`;
      bigrams.set(pair, (bigrams.get(pair) ?? 0) + 1);
    }

    const total = Math.max(1, cleanWords.length);
    const topSingle = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([term, count]) => ({ term, count, pct: ((count / total) * 100).toFixed(1) }));
    const topBigrams = Array.from(bigrams.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([term, count]) => ({ term, count, pct: ((count / total) * 100).toFixed(1) }));

    return {
      wordCount: words.length,
      charCount: rawText.length,
      charNoSpaces: rawText.replace(/\s+/g, '').length,
      sentenceCount: sentences.length,
      paragraphCount: paragraphs.length,
      readingMins,
      topSingle,
      topBigrams,
    };
  }, [rawText]);

  const generatedUtmUrl = useMemo(() => {
    try {
      const u = new URL(utmBase.startsWith('http') ? utmBase : `https://${utmBase}`);
      if (utmSource.trim()) u.searchParams.set('utm_source', utmSource.trim());
      if (utmMedium.trim()) u.searchParams.set('utm_medium', utmMedium.trim());
      if (utmCampaign.trim()) u.searchParams.set('utm_campaign', utmCampaign.trim());
      return u.toString();
    } catch {
      return 'Enter a valid base URL (e.g. https://amzseo.cn/en/tools)';
    }
  }, [utmBase, utmSource, utmMedium, utmCampaign]);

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

  const generatedSitemapXml = useMemo(() => {
    const urls = sitemapUrlsText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => /^https?:\/\//i.test(l));
    const entries = urls
      .map(
        (u) =>
          `  <url>\n    <loc>${u.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</loc>\n    <changefreq>${sitemapFreq}</changefreq>\n  </url>`
      )
      .join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>`;
  }, [sitemapUrlsText, sitemapFreq]);

  const generatedRobotsTxt = useMemo(() => {
    const disallows = robotsDisallow
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((p) => `Disallow: ${p}`);
    return [
      `User-agent: ${robotsAgent || '*'}`,
      'Allow: /',
      ...disallows,
      robotsSitemap.trim() ? `Sitemap: ${robotsSitemap.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }, [robotsAgent, robotsDisallow, robotsSitemap]);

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

  const renderServerFetchBar = (
    mode: 'robots' | 'sitemap' | 'redirects' | 'page_tags' | 'broken_links',
    buttonLabel: string
  ) => (
    <div className="mb-6">
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="url"
          value={inspectUrl}
          onChange={(e) => setInspectUrl(e.target.value)}
          placeholder="https://example.com"
          aria-label="Target URL to inspect"
          className="flex-1 px-4 py-2.5 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6B442A] text-[#2A180D]"
        />
        <button
          type="button"
          onClick={() => runServerInspect(mode)}
          disabled={inspectLoading}
          className="px-5 py-2.5 rounded-lg bg-[#3D2516] hover:bg-[#53321E] disabled:bg-[#9C7A63] text-[#FFFDF8] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {inspectLoading && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{inspectLoading ? 'Fetching...' : buttonLabel}</span>
        </button>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-[#6B442A] font-medium">{t.toolsUi.quickSampleLabel}</span>
        {['https://fixpdf.org', 'https://2qrcode.com', 'https://example.com'].map((sample) => (
          <button
            key={sample}
            type="button"
            disabled={inspectLoading}
            onClick={() => runServerInspect(mode, sample)}
            className="px-2.5 py-1 rounded-md bg-[#F3EAD9] hover:bg-[#E7D8BE] border border-[#CBB89D] text-[#3D2516] font-mono text-[11px] font-semibold cursor-pointer transition-colors"
          >
            {sample.replace('https://', '')}
          </button>
        ))}
      </div>
      {inspectError && (
        <div className="mt-3 p-3 rounded-lg bg-red-50 border border-red-300 text-xs text-red-900">
          {inspectError}
        </div>
      )}
    </div>
  );

  return (
    <div>
      {activeTool.id === 'meta-title-checker' && (
        <div className="space-y-5">
          {renderServerFetchBar('page_tags', 'Fetch Live Page Title')}
          {inspectResult && typeof inspectResult.title === 'string' && (
            <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] text-sm">
              <p className="text-xs text-[#6B442A]">Fetched from {String(inspectResult.finalUrl)}</p>
              <p className="mt-1 font-semibold text-[#2A180D]">{inspectResult.title || '(No title found)'}</p>
              <p className="mt-1 text-xs tabular-nums text-[#5C3D2E]">{inspectResult.title.length} characters</p>
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-[#2A180D] mb-2">Test or Draft a Title Tag</label>
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              className="w-full px-4 py-2.5 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6B442A]"
            />
            <div className="mt-2 flex items-center justify-between text-xs tabular-nums">
              <span className={titleInput.length >= 30 && titleInput.length <= 60 ? 'text-emerald-700 font-semibold' : 'text-[#92400E] font-semibold'}>
                {titleInput.length} / 60 characters ({titleInput.length < 30 ? 'Too short' : titleInput.length > 60 ? 'May truncate' : 'Ideal range'})
              </span>
              <CopyButton text={`<title>${titleInput}</title>`} label="Copy HTML" />
            </div>
          </div>
        </div>
      )}

      {activeTool.id === 'meta-description-checker' && (
        <div className="space-y-5">
          {renderServerFetchBar('page_tags', 'Fetch Live Meta Description')}
          {inspectResult && typeof inspectResult.description === 'string' && (
            <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] text-sm">
              <p className="text-xs text-[#6B442A]">Fetched from {String(inspectResult.finalUrl)}</p>
              <p className="mt-1 text-[#2A180D]">{inspectResult.description || '(No meta description found)'}</p>
              <p className="mt-1 text-xs tabular-nums text-[#5C3D2E]">{inspectResult.description.length} characters</p>
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-[#2A180D] mb-2">Draft Meta Description</label>
            <textarea
              rows={3}
              value={descInput}
              onChange={(e) => setDescInput(e.target.value)}
              className="w-full px-4 py-2.5 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6B442A]"
            />
            <div className="mt-2 flex items-center justify-between text-xs tabular-nums">
              <span className={descInput.length >= 120 && descInput.length <= 160 ? 'text-emerald-700 font-semibold' : 'text-[#92400E] font-semibold'}>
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
            <div className="p-5 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] space-y-2">
              <p className="text-sm font-semibold text-[#2A180D] tabular-nums">
                Found {inspectResult.h1s.length} H1 heading(s) on {String(inspectResult.finalUrl)}
              </p>
              {inspectResult.h1s.length === 0 ? (
                <p className="text-xs text-red-700">No H1 heading detected on this page.</p>
              ) : (
                <ul className="space-y-1.5 text-sm text-[#2A180D]">
                  {(inspectResult.h1s as string[]).map((h, i) => (
                    <li key={i} className="font-mono text-xs bg-[#FFFDF8] p-2.5 rounded-lg border border-[#CBB89D]">
                      H1 #{i + 1}: {h}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {(activeTool.id === 'word-counter' || activeTool.id === 'keyword-density') && (
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-[#2A180D] mb-2">Paste Article or Page Copy</label>
            <textarea
              rows={7}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="w-full px-4 py-3 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6B442A]"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums">
            {[
              { label: 'Words', val: wordMetrics.wordCount },
              { label: 'Characters', val: wordMetrics.charCount },
              { label: 'No Spaces', val: wordMetrics.charNoSpaces },
              { label: 'Sentences', val: wordMetrics.sentenceCount },
              { label: 'Read Time', val: `${wordMetrics.readingMins} min` },
            ].map((stat) => (
              <div key={stat.label} className="p-3.5 rounded-xl bg-[#FAF5EC] border border-[#CBB89D]">
                <p className="text-xs text-[#6B442A]">{stat.label}</p>
                <p className="mt-1 text-xl font-bold text-[#2A180D] font-display">{stat.val}</p>
              </div>
            ))}
          </div>
          {activeTool.id === 'keyword-density' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-[#CBB89D] rounded-xl p-4 bg-[#FAF5EC]">
                <h3 className="text-sm font-semibold text-[#2A180D] mb-3">Top Single Terms</h3>
                <div className="space-y-2 text-xs tabular-nums">
                  {wordMetrics.topSingle.map((row) => (
                    <div key={row.term} className="flex justify-between py-1 border-b border-[#E7D8BE]">
                      <span className="font-medium text-[#2A180D]">{row.term}</span>
                      <span className="text-[#5C3D2E]">{row.count} ({row.pct}%)</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="border border-[#CBB89D] rounded-xl p-4 bg-[#FAF5EC]">
                <h3 className="text-sm font-semibold text-[#2A180D] mb-3">Top 2-Word Phrases</h3>
                <div className="space-y-2 text-xs tabular-nums">
                  {wordMetrics.topBigrams.map((row) => (
                    <div key={row.term} className="flex justify-between py-1 border-b border-[#E7D8BE]">
                      <span className="font-medium text-[#2A180D]">{row.term}</span>
                      <span className="text-[#5C3D2E]">{row.count} ({row.pct}%)</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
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
              <div className="text-xs text-[#5C3D2E] tabular-nums">
                Status: HTTP {String(inspectResult.status)} · URL: {String(inspectResult.url)} · Sitemaps: {Array.isArray(inspectResult.sitemaps) ? inspectResult.sitemaps.length : 0}
              </div>
              <pre className="p-4 rounded-xl bg-[#26160C] text-[#FAF5EC] text-xs font-mono overflow-x-auto max-h-96">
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
              <p className="text-sm font-semibold text-[#2A180D] tabular-nums">
                Parsed {String(inspectResult.totalUrlsParsed)} URL(s) from {String(inspectResult.url)}
              </p>
              <div className="max-h-80 overflow-y-auto border border-[#CBB89D] rounded-xl divide-y divide-[#E7D8BE] text-xs font-mono bg-[#FAF5EC]">
                {(inspectResult.urls as string[]).map((u, idx) => (
                  <div key={idx} className="px-4 py-2 flex items-center justify-between gap-3">
                    <span className="truncate text-[#2A180D]">{u}</span>
                    <a href={u} target="_blank" rel="noopener noreferrer" className="text-[#6B442A] shrink-0">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTool.id === 'canonical-checker' && (
        <div>
          {renderServerFetchBar('page_tags', 'Check Canonical URL')}
          {inspectResult && typeof inspectResult.finalUrl === 'string' && (
            <div className="p-5 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] space-y-2 text-sm">
              <p><span className="text-[#6B442A]">Inspected URL:</span> <span className="font-mono text-xs">{String(inspectResult.finalUrl)}</span></p>
              <p><span className="text-[#6B442A]">Declared Canonical:</span> <span className="font-mono text-xs font-semibold text-[#2A180D]">{String(inspectResult.canonical || 'Missing')}</span></p>
            </div>
          )}
        </div>
      )}

      {activeTool.id === 'open-graph-checker' && (
        <div>
          {renderServerFetchBar('page_tags', 'Inspect Open Graph Tags')}
          {inspectResult && inspectResult.og && typeof inspectResult.og === 'object' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] space-y-2 text-xs">
                {Object.entries(inspectResult.og as Record<string, string>).map(([k, v]) => (
                  <p key={k}><strong className="text-[#2A180D]">og:{k}:</strong> <span className="text-[#5C3D2E] break-all">{v || 'Missing'}</span></p>
                ))}
              </div>
              <div className="border-2 border-[#6B442A] rounded-xl overflow-hidden bg-[#FFFDF8]">
                <div className="p-4">
                  <p className="text-[11px] text-[#6B442A] uppercase">{String(inspectResult.finalUrl)}</p>
                  <p className="mt-1 font-bold text-[#2A180D] text-sm">{(inspectResult.og as Record<string, string>).title || 'No og:title'}</p>
                  <p className="mt-1 text-xs text-[#5C3D2E] line-clamp-2">{(inspectResult.og as Record<string, string>).description || 'No og:description'}</p>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {activeTool.id === 'schema-validator' && (
        <div className="space-y-5">
          {renderServerFetchBar('page_tags', 'Extract JSON-LD from URL')}
          {inspectResult && Array.isArray(inspectResult.jsonLd) && (
            <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] text-xs">
              <p className="font-semibold text-[#2A180D]">Found {inspectResult.jsonLd.length} JSON-LD script block(s) on live URL.</p>
              {inspectResult.jsonLd.length > 0 && (
                <button
                  type="button"
                  onClick={() => setJsonLdInput(String((inspectResult.jsonLd as string[])[0]))}
                  className="mt-2 px-3 py-1.5 rounded-lg bg-[#FFFDF8] border border-[#6B442A] text-[#3D2516] font-semibold cursor-pointer"
                >
                  Load Block #1 into Validator
                </button>
              )}
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-[#2A180D] mb-2">JSON-LD Markup</label>
            <textarea
              rows={6}
              value={jsonLdInput}
              onChange={(e) => setJsonLdInput(e.target.value)}
              className="w-full px-4 py-3 text-xs font-mono bg-[#FFFDF8] border border-[#6B442A] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6B442A]"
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
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D2516] mb-1">Page Title ({titleInput.length} chars)</label>
              <input type="text" value={titleInput} onChange={(e) => setTitleInput(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D2516] mb-1">Display URL</label>
              <input type="text" value={serpUrl} onChange={(e) => setSerpUrl(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D2516] mb-1">Meta Description ({descInput.length} chars)</label>
              <textarea rows={2} value={descInput} onChange={(e) => setDescInput(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-lg" />
            </div>
          </div>
          <div className="p-5 rounded-xl border-2 border-[#6B442A] bg-white max-w-2xl">
            <p className="text-xs text-[#6B442A] mb-2">Search Snippet Preview</p>
            <p className="text-xs text-slate-700 truncate">{serpUrl}</p>
            <p className="text-lg text-blue-800 font-medium leading-snug mt-0.5">
              {titleInput.length > 60 ? titleInput.slice(0, 57) + '...' : titleInput}
            </p>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              {descInput.length > 160 ? descInput.slice(0, 157) + '...' : descInput}
            </p>
          </div>
        </div>
      )}

      {activeTool.id === 'redirect-checker' && (
        <div>
          {renderServerFetchBar('redirects', 'Trace Redirects')}
          {inspectResult && typeof inspectResult.finalUrl === 'string' && (
            <div className="space-y-3 text-xs">
              <p className="text-sm font-semibold text-[#2A180D]">
                Final URL: {String(inspectResult.finalUrl)} (HTTP {String(inspectResult.finalStatus)} · {String(inspectResult.responseTimeMs)} ms)
              </p>
              {Array.isArray(inspectResult.hops) && inspectResult.hops.length > 0 ? (
                <div className="space-y-2">
                  {(inspectResult.hops as Array<{ url: string; status: number }>).map((hop, i) => (
                    <div key={i} className="p-3 rounded-lg bg-[#FAF5EC] border border-[#CBB89D] font-mono">
                      Hop {i + 1}: HTTP {hop.status} — {hop.url}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[#5C3D2E]">Direct 200 response with 0 redirect hops.</p>
              )}
            </div>
          )}
        </div>
      )}

      {activeTool.id === 'broken-link-checker' && (
        <div>
          {renderServerFetchBar('broken_links', 'Scan Sampled Page Links')}
          {inspectResult && Array.isArray(inspectResult.results) && (
            <div className="overflow-x-auto border border-[#6B442A] rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF5EC] border-b border-[#CBB89D] text-[#3D2516]">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">URL</th>
                    <th className="py-2.5 px-4 font-semibold">Scope</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7D8BE]">
                  {(inspectResult.results as Array<{ url: string; internal: boolean; httpStatus: number | null; state: string; note?: string }>).map((r, i) => (
                    <tr key={i}>
                      <td className="py-2.5 px-4 font-mono max-w-xs truncate">{r.url}</td>
                      <td className="py-2.5 px-4">{r.internal ? 'Internal' : 'External'}</td>
                      <td className="py-2.5 px-4 text-right font-semibold tabular-nums">
                        {r.state === 'ok' && <span className="text-emerald-700">OK ({r.httpStatus})</span>}
                        {r.state === 'broken' && <span className="text-red-700">Broken ({r.httpStatus})</span>}
                        {r.state === 'unverified' && <span className="text-[#6B442A]">{r.note || 'Unverified'}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTool.id === 'image-alt-checker' && (
        <div>
          {renderServerFetchBar('page_tags', 'Inspect Images on Page')}
          {inspectResult && Array.isArray(inspectResult.images) && (
            <div className="overflow-x-auto border border-[#6B442A] rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF5EC] border-b border-[#CBB89D] text-[#3D2516]">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Image Src</th>
                    <th className="py-2.5 px-4 font-semibold">Alt Text</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Size Attrs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7D8BE]">
                  {(inspectResult.images as Array<{ src: string; alt: string | null; width: string; height: string }>).map((img, i) => (
                    <tr key={i}>
                      <td className="py-2.5 px-4 font-mono max-w-xs truncate">{img.src}</td>
                      <td className="py-2.5 px-4">
                        {img.alt === null ? <span className="text-red-700 font-semibold">Missing alt</span> : img.alt === '' ? <span className="text-[#6B442A]">Empty alt=""</span> : img.alt}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums">{img.width && img.height ? `${img.width}×${img.height}` : 'Missing'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTool.id === 'utm-url-builder' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#3D2516] mb-1">Destination URL</label>
              <input type="url" value={utmBase} onChange={(e) => setUtmBase(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D2516] mb-1">utm_source</label>
              <input type="text" value={utmSource} onChange={(e) => setUtmSource(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D2516] mb-1">utm_medium</label>
              <input type="text" value={utmMedium} onChange={(e) => setUtmMedium(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-lg" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#3D2516] mb-1">utm_campaign</label>
              <input type="text" value={utmCampaign} onChange={(e) => setUtmCampaign(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-lg" />
            </div>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] flex items-center justify-between gap-4">
            <span className="font-mono text-xs text-[#2A180D] break-all">{generatedUtmUrl}</span>
            <CopyButton text={generatedUtmUrl} />
          </div>
        </div>
      )}

      {activeTool.id === 'slug-generator' && (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#3D2516] mb-1">Page or Article Title</label>
            <input type="text" value={slugTitle} onChange={(e) => setSlugTitle(e.target.value)} className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-lg" />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-[#3D2516] cursor-pointer">
            <input type="checkbox" checked={stripStopWords} onChange={(e) => setStripStopWords(e.target.checked)} />
            <span>Remove common English stop words</span>
          </label>
          <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] flex items-center justify-between gap-4">
            <span className="font-mono text-sm font-semibold text-[#92400E]">/{generatedSlug}</span>
            <CopyButton text={generatedSlug} />
          </div>
        </div>
      )}

      {activeTool.id === 'xml-sitemap-generator' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-[#3D2516] mb-1">One Canonical URL per Line</label>
              <textarea rows={4} value={sitemapUrlsText} onChange={(e) => setSitemapUrlsText(e.target.value)} className="w-full px-3.5 py-2 text-xs font-mono bg-[#FFFDF8] border border-[#6B442A] rounded-lg" />
            </div>
            <div className="w-40">
              <label className="block text-xs font-semibold text-[#3D2516] mb-1">Changefreq</label>
              <select value={sitemapFreq} onChange={(e) => setSitemapFreq(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-lg">
                <option value="daily">daily</option>
                <option value="weekly">weekly</option>
                <option value="monthly">monthly</option>
              </select>
            </div>
          </div>
          <pre className="p-4 rounded-xl bg-[#26160C] text-[#FAF5EC] text-xs font-mono overflow-x-auto">{generatedSitemapXml}</pre>
          <div className="flex items-center gap-3">
            <CopyButton text={generatedSitemapXml} label="Copy XML" />
            <button
              type="button"
              onClick={() => downloadTextFile('sitemap.xml', generatedSitemapXml, 'application/xml')}
              className="px-3.5 py-1.5 rounded-lg bg-[#3D2516] text-[#FFFDF8] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download sitemap.xml</span>
            </button>
          </div>
        </div>
      )}

      {activeTool.id === 'robots-txt-generator' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D2516] mb-1">User-agent</label>
              <input type="text" value={robotsAgent} onChange={(e) => setRobotsAgent(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D2516] mb-1">Sitemap URL</label>
              <input type="text" value={robotsSitemap} onChange={(e) => setRobotsSitemap(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-lg" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#3D2516] mb-1">Disallowed Paths (one per line)</label>
              <textarea rows={3} value={robotsDisallow} onChange={(e) => setRobotsDisallow(e.target.value)} className="w-full px-3.5 py-2 text-xs font-mono bg-[#FFFDF8] border border-[#6B442A] rounded-lg" />
            </div>
          </div>
          <pre className="p-4 rounded-xl bg-[#26160C] text-[#FAF5EC] text-xs font-mono">{generatedRobotsTxt}</pre>
          <div className="flex items-center gap-3">
            <CopyButton text={generatedRobotsTxt} label="Copy robots.txt" />
            <button
              type="button"
              onClick={() => downloadTextFile('robots.txt', generatedRobotsTxt)}
              className="px-3.5 py-1.5 rounded-lg bg-[#3D2516] text-[#FFFDF8] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download robots.txt</span>
            </button>
          </div>
        </div>
      )}

      {activeTool.id === 'keyword-tracking-template' && (
        <div className="space-y-4">
          <p className="text-xs text-[#5C3D2E]">
            Generates a clean CSV spreadsheet template for tracking keyword targets alongside your Google Search Console exports (no third-party ranking APIs required).
          </p>
          <div>
            <label className="block text-xs font-semibold text-[#3D2516] mb-1">Entries (Keyword, Target URL, Priority per line)</label>
            <textarea rows={4} value={kwListText} onChange={(e) => setKwListText(e.target.value)} className="w-full px-3.5 py-2 text-xs font-mono bg-[#FFFDF8] border border-[#6B442A] rounded-lg" />
          </div>
          <pre className="p-4 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] text-xs font-mono overflow-x-auto">{generatedCsvTemplate}</pre>
          <div className="flex items-center gap-3">
            <CopyButton text={generatedCsvTemplate} label="Copy CSV" />
            <button
              type="button"
              onClick={() => downloadTextFile('keyword-tracking-template.csv', generatedCsvTemplate, 'text/csv')}
              className="px-3.5 py-1.5 rounded-lg bg-[#3D2516] text-[#FFFDF8] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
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
              <label className="block text-xs font-semibold text-[#3D2516] mb-1">Primary Topic</label>
              <input type="text" value={outlineTopic} onChange={(e) => setOutlineTopic(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D2516] mb-1">Format Template</label>
              <select value={outlineIntent} onChange={(e) => setOutlineIntent(e.target.value as 'how-to' | 'checklist' | 'comparison')} className="w-full px-3 py-2 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-lg">
                <option value="how-to">How-To Guide</option>
                <option value="checklist">Audit Checklist</option>
                <option value="comparison">Comparison Guide</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-[#3D2516] mb-1">Target Audience</label>
              <input type="text" value={outlineAudience} onChange={(e) => setOutlineAudience(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-lg" />
            </div>
          </div>
          <div className="p-5 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] space-y-3">
            <p className="text-base font-bold text-[#2A180D] font-display">H1: {generatedOutline.h1}</p>
            {generatedOutline.sections.map((sec, idx) => (
              <div key={idx} className="ps-3 border-s-2 border-[#6B442A] space-y-1">
                <p className="text-sm font-semibold text-[#3D2516]">H2: {sec.h2}</p>
                {sec.h3s.map((sub, j) => (
                  <p key={j} className="text-xs text-[#5C3D2E] ps-4">H3: {sub}</p>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function ToolsPage() {
  const { t, localePath } = useI18n();
  const [searchParams] = useSearchParams();
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'Metadata' | 'Technical' | 'Content' | 'Generators'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const queryTool = searchParams.get('tool');
  if (queryTool && getToolById(queryTool)) {
    return <Navigate to={localePath(`/tools/${queryTool}`)} replace />;
  }

  usePageSeoMeta({
    title: t.toolsUi.directoryTitle,
    description: t.toolsUi.directorySubtitle,
  });

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleCatalog = SEO_TOOLS_CATALOG.filter((item) => {
    const matchesCat = categoryFilter === 'All' || item.category === categoryFilter;
    if (!matchesCat) return false;
    if (!normalizedQuery) return true;
    return (
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.summary.toLowerCase().includes(normalizedQuery) ||
      item.id.toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div className="bg-[#FAF5EC] min-h-screen py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#2A180D] font-display tracking-tight">
            {t.toolsUi.directoryTitle}
          </h1>
          <p className="mt-3 text-base text-[#5C3D2E]">
            {t.toolsUi.directorySubtitle}
          </p>
        </div>

        {/* Smooth Search + Category Filter Bar */}
        <div className="mt-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F3EAD9] border border-[#CBB89D] rounded-xl w-fit">
            {(['All', 'Metadata', 'Technical', 'Content', 'Generators'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat ? 'bg-[#3D2516] text-[#FFFDF8] shadow-sm' : 'text-[#5C3D2E] hover:text-[#2A180D]'
                }`}
              >
                {cat === 'All' ? t.toolsUi.allCategories : translateToolCategory(cat, t)}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[#6B442A] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.toolsUi.searchPlaceholder}
              aria-label={t.toolsUi.searchPlaceholder}
              className="w-full ps-10 pe-9 py-2.5 text-sm bg-[#FFFDF8] border border-[#6B442A] rounded-xl text-[#2A180D] placeholder:text-[#8B6A55] focus:outline-none focus:ring-2 focus:ring-[#6B442A]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute end-3 top-1/2 -translate-y-1/2 text-[#6B442A] hover:text-[#2A180D] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Highlighted Tools Directory Grid with Chocolate Borders */}
        {visibleCatalog.length === 0 ? (
          <div className="mt-10 bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-10 text-center space-y-4">
            <p className="text-base font-semibold text-[#2A180D]">{t.toolsUi.noToolsMatch}</p>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('All');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-lg bg-[#3D2516] text-[#FFFDF8] text-xs font-semibold cursor-pointer"
            >
              {t.toolsUi.allCategories}
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleCatalog.map((tool, index) => (
              <Link
                key={tool.id}
                to={localePath(`/tools/${tool.id}`)}
                className="group bg-[#FFFDF8] border-2 border-[#6B442A] hover:border-[#3D2516] rounded-2xl p-6 flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5"
              >
                <div>
                  <p className="text-xs font-medium text-[#92400E]">
                    {String(index + 1).padStart(2, '0')} · {translateToolCategory(tool.category, t)} ·{' '}
                    {tool.usesServerFetch ? t.toolsUi.liveFetchBadge : t.toolsUi.browserLocalBadge}
                  </p>
                  <h2 className="mt-2 text-xl font-bold text-[#2A180D] group-hover:text-[#92400E] font-display">
                    {tool.name}
                  </h2>
                  <p className="mt-2 text-sm text-[#5C3D2E] leading-relaxed">{tool.summary}</p>
                </div>
                <div className="mt-5 pt-4 border-t border-[#E7D8BE] flex items-center justify-between text-xs font-semibold text-[#3D2516]">
                  <span className="font-mono truncate">/tools/{tool.id}</span>
                  <span className="inline-flex items-center gap-1 shrink-0 text-[#92400E]">
                    {t.toolsUi.launchTool} <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ToolDetailPage() {
  const { toolSlug } = useParams();
  const { locale, t, localePath } = useI18n();
  const tool = getToolById(toolSlug);

  usePageSeoMeta({
    title: tool ? tool.metaTitle : 'SEO Tool Not Found',
    description: tool ? tool.metaDescription : 'Explore 20 dedicated SEO tools on amzseo.cn.',
    jsonLd: tool
      ? {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: `${tool.name} – amzseo.cn`,
          url: `${window.location.origin}/${locale}/tools/${tool.id}`,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'All',
          description: tool.metaDescription,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
        }
      : undefined,
  });

  if (!tool) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <h1 className="text-2xl font-bold text-[#2A180D] font-display">SEO Tool Not Found</h1>
        <Link to={localePath('/tools')} className="mt-4 inline-block text-sm font-semibold text-[#92400E]">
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

  return (
    <div className="bg-[#FAF5EC] min-h-screen py-10 sm:py-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <nav aria-label="Breadcrumb" className="text-xs text-[#6B442A] flex flex-wrap items-center gap-2">
            <Link to={localePath('/')} className="hover:text-[#2A180D]">{t.nav.home}</Link>
            <span>/</span>
            <Link to={localePath('/tools')} className="hover:text-[#2A180D]">{t.nav.tools}</Link>
            <span>/</span>
            <span className="text-[#2A180D] font-semibold">{tool.name}</span>
          </nav>
          <Link
            to={localePath('/tools')}
            className="text-xs font-semibold text-[#92400E] hover:text-[#2A180D] inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.toolsUi.backToDirectory}</span>
          </Link>
        </div>

        {/* Tool Header & Interactive Workspace */}
        <section className="bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="border-b border-[#E7D8BE] pb-5">
            <p className="text-xs font-semibold text-[#92400E]">
              {translateToolCategory(tool.category, t)} · {tool.usesServerFetch ? t.toolsUi.liveFetchBadge : t.toolsUi.browserLocalBadge}
            </p>
            <h1 className="mt-1.5 text-3xl sm:text-4xl font-bold text-[#2A180D] font-display tracking-tight">
              {tool.name}
            </h1>
            <p className="mt-2 text-base text-[#5C3D2E]">{tool.summary}</p>
            <p className="mt-2 text-xs text-[#6B442A]">{tool.executionNote}</p>
          </div>

          <ToolInteractiveWorkspace activeTool={tool} />
        </section>

        {/* Dedicated Usage & Site Impact Explanations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-bold text-[#2A180D] font-display">
              {t.toolsUi.bestWayToUseTitle}: {tool.name}
            </h2>
            <ol className="space-y-3 text-sm text-[#3D2516]">
              {tool.bestWayToUse.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="font-mono text-xs font-bold text-[#92400E] mt-0.5 shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-bold text-[#2A180D] font-display">
              {t.toolsUi.howItImprovesTitle}
            </h2>
            <ul className="space-y-3 text-sm text-[#3D2516]">
              {tool.howItImprovesSite.map((benefit, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-1 shrink-0" />
                  <span className="leading-relaxed">{benefit}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Technical Specifications Reference Table */}
        <section className="bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 sm:p-8">
          <h2 className="text-xl font-bold text-[#2A180D] font-display mb-4">{t.toolsUi.specsTitle}</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono border border-[#6B442A]">
              <thead className="bg-[#F3EAD9] text-[#2A180D] border-b border-[#6B442A]">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Metric</th>
                  <th className="py-2.5 px-4 font-semibold">Target / Spec</th>
                  <th className="py-2.5 px-4 font-semibold">Engineering Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7D8BE]">
                {tool.specsTable.map((row) => (
                  <tr key={row.metric}>
                    <td className="py-2.5 px-4 font-semibold text-[#2A180D]">{row.metric}</td>
                    <td className="py-2.5 px-4 text-[#92400E]">{row.target}</td>
                    <td className="py-2.5 px-4 text-[#5C3D2E] font-sans">{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Related Guides & Companion Tools */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {companions.length > 0 && (
            <section className="bg-[#FFFDF8] border border-[#CBB89D] rounded-2xl p-6">
              <h2 className="text-lg font-bold text-[#2A180D] font-display">{t.toolsUi.companionToolsTitle}</h2>
              <div className="mt-4 space-y-3">
                {companions.map((comp) => (
                  <Link
                    key={comp.id}
                    to={localePath(`/tools/${comp.id}`)}
                    className="block p-3.5 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] hover:border-[#6B442A]"
                  >
                    <p className="text-sm font-bold text-[#2A180D]">{comp.name}</p>
                    <p className="text-xs text-[#5C3D2E] mt-0.5">{comp.summary}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {relatedArticles.length > 0 && (
            <section className="bg-[#FFFDF8] border border-[#CBB89D] rounded-2xl p-6">
              <h2 className="text-lg font-bold text-[#2A180D] font-display">{t.toolsUi.relatedGuidesTitle}</h2>
              <div className="mt-4 space-y-3">
                {relatedArticles.map((art) => (
                  <Link
                    key={art.slug}
                    to={localePath(`/blog/${art.slug}`)}
                    className="block p-3.5 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] hover:border-[#6B442A]"
                  >
                    <p className="text-sm font-bold text-[#2A180D]">{locale === 'fr' ? art.frTitle : art.title}</p>
                    <p className="text-xs text-[#5C3D2E] mt-0.5 line-clamp-2">
                      {locale === 'fr' ? art.frMetaDescription : art.metaDescription}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Seamless Prev / Next Tool Navigation */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <Link
            to={localePath(`/tools/${prevTool.id}`)}
            className="bg-[#FFFDF8] border-2 border-[#CBB89D] hover:border-[#6B442A] rounded-2xl p-5 flex items-center justify-between gap-4 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#92400E] shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B442A]">{t.toolsUi.prevTool}</p>
              <p className="text-sm font-bold text-[#2A180D] truncate">{prevTool.name}</p>
            </div>
          </Link>
          <Link
            to={localePath(`/tools/${nextTool.id}`)}
            className="bg-[#FFFDF8] border-2 border-[#CBB89D] hover:border-[#6B442A] rounded-2xl p-5 flex items-center justify-between gap-4 text-end transition-colors"
          >
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B442A]">{t.toolsUi.nextTool}</p>
              <p className="text-sm font-bold text-[#2A180D] truncate">{nextTool.name}</p>
            </div>
            <ArrowRight className="w-4 h-4 text-[#92400E] shrink-0" />
          </Link>
        </div>
      </div>
    </div>
  );
}
