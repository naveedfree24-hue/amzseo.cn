import dns from 'node:dns/promises';
import * as cheerio from 'cheerio';
import { GoogleGenAI } from '@google/genai';
import { safePublicFetch, validatePublicUrlSyntax } from '../security/ssrf.ts';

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

  const questionPrefixes = ['how', 'what', 'why', 'when', 'where', 'who', 'which', 'can', 'is', 'does', 'should', 'will'];
  const fetched = await mapWithConcurrency(questionPrefixes, 4, async (prefix) => ({
    prefix,
    items: await fetchGoogleSuggest(`${prefix} ${cleanSeed}`, lang, country),
  }));

  const seen = new Set<string>();
  const questions: Array<{ question: string; starter: string; intent: string; wordCount: number }> = [];
  for (const bucket of fetched) {
    for (const item of bucket.items) {
      const normalized = item.trim();
      const key = normalized.toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const formatted = normalized.endsWith('?') ? normalized : `${normalized.charAt(0).toUpperCase()}${normalized.slice(1)}?`;
      questions.push({
        question: formatted,
        starter: bucket.prefix.toUpperCase(),
        intent: classifyKeywordIntent(normalized),
        wordCount: normalized.split(/\s+/).length,
      });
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
    const signalLevel: 'High Signal' | 'Moderate Signal' | 'Niche / Low Signal' =
      (exactRankIdx >= 0 && exactRankIdx <= 2) || suggestCount >= 8 || (wiki.views30d ?? 0) >= 5000
        ? 'High Signal'
        : suggestCount >= 4 || (wiki.views30d ?? 0) >= 500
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

export async function runDnsLookup(rawDomain: string) {
  const domain = normalizeCleanDomain(rawDomain);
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
    totalRecords: a.length + aaaa.length + mx.length + ns.length + cname.length + flatTxt.length + caa.length + (soa ? 1 : 0) + flatDmarc.length,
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
  co: 'https://rdap.nic.co/',
  app: 'https://pubapi.registry.google/rdap/',
  dev: 'https://pubapi.registry.google/rdap/',
  page: 'https://pubapi.registry.google/rdap/',
  xyz: 'https://rdap.centralnic.com/xyz/',
  me: 'https://rdap.identitydigital.services/rdap/',
  fr: 'https://rdap.nic.fr/',
  uk: 'https://rdap.nominet.uk/uk/',
};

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
  const candidateUrls = [
    ...(authBase ? [`${authBase}domain/${encodeURIComponent(domain)}`] : []),
    `https://rdap.org/domain/${encodeURIComponent(domain)}`,
  ];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    let res: Response | null = null;
    let usedSource = 'Authoritative RDAP Registry';
    let lastStatus = 502;
    for (const candidate of candidateUrls) {
      const attempt = await fetch(candidate, {
        headers: {
          Accept: 'application/rdap+json, application/json',
          'User-Agent': 'Mozilla/5.0 (compatible; naviseo.org-rdap-checker/1.0)',
        },
        signal: controller.signal,
      });
      lastStatus = attempt.status;
      if (attempt.ok || attempt.status === 404) {
        res = attempt;
        usedSource = candidate.includes('rdap.org') ? 'Public RDAP (rdap.org)' : `Authoritative RDAP (${new URL(candidate).hostname})`;
        break;
      }
    }
    if (!res) {
      throw new AdvancedToolHttpError(`RDAP registry lookup returned HTTP ${lastStatus} for ${domain}.`, 502);
    }
    if (res.status === 404) {
      throw new AdvancedToolHttpError(`No RDAP registration record found for ${domain}. It may be unregistered or use a registry without public RDAP.`, 404);
    }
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
      note: registeredAt
        ? 'Domain registration date is sourced from public RDAP records. Domain age alone is not a direct Google ranking factor.'
        : 'The registry responded without disclosing a registration date for this TLD.',
    };
  } catch (err) {
    if (err instanceof AdvancedToolHttpError) throw err;
    throw new AdvancedToolHttpError(`RDAP lookup timed out or failed for ${domain}. Please try again.`, 502);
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
}

function estimateTitlePixels(text: string): number {
  return Math.round(text.length * 8.6);
}

function buildRuleBasedTitles(input: AiMetaInput): Array<{ text: string; angle: string; chars: number; estPx: number }> {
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
    return { text: clean, angle: item.angle, chars: clean.length, estPx: estimateTitlePixels(clean) };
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
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (geminiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: geminiKey });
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

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });
      const text = response.text || '';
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
                ? { text: t, angle: String(x.angle || 'Editorial Option'), chars: t.length, estPx: estimateTitlePixels(t) }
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
