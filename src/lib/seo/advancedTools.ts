import dns from 'node:dns/promises';
import net from 'node:net';
import * as cheerio from 'cheerio/slim';
import { safePublicFetch, validatePublicUrlSyntax } from '../security/ssrf.ts';
import { measureSerpPixelWidth } from './pixelWidth.ts';

export class AdvancedToolHttpError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function normalizeCleanDomain(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    throw new AdvancedToolHttpError('Please enter a valid domain name (e.g. naviseo.org).', 400);
  }
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new AdvancedToolHttpError('Invalid domain format. Use a bare domain like example.com.', 400);
  }
  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (
    !host ||
    host === 'localhost' ||
    !host.includes('.') ||
    !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(host)
  ) {
    throw new AdvancedToolHttpError('Please enter a valid public domain name (e.g. example.com).', 400);
  }
  // Reject bare IPv4 literals
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
    throw new AdvancedToolHttpError('IP addresses are not supported. Enter a public domain name.', 400);
  }
  return host;
}

function ensurePublicUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    throw new AdvancedToolHttpError('Please enter a public website URL (e.g. https://www.wikipedia.org).', 400);
  }
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    return validatePublicUrlSyntax(candidate).toString();
  } catch (err) {
    throw new AdvancedToolHttpError(err instanceof Error ? err.message : 'Invalid or restricted URL.', 400);
  }
}

function formatByteSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

// ---------------------------------------------------------------------------
// 1. Page Speed Checker & 2. Core Web Vitals Checker
// ---------------------------------------------------------------------------

interface PsiMetrics {
  available: boolean;
  source: 'google-pagespeed-insights' | 'unavailable';
  strategy: 'mobile' | 'desktop';
  performanceScore: number | null;
  fcpMs: number | null;
  lcpMs: number | null;
  tbtMs: number | null;
  cls: number | null;
  speedIndexMs: number | null;
  inpMs: number | null;
  fieldCategory: string | null;
  errorNote: string | null;
}

async function fetchGooglePsi(url: string, strategy: 'mobile' | 'desktop'): Promise<PsiMetrics> {
  const apiKey = process.env.PAGESPEED_API_KEY?.trim();
  const endpoint = new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
  endpoint.searchParams.set('url', url);
  endpoint.searchParams.set('strategy', strategy);
  endpoint.searchParams.set('category', 'performance');
  if (apiKey) endpoint.searchParams.set('key', apiKey);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(endpoint.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) {
      return {
        available: false,
        source: 'unavailable',
        strategy,
        performanceScore: null,
        fcpMs: null,
        lcpMs: null,
        tbtMs: null,
        cls: null,
        speedIndexMs: null,
        inpMs: null,
        fieldCategory: null,
        errorNote:
          res.status === 429
            ? 'Google PageSpeed Insights public quota is temporarily rate-limited. Showing direct live server & HTML diagnostics.'
            : `Google PageSpeed Insights API returned HTTP ${res.status}. Showing direct live server & HTML diagnostics.`,
      };
    }
    const data = (await res.json()) as Record<string, any>;
    const lr = data?.lighthouseResult;
    const audits = lr?.audits || {};
    const field = data?.loadingExperience?.metrics || {};
    const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

    const perfScoreRaw = num(lr?.categories?.performance?.score);
    return {
      available: true,
      source: 'google-pagespeed-insights',
      strategy,
      performanceScore: perfScoreRaw !== null ? Math.round(perfScoreRaw * 100) : null,
      fcpMs: num(audits['first-contentful-paint']?.numericValue),
      lcpMs: num(audits['largest-contentful-paint']?.numericValue) ?? num(field?.LARGEST_CONTENTFUL_PAINT_MS?.percentile),
      tbtMs: num(audits['total-blocking-time']?.numericValue),
      cls: num(audits['cumulative-layout-shift']?.numericValue),
      speedIndexMs: num(audits['speed-index']?.numericValue),
      inpMs: num(field?.INTERACTION_TO_NEXT_PAINT?.percentile),
      fieldCategory: typeof data?.loadingExperience?.overall_category === 'string' ? data.loadingExperience.overall_category : null,
      errorNote: null,
    };
  } catch {
    return {
      available: false,
      source: 'unavailable',
      strategy,
      performanceScore: null,
      fcpMs: null,
      lcpMs: null,
      tbtMs: null,
      cls: null,
      speedIndexMs: null,
      inpMs: null,
      fieldCategory: null,
      errorNote: 'Google PageSpeed Insights did not respond within timeout. Showing direct live server & HTML diagnostics.',
    };
  } finally {
    clearTimeout(timer);
  }
}

export interface PageSpeedCheckResult {
  requestedUrl: string;
  finalUrl: string;
  strategy: 'mobile' | 'desktop';
  httpStatus: number;
  redirects: number;
  ttfbMs: number;
  htmlBytes: number;
  htmlSizeFormatted: string;
  contentEncoding: string;
  cacheControl: string;
  scriptCount: number;
  externalScripts: number;
  renderBlockingHeadScripts: number;
  stylesheetCount: number;
  imageCount: number;
  imagesWithoutDimensions: number;
  imagesWithoutLazy: number;
  inlineCssBytes: number;
  inlineJsBytes: number;
  hasPreloadOrPreconnect: boolean;
  hasViewport: boolean;
  psi: PsiMetrics;
  htmlHealthScore: number;
  recommendations: Array<{ severity: 'high' | 'medium' | 'good'; title: string; detail: string }>;
}

export async function runPageSpeedCheck(rawUrl: string, strategy: 'mobile' | 'desktop' = 'mobile'): Promise<PageSpeedCheckResult> {
  const validUrl = ensurePublicUrl(rawUrl);
  const start = Date.now();
  const [fetchRes, psi] = await Promise.all([
    safePublicFetch(validUrl, { timeoutMs: 8000, maxBytes: 2 * 1024 * 1024 }),
    fetchGooglePsi(validUrl, strategy),
  ]);
  const ttfbMs = fetchRes.responseTimeMs || Date.now() - start;
  const html = fetchRes.bodyText;
  const htmlBytes = fetchRes.byteLength;
  const $ = cheerio.load(html);

  const scripts = $('script');
  let externalScripts = 0;
  let renderBlockingHeadScripts = 0;
  let inlineJsBytes = 0;
  scripts.each((_i, el) => {
    const src = $(el).attr('src');
    const type = ($(el).attr('type') || '').toLowerCase();
    const isExecutable = !type || type.includes('javascript') || type === 'module';
    if (src) {
      externalScripts += 1;
      const inHead = $(el).closest('head').length > 0;
      const hasAsync = $(el).attr('async') !== undefined;
      const hasDefer = $(el).attr('defer') !== undefined;
      if (inHead && isExecutable && type !== 'module' && !hasAsync && !hasDefer) {
        renderBlockingHeadScripts += 1;
      }
    } else if (isExecutable) {
      inlineJsBytes += Buffer.byteLength($(el).text() || '', 'utf-8');
    }
  });

  const stylesheetCount = $('link[rel="stylesheet"]').length;
  let inlineCssBytes = 0;
  $('style').each((_i, el) => {
    inlineCssBytes += Buffer.byteLength($(el).text() || '', 'utf-8');
  });

  const imgs = $('img');
  let imagesWithoutDimensions = 0;
  let imagesWithoutLazy = 0;
  imgs.each((idx, el) => {
    const w = $(el).attr('width');
    const h = $(el).attr('height');
    if (!w || !h) imagesWithoutDimensions += 1;
    const loading = ($(el).attr('loading') || '').toLowerCase();
    if (idx > 0 && loading !== 'lazy') imagesWithoutLazy += 1;
  });

  const hasPreloadOrPreconnect = $('link[rel="preload"], link[rel="preconnect"]').length > 0;
  const hasViewport = Boolean($('meta[name="viewport"]').attr('content'));
  const contentEncoding = fetchRes.headers['content-encoding'] || 'none detected';
  const cacheControl = fetchRes.headers['cache-control'] || 'none declared';

  const recommendations: PageSpeedCheckResult['recommendations'] = [];
  let penalty = 0;

  if (ttfbMs > 800) {
    penalty += 20;
    recommendations.push({ severity: 'high', title: `Slow server response (${ttfbMs} ms)`, detail: 'Aim for Time to First Byte under 800 ms using page caching, CDN edge delivery, and fewer origin redirects.' });
  } else if (ttfbMs > 400) {
    penalty += 8;
    recommendations.push({ severity: 'medium', title: `Moderate server response (${ttfbMs} ms)`, detail: 'Consider CDN edge caching or HTTP compression to trim latency closer to 200 ms.' });
  } else {
    recommendations.push({ severity: 'good', title: `Fast server response (${ttfbMs} ms)`, detail: 'Origin HTML response arrived promptly under the 400 ms benchmark.' });
  }

  if (renderBlockingHeadScripts > 0) {
    penalty += Math.min(20, renderBlockingHeadScripts * 7);
    recommendations.push({ severity: 'high', title: `${renderBlockingHeadScripts} render-blocking script(s) in <head>`, detail: 'Add defer, async, or type="module" so initial paint is not delayed by JavaScript downloads.' });
  }

  if (imagesWithoutDimensions > 0) {
    penalty += Math.min(15, imagesWithoutDimensions * 3);
    recommendations.push({ severity: 'high', title: `${imagesWithoutDimensions} image(s) missing width/height`, detail: 'Set explicit width and height attributes to reserve layout space and prevent Cumulative Layout Shift (CLS).' });
  }

  if (htmlBytes > 250 * 1024) {
    penalty += 12;
    recommendations.push({ severity: 'medium', title: `Large HTML payload (${formatByteSize(htmlBytes)})`, detail: 'Large documents increase parse time. Move bulky inline JSON/CSS externally and trim redundant DOM nodes.' });
  }

  if (fetchRes.redirects.length > 0) {
    penalty += Math.min(10, fetchRes.redirects.length * 5);
    recommendations.push({ severity: 'medium', title: `${fetchRes.redirects.length} redirect hop(s) before final HTML`, detail: 'Link directly to the final HTTPS URL to save full round-trip latency.' });
  }

  if (contentEncoding === 'none detected') {
    penalty += 10;
    recommendations.push({ severity: 'medium', title: 'No Content-Encoding header observed', detail: 'Enable Brotli (br) or gzip compression on your server or CDN for HTML, CSS, and JS assets.' });
  }

  if (!hasViewport) {
    penalty += 10;
    recommendations.push({ severity: 'high', title: 'Missing mobile viewport meta tag', detail: 'Add <meta name="viewport" content="width=device-width, initial-scale=1.0"> for mobile rendering.' });
  }

  if (imagesWithoutLazy > 3) {
    penalty += 5;
    recommendations.push({ severity: 'medium', title: `${imagesWithoutLazy} below-the-fold image(s) without loading="lazy"`, detail: 'Keep the hero/LCP image eager, and apply loading="lazy" to lower images to reduce initial bandwidth.' });
  }

  const htmlHealthScore = Math.max(20, Math.min(100, 100 - penalty));

  return {
    requestedUrl: validUrl,
    finalUrl: fetchRes.finalUrl,
    strategy,
    httpStatus: fetchRes.status,
    redirects: fetchRes.redirects.length,
    ttfbMs,
    htmlBytes,
    htmlSizeFormatted: formatByteSize(htmlBytes),
    contentEncoding,
    cacheControl,
    scriptCount: scripts.length,
    externalScripts,
    renderBlockingHeadScripts,
    stylesheetCount,
    imageCount: imgs.length,
    imagesWithoutDimensions,
    imagesWithoutLazy,
    inlineCssBytes,
    inlineJsBytes,
    hasPreloadOrPreconnect,
    hasViewport,
    psi,
    htmlHealthScore,
    recommendations,
  };
}

// ---------------------------------------------------------------------------
// 3. Google Autocomplete Keyword Generator & 4. People Also Ask Finder
// ---------------------------------------------------------------------------

async function fetchGoogleSuggest(query: string, lang = 'en', country = 'us'): Promise<string[]> {
  const url = new URL('https://suggestqueries.google.com/complete/search');
  url.searchParams.set('client', 'firefox');
  url.searchParams.set('hl', lang.toLowerCase().slice(0, 5));
  url.searchParams.set('gl', country.toLowerCase().slice(0, 2));
  url.searchParams.set('q', query);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; NaviseoTool/1.0; +https://naviseo.org)',
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const data = (await res.json()) as unknown;
    if (Array.isArray(data) && Array.isArray(data[1])) {
      return data[1].filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
    }
    return [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function mapWithConcurrency<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let idx = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await fn(items[current]);
    }
  });
  await Promise.all(workers);
  return results;
}

export function classifyKeywordIntent(keyword: string): 'Informational' | 'Commercial' | 'Transactional' | 'Navigational' | 'Comparison' {
  const lower = keyword.toLowerCase();
  if (/\b(vs|versus|compare|comparison|alternative|alternatives|difference between)\b/.test(lower)) return 'Comparison';
  if (/\b(buy|price|pricing|cost|cheap|discount|coupon|order|shop|hire|service|near me|download|generator|tool|checker|calculator)\b/.test(lower)) {
    return /\b(buy|price|pricing|order|hire|coupon|discount)\b/.test(lower) ? 'Transactional' : 'Commercial';
  }
  if (/\b(best|top|review|reviews|recommended|worth it)\b/.test(lower)) return 'Commercial';
  if (/\b(login|sign in|official|website|app|portal|dashboard)\b/.test(lower)) return 'Navigational';
  return 'Informational';
}

export async function runGoogleAutocomplete(
  seed: string,
  lang = 'en',
  country = 'us',
  mode: 'basic' | 'alpha' | 'questions' = 'basic'
) {
  const cleanSeed = (seed || '').trim();
  if (!cleanSeed || cleanSeed.length > 120) {
    throw new AdvancedToolHttpError('Please enter a seed keyword (1–120 characters).', 400);
  }

  let queries: Array<{ group: string; q: string }> = [{ group: 'Core Seed', q: cleanSeed }];
  if (mode === 'alpha') {
    const letters = 'abcdefghijlmnoprstw'.split('');
    queries = queries.concat(letters.map((ch) => ({ group: `Starts with "${ch.toUpperCase()}"`, q: `${cleanSeed} ${ch}` })));
  } else if (mode === 'questions') {
    const starters = ['how to', 'what is', 'why', 'when', 'best', 'vs', 'can', 'is', 'free'];
    queries = queries.concat(starters.map((st) => ({ group: `Modifier: ${st}`, q: `${st} ${cleanSeed}` })));
  }

  const fetched = await mapWithConcurrency(queries, 5, async (item) => ({
    group: item.group,
    suggestions: await fetchGoogleSuggest(item.q, lang, country),
  }));

  const seen = new Set<string>();
  const flat: Array<{ keyword: string; group: string; intent: string; wordCount: number }> = [];
  for (const bucket of fetched) {
    for (const s of bucket.suggestions) {
      const key = s.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      flat.push({
        keyword: s.trim(),
        group: bucket.group,
        intent: classifyKeywordIntent(s),
        wordCount: s.trim().split(/\s+/).length,
      });
    }
  }

  return {
    seed: cleanSeed,
    lang,
    country,
    mode,
    source: 'Google Autocomplete (live suggestqueries endpoint)',
    queriesExecuted: queries.length,
    totalSuggestions: flat.length,
    suggestions: flat,
  };
}

export async function runPeopleAlsoAskFinder(seed: string, lang = 'en', country = 'us') {
  const cleanSeed = (seed || '').trim();
  if (!cleanSeed || cleanSeed.length > 120) {
    throw new AdvancedToolHttpError('Please enter a topic or keyword (1–120 characters).', 400);
  }

  const questionTemplates: Array<{ starter: string; q: string }> = [
    { starter: 'HOW TO', q: `how to ${cleanSeed}` },
    { starter: 'HOW', q: `how does ${cleanSeed}` },
    { starter: 'WHAT', q: `what is ${cleanSeed}` },
    { starter: 'WHAT', q: `what are ${cleanSeed}` },
    { starter: 'WHY', q: `why ${cleanSeed}` },
    { starter: 'WHEN', q: `when to ${cleanSeed}` },
    { starter: 'WHICH', q: `which ${cleanSeed}` },
    { starter: 'CAN', q: `can ${cleanSeed}` },
    { starter: 'IS', q: `is ${cleanSeed}` },
    { starter: 'DOES', q: `does ${cleanSeed}` },
    { starter: 'SHOULD', q: `should ${cleanSeed}` },
    { starter: 'VS', q: `${cleanSeed} vs` },
    { starter: 'HOW', q: `${cleanSeed} how` },
    { starter: 'WHY', q: `${cleanSeed} why` },
  ];

  const fetched = await mapWithConcurrency(questionTemplates, 5, async (entry) => ({
    starter: entry.starter,
    items: await fetchGoogleSuggest(entry.q, lang, country),
  }));

  const seen = new Set<string>();
  const questions: Array<{ question: string; starter: string; intent: string; wordCount: number }> = [];
  const pushItem = (raw: string, starter: string) => {
    const normalized = raw.trim();
    const key = normalized.toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    const formatted = normalized.endsWith('?')
      ? normalized
      : `${normalized.charAt(0).toUpperCase()}${normalized.slice(1)}?`;
    questions.push({
      question: formatted,
      starter,
      intent: classifyKeywordIntent(normalized),
      wordCount: normalized.split(/\s+/).length,
    });
  };

  for (const bucket of fetched) {
    for (const item of bucket.items) {
      pushItem(item, bucket.starter);
    }
  }

  // If a specific multi-word phrase returned fewer than 10 live suggestions,
  // expand with its core 2-word head phrase so users still get real related questions.
  const tokens = cleanSeed.split(/\s+/).filter(Boolean);
  if (questions.length < 10 && tokens.length >= 3) {
    const headPhrase = tokens.slice(0, 2).join(' ');
    const headTemplates = [
      { starter: 'HOW', q: `how to ${headPhrase}` },
      { starter: 'WHAT', q: `what is ${headPhrase}` },
      { starter: 'WHY', q: `why ${headPhrase}` },
      { starter: 'IS', q: `is ${headPhrase}` },
      { starter: 'BEST', q: `best ${headPhrase}` },
      { starter: 'HOW', q: `how does ${headPhrase} work` },
    ];
    const headResults = await mapWithConcurrency(headTemplates, 4, async (entry) => ({
      starter: entry.starter,
      items: await fetchGoogleSuggest(entry.q, lang, country),
    }));
    for (const bucket of headResults) {
      for (const item of bucket.items) {
        pushItem(item, bucket.starter);
      }
    }
  }

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: questions.slice(0, 8).map((q) => ({
      '@type': 'Question',
      name: q.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: `Provide a concise, factual answer explaining ${q.question.replace(/\?$/, '')} based on verified evidence.`,
      },
    })),
  };

  return {
    seed: cleanSeed,
    lang,
    country,
    source: 'Live Google Autocomplete question-pattern expansion (not scraped SERP PAA boxes)',
    totalQuestions: questions.length,
    questions,
    faqSchemaJson: JSON.stringify(faqSchema, null, 2),
  };
}

// ---------------------------------------------------------------------------
// 11. Keyword Research Tool & 12. Keyword Search Volume Signals Checker
// ---------------------------------------------------------------------------

export async function runKeywordResearch(seed: string, lang = 'en', country = 'us') {
  const cleanSeed = (seed || '').trim();
  if (!cleanSeed || cleanSeed.length > 120) {
    throw new AdvancedToolHttpError('Please enter a seed keyword (1–120 characters).', 400);
  }

  const modifierPlan = [
    { bucket: 'Core', q: cleanSeed },
    { bucket: 'How-To', q: `how to ${cleanSeed}` },
    { bucket: 'Best / Top', q: `best ${cleanSeed}` },
    { bucket: 'Free / Tools', q: `free ${cleanSeed}` },
    { bucket: 'Comparison', q: `${cleanSeed} vs` },
    { bucket: 'Examples', q: `${cleanSeed} examples` },
    { bucket: 'For Audience', q: `${cleanSeed} for` },
    { bucket: 'Checklist / Guide', q: `${cleanSeed} guide` },
    { bucket: 'Troubleshooting', q: `${cleanSeed} not working` },
    { bucket: 'Template', q: `${cleanSeed} template` },
  ];

  const fetched = await mapWithConcurrency(modifierPlan, 5, async (plan) => ({
    bucket: plan.bucket,
    items: await fetchGoogleSuggest(plan.q, lang, country),
  }));

  const seen = new Set<string>();
  const rows: Array<{
    keyword: string;
    bucket: string;
    intent: string;
    wordCount: number;
    lengthTier: 'Head Term' | 'Mid-Tail' | 'Long-Tail';
    competitionProxy: 'High (heuristic)' | 'Medium (heuristic)' | 'Low (heuristic)';
  }> = [];

  for (const res of fetched) {
    for (const raw of res.items) {
      const kw = raw.trim();
      const key = kw.toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const wordCount = kw.split(/\s+/).length;
      const lengthTier: 'Head Term' | 'Mid-Tail' | 'Long-Tail' =
        wordCount <= 2 ? 'Head Term' : wordCount <= 4 ? 'Mid-Tail' : 'Long-Tail';
      const competitionProxy: 'High (heuristic)' | 'Medium (heuristic)' | 'Low (heuristic)' =
        wordCount <= 2 ? 'High (heuristic)' : wordCount <= 4 ? 'Medium (heuristic)' : 'Low (heuristic)';
      rows.push({
        keyword: kw,
        bucket: res.bucket,
        intent: classifyKeywordIntent(kw),
        wordCount,
        lengthTier,
        competitionProxy,
      });
    }
  }

  return {
    seed: cleanSeed,
    lang,
    country,
    source: 'Live Google Autocomplete multi-intent expansion',
    disclaimer: 'Competition tiers are word-length heuristics (not private Ahrefs/Semrush KD scores). Monthly search volume requires Google Ads Keyword Planner or Search Console exports.',
    totalKeywords: rows.length,
    intentBreakdown: rows.reduce<Record<string, number>>((acc, r) => {
      acc[r.intent] = (acc[r.intent] || 0) + 1;
      return acc;
    }, {}),
    keywords: rows,
  };
}

async function fetchWikipedia30DayViews(term: string, lang = 'en'): Promise<{ article: string | null; views30d: number | null }> {
  const safeLang = /^[a-z]{2}$/.test(lang) ? lang : 'en';
  const searchUrl = new URL(`https://${safeLang}.wikipedia.org/w/api.php`);
  searchUrl.searchParams.set('action', 'opensearch');
  searchUrl.searchParams.set('search', term);
  searchUrl.searchParams.set('limit', '1');
  searchUrl.searchParams.set('format', 'json');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const sr = await fetch(searchUrl.toString(), {
      headers: { 'User-Agent': 'NaviseoTool/1.0 (+https://naviseo.org)' },
      signal: controller.signal,
    });
    if (!sr.ok) return { article: null, views30d: null };
    const sdata = (await sr.json()) as unknown;
    const title = Array.isArray(sdata) && Array.isArray(sdata[1]) && typeof sdata[1][0] === 'string' ? sdata[1][0] : null;
    if (!title) return { article: null, views30d: null };

    const end = new Date();
    end.setUTCDate(end.getUTCDate() - 1);
    const start = new Date(end.getTime());
    start.setUTCDate(start.getUTCDate() - 30);
    const fmt = (d: Date) =>
      `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;

    const pvUrl = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/${safeLang}.wikipedia.org/all-access/user/${encodeURIComponent(
      title.replace(/ /g, '_')
    )}/daily/${fmt(start)}/${fmt(end)}`;
    const pvr = await fetch(pvUrl, {
      headers: { 'User-Agent': 'NaviseoTool/1.0 (+https://naviseo.org)' },
      signal: controller.signal,
    });
    if (!pvr.ok) return { article: title, views30d: null };
    const pvJson = (await pvr.json()) as { items?: Array<{ views?: number }> };
    if (!Array.isArray(pvJson?.items)) return { article: title, views30d: null };
    const total = pvJson.items.reduce((sum, item) => sum + (typeof item.views === 'number' ? item.views : 0), 0);
    return { article: title, views30d: total };
  } catch {
    return { article: null, views30d: null };
  } finally {
    clearTimeout(timer);
  }
}

export async function runKeywordVolumeSignals(keywords: string[], lang = 'en', country = 'us') {
  const cleaned = [...new Set(keywords.map((k) => k.trim()).filter(Boolean))].slice(0, 12);
  if (cleaned.length === 0) {
    throw new AdvancedToolHttpError('Enter at least 1 keyword (up to 12 per live check).', 400);
  }

  const results = await mapWithConcurrency(cleaned, 3, async (kw) => {
    const [suggestions, wiki] = await Promise.all([
      fetchGoogleSuggest(kw, lang, country),
      fetchWikipedia30DayViews(kw, lang),
    ]);
    const exactRankIdx = suggestions.findIndex((s) => s.toLowerCase() === kw.toLowerCase());
    const suggestCount = suggestions.length;
    const wikiViews = wiki.views30d ?? 0;

    // Composite demand tier combining autocomplete rank, suggestion breadth, and Wikimedia 30-day readership
    let score = 0;
    if (suggestCount >= 10) score += 3;
    else if (suggestCount >= 6) score += 2;
    else if (suggestCount >= 3) score += 1;

    if (exactRankIdx >= 0 && exactRankIdx <= 1) score += 2;
    else if (exactRankIdx >= 2 && exactRankIdx <= 4) score += 1;

    if (wikiViews >= 25000) score += 4;
    else if (wikiViews >= 5000) score += 3;
    else if (wikiViews >= 500) score += 2;
    else if (wikiViews >= 50) score += 1;

    const signalLevel: 'Very High Signal' | 'High Signal' | 'Moderate Signal' | 'Niche / Low Signal' =
      score >= 7
        ? 'Very High Signal'
        : score >= 5
          ? 'High Signal'
          : score >= 3
            ? 'Moderate Signal'
            : 'Niche / Low Signal';

    return {
      keyword: kw,
      intent: classifyKeywordIntent(kw),
      autocompleteSuggestions: suggestCount,
      exactMatchSuggestPosition: exactRankIdx >= 0 ? exactRankIdx + 1 : null,
      wikipediaArticle: wiki.article,
      wikipediaViews30d: wiki.views30d,
      demandSignal: signalLevel,
      demandScore: score,
      relatedSample: suggestions.slice(0, 3),
    };
  });

  return {
    lang,
    country,
    source: 'Live Google Autocomplete rank/breadth + Wikimedia 30-day pageviews',
    disclaimer:
      'naviseo.org never fabricates private Google Ads monthly search volumes. Use the live demand signals above together with your imported Google Search Console or Keyword Planner CSV for verified search volume figures.',
    checkedCount: results.length,
    results,
  };
}

// ---------------------------------------------------------------------------
// 8. DNS Lookup & 9. Domain Age Checker (RDAP)
// ---------------------------------------------------------------------------

async function fetchDohAnswers(name: string, type: string): Promise<Array<{ type: number; data: string }>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${encodeURIComponent(type)}`,
      { headers: { Accept: 'application/dns-json' }, signal: controller.signal }
    );
    if (!res.ok) return [];
    const json = (await res.json()) as { Answer?: Array<{ type?: number; data?: string }> };
    return (json.Answer ?? []).filter(
      (ans): ans is { type: number; data: string } => typeof ans.type === 'number' && typeof ans.data === 'string'
    );
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

function unquoteDnsTxt(raw: string): string {
  const matches = raw.match(/"([^"\\]*(?:\\.[^"\\]*)*)"/g);
  if (matches && matches.length > 0) {
    return matches.map((part) => part.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\')).join('');
  }
  return raw.replace(/^"|"$/g, '');
}

async function runDnsLookupViaDoH(domain: string) {
  const [aAns, aaaaAns, mxAns, txtAns, nsAns, cnameAns, soaAns, caaAns, dmarcAns] = await Promise.all([
    fetchDohAnswers(domain, 'A'),
    fetchDohAnswers(domain, 'AAAA'),
    fetchDohAnswers(domain, 'MX'),
    fetchDohAnswers(domain, 'TXT'),
    fetchDohAnswers(domain, 'NS'),
    fetchDohAnswers(domain, 'CNAME'),
    fetchDohAnswers(domain, 'SOA'),
    fetchDohAnswers(domain, 'CAA'),
    fetchDohAnswers(`_dmarc.${domain}`, 'TXT'),
  ]);

  const a = aAns.filter((r) => r.type === 1).map((r) => r.data);
  const aaaa = aaaaAns.filter((r) => r.type === 28).map((r) => r.data);
  const mx = mxAns
    .filter((r) => r.type === 15)
    .map((r) => {
      const m = r.data.trim().match(/^(\d+)\s+(.+?)\.?$/);
      return m ? { priority: Number(m[1]), exchange: m[2] } : null;
    })
    .filter((x): x is { priority: number; exchange: string } => x !== null)
    .sort((x, y) => x.priority - y.priority);
  const flatTxt = txtAns.filter((r) => r.type === 16).map((r) => unquoteDnsTxt(r.data));
  const flatDmarc = dmarcAns.filter((r) => r.type === 16).map((r) => unquoteDnsTxt(r.data));
  const ns = nsAns.filter((r) => r.type === 2).map((r) => r.data.replace(/\.$/, ''));
  const cname = cnameAns.filter((r) => r.type === 5).map((r) => r.data.replace(/\.$/, ''));
  const soaRaw = soaAns.find((r) => r.type === 6)?.data;
  let soa: {
    nsname: string;
    hostmaster: string;
    serial: number;
    refresh: number;
    retry: number;
    expire: number;
    minttl: number;
  } | null = null;
  if (soaRaw) {
    const parts = soaRaw.trim().split(/\s+/);
    if (parts.length >= 7) {
      soa = {
        nsname: parts[0].replace(/\.$/, ''),
        hostmaster: parts[1].replace(/\.$/, ''),
        serial: Number(parts[2]) || 0,
        refresh: Number(parts[3]) || 0,
        retry: Number(parts[4]) || 0,
        expire: Number(parts[5]) || 0,
        minttl: Number(parts[6]) || 0,
      };
    }
  }
  type CaaRecord = { critical: number; issue?: string; issuewild?: string; iodef?: string };
  const caa = caaAns
    .filter((r) => r.type === 257)
    .map((r): CaaRecord | null => {
      const m = r.data.trim().match(/^(\d+)\s+(issue|issuewild|iodef)\s+"?([^"]+)"?$/i);
      if (!m) return null;
      const tag = m[2].toLowerCase();
      return {
        critical: Number(m[1]) || 0,
        ...(tag === 'issue' ? { issue: m[3] } : tag === 'issuewild' ? { issuewild: m[3] } : { iodef: m[3] }),
      };
    })
    .filter((x): x is CaaRecord => x !== null);
  const spfRecords = flatTxt.filter((t) => /^v=spf1\b/i.test(t));

  return {
    domain,
    queriedAt: new Date().toISOString(),
    records: {
      A: a,
      AAAA: aaaa,
      MX: mx,
      NS: ns,
      CNAME: cname,
      TXT: flatTxt,
      SOA: soa,
      CAA: caa,
      SPF: spfRecords,
      DMARC: flatDmarc,
    },
    totalRecords: a.length + aaaa.length + mx.length + ns.length + cname.length + flatTxt.length + caa.length + (soa ? 1 : 0) + flatDmarc.length,
  };
}

export async function runDnsLookup(rawDomain: string) {
  const domain = normalizeCleanDomain(rawDomain);
  const g = globalThis as { WebSocketPair?: unknown; navigator?: { userAgent?: string } };
  const isWorkers =
    g.navigator?.userAgent === 'Cloudflare-Workers' || typeof g.WebSocketPair !== 'undefined';
  if (isWorkers) {
    return runDnsLookupViaDoH(domain);
  }

  const safeCall = async <T>(fn: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await fn();
    } catch {
      return fallback;
    }
  };

  const [a, aaaa, mx, txt, ns, cname, soa, caa, dmarcTxt] = await Promise.all([
    safeCall(() => dns.resolve4(domain), [] as string[]),
    safeCall(() => dns.resolve6(domain), [] as string[]),
    safeCall(() => dns.resolveMx(domain), [] as Array<{ exchange: string; priority: number }>),
    safeCall(() => dns.resolveTxt(domain), [] as string[][]),
    safeCall(() => dns.resolveNs(domain), [] as string[]),
    safeCall(() => dns.resolveCname(domain), [] as string[]),
    safeCall(() => dns.resolveSoa(domain), null),
    safeCall(() => dns.resolveCaa(domain), [] as Array<{ critical: number; issue?: string; issuewild?: string; iodef?: string }>),
    safeCall(() => dns.resolveTxt(`_dmarc.${domain}`), [] as string[][]),
  ]);

  const flatTxt = txt.map((parts) => parts.join(''));
  const flatDmarc = dmarcTxt.map((parts) => parts.join(''));
  const spfRecords = flatTxt.filter((t) => /^v=spf1\b/i.test(t));
  const totalRecords =
    a.length + aaaa.length + mx.length + ns.length + cname.length + flatTxt.length + caa.length + (soa ? 1 : 0) + flatDmarc.length;

  if (totalRecords === 0) {
    const doh = await runDnsLookupViaDoH(domain);
    if (doh.totalRecords > 0) return doh;
  }

  return {
    domain,
    queriedAt: new Date().toISOString(),
    records: {
      A: a,
      AAAA: aaaa,
      MX: mx.sort((x, y) => x.priority - y.priority),
      NS: ns,
      CNAME: cname,
      TXT: flatTxt,
      SOA: soa,
      CAA: caa,
      SPF: spfRecords,
      DMARC: flatDmarc,
    },
    totalRecords,
  };
}

function diffAge(fromDate: Date, toDate: Date) {
  let years = toDate.getUTCFullYear() - fromDate.getUTCFullYear();
  let months = toDate.getUTCMonth() - fromDate.getUTCMonth();
  let days = toDate.getUTCDate() - fromDate.getUTCDate();
  if (days < 0) {
    months -= 1;
    const prevMonthLastDay = new Date(Date.UTC(toDate.getUTCFullYear(), toDate.getUTCMonth(), 0)).getUTCDate();
    days += prevMonthLastDay;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  const totalDays = Math.max(0, Math.floor((toDate.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24)));
  return { years: Math.max(0, years), months: Math.max(0, months), days: Math.max(0, days), totalDays };
}

const COMMON_RDAP_SERVERS: Record<string, string> = {
  com: 'https://rdap.verisign.com/com/v1/',
  net: 'https://rdap.verisign.com/net/v1/',
  org: 'https://rdap.publicinterestregistry.org/rdap/',
  info: 'https://rdap.identitydigital.services/rdap/',
  io: 'https://rdap.identitydigital.services/rdap/',
  ai: 'https://rdap.identitydigital.services/rdap/',
  me: 'https://rdap.identitydigital.services/rdap/',
  app: 'https://pubapi.registry.google/rdap/',
  dev: 'https://pubapi.registry.google/rdap/',
  page: 'https://pubapi.registry.google/rdap/',
  xyz: 'https://rdap.centralnic.com/xyz/',
  fr: 'https://rdap.nic.fr/',
  uk: 'https://rdap.nominet.uk/uk/',
  nl: 'https://rdap.sidn.nl/',
  ca: 'https://rdap.ca.fury.ca/rdap/',
  au: 'https://rdap.cctld.au/rdap/',
  br: 'https://rdap.registro.br/',
  in: 'https://rdap.nixiregistry.in/rdap/',
  ly: 'https://rdap.nic.ly/',
};

const WHOIS_SERVERS_BY_TLD: Record<string, string> = {
  uk: 'whois.nic.uk',
  it: 'whois.nic.it',
  eu: 'whois.eu',
  de: 'whois.denic.de',
};

function queryRawWhois(host: string, query: string, timeoutMs = 4500): Promise<string | null> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val: string | null) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    try {
      const socket = net.createConnection({ host, port: 43, timeout: timeoutMs });
      let buf = '';
      socket.on('connect', () => {
        socket.write(`${query}\r\n`);
      });
      socket.on('data', (chunk) => {
        if (buf.length < 32768) buf += chunk.toString('utf8');
      });
      socket.on('end', () => finish(buf || null));
      socket.on('timeout', () => {
        socket.destroy();
        finish(null);
      });
      socket.on('error', () => finish(null));
    } catch {
      finish(null);
    }
  });
}

function parseWhoisIsoDate(raw: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^before\s+/i, '');
  const d = new Date(cleaned);
  if (!Number.isNaN(d.getTime())) return d.toISOString();
  // Match DD-MMM-YYYY (e.g. Nominet "01-Aug-1996")
  const dmy = cleaned.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
  if (dmy) {
    const parsed = new Date(`${dmy[2]} ${dmy[1]}, ${dmy[3]} UTC`);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  }
  // Match YYYY-MM-DD
  const ymd = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (ymd) {
    const parsed = new Date(`${ymd[1]}-${ymd[2]}-${ymd[3]}T00:00:00Z`);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  }
  return null;
}

async function lookupWhoisFallback(domain: string) {
  const tld = domain.toLowerCase().split('.').pop() || '';
  const server = WHOIS_SERVERS_BY_TLD[tld];
  if (!server) return null;
  const raw = await queryRawWhois(server, domain, 4500);
  if (!raw) return null;

  const regMatch =
    raw.match(/^\s*Registered on:\s*(.+)$/im) ||
    raw.match(/^\s*Created:\s*(.+)$/im) ||
    raw.match(/^\s*Creation Date:\s*(.+)$/im);
  const expMatch =
    raw.match(/^\s*Expiry date:\s*(.+)$/im) ||
    raw.match(/^\s*Expire Date:\s*(.+)$/im) ||
    raw.match(/^\s*Registry Expiry Date:\s*(.+)$/im);
  const updMatch =
    raw.match(/^\s*Last updated:\s*(.+)$/im) ||
    raw.match(/^\s*Last Update:\s*(.+)$/im) ||
    raw.match(/^\s*Changed:\s*(.+)$/im);
  const registrarMatch =
    raw.match(/^\s*Registrar:\s*\r?\n\s*(.+)$/im) ||
    raw.match(/^\s*Registrar:\s*(.+)$/im) ||
    raw.match(/Registrar\s*\r?\n\s*Organization:\s*(.+)$/im);
  const nsMatches = [...raw.matchAll(/^\s*Name Server:\s*(\S+)/gim)].map((m) => m[1].toLowerCase().replace(/\.$/, ''));
  const nsBlock = raw.match(/Name servers:\s*\r?\n((?:\s+\S+.*\r?\n)+)/i);
  const blockNs = nsBlock
    ? nsBlock[1]
        .split(/\r?\n/)
        .map((l) => l.trim().split(/\s+/)[0]?.toLowerCase().replace(/\.$/, ''))
        .filter((v): v is string => Boolean(v && v.includes('.')))
    : [];

  const registeredAt = parseWhoisIsoDate(regMatch?.[1] || null);
  const expiresAt = parseWhoisIsoDate(expMatch?.[1] || null);
  const updatedAt = parseWhoisIsoDate(updMatch?.[1] || null);
  const nameservers = Array.from(new Set([...nsMatches, ...blockNs]));

  if (!registeredAt && !expiresAt && nameservers.length === 0) return null;

  const regDate = registeredAt ? new Date(registeredAt) : null;
  const age = regDate && !Number.isNaN(regDate.getTime()) ? diffAge(regDate, new Date()) : null;
  const daysUntilExpiry =
    expiresAt && !Number.isNaN(new Date(expiresAt).getTime())
      ? Math.ceil((new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
      : null;

  return {
    domain,
    source: `Authoritative WHOIS (${server})`,
    registeredAt,
    updatedAt,
    expiresAt,
    age,
    daysUntilExpiry,
    registrar: registrarMatch?.[1]?.trim() || null,
    status: [] as string[],
    nameservers,
    isArchiveEstimate: false,
    archiveFirstSeenAt: null as string | null,
    note: registeredAt
      ? `Registration date retrieved live from authoritative WHOIS (${server}). Domain age alone is not a direct Google ranking factor.`
      : `Registry WHOIS (${server}) responded without disclosing a creation date for this TLD.`,
  };
}

async function lookupWaybackFirstSeen(domain: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);
  try {
    const url = `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(domain)}&output=json&limit=1&fl=timestamp,original&filter=statuscode:200`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'naviseo.org-domain-age/1.0' },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as unknown;
    if (!Array.isArray(rows) || rows.length < 2 || !Array.isArray(rows[1])) return null;
    const ts = String(rows[1][0] || '');
    if (!/^\d{8}/.test(ts)) return null;
    const iso = `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}T00:00:00Z`;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return {
      domain,
      source: 'Wayback Machine CDX (earliest public HTTP 200 snapshot)',
      registeredAt: null as string | null,
      updatedAt: null as string | null,
      expiresAt: null as string | null,
      age: diffAge(d, new Date()),
      daysUntilExpiry: null as number | null,
      registrar: null as string | null,
      status: [] as string[],
      nameservers: [] as string[],
      isArchiveEstimate: true,
      archiveFirstSeenAt: iso,
      note: `Official RDAP/WHOIS creation dates are restricted or unavailable for this TLD. Showing earliest verified Wayback Machine public archive snapshot (${iso.slice(0, 10)}), which indicates minimum online history—not the exact registrar purchase date.`,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

let ianaRdapCache: { fetchedAt: number; map: Map<string, string> } | null = null;

async function resolveAuthoritativeRdapBase(domain: string): Promise<string | null> {
  const parts = domain.toLowerCase().split('.');
  const tld = parts[parts.length - 1];
  if (!tld) return null;

  if (!ianaRdapCache || Date.now() - ianaRdapCache.fetchedAt > 12 * 60 * 60 * 1000) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const res = await fetch('https://data.iana.org/rdap/dns.json', {
        headers: { Accept: 'application/json', 'User-Agent': 'naviseo.org-rdap-checker/1.0' },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const json = (await res.json()) as { services?: Array<[string[], string[]]> };
        const map = new Map<string, string>();
        for (const [tlds, urls] of json.services || []) {
          const base = urls.find((u) => u.startsWith('https://')) || urls[0];
          if (base) {
            const norm = base.endsWith('/') ? base : `${base}/`;
            for (const item of tlds) {
              map.set(item.toLowerCase(), norm);
            }
          }
        }
        ianaRdapCache = { fetchedAt: Date.now(), map };
      }
    } catch {
      // Fall back to static map below
    }
  }

  return ianaRdapCache?.map.get(tld) || COMMON_RDAP_SERVERS[tld] || null;
}

export async function runDomainAgeCheck(rawDomain: string) {
  const domain = normalizeCleanDomain(rawDomain);
  const authBase = await resolveAuthoritativeRdapBase(domain);
  const candidateUrls = authBase ? [`${authBase}domain/${encodeURIComponent(domain)}`] : [];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    let res: Response | null = null;
    let usedSource = 'Authoritative RDAP Registry';
    let lastStatus = 0;

    for (const candidate of candidateUrls) {
      try {
        const attempt = await fetch(candidate, {
          headers: {
            Accept: 'application/rdap+json, application/json',
            'User-Agent': 'naviseo.org-rdap-checker/1.0',
          },
          signal: controller.signal,
        });
        lastStatus = attempt.status;
        if (attempt.ok || attempt.status === 404) {
          res = attempt;
          usedSource = `Authoritative RDAP (${new URL(candidate).hostname})`;
          break;
        }
      } catch {
        // continue to WHOIS / archive fallbacks
      }
    }

    if (res && res.status === 404) {
      throw new AdvancedToolHttpError(
        `No RDAP registration record found for ${domain}. It may be unregistered or not published by the registry.`,
        404
      );
    }

    if (res && res.ok) {
      const data = (await res.json()) as {
        ldhName?: string;
        status?: string[];
        events?: Array<{ eventAction?: string; eventDate?: string }>;
        nameservers?: Array<{ ldhName?: string }>;
        entities?: Array<{ roles?: string[]; vcardArray?: [string, Array<[string, Record<string, unknown>, string, unknown]>] }>;
      };

      const events = Array.isArray(data.events) ? data.events : [];
      const findEvent = (action: string) => events.find((e) => (e.eventAction || '').toLowerCase() === action)?.eventDate || null;

      const registeredAt = findEvent('registration');
      const updatedAt = findEvent('last changed') || findEvent('last update of rdap database');
      const expiresAt = findEvent('expiration');

      let registrar: string | null = null;
      for (const ent of data.entities || []) {
        if (ent.roles?.includes('registrar') && Array.isArray(ent.vcardArray?.[1])) {
          const fnField = ent.vcardArray[1].find((item) => item[0] === 'fn');
          if (fnField && typeof fnField[3] === 'string') {
            registrar = fnField[3];
            break;
          }
        }
      }

      const regDate = registeredAt ? new Date(registeredAt) : null;
      const age = regDate && !Number.isNaN(regDate.getTime()) ? diffAge(regDate, new Date()) : null;
      const daysUntilExpiry =
        expiresAt && !Number.isNaN(new Date(expiresAt).getTime())
          ? Math.ceil((new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
          : null;

      return {
        domain: data.ldhName?.toLowerCase() || domain,
        source: usedSource,
        registeredAt,
        updatedAt,
        expiresAt,
        age,
        daysUntilExpiry,
        registrar,
        status: Array.isArray(data.status) ? data.status : [],
        nameservers: (data.nameservers || []).map((n) => n.ldhName?.toLowerCase()).filter(Boolean) as string[],
        isArchiveEstimate: false,
        archiveFirstSeenAt: null as string | null,
        note: registeredAt
          ? 'Domain registration date is sourced from authoritative public RDAP records. Domain age alone is not a direct Google ranking factor.'
          : 'The registry responded without disclosing a registration date for this TLD.',
      };
    }

    // Fallback 1: Authoritative WHOIS port-43 for rate-limited / non-RDAP ccTLDs (.co.uk, .it, .eu, .de)
    const whoisResult = await lookupWhoisFallback(domain);
    if (whoisResult && whoisResult.registeredAt) {
      return whoisResult;
    }

    // Fallback 2: Earliest public Wayback Machine snapshot (transparently labeled as archive estimate, never fake RDAP)
    const archiveResult = await lookupWaybackFirstSeen(domain);
    if (archiveResult) {
      return {
        ...archiveResult,
        registrar: whoisResult?.registrar || null,
        nameservers: whoisResult?.nameservers || [],
        expiresAt: whoisResult?.expiresAt || null,
        daysUntilExpiry: whoisResult?.daysUntilExpiry ?? null,
      };
    }

    if (whoisResult) {
      return whoisResult;
    }

    throw new AdvancedToolHttpError(
      lastStatus
        ? `Public RDAP registry returned HTTP ${lastStatus} and no public WHOIS or Wayback archive date was found for ${domain}.`
        : `No public RDAP, WHOIS, or Wayback archive record was available for ${domain}. This TLD may restrict public lookup.`,
      422
    );
  } catch (err) {
    if (err instanceof AdvancedToolHttpError) throw err;
    throw new AdvancedToolHttpError(`Domain age lookup timed out or failed for ${domain}. Please try again.`, 502);
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// 6. AI Meta Title Generator & 7. AI Meta Description Generator
// ---------------------------------------------------------------------------

export interface AiMetaInput {
  mode: 'title' | 'description';
  topic: string;
  primaryKeyword: string;
  brandName?: string;
  audience?: string;
  tone?: 'professional' | 'friendly' | 'direct' | 'technical';
  url?: string;
  geminiApiKey?: string;
}

function measureTitlePixels(text: string): { px: number; estPx: number } {
  const px = measureSerpPixelWidth(text, 20);
  // estPx kept as a backwards-compatible alias; value is real Arial width.
  return { px, estPx: px };
}

function buildRuleBasedTitles(input: AiMetaInput): Array<{ text: string; angle: string; chars: number; px: number; estPx: number }> {
  const kw = input.primaryKeyword.trim() || input.topic.trim();
  const capKw = kw.replace(/\b\w/g, (c) => c.toUpperCase());
  const topic = input.topic.trim() || capKw;
  const capTopic = topic.replace(/\b\w/g, (c) => c.toUpperCase());
  const brand = input.brandName?.trim();
  const suffix = brand ? ` | ${brand}` : '';
  const audience = input.audience?.trim() || 'Teams & Creators';

  const raw = [
    { angle: 'Direct / Core Intent', text: `${capKw}: Complete Practical Guide${suffix}` },
    { angle: 'How-To Outcome', text: `How to Master ${capKw} Step by Step${suffix}` },
    { angle: 'Action & Benefit', text: `${capTopic} — Fast Checklist & Examples${suffix}` },
    { angle: 'Audience-Focused', text: `${capKw} for ${audience}${suffix}` },
    { angle: 'Problem / Solution', text: `${capKw}: Common Mistakes & Real Fixes${suffix}` },
    { angle: 'Concise / Mobile-Safe', text: `${capKw} Guide & Best Practices` },
    { angle: 'Question Angle', text: `What Is ${capKw}? Clear Guide & Examples` },
    { angle: 'Tool / Comparison', text: `${capKw} Explained: What Works & Limits${suffix}` },
  ];

  return raw.map((item) => {
    const clean = item.text.length > 68 ? item.text.slice(0, 65).trimEnd() + '…' : item.text;
    return { text: clean, angle: item.angle, chars: clean.length, ...measureTitlePixels(clean) };
  });
}

function buildRuleBasedDescriptions(input: AiMetaInput): Array<{ text: string; angle: string; chars: number }> {
  const kw = input.primaryKeyword.trim() || input.topic.trim();
  const topic = input.topic.trim() || kw;
  const brand = input.brandName?.trim() ? ` on ${input.brandName.trim()}` : '';
  const audience = input.audience?.trim() || 'site owners and marketers';

  const raw = [
    {
      angle: 'Clear Summary',
      text: `Learn ${kw} with step-by-step instructions, practical examples, and common mistakes to avoid. Written for ${audience}${brand}.`,
    },
    {
      angle: 'Action & Outcome',
      text: `Use this practical guide to ${topic.toLowerCase()}. Compare proven workflows, check technical limits, and apply real fixes today.`,
    },
    {
      angle: 'Mobile-First (≤120 chars)',
      text: `Master ${kw} fast with clear steps, real examples, and troubleshooting tips${brand}.`,
    },
    {
      angle: 'Question & Answer',
      text: `Wondering how ${kw} works? Get direct answers, a clean checklist, and honest caveats before you publish or optimize.`,
    },
    {
      angle: 'Checklist Focus',
      text: `Step-by-step ${kw} checklist covering setup, verification, edge cases, and practical recommendations—zero guesswork${brand}.`,
    },
    {
      angle: 'Technical Clarity',
      text: `Understand ${kw} accurately: what it measures, common errors that skew results, and verified fixes you can run right away.`,
    },
  ];

  return raw.map((item) => {
    const text = item.text.length > 160 ? item.text.slice(0, 157).trimEnd() + '...' : item.text;
    return { text, angle: item.angle, chars: text.length };
  });
}

export async function runAiMetaGenerate(input: AiMetaInput) {
  let extractedContext = '';
  if (input.url && input.url.trim()) {
    try {
      const valid = ensurePublicUrl(input.url);
      const res = await safePublicFetch(valid, { timeoutMs: 6000, maxBytes: 1024 * 1024 });
      const $ = cheerio.load(res.bodyText);
      const pageTitle = $('title').first().text().trim();
      const h1 = $('h1').first().text().trim();
      const firstP = $('main p, article p, p').first().text().trim().slice(0, 260);
      extractedContext = [pageTitle && `Current Title: ${pageTitle}`, h1 && `H1: ${h1}`, firstP && `Excerpt: ${firstP}`]
        .filter(Boolean)
        .join(' | ');
    } catch {
      extractedContext = '';
    }
  }

  const topic = (input.topic || input.primaryKeyword || '').trim();
  const primaryKeyword = (input.primaryKeyword || input.topic || '').trim();
  if (!topic && !primaryKeyword) {
    throw new AdvancedToolHttpError('Please enter a topic or primary keyword.', 400);
  }

  const normalizedInput: AiMetaInput = { ...input, topic, primaryKeyword };
  const geminiKey = (
    (typeof input === 'object' && 'geminiApiKey' in input && typeof (input as { geminiApiKey?: string }).geminiApiKey === 'string'
      ? (input as { geminiApiKey?: string }).geminiApiKey
      : undefined) ||
    (typeof process !== 'undefined' ? process.env?.GEMINI_API_KEY : undefined) ||
    ''
  ).trim();

  if (geminiKey) {
    try {
      const prompt =
        input.mode === 'title'
          ? `Generate 6 distinct, natural, non-clickbait SEO HTML <title> tag suggestions for this page. Do NOT use emojis, ALL CAPS, or keyword stuffing. Keep each concise (~45-62 chars) with the core keyword early. Respond ONLY with a valid JSON array of objects: [{"angle":"...","text":"..."}].
Topic: ${topic}
Primary keyword: ${primaryKeyword}
Brand: ${input.brandName || 'none'}
Audience: ${input.audience || 'general web readers'}
Tone: ${input.tone || 'direct'}
${extractedContext ? `Live page context: ${extractedContext}` : ''}`
          : `Generate 6 distinct, accurate, natural SEO <meta name="description"> suggestions. No emojis, no guarantees of rankings, no fake stats. Keep 5 suggestions between 120-155 chars and 1 concise mobile suggestion under 120 chars. Respond ONLY with a valid JSON array of objects: [{"angle":"...","text":"..."}].
Topic: ${topic}
Primary keyword: ${primaryKeyword}
Brand: ${input.brandName || 'none'}
Audience: ${input.audience || 'general web readers'}
Tone: ${input.tone || 'direct'}
${extractedContext ? `Live page context: ${extractedContext}` : ''}`;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      let text = '';
      try {
        const res = await fetch(
          'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': geminiKey,
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
            }),
            signal: controller.signal,
          }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          text = data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
        }
      } finally {
        clearTimeout(timer);
      }
      const jsonMatch = /\[[\s\S]*\]/.exec(text);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]) as Array<{ angle?: string; text?: string }>;
        if (Array.isArray(parsed) && parsed.length >= 3) {
          const suggestions = parsed
            .filter((x) => typeof x?.text === 'string' && x.text.trim().length > 10)
            .slice(0, 8)
            .map((x) => {
              const t = x.text!.trim();
              return input.mode === 'title'
                ? { text: t, angle: String(x.angle || 'Editorial Option'), chars: t.length, ...measureTitlePixels(t) }
                : { text: t, angle: String(x.angle || 'Editorial Option'), chars: t.length };
            });
          if (suggestions.length >= 3) {
            return {
              mode: input.mode,
              engine: 'gemini' as const,
              engineLabel: 'Live AI Model (Server-Side)',
              extractedContext: extractedContext || null,
              suggestions,
            };
          }
        }
      }
    } catch {
      // fall through cleanly to deterministic SEO formula engine
    }
  }

  return {
    mode: input.mode,
    engine: 'rule-based' as const,
    engineLabel: 'Smart SEO Formula Engine (Deterministic)',
    extractedContext: extractedContext || null,
    suggestions: input.mode === 'title' ? buildRuleBasedTitles(normalizedInput) : buildRuleBasedDescriptions(normalizedInput),
  };
}
