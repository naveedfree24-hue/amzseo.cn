import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Check, Copy, Download, Plus, Trash2 } from 'lucide-react';

export type ToolInspectMode =
  | 'robots'
  | 'sitemap'
  | 'redirects'
  | 'page_tags'
  | 'broken_links'
  | 'headers'
  | 'links';

interface ExtendedWorkspaceProps {
  toolId: string;
  renderServerFetchBar: (mode: ToolInspectMode, buttonLabel: string) => ReactNode;
  inspectResult: Record<string, unknown> | null;
}

function LocalCopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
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

function downloadFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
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

function escapeHtmlAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXml(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function countWordSyllables(rawWord: string): number {
  const word = rawWord.toLowerCase().replace(/[^a-z]/g, '');
  if (!word) return 0;
  if (word.length <= 3) return 1;
  const trimmed = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const matches = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, matches ? matches.length : 1);
}

const SAMPLE_READABILITY_TEXT = `Search engine optimization works best when engineering clarity and plain writing go hand in hand. Every public landing page should return a clean HTTP 200 status code, declare one self-referencing canonical URL, and present a clear primary headline.

Short paragraphs make technical guides much easier to read on mobile phones. When writers break long explanations into focused steps, visitors finish the guide faster and search engines extract accurate answers cleanly.`;

export function ExtendedSeoToolsWorkspace({
  toolId,
  renderServerFetchBar,
  inspectResult,
}: ExtendedWorkspaceProps) {
  // 1. Header filter state
  const [headerFilter, setHeaderFilter] = useState('');

  // 2. Link extractor filter state
  const [linkScope, setLinkScope] = useState<'all' | 'internal' | 'external' | 'nofollow'>('all');
  const [linkSearch, setLinkSearch] = useState('');

  // 3. FAQ Schema state
  const [faqRows, setFaqRows] = useState<Array<{ question: string; answer: string }>>([
    {
      question: 'How long should an SEO title tag be?',
      answer: 'Google has no fixed character limit and truncates titles by available display width. Keep titles descriptive, unique, and place important words early—targeting roughly 50–60 characters is helpful editorial guidance to avoid cutoffs.',
    },
    {
      question: 'Does FAQPage JSON-LD need to match visible page text?',
      answer: 'Yes. Every question and answer included in your FAQPage structured data must appear visibly in the rendered page HTML.',
    },
  ]);

  // 4. Article Schema state
  const [articleType, setArticleType] = useState<'Article' | 'BlogPosting' | 'NewsArticle'>('BlogPosting');
  const [articleHeadline, setArticleHeadline] = useState('How to Audit Technical SEO Errors Without Paid APIs');
  const [articleDesc, setArticleDesc] = useState(
    'Step-by-step workflow to inspect canonical tags, HTTP headers, robots.txt directives, and JSON-LD syntax.'
  );
  const [articleUrl, setArticleUrl] = useState('https://naviseo.org/en/blog/how-to-find-technical-seo-errors');
  const [articleImage, setArticleImage] = useState('https://naviseo.org/assets/seo-audit-cover.jpg');
  const [authorName, setAuthorName] = useState('Naveed Afzal');
  const [authorUrl, setAuthorUrl] = useState('https://naviseo.org/en/about');
  const [publisherName, setPublisherName] = useState('naviseo.org');
  const [datePublished, setDatePublished] = useState('2026-12-01');
  const [dateModified, setDateModified] = useState('2026-12-14');

  // 5. Hreflang Generator state
  const [hreflangFormat, setHreflangFormat] = useState<'html' | 'xml'>('html');
  const [hreflangRows, setHreflangRows] = useState<Array<{ code: string; url: string }>>([
    { code: 'x-default', url: 'https://naviseo.org/en/tools' },
    { code: 'en', url: 'https://naviseo.org/en/tools' },
    { code: 'fr', url: 'https://naviseo.org/fr/tools' },
    { code: 'es', url: 'https://naviseo.org/es/tools' },
  ]);

  // 6. Readability Checker state
  const [readabilityText, setReadabilityText] = useState(SAMPLE_READABILITY_TEXT);

  // 7. Open Graph Generator state
  const [ogTitle, setOgTitle] = useState('45 Free Technical SEO Tools & Live Auditor | naviseo.org');
  const [ogDescription, setOgDescription] = useState(
    'Inspect live HTTP headers, meta robots, hreflang tags, schema markup, and keyword density free with zero API dependencies.'
  );
  const [ogUrl, setOgUrl] = useState('https://naviseo.org/en/tools');
  const [ogImage, setOgImage] = useState('https://naviseo.org/assets/og-tools-preview.jpg');
  const [ogSiteName, setOgSiteName] = useState('naviseo.org');
  const [ogType, setOgType] = useState<'website' | 'article' | 'product'>('website');
  const [twitterCard, setTwitterCard] = useState<'summary_large_image' | 'summary'>('summary_large_image');
  const [twitterSite, setTwitterSite] = useState('@naviseoorg');
  const [ogPreviewImgFailed, setOgPreviewImgFailed] = useState(false);

  useEffect(() => {
    setHeaderFilter('');
    setLinkScope('all');
    setLinkSearch('');
    setOgPreviewImgFailed(false);
  }, [toolId]);

  // FAQ JSON-LD output
  const faqScriptOutput = useMemo(() => {
    const cleanRows = faqRows.filter((r) => r.question.trim() && r.answer.trim());
    const payload = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: cleanRows.map((item) => ({
        '@type': 'Question',
        name: item.question.trim(),
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer.trim(),
        },
      })),
    };
    return `<script type="application/ld+json">\n${JSON.stringify(payload, null, 2)}\n</script>`;
  }, [faqRows]);

  // Article JSON-LD output
  const articleScriptOutput = useMemo(() => {
    const payload = {
      '@context': 'https://schema.org',
      '@type': articleType,
      headline: articleHeadline.trim(),
      description: articleDesc.trim(),
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': articleUrl.trim(),
      },
      image: articleImage.trim() ? [articleImage.trim()] : undefined,
      author: {
        '@type': 'Person',
        name: authorName.trim() || 'Editorial Team',
        ...(authorUrl.trim() ? { url: authorUrl.trim() } : {}),
      },
      publisher: {
        '@type': 'Organization',
        name: publisherName.trim() || 'Website Publisher',
      },
      datePublished: datePublished.trim(),
      dateModified: dateModified.trim() || datePublished.trim(),
    };
    return `<script type="application/ld+json">\n${JSON.stringify(payload, null, 2)}\n</script>`;
  }, [articleType, articleHeadline, articleDesc, articleUrl, articleImage, authorName, authorUrl, publisherName, datePublished, dateModified]);

  // Hreflang generator output
  const hreflangOutput = useMemo(() => {
    const valid = hreflangRows.filter((r) => r.code.trim() && r.url.trim());
    if (hreflangFormat === 'html') {
      return valid
        .map(
          (r) =>
            `<link rel="alternate" hreflang="${escapeHtmlAttr(r.code.trim())}" href="${escapeHtmlAttr(r.url.trim())}" />`
        )
        .join('\n');
    }
    const primaryUrl = valid.find((r) => r.code !== 'x-default')?.url || valid[0]?.url || 'https://example.com/en';
    const xhtmlLines = valid
      .map(
        (r) =>
          `    <xhtml:link rel="alternate" hreflang="${escapeXml(r.code.trim())}" href="${escapeXml(r.url.trim())}" />`
      )
      .join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n  <url>\n    <loc>${escapeXml(primaryUrl.trim())}</loc>\n${xhtmlLines}\n  </url>\n</urlset>`;
  }, [hreflangRows, hreflangFormat]);

  // Readability calculations
  const readabilityStats = useMemo(() => {
    const trimmed = readabilityText.trim();
    if (!trimmed) {
      return {
        words: 0,
        sentences: 0,
        paragraphs: 0,
        syllables: 0,
        avgSentenceLen: 0,
        avgSyllablesPerWord: 0,
        fleschEase: 0,
        gradeLevel: 0,
        bandLabel: 'Paste text to evaluate',
        longSentences: [] as Array<{ text: string; wordCount: number }>,
        readingMins: 0,
      };
    }

    const wordsArr = trimmed.split(/\s+/).filter(Boolean);
    const sentencesArr = trimmed
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    const paragraphs = trimmed.split(/\n{2,}|\n/).filter((p) => p.trim().length > 0).length;

    let syllables = 0;
    for (const w of wordsArr) {
      syllables += countWordSyllables(w);
    }

    const wordCount = Math.max(1, wordsArr.length);
    const sentenceCount = Math.max(1, sentencesArr.length);
    const avgSentenceLen = wordCount / sentenceCount;
    const avgSyllablesPerWord = syllables / wordCount;

    const rawEase = 206.835 - 1.015 * avgSentenceLen - 84.6 * avgSyllablesPerWord;
    const fleschEase = Math.max(0, Math.min(100, Math.round(rawEase * 10) / 10));
    const rawGrade = 0.39 * avgSentenceLen + 11.8 * avgSyllablesPerWord - 15.59;
    const gradeLevel = Math.max(1, Math.round(rawGrade * 10) / 10);

    const bandLabel =
      fleschEase >= 70
        ? 'Very Clear (Easy Web Read)'
        : fleschEase >= 55
          ? 'Standard Clear (Ideal for SEO)'
          : fleschEase >= 40
            ? 'Moderately Dense (Technical)'
            : 'Very Dense (Shorten Sentences)';

    const longSentences = sentencesArr
      .map((text) => ({ text, wordCount: text.split(/\s+/).filter(Boolean).length }))
      .filter((item) => item.wordCount > 25)
      .slice(0, 6);

    return {
      words: wordsArr.length,
      sentences: sentencesArr.length,
      paragraphs,
      syllables,
      avgSentenceLen: Math.round(avgSentenceLen * 10) / 10,
      avgSyllablesPerWord: Math.round(avgSyllablesPerWord * 100) / 100,
      fleschEase,
      gradeLevel,
      bandLabel,
      longSentences,
      readingMins: Math.max(1, Math.ceil(wordsArr.length / 200)),
    };
  }, [readabilityText]);

  // Open Graph Generator HTML
  const ogHtmlOutput = useMemo(() => {
    const lines = [
      `<meta property="og:type" content="${escapeHtmlAttr(ogType)}" />`,
      `<meta property="og:site_name" content="${escapeHtmlAttr(ogSiteName.trim())}" />`,
      `<meta property="og:title" content="${escapeHtmlAttr(ogTitle.trim())}" />`,
      `<meta property="og:description" content="${escapeHtmlAttr(ogDescription.trim())}" />`,
      `<meta property="og:url" content="${escapeHtmlAttr(ogUrl.trim())}" />`,
      `<meta property="og:image" content="${escapeHtmlAttr(ogImage.trim())}" />`,
      `<meta name="twitter:card" content="${escapeHtmlAttr(twitterCard)}" />`,
      twitterSite.trim() ? `<meta name="twitter:site" content="${escapeHtmlAttr(twitterSite.trim())}" />` : '',
      `<meta name="twitter:title" content="${escapeHtmlAttr(ogTitle.trim())}" />`,
      `<meta name="twitter:description" content="${escapeHtmlAttr(ogDescription.trim())}" />`,
      `<meta name="twitter:image" content="${escapeHtmlAttr(ogImage.trim())}" />`,
    ].filter(Boolean);
    return lines.join('\n');
  }, [ogType, ogSiteName, ogTitle, ogDescription, ogUrl, ogImage, twitterCard, twitterSite]);

  return (
    <>
      {toolId === 'http-header-checker' && (
        <div className="space-y-5">
          {renderServerFetchBar('headers', 'Inspect HTTP Headers')}
          {inspectResult !== null && typeof inspectResult.headers === 'object' && inspectResult.headers !== null && (() => {
            const hdrs = inspectResult.headers as Record<string, string>;
            const entries = Object.entries(hdrs).filter(
              ([k, v]) =>
                !headerFilter.trim() ||
                k.toLowerCase().includes(headerFilter.toLowerCase()) ||
                v.toLowerCase().includes(headerFilter.toLowerCase())
            );
            const xRobots = hdrs['x-robots-tag'] || '';
            const blockedByXRobots = /noindex|none/i.test(xRobots);
            const hops = Array.isArray(inspectResult.hops) ? inspectResult.hops : [];
            const status = Number(inspectResult.status || 0);

            return (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400">HTTP Status</p>
                    <p className={`text-lg font-bold font-mono tabular-nums ${status >= 200 && status < 300 ? 'text-emerald-700' : 'text-red-700'}`}>
                      {status || '—'}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400">Response Time</p>
                    <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {String(inspectResult.responseTimeMs ?? 0)} ms
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400">X-Robots-Tag</p>
                    <p className={`text-xs font-bold font-mono mt-1 ${blockedByXRobots ? 'text-red-700' : 'text-emerald-700'}`}>
                      {xRobots || 'Not set (Indexable)'}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400">Compression & Hops</p>
                    <p className="text-xs font-bold font-mono mt-1 text-slate-900 dark:text-slate-100">
                      {hdrs['content-encoding'] || 'plain'} · {hops.length} hop(s)
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <input
                    type="text"
                    value={headerFilter}
                    onChange={(e) => setHeaderFilter(e.target.value)}
                    placeholder="Filter headers (e.g. cache, x-robots, server)..."
                    className="flex-1 min-w-[220px] px-3.5 py-2 text-xs bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
                  />
                  <LocalCopyButton text={JSON.stringify(hdrs, null, 2)} label="Copy JSON Headers" />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono border border-[#D0C0A0] dark:border-slate-700">
                    <thead className="bg-[#E8DEC5] dark:bg-slate-800 border-b border-[#D0C0A0] dark:border-slate-700">
                      <tr>
                        <th className="py-2 px-3">Header Name</th>
                        <th className="py-2 px-3">Response Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DFD3B8] dark:divide-slate-800">
                      {entries.map(([key, val]) => (
                        <tr key={key}>
                          <td className="py-2 px-3 font-semibold text-[#1D4ED8] dark:text-blue-400 whitespace-nowrap">{key}</td>
                          <td className="py-2 px-3 text-slate-900 dark:text-slate-100 break-all">{val}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {toolId === 'meta-robots-checker' && (
        <div className="space-y-5">
          {renderServerFetchBar('page_tags', 'Inspect Indexability Directives')}
          {inspectResult && typeof inspectResult.finalUrl === 'string' && (() => {
            const robotsMeta = String(inspectResult.robotsMeta || '');
            const googlebotMeta = String(inspectResult.googlebotMeta || '');
            const xRobots = String(inspectResult.xRobotsTag || '');
            const canonical = String(inspectResult.resolvedCanonical || inspectResult.canonical || '');
            const viewport = String(inspectResult.viewport || '');
            const htmlLang = String(inspectResult.htmlLang || '');
            const combinedDirectives = `${robotsMeta} ${googlebotMeta} ${xRobots}`.toLowerCase();
            const hasNoindex = /\bnoindex\b|\bnone\b/.test(combinedDirectives);
            const hasNofollow = /\bnofollow\b|\bnone\b/.test(combinedDirectives);

            return (
              <div className="space-y-4">
                <div
                  className={`p-4 rounded-xl border text-sm flex flex-wrap items-center justify-between gap-2 ${
                    hasNoindex
                      ? 'bg-red-50 border-red-300 text-red-900'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  }`}
                >
                  <p className="font-bold">
                    {hasNoindex
                      ? 'Blocked from Indexing: noindex directive detected'
                      : hasNofollow
                        ? 'Indexable with nofollow restriction'
                        : 'Indexable Page: No HTML or HTTP noindex directive detected'}
                  </p>
                  <span className="font-mono text-xs">HTTP {String(inspectResult.status || 200)}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className="font-semibold text-[#1D4ED8] dark:text-blue-400">meta[name=&quot;robots&quot;]</p>
                    <p className="mt-1 font-mono text-slate-900 dark:text-slate-100 break-all">{robotsMeta || '(Not declared — defaults to index, follow)'}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className="font-semibold text-[#1D4ED8] dark:text-blue-400">meta[name=&quot;googlebot&quot;]</p>
                    <p className="mt-1 font-mono text-slate-900 dark:text-slate-100 break-all">{googlebotMeta || '(Not declared — inherits robots)'}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className="font-semibold text-[#1D4ED8] dark:text-blue-400">HTTP X-Robots-Tag Header</p>
                    <p className="mt-1 font-mono text-slate-900 dark:text-slate-100 break-all">{xRobots || '(Absent)'}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className="font-semibold text-[#1D4ED8] dark:text-blue-400">Declared Canonical Target</p>
                    <p className="mt-1 font-mono text-slate-900 dark:text-slate-100 break-all">{canonical || '(No rel=&quot;canonical&quot; tag)'}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className="font-semibold text-[#1D4ED8] dark:text-blue-400">Mobile Viewport Tag</p>
                    <p className="mt-1 font-mono text-slate-900 dark:text-slate-100 break-all">{viewport || '(Missing viewport tag)'}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className="font-semibold text-[#1D4ED8] dark:text-blue-400">&lt;html lang&gt; &amp; Charset</p>
                    <p className="mt-1 font-mono text-slate-900 dark:text-slate-100">
                      lang=&quot;{htmlLang || 'missing'}&quot; · charset={String(inspectResult.charset || 'unspecified')}
                    </p>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {toolId === 'hreflang-checker' && (
        <div className="space-y-5">
          {renderServerFetchBar('page_tags', 'Inspect Live Hreflang Tags')}
          {inspectResult && Array.isArray(inspectResult.hreflangs) && (() => {
            const tags = inspectResult.hreflangs as Array<{ hreflang: string; href: string }>;
            const hasXDefault = tags.some((t) => t.hreflang.toLowerCase() === 'x-default');
            const isValidIso = (code: string) =>
              code.toLowerCase() === 'x-default' || /^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(code);

            return (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                  <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">{tags.length}</p>
                    <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400">Alternate Tags Found</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className={`text-sm font-bold mt-1 ${hasXDefault ? 'text-emerald-700' : 'text-amber-800'}`}>
                      {hasXDefault ? 'Present' : 'Not Found'}
                    </p>
                    <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400">x-default Fallback</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className="text-sm font-bold font-mono mt-1 text-slate-900 dark:text-slate-100">
                      {String(inspectResult.htmlLang || 'unset')}
                    </p>
                    <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400">&lt;html lang&gt; Attribute</p>
                  </div>
                </div>

                {tags.length === 0 ? (
                  <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
                    No <code>&lt;link rel=&quot;alternate&quot; hreflang=&quot;...&quot;&gt;</code> tags were declared on this page. Single-language sites do not require hreflang, whereas multilingual sites like <code>https://www.wikipedia.org</code> declare alternates for each locale.
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex justify-end">
                      <LocalCopyButton
                        text={tags.map((t) => `<link rel="alternate" hreflang="${t.hreflang}" href="${t.href}" />`).join('\n')}
                        label="Copy Extracted Tags"
                      />
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs font-mono border border-[#D0C0A0] dark:border-slate-700">
                        <thead className="bg-[#E8DEC5] dark:bg-slate-800 border-b border-[#D0C0A0] dark:border-slate-700">
                          <tr>
                            <th className="py-2 px-3">hreflang</th>
                            <th className="py-2 px-3">Syntax</th>
                            <th className="py-2 px-3">Target Alternate URL</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#DFD3B8] dark:divide-slate-800">
                          {tags.map((row, idx) => (
                            <tr key={`${row.hreflang}-${idx}`}>
                              <td className="py-2 px-3 font-bold text-[#1D4ED8] dark:text-blue-400 whitespace-nowrap">{row.hreflang}</td>
                              <td className="py-2 px-3 whitespace-nowrap">
                                <span className={isValidIso(row.hreflang) ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
                                  {isValidIso(row.hreflang) ? 'Valid ISO' : 'Check Syntax'}
                                </span>
                              </td>
                              <td className="py-2 px-3 break-all text-slate-900 dark:text-slate-100">{row.href}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {toolId === 'heading-hierarchy-checker' && (
        <div className="space-y-5">
          {renderServerFetchBar('page_tags', 'Analyze Heading Outline')}
          {inspectResult && Array.isArray(inspectResult.headings) && (() => {
            const headings = inspectResult.headings as Array<{ level: string; text: string }>;
            const counts = headings.reduce<Record<string, number>>((acc, h) => {
              acc[h.level] = (acc[h.level] || 0) + 1;
              return acc;
            }, {});
            const skips: string[] = [];
            for (let i = 1; i < headings.length; i++) {
              const prev = Number(headings[i - 1].level.replace('H', ''));
              const curr = Number(headings[i].level.replace('H', ''));
              if (curr - prev > 1) {
                skips.push(`${headings[i - 1].level} jumped straight to ${headings[i].level} ("${headings[i].text.slice(0, 45)}")`);
              }
            }
            const mdOutline = headings
              .map((h) => `${'#'.repeat(Math.max(1, Number(h.level.replace('H', '')) || 2))} ${h.text}`)
              .join('\n');

            return (
              <div className="space-y-4">
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                  {(['H1', 'H2', 'H3', 'H4', 'H5', 'H6'] as const).map((lvl) => (
                    <div key={lvl} className="p-3 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                      <p className="text-lg font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">{counts[lvl] || 0}</p>
                      <p className="text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400">{lvl}</p>
                    </div>
                  ))}
                </div>

                {headings.length === 0 ? (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 font-semibold">
                    No &lt;h1&gt;–&lt;h6&gt; headings were detected in the raw HTML response. If this site renders content strictly on the client via JavaScript, consider server-side rendering (SSR).
                  </div>
                ) : skips.length > 0 ? (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 space-y-1">
                    <p className="font-bold">Skipped Heading Levels Detected ({skips.length}):</p>
                    <ul className="list-disc ps-5 space-y-0.5">
                      {skips.slice(0, 5).map((msg, i) => (
                        <li key={i}>{msg}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-900 font-semibold">
                    Sequential Heading Flow Passed: No skipped heading levels across {headings.length} headings
                    {(counts['H1'] || 0) !== 1 ? ` (Note: found ${counts['H1'] || 0} H1 tags; recommended 1)` : '.'}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">{headings.length} headings extracted</p>
                  <div className="flex items-center gap-2">
                    <LocalCopyButton text={mdOutline} label="Copy Markdown Outline" />
                    <button
                      type="button"
                      onClick={() => downloadFile('heading-outline.md', mdOutline, 'text/markdown;charset=utf-8')}
                      className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download .md</span>
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 space-y-2 max-h-97 overflow-y-auto">
                  {headings.map((h, i) => {
                    const depth = Math.max(0, (Number(h.level.replace('H', '')) || 1) - 1);
                    const padClasses = ['ps-0', 'ps-4', 'ps-8', 'ps-12', 'ps-14', 'ps-16'][Math.min(5, depth)];
                    return (
                      <div key={i} className={`flex items-baseline gap-2.5 text-xs ${padClasses}`}>
                        <span className="px-1.5 py-0.5 rounded bg-[#1D4ED8] text-white font-mono text-[10px] font-bold shrink-0">
                          {h.level}
                        </span>
                        <span className={h.level === 'H1' ? 'font-bold text-sm text-slate-900 dark:text-slate-100' : 'text-slate-800 dark:text-slate-200'}>
                          {h.text}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {toolId === 'internal-external-link-extractor' && (
        <div className="space-y-5">
          {renderServerFetchBar('links', 'Extract All Page Links')}
          {inspectResult && Array.isArray(inspectResult.links) && (() => {
            const links = inspectResult.links as Array<{
              url: string;
              anchor: string;
              internal: boolean;
              rel: string;
              isNofollow: boolean;
              targetBlank: boolean;
            }>;
            const filtered = links.filter((item) => {
              if (linkScope === 'internal' && !item.internal) return false;
              if (linkScope === 'external' && item.internal) return false;
              if (linkScope === 'nofollow' && !item.isNofollow) return false;
              if (
                linkSearch.trim() &&
                !item.url.toLowerCase().includes(linkSearch.toLowerCase()) &&
                !item.anchor.toLowerCase().includes(linkSearch.toLowerCase())
              ) {
                return false;
              }
              return true;
            });
            const csv = [
              'Scope,Anchor Text,Rel,URL',
              ...filtered.map(
                (l) =>
                  `"${l.internal ? 'Internal' : 'External'}","${l.anchor.replace(/"/g, '""')}","${(l.rel || 'follow').replace(/"/g, '""')}","${l.url.replace(/"/g, '""')}"`
              ),
            ].join('\n');

            return (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">{String(inspectResult.totalUniqueLinks ?? links.length)}</p>
                    <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400">Unique Links</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className="text-xl font-bold font-mono text-emerald-700 tabular-nums">{String(inspectResult.internalCount ?? 0)}</p>
                    <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400">Internal Links</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className="text-xl font-bold font-mono text-[#1D4ED8] dark:text-blue-400 tabular-nums">{String(inspectResult.externalCount ?? 0)}</p>
                    <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400">External Links</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <p className="text-xl font-bold font-mono text-slate-800 dark:text-slate-200 tabular-nums">{String(inspectResult.nofollowCount ?? 0)}</p>
                    <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400">Nofollow Links</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['all', 'internal', 'external', 'nofollow'] as const).map((scope) => (
                      <button
                        key={scope}
                        type="button"
                        onClick={() => setLinkScope(scope)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                          linkScope === scope
                            ? 'bg-[#1D4ED8] text-white'
                            : 'bg-[#E8DEC5] dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-[#DFD3B8] dark:border-slate-700'
                        }`}
                      >
                        {scope}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 flex-1 min-w-[220px] max-w-sm">
                    <input
                      type="text"
                      value={linkSearch}
                      onChange={(e) => setLinkSearch(e.target.value)}
                      placeholder="Filter anchor or URL..."
                      className="w-full px-3 py-1.5 text-xs bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
                    />
                    <LocalCopyButton text={csv} label="Copy CSV" />
                    <button
                      type="button"
                      onClick={() => downloadFile('extracted-links.csv', csv, 'text/csv;charset=utf-8')}
                      className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>CSV</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto max-h-97 overflow-y-auto border border-[#D0C0A0] dark:border-slate-700 rounded-lg">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-[#E8DEC5] dark:bg-slate-800 border-b border-[#D0C0A0] dark:border-slate-700 sticky top-0">
                      <tr>
                        <th className="py-2 px-3">Scope</th>
                        <th className="py-2 px-3">Anchor Text</th>
                        <th className="py-2 px-3">Attributes</th>
                        <th className="py-2 px-3">Destination URL</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DFD3B8] dark:divide-slate-800">
                      {filtered.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-6 px-4 text-center font-sans text-[#1D4ED8] dark:text-blue-400">
                            No links matched the selected filter ({linkScope}). Try switching to &quot;all&quot; or clearing your search box.
                          </td>
                        </tr>
                      ) : (
                        filtered.map((item, idx) => (
                          <tr key={`${item.url}-${idx}`}>
                            <td className="py-2 px-3 whitespace-nowrap">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  item.internal ? 'bg-emerald-50 text-emerald-800 border border-emerald-300' : 'bg-[#E8DEC5] dark:bg-slate-800 text-[#1D4ED8] dark:text-blue-400 border border-[#DFD3B8] dark:border-slate-700'
                                }`}
                              >
                                {item.internal ? 'Internal' : 'External'}
                              </span>
                            </td>
                            <td className="py-2 px-3 font-sans text-slate-900 dark:text-slate-100 max-w-[200px] truncate">{item.anchor}</td>
                            <td className="py-2 px-3 whitespace-nowrap text-slate-600 dark:text-slate-300">{item.rel || 'follow'}</td>
                            <td className="py-2 px-3 break-all text-slate-800 dark:text-slate-200">{item.url}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {toolId === 'faq-schema-generator' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-600 dark:text-slate-300">Add your visible page Q&amp;A entries below to output valid FAQPage JSON-LD.</p>
            <button
              type="button"
              onClick={() => setFaqRows((prev) => [...prev, { question: '', answer: '' }])}
              className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Question</span>
            </button>
          </div>
          <div className="space-y-3">
            {faqRows.map((row, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1D4ED8] dark:text-blue-400">Question #{idx + 1}</span>
                  {faqRows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setFaqRows((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-xs text-red-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={row.question}
                  placeholder="Enter exact question visible on page..."
                  onChange={(e) =>
                    setFaqRows((prev) => prev.map((r, i) => (i === idx ? { ...r, question: e.target.value } : r)))
                  }
                  className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
                />
                <textarea
                  rows={2}
                  value={row.answer}
                  placeholder="Enter direct concise answer..."
                  onChange={(e) =>
                    setFaqRows((prev) => prev.map((r, i) => (i === idx ? { ...r, answer: e.target.value } : r)))
                  }
                  className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
                />
              </div>
            ))}
          </div>
          <pre className="p-4 rounded-xl bg-slate-950 text-white text-xs font-mono overflow-x-auto">{faqScriptOutput}</pre>
          <div className="flex flex-wrap items-center gap-3">
            <LocalCopyButton text={faqScriptOutput} label="Copy Script Tag" />
            <button
              type="button"
              onClick={() => downloadFile('faq-schema.html', faqScriptOutput)}
              className="px-3.5 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download faq-schema.html</span>
            </button>
          </div>
        </div>
      )}

      {toolId === 'article-schema-generator' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Schema Type</label>
              <select
                value={articleType}
                onChange={(e) => setArticleType(e.target.value as 'Article' | 'BlogPosting' | 'NewsArticle')}
                className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
              >
                <option value="BlogPosting">BlogPosting</option>
                <option value="Article">Article</option>
                <option value="NewsArticle">NewsArticle</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Headline ({articleHeadline.length} / 110 chars)
              </label>
              <input
                type="text"
                value={articleHeadline}
                onChange={(e) => setArticleHeadline(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Summary Description</label>
              <input
                type="text"
                value={articleDesc}
                onChange={(e) => setArticleDesc(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Canonical Page URL</label>
              <input
                type="text"
                value={articleUrl}
                onChange={(e) => setArticleUrl(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Featured Image HTTPS URL</label>
              <input
                type="text"
                value={articleImage}
                onChange={(e) => setArticleImage(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Author Name</label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Author Profile URL</label>
              <input
                type="text"
                value={authorUrl}
                onChange={(e) => setAuthorUrl(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Publisher Name</label>
              <input
                type="text"
                value={publisherName}
                onChange={(e) => setPublisherName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Date Published</label>
                <input
                  type="date"
                  value={datePublished}
                  onChange={(e) => setDatePublished(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Date Modified</label>
                <input
                  type="date"
                  value={dateModified}
                  onChange={(e) => setDateModified(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>
          </div>
          <pre className="p-4 rounded-xl bg-slate-950 text-white text-xs font-mono overflow-x-auto">{articleScriptOutput}</pre>
          <div className="flex flex-wrap items-center gap-3">
            <LocalCopyButton text={articleScriptOutput} label="Copy Script Tag" />
            <button
              type="button"
              onClick={() => downloadFile('article-schema.html', articleScriptOutput)}
              className="px-3.5 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download article-schema.html</span>
            </button>
          </div>
        </div>
      )}

      {toolId === 'hreflang-tag-generator' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setHreflangFormat('html')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  hreflangFormat === 'html' ? 'bg-[#1D4ED8] text-white' : 'bg-[#E8DEC5] dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-[#DFD3B8] dark:border-slate-700'
                }`}
              >
                HTML &lt;link&gt; Tags
              </button>
              <button
                type="button"
                onClick={() => setHreflangFormat('xml')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  hreflangFormat === 'xml' ? 'bg-[#1D4ED8] text-white' : 'bg-[#E8DEC5] dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-[#DFD3B8] dark:border-slate-700'
                }`}
              >
                XML Sitemap xhtml:link
              </button>
            </div>
            <button
              type="button"
              onClick={() => setHreflangRows((prev) => [...prev, { code: 'de', url: 'https://naviseo.org/de/tools' }])}
              className="px-3 py-1.5 rounded-lg bg-[#E8DEC5] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Locale</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {hreflangRows.map((row, idx) => (
              <div key={idx} className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                <input
                  type="text"
                  value={row.code}
                  placeholder="en-US / x-default"
                  onChange={(e) =>
                    setHreflangRows((prev) => prev.map((r, i) => (i === idx ? { ...r, code: e.target.value } : r)))
                  }
                  className="sm:w-36 px-3 py-2 text-xs font-mono bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
                />
                <input
                  type="text"
                  value={row.url}
                  placeholder="https://example.com/en/page"
                  onChange={(e) =>
                    setHreflangRows((prev) => prev.map((r, i) => (i === idx ? { ...r, url: e.target.value } : r)))
                  }
                  className="flex-1 px-3 py-2 text-xs font-mono bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
                />
                {hreflangRows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setHreflangRows((prev) => prev.filter((_, i) => i !== idx))}
                    className="px-2.5 py-2 text-xs text-red-700 hover:bg-red-50 rounded-lg border border-red-200 cursor-pointer"
                    aria-label="Remove locale row"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <pre className="p-4 rounded-xl bg-slate-950 text-white text-xs font-mono overflow-x-auto">{hreflangOutput}</pre>
          <div className="flex flex-wrap items-center gap-3">
            <LocalCopyButton text={hreflangOutput} label={hreflangFormat === 'html' ? 'Copy HTML Tags' : 'Copy XML Sitemap'} />
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  hreflangFormat === 'html' ? 'hreflang-tags.html' : 'hreflang-sitemap.xml',
                  hreflangOutput,
                  hreflangFormat === 'xml' ? 'application/xml;charset=utf-8' : 'text/plain;charset=utf-8'
                )
              }
              className="px-3.5 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download {hreflangFormat === 'html' ? 'hreflang-tags.html' : 'hreflang-sitemap.xml'}</span>
            </button>
          </div>
        </div>
      )}

      {toolId === 'readability-checker' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-semibold text-slate-900 dark:text-slate-100">Paste Copy for Offline Flesch-Kincaid Readability Analysis</label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setReadabilityText(SAMPLE_READABILITY_TEXT)}
                className="px-2.5 py-1 rounded-md bg-[#E8DEC5] dark:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                Load Sample
              </button>
              <button
                type="button"
                onClick={() => setReadabilityText('')}
                className="px-2.5 py-1 rounded-md bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          <textarea
            rows={7}
            value={readabilityText}
            onChange={(e) => setReadabilityText(e.target.value)}
            placeholder="Paste your article draft or product landing copy here..."
            className="w-full px-4 py-3 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-xl leading-relaxed"
          />

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-center">
            <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
              <p className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">{readabilityStats.fleschEase}</p>
              <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400">Flesch Ease</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
              <p className="text-xl font-bold font-mono text-[#1D4ED8] dark:text-blue-400 tabular-nums">Gr. {readabilityStats.gradeLevel}</p>
              <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400">FK Grade Level</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
              <p className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">{readabilityStats.avgSentenceLen}</p>
              <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400">Avg Words / Sent.</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
              <p className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">{readabilityStats.words}</p>
              <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400">Words</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
              <p className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">{readabilityStats.syllables}</p>
              <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400">Est. Syllables</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
              <p className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">~{readabilityStats.readingMins}m</p>
              <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400">Read Time</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-900 dark:text-slate-100">Assessment: {readabilityStats.bandLabel}</span>
            <LocalCopyButton
              text={`Flesch Reading Ease: ${readabilityStats.fleschEase} | Grade Level: ${readabilityStats.gradeLevel} | Avg Sentence: ${readabilityStats.avgSentenceLen} words | Words: ${readabilityStats.words}`}
              label="Copy Report"
            />
          </div>

          {readabilityStats.longSentences.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-2 text-xs text-amber-950">
              <p className="font-bold">Long Sentences (&gt; 25 words) to Consider Splitting:</p>
              <ul className="space-y-1.5">
                {readabilityStats.longSentences.map((item, idx) => (
                  <li key={idx} className="leading-relaxed">
                    <span className="font-mono font-bold">[{item.wordCount}w]</span> {item.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {toolId === 'open-graph-generator' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                og:title ({ogTitle.length} / 65 chars)
              </label>
              <input
                type="text"
                value={ogTitle}
                onChange={(e) => setOgTitle(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">og:site_name</label>
              <input
                type="text"
                value={ogSiteName}
                onChange={(e) => setOgSiteName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                og:description ({ogDescription.length} / 155 chars)
              </label>
              <textarea
                rows={2}
                value={ogDescription}
                onChange={(e) => setOgDescription(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">og:url (Canonical URL)</label>
              <input
                type="text"
                value={ogUrl}
                onChange={(e) => setOgUrl(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">og:image (Absolute HTTPS 1200×630)</label>
              <input
                type="text"
                value={ogImage}
                onChange={(e) => {
                  setOgPreviewImgFailed(false);
                  setOgImage(e.target.value);
                }}
                className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">og:type</label>
              <select
                value={ogType}
                onChange={(e) => setOgType(e.target.value as 'website' | 'article' | 'product')}
                className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
              >
                <option value="website">website</option>
                <option value="article">article</option>
                <option value="product">product</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">twitter:card</label>
                <select
                  value={twitterCard}
                  onChange={(e) => setTwitterCard(e.target.value as 'summary_large_image' | 'summary')}
                  className="w-full px-3 py-2 text-xs bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
                >
                  <option value="summary_large_image">summary_large_image</option>
                  <option value="summary">summary</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">twitter:site</label>
                <input
                  type="text"
                  value={twitterSite}
                  onChange={(e) => setTwitterSite(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="max-w-lg rounded-xl overflow-hidden border border-[#D0C0A0] dark:border-slate-700 bg-[#F5EFE1] dark:bg-[#0B1120]">
            <div className="h-44 bg-slate-200 dark:bg-slate-700 flex items-center justify-center overflow-hidden">
              {ogImage.trim() && !ogPreviewImgFailed ? (
                <img
                  src={ogImage}
                  alt="Social card preview"
                  onError={() => setOgPreviewImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center px-6 text-xs text-[#1D4ED8] dark:text-blue-400 font-medium">
                  1200 × 630 Social Share Artwork Preview ({ogSiteName || 'naviseo.org'})
                </div>
              )}
            </div>
            <div className="p-4 space-y-1">
              <p className="text-[11px] uppercase tracking-wide font-mono text-[#1D4ED8] dark:text-blue-400">
                {ogUrl.replace(/^https?:\/\//, '').split('/')[0] || 'naviseo.org'}
              </p>
              <p className="text-base font-bold text-slate-900 dark:text-slate-100 line-clamp-2">{ogTitle || 'Page Social Title'}</p>
              <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{ogDescription || 'Concise social link preview description.'}</p>
            </div>
          </div>

          <pre className="p-4 rounded-xl bg-slate-950 text-white text-xs font-mono overflow-x-auto">{ogHtmlOutput}</pre>
          <div className="flex flex-wrap items-center gap-3">
            <LocalCopyButton text={ogHtmlOutput} label="Copy Open Graph HTML" />
            <button
              type="button"
              onClick={() => downloadFile('open-graph-tags.html', ogHtmlOutput)}
              className="px-3.5 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download tags.html</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
