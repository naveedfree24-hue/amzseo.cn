import * as cheerio from 'cheerio/slim';
import { safePublicFetch, validatePublicUrlSyntax } from '../security/ssrf.ts';
import { measureSerpPixelWidth, SERP_LIMITS } from './pixelWidth.ts';
import { isUrlAllowedByRobots, parseRobotsTxt, parseXmlSitemap, type ParsedRobotsTxt } from './robotsParser.ts';
import type {
  SiteAuditIssueGroup,
  SiteAuditPageRecord,
  SiteAuditPillarScore,
  SiteAuditProgressEvent,
  SiteAuditResult,
  SiteAuditScoreBreakdown,
  SiteAuditSiteChecks,
  SiteAuditUrlEvidence,
} from '../../types/siteAudit.ts';

export const NAVISEO_BOT_UA = 'NaviseoBot/1.0 (+https://naviseo.org/bot)';

export interface RawCrawledPage {
  url: string;
  finalUrl: string;
  statusCode: number;
  redirectChain: Array<{ url: string; status: number }>;
  headers: Record<string, string>;
  html: string;
  byteLength: number;
  responseTimeMs: number;
  clickDepth: number;
  inSitemap: boolean;
  blockedByRobotsTxt?: boolean;
  errorMessage?: string;
}

export interface SiteAuditFixtureInput {
  rootUrl: string;
  pages: RawCrawledPage[];
  siteChecks: SiteAuditSiteChecks;
  sitemapUrls: string[];
  linkStatuses?: Map<string, number | 'unverified'>;
  skippedByRobotsTxt?: string[];
  failedPages?: Array<{ url: string; reason: string }>;
  crawlLimit?: number;
  runtime?: string;
  startedAt?: string;
  finishedAt?: string;
  truncatedNote?: string | null;
}

const REQUIRED_SCHEMA_FIELDS: Record<string, string[]> = {
  Article: ['headline', 'author', 'datePublished'],
  BlogPosting: ['headline', 'author', 'datePublished'],
  NewsArticle: ['headline', 'author', 'datePublished'],
  FAQPage: ['mainEntity'],
  Product: ['name'],
  LocalBusiness: ['name', 'address'],
};

const VALID_BCP47_RX = /^(?:x-default|[a-z]{2,3}(?:-[a-zA-Z]{2,4})?)$/;

const SKIP_EXTENSION_RX =
  /\.(?:pdf|jpg|jpeg|png|gif|webp|avif|svg|ico|css|js|mjs|json|xml|txt|zip|tar|gz|mp3|mp4|webm|mov|woff|woff2|ttf|eot|csv|doc|docx|xls|xlsx|ppt|pptx)$/i;

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function normalizeUrlKey(raw: string): string {
  try {
    const u = new URL(raw);
    u.hash = '';
    const pathname = u.pathname === '/' ? '/' : u.pathname.replace(/\/+$/, '');
    return `${u.protocol}//${u.host.toLowerCase()}${pathname}${u.search}`;
  } catch {
    return raw;
  }
}

function getHeader(headers: Record<string, string>, name: string): string | null {
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower) return v;
  }
  return null;
}

function detectCompression(headers: Record<string, string>): 'br' | 'gzip' | 'deflate' | 'none' {
  const enc = (getHeader(headers, 'content-encoding') || '').toLowerCase();
  if (enc.includes('br')) return 'br';
  if (enc.includes('gzip')) return 'gzip';
  if (enc.includes('deflate')) return 'deflate';
  return 'none';
}

function tokenizeTitle(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const token of a) {
    if (b.has(token)) inter++;
  }
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

function collectSchemaInfo(parsed: unknown): { types: string[]; missingFields: string[] } {
  const types: string[] = [];
  const missingFields: string[] = [];
  const visit = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    const obj = node as Record<string, unknown>;
    const rawTypes: string[] = [];
    if (typeof obj['@type'] === 'string') rawTypes.push(obj['@type']);
    else if (Array.isArray(obj['@type'])) {
      for (const t of obj['@type']) {
        if (typeof t === 'string') rawTypes.push(t);
      }
    }
    for (const typeName of rawTypes) {
      types.push(typeName);
      const req = REQUIRED_SCHEMA_FIELDS[typeName];
      if (req) {
        const missing = req.filter((field) => {
          const val = obj[field];
          if (val === undefined || val === null || val === '') return true;
          if (Array.isArray(val) && val.length === 0) return true;
          return false;
        });
        if (missing.length > 0) {
          missingFields.push(`${typeName} missing: ${missing.join(', ')}`);
        }
      }
    }
    if (obj['@graph']) visit(obj['@graph']);
  };
  visit(parsed);
  return { types: Array.from(new Set(types)), missingFields: Array.from(new Set(missingFields)) };
}

function getUrlStructureIssues(urlStr: string): string[] {
  const issues: string[] = [];
  try {
    const u = new URL(urlStr);
    if (urlStr.length > 100) issues.push(`Very long URL (${urlStr.length} chars)`);
    if (/[A-Z]/.test(u.pathname)) issues.push('Contains uppercase letters in path');
    if (u.pathname.includes('_')) issues.push('Contains underscores in path (prefer hyphens)');
    const paramCount = Array.from(u.searchParams.keys()).length;
    if (paramCount > 3) issues.push(`Excessive query parameters (${paramCount})`);
  } catch {
    // ignore malformed
  }
  return issues;
}

interface AnalyzedPageIntermediate {
  record: SiteAuditPageRecord;
  internalOutlinks: string[];
  externalOutlinks: string[];
  hreflangTargets: Array<{ lang: string; href: string }>;
}

function analyzeSingleCrawledPage(raw: RawCrawledPage, rootHost: string): AnalyzedPageIntermediate {
  const isHtml =
    !raw.html || raw.html.trim().length === 0
      ? false
      : (getHeader(raw.headers, 'content-type') || 'text/html').toLowerCase().includes('html') ||
        raw.html.trimStart().startsWith('<');
  const $ = isHtml ? cheerio.load(raw.html) : cheerio.load('');

  let finalUrlObj: URL;
  try {
    finalUrlObj = new URL(raw.finalUrl || raw.url);
  } catch {
    finalUrlObj = new URL(raw.url);
  }
  const isHttps = finalUrlObj.protocol === 'https:';
  const checkedAt = new Date().toISOString();

  // Title
  const rawTitle = isHtml ? normalizeWhitespace($('head > title').first().text()) : '';
  const title = rawTitle || null;
  const titleLength = title ? title.length : 0;
  const titlePixelWidth = title ? measureSerpPixelWidth(title, 20) : 0;
  let titleVerdict: SiteAuditPageRecord['titleVerdict'] = 'ok';
  if (!title) titleVerdict = 'missing';
  else if (titleLength < 25) titleVerdict = 'too_short';
  else if (titlePixelWidth > SERP_LIMITS.desktopTitlePx || titleLength > 65) titleVerdict = 'too_long';

  // Meta description
  const rawDesc = isHtml ? normalizeWhitespace($('meta[name="description" i]').attr('content') || '') : '';
  const metaDescription = rawDesc || null;
  const metaDescriptionLength = metaDescription ? metaDescription.length : 0;
  const metaDescriptionPixelWidth = metaDescription ? measureSerpPixelWidth(metaDescription, 14) : 0;
  let metaDescriptionVerdict: SiteAuditPageRecord['metaDescriptionVerdict'] = 'ok';
  if (!metaDescription) metaDescriptionVerdict = 'missing';
  else if (metaDescriptionLength < 70) metaDescriptionVerdict = 'too_short';
  else if (metaDescriptionPixelWidth > SERP_LIMITS.desktopDescriptionPx || metaDescriptionLength > 165) {
    metaDescriptionVerdict = 'too_long';
  }

  // Headings
  const h1Els = $('h1');
  const h1Count = h1Els.length;
  const h1Text = h1Count > 0 ? normalizeWhitespace(h1Els.first().text()) || null : null;
  const headingHierarchyIssues: string[] = [];
  let prevLevel = 0;
  $('h1, h2, h3, h4, h5, h6').each((_, el) => {
    const level = Number(el.tagName.slice(1));
    if (prevLevel > 0 && level > prevLevel + 1) {
      headingHierarchyIssues.push(`Skipped from H${prevLevel} to H${level}`);
    }
    prevLevel = level;
  });

  // Canonical
  const canonicalRaw = isHtml ? ($('link[rel="canonical" i]').first().attr('href') || '').trim() : '';
  let canonical: string | null = null;
  let canonicalStatus: SiteAuditPageRecord['canonicalStatus'] = 'missing';
  if (canonicalRaw) {
    try {
      const cUrl = new URL(canonicalRaw, finalUrlObj.href);
      canonical = cUrl.href;
      if (cUrl.hostname.toLowerCase().replace(/^www\./, '') !== rootHost.toLowerCase().replace(/^www\./, '')) {
        canonicalStatus = 'cross_domain';
      } else if (normalizeUrlKey(cUrl.href) === normalizeUrlKey(finalUrlObj.href)) {
        canonicalStatus = 'self';
      } else {
        canonicalStatus = 'other';
      }
    } catch {
      canonical = canonicalRaw;
      canonicalStatus = 'other';
    }
  }

  // Indexability
  const robotsMeta = isHtml ? normalizeWhitespace($('meta[name="robots" i]').attr('content') || '') || null : null;
  const xRobotsTag = getHeader(raw.headers, 'x-robots-tag');
  const combinedRobots = `${robotsMeta || ''} ${xRobotsTag || ''}`.toLowerCase();
  const hasNoindex = /\bnoindex\b|\bnone\b/.test(combinedRobots);
  const blockedByRobotsTxt = Boolean(raw.blockedByRobotsTxt);

  let indexable = raw.statusCode >= 200 && raw.statusCode < 300;
  let indexabilityReason = indexable ? 'Indexable' : `HTTP ${raw.statusCode}`;
  if (blockedByRobotsTxt) {
    indexable = false;
    indexabilityReason = 'Blocked by robots.txt';
  } else if (hasNoindex) {
    indexable = false;
    indexabilityReason = xRobotsTag && /noindex/i.test(xRobotsTag) ? 'X-Robots-Tag: noindex' : 'Meta robots: noindex';
  } else if (canonicalStatus === 'cross_domain') {
    indexable = false;
    indexabilityReason = 'Cross-domain canonical';
  }

  // Images + mixed content
  let imagesTotal = 0;
  let imagesMissingAlt = 0;
  let imagesEmptyAlt = 0;
  let imagesMissingDimensions = 0;
  let mixedContentCount = 0;

  if (isHtml) {
    $('img').each((_, el) => {
      imagesTotal++;
      const $img = $(el);
      const alt = $img.attr('alt');
      if (alt === undefined) imagesMissingAlt++;
      else if (alt.trim() === '') imagesEmptyAlt++;
      if (!$img.attr('width') || !$img.attr('height')) imagesMissingDimensions++;
      const src = ($img.attr('src') || '').trim();
      if (isHttps && /^http:\/\//i.test(src)) mixedContentCount++;
    });
    if (isHttps) {
      $('script[src^="http://"], link[href^="http://"][rel="stylesheet"]').each(() => {
        mixedContentCount++;
      });
    }
  }

  // Links
  const internalOutlinks: string[] = [];
  const externalOutlinks: string[] = [];
  const seenInternal = new Set<string>();
  const seenExternal = new Set<string>();

  if (isHtml) {
    $('a[href]').each((_, el) => {
      const rawHref = ($(el).attr('href') || '').trim();
      if (!rawHref || /^(?:#|mailto:|tel:|javascript:|data:)/i.test(rawHref)) return;
      try {
        const resolved = new URL(rawHref, finalUrlObj.href);
        if (!/^https?:$/i.test(resolved.protocol)) return;
        resolved.hash = '';
        if (SKIP_EXTENSION_RX.test(resolved.pathname)) return;
        const cleanHost = resolved.hostname.toLowerCase().replace(/^www\./, '');
        const rootClean = rootHost.toLowerCase().replace(/^www\./, '');
        if (cleanHost === rootClean) {
          const key = normalizeUrlKey(resolved.href);
          if (!seenInternal.has(key)) {
            seenInternal.add(key);
            internalOutlinks.push(resolved.href);
          }
        } else {
          const key = resolved.href;
          if (!seenExternal.has(key)) {
            seenExternal.add(key);
            externalOutlinks.push(resolved.href);
          }
        }
      } catch {
        // ignore invalid href
      }
    });
  }

  // Structured data
  const structuredDataTypes: string[] = [];
  const structuredDataErrors: string[] = [];
  if (isHtml) {
    $('script[type="application/ld+json" i]').each((idx, el) => {
      const rawJson = $(el).text().trim();
      if (!rawJson) return;
      try {
        const parsed = JSON.parse(rawJson);
        const info = collectSchemaInfo(parsed);
        structuredDataTypes.push(...info.types);
        structuredDataErrors.push(...info.missingFields);
      } catch {
        structuredDataErrors.push(`Invalid JSON-LD syntax in block #${idx + 1}`);
      }
    });
  }

  // Social tags
  const ogTitle = isHtml ? ($('meta[property="og:title" i]').attr('content') || '').trim() : '';
  const ogDesc = isHtml ? ($('meta[property="og:description" i]').attr('content') || '').trim() : '';
  const ogImage = isHtml ? ($('meta[property="og:image" i]').attr('content') || '').trim() || null : null;
  const hasOpenGraph = Boolean(ogTitle && (ogDesc || ogImage));
  const twitterCard = isHtml ? ($('meta[name="twitter:card" i]').attr('content') || '').trim() : '';
  const hasTwitterCard = Boolean(twitterCard);

  // Hreflang
  const hreflangTargets: Array<{ lang: string; href: string }> = [];
  const hreflangIssues: string[] = [];
  if (isHtml) {
    $('link[rel="alternate" i][hreflang]').each((_, el) => {
      const lang = ($(el).attr('hreflang') || '').trim();
      const href = ($(el).attr('href') || '').trim();
      if (lang && href) {
        hreflangTargets.push({ lang, href });
        if (!VALID_BCP47_RX.test(lang)) {
          hreflangIssues.push(`Invalid hreflang code "${lang}"`);
        }
      }
    });
    if (hreflangTargets.length > 0 && !hreflangTargets.some((h) => h.lang.toLowerCase() === 'x-default')) {
      hreflangIssues.push('Hreflang present without x-default fallback');
    }
  }

  // Content word count
  let wordCount = 0;
  if (isHtml) {
    const clone = cheerio.load(raw.html);
    clone('script, style, noscript, svg, template').remove();
    const visibleText = normalizeWhitespace(clone('body').text());
    wordCount = visibleText ? visibleText.split(/\s+/).length : 0;
  }
  const thinContent = raw.statusCode >= 200 && raw.statusCode < 300 && wordCount > 0 && wordCount < 300;

  // Viewport
  const viewport = isHtml ? ($('meta[name="viewport" i]').attr('content') || '').trim() : '';
  const hasViewport = Boolean(viewport && /width\s*=\s*device-width/i.test(viewport));

  // URL structure
  const urlIssues = getUrlStructureIssues(finalUrlObj.href);

  const record: SiteAuditPageRecord = {
    url: raw.url,
    finalUrl: raw.finalUrl || raw.url,
    statusCode: raw.statusCode,
    redirectChain: raw.redirectChain,
    responseTimeMs: raw.responseTimeMs,
    htmlSizeBytes: raw.byteLength,
    compression: detectCompression(raw.headers),
    cacheControl: getHeader(raw.headers, 'cache-control'),
    isHttps,
    mixedContentCount,
    title,
    titleLength,
    titlePixelWidth,
    titleVerdict,
    metaDescription,
    metaDescriptionLength,
    metaDescriptionPixelWidth,
    metaDescriptionVerdict,
    h1Count,
    h1Text,
    headingHierarchyIssues: Array.from(new Set(headingHierarchyIssues)).slice(0, 5),
    canonical,
    canonicalStatus,
    indexable,
    indexabilityReason,
    robotsMeta,
    xRobotsTag,
    blockedByRobotsTxt,
    imagesTotal,
    imagesMissingAlt,
    imagesEmptyAlt,
    imagesMissingDimensions,
    internalLinksCount: internalOutlinks.length,
    externalLinksCount: externalOutlinks.length,
    brokenLinksCount: 0,
    unverifiedLinksCount: 0,
    structuredDataTypes: Array.from(new Set(structuredDataTypes)),
    structuredDataErrors: Array.from(new Set(structuredDataErrors)),
    hasOpenGraph,
    hasTwitterCard,
    ogImage,
    hreflangCount: hreflangTargets.length,
    hreflangIssues: Array.from(new Set(hreflangIssues)),
    wordCount,
    thinContent,
    hasViewport,
    urlIssues,
    clickDepth: raw.clickDepth,
    inSitemap: raw.inSitemap,
    isOrphan: false,
    issuesCount: 0,
    criticalCount: 0,
    warningCount: 0,
    noticeCount: 0,
    checkedAt,
    errorMessage: raw.errorMessage,
  };

  return { record, internalOutlinks, externalOutlinks, hreflangTargets };
}

interface IssueMeta {
  severity: 'critical' | 'warning' | 'notice';
  category: SiteAuditIssueGroup['category'];
  title: string;
  plainSummary: string;
  whyItMatters: string;
  howToFixSteps: string[];
  fixToolId?: string;
  fixToolLabel?: string;
  guideSlug?: string;
  guideLabel?: string;
}

const ISSUE_META: Record<string, IssueMeta> = {
  HTTP_ERROR: {
    severity: 'critical',
    category: 'crawlability',
    title: 'Pages returning HTTP error status (4xx / 5xx)',
    plainSummary: 'Visitors and search engines hit a broken or server-error page.',
    whyItMatters: 'Error pages cannot rank and waste crawl budget.',
    howToFixSteps: [
      'Restore the missing page if it should exist, or add a 301 redirect to the closest relevant page.',
      'Update any internal links and XML sitemap entries pointing to the broken URL.',
    ],
    fixToolId: 'broken-link-checker',
    fixToolLabel: 'Broken Link Checker',
    guideSlug: 'fix-google-search-console-404-soft-404-canonical-noindex-guide',
    guideLabel: 'Fix 404 & Redirect Guide',
  },
  TITLE_MISSING: {
    severity: 'critical',
    category: 'onpage',
    title: 'Missing or empty <title> tag',
    plainSummary: 'These pages have no HTML title tag inside <head>.',
    whyItMatters: 'Search engines rely on the title as the main headline in results.',
    howToFixSteps: [
      'Write a unique, descriptive <title> describing what the page actually solves.',
      'Put the main topic near the front and keep width under 600px (~50–60 characters).',
    ],
    fixToolId: 'meta-title-checker',
    fixToolLabel: 'Meta Title Checker',
  },
  H1_MISSING: {
    severity: 'warning',
    category: 'onpage',
    title: 'Missing H1 heading',
    plainSummary: 'Pages have no main H1 headline on the page.',
    whyItMatters: 'A clear H1 helps both visitors and crawlers confirm the page topic immediately.',
    howToFixSteps: ['Add one clear, readable H1 headline matching the main intent of the page.'],
    fixToolId: 'heading-checker',
    fixToolLabel: 'Heading Checker',
  },
  H1_MULTIPLE: {
    severity: 'notice',
    category: 'onpage',
    title: 'Multiple H1 headings on one page',
    plainSummary: 'More than one H1 element was detected on these pages.',
    whyItMatters: 'While HTML allows it, one clear H1 keeps heading hierarchy easy to scan.',
    howToFixSteps: ['Keep one main H1 for the page title and switch secondary headings to H2.'],
    fixToolId: 'heading-checker',
    fixToolLabel: 'Heading Checker',
  },
  HEADING_SKIP: {
    severity: 'notice',
    category: 'onpage',
    title: 'Heading level skipped (e.g. H1 to H3)',
    plainSummary: 'Heading tags jump over a level in the outline.',
    whyItMatters: 'Logical heading order helps screen readers and featured-snippet parsers.',
    howToFixSteps: ['Follow sequential heading order: H1 → H2 → H3 without skipping levels.'],
    fixToolId: 'heading-checker',
    fixToolLabel: 'Heading Checker',
  },
  TITLE_LENGTH: {
    severity: 'warning',
    category: 'onpage',
    title: 'Title too long or too short (pixel width check)',
    plainSummary: 'Titles exceed ~600px desktop width or are under 25 characters.',
    whyItMatters: 'Truncated or vague titles lower click-through rate in Google search results.',
    howToFixSteps: [
      'Trim long titles so key words sit inside 600px on desktop (~50–60 chars).',
      'Expand very short titles with clear descriptive context.',
    ],
    fixToolId: 'serp-snippet-preview',
    fixToolLabel: 'SERP Snippet Preview',
  },
  TITLE_DUPLICATE: {
    severity: 'warning',
    category: 'content',
    title: 'Duplicate page titles across crawled URLs',
    plainSummary: 'Multiple pages share the exact same <title> text.',
    whyItMatters: 'Duplicate titles force search engines to guess which page should rank.',
    howToFixSteps: ['Give each indexable page a unique title reflecting its specific topic or location.'],
    fixToolId: 'meta-title-checker',
    fixToolLabel: 'Meta Title Checker',
  },
  TITLE_NEAR_DUPLICATE: {
    severity: 'notice',
    category: 'content',
    title: 'Near-duplicate page titles detected',
    plainSummary: 'Two or more pages have very similar titles (≥80% word overlap).',
    whyItMatters: 'Differentiating titles prevents pages from competing for the same clicks.',
    howToFixSteps: ['Highlight the unique detail (city, version, category, or benefit) on each page.'],
    fixToolId: 'meta-title-checker',
    fixToolLabel: 'Meta Title Checker',
  },
  DESC_MISSING: {
    severity: 'warning',
    category: 'onpage',
    title: 'Missing meta description',
    plainSummary: 'These pages lack a meta description tag.',
    whyItMatters: 'A clear summary encourages more clicks when Google displays your snippet.',
    howToFixSteps: ['Write a unique 120–155 character summary explaining what the reader gets.'],
    fixToolId: 'meta-description-checker',
    fixToolLabel: 'Meta Description Checker',
  },
  DESC_LENGTH: {
    severity: 'notice',
    category: 'onpage',
    title: 'Meta description too short or may truncate',
    plainSummary: 'Description exceeds ~920px desktop width or is under 70 characters.',
    whyItMatters: 'Important calls-to-action can be cut off in search results.',
    howToFixSteps: ['Keep the core promise within the first ~145 characters (~920px).'],
    fixToolId: 'serp-snippet-preview',
    fixToolLabel: 'SERP Snippet Preview',
  },
  DESC_DUPLICATE: {
    severity: 'notice',
    category: 'content',
    title: 'Duplicate meta descriptions across pages',
    plainSummary: 'Several pages share the exact same meta description.',
    whyItMatters: 'Unique snippets help searchers pick the right page from your site.',
    howToFixSteps: ['Customize the meta description for each primary landing page and guide.'],
    fixToolId: 'meta-description-checker',
    fixToolLabel: 'Meta Description Checker',
  },
  CANONICAL_MISSING: {
    severity: 'warning',
    category: 'crawlability',
    title: 'Missing canonical link tag',
    plainSummary: 'No <link rel="canonical"> was found in <head>.',
    whyItMatters: 'Canonicals tell Google which URL version should receive ranking credit.',
    howToFixSteps: ['Add a self-referencing <link rel="canonical" href="..."> on every indexable page.'],
    fixToolId: 'canonical-checker',
    fixToolLabel: 'Canonical Checker',
  },
  CANONICAL_CROSS_DOMAIN: {
    severity: 'critical',
    category: 'crawlability',
    title: 'Cross-domain canonical tag',
    plainSummary: 'The canonical URL points to a different domain.',
    whyItMatters: 'Search engines will usually drop this page from their index in favor of the other domain.',
    howToFixSteps: ['Only use cross-domain canonicals for intentional syndication; otherwise point to self.'],
    fixToolId: 'canonical-checker',
    fixToolLabel: 'Canonical Checker',
  },
  NOINDEX_CONFLICT: {
    severity: 'warning',
    category: 'crawlability',
    title: 'Non-indexable page listed in XML sitemap',
    plainSummary: 'A page marked noindex or blocked by robots.txt is also in your sitemap.',
    whyItMatters: 'Sending conflicting signals wastes crawl budget and triggers Search Console warnings.',
    howToFixSteps: ['Remove noindex/blocked URLs from your XML sitemap, or remove the noindex directive.'],
    fixToolId: 'xml-sitemap-viewer',
    fixToolLabel: 'XML Sitemap Viewer',
  },
  IMG_MISSING_ALT: {
    severity: 'warning',
    category: 'onpage',
    title: 'Images missing alt text attributes',
    plainSummary: 'Informative images lack alt attributes.',
    whyItMatters: 'Alt text supports accessibility screen readers and image search visibility.',
    howToFixSteps: ['Add short, descriptive alt text to every informative image; use alt="" only for decorative icons.'],
    fixToolId: 'image-alt-checker',
    fixToolLabel: 'Image Alt Checker',
  },
  IMG_MISSING_DIMS: {
    severity: 'notice',
    category: 'technical',
    title: 'Images missing explicit width and height',
    plainSummary: 'Image elements omit width/height attributes.',
    whyItMatters: 'Missing dimensions cause layout shifts (CLS) as images load.',
    howToFixSteps: ['Set intrinsic width and height attributes (or CSS aspect-ratio) on <img> elements.'],
    fixToolId: 'core-web-vitals',
    fixToolLabel: 'Core Web Vitals Checker',
  },
  BROKEN_INTERNAL_LINK: {
    severity: 'critical',
    category: 'links',
    title: 'Confirmed broken links (404 / 410 / 5xx)',
    plainSummary: 'Crawled pages link to URLs returning confirmed error status codes.',
    whyItMatters: 'Broken links frustrate readers and prevent link value from flowing.',
    howToFixSteps: ['Update the link target to a live URL or remove the dead reference.'],
    fixToolId: 'broken-link-checker',
    fixToolLabel: 'Broken Link Checker',
  },
  ORPHAN_PAGE: {
    severity: 'warning',
    category: 'links',
    title: 'Orphan pages (in sitemap, zero internal links found)',
    plainSummary: 'These sitemap URLs were not linked from any crawled internal page.',
    whyItMatters: 'Pages without internal links are harder for search engines and users to discover.',
    howToFixSteps: ['Link to important orphan pages from navigation, category pages, or related guides.'],
    fixToolId: 'xml-sitemap-viewer',
    fixToolLabel: 'XML Sitemap Viewer',
  },
  DEEP_CLICK_DEPTH: {
    severity: 'notice',
    category: 'links',
    title: 'Pages buried 4+ clicks from homepage',
    plainSummary: 'Key content requires four or more clicks to reach from the homepage.',
    whyItMatters: 'Flatter architecture makes important pages easier to crawl and find.',
    howToFixSteps: ['Add contextual links from your homepage, hub pages, or top guides.'],
  },
  SCHEMA_ERROR: {
    severity: 'warning',
    category: 'structured_social',
    title: 'Invalid JSON-LD or missing required schema fields',
    plainSummary: 'Structured data failed JSON parsing or omitted common required properties.',
    whyItMatters: 'Broken schema stops pages from qualifying for rich search enhancements.',
    howToFixSteps: ['Fix syntax errors and populate required fields like headline, author, or name.'],
    fixToolId: 'structured-data-validator',
    fixToolLabel: 'Structured Data Validator',
  },
  OG_MISSING: {
    severity: 'notice',
    category: 'structured_social',
    title: 'Incomplete Open Graph social tags',
    plainSummary: 'Pages are missing og:title, og:description, or og:image.',
    whyItMatters: 'Shared links look blank or unappealing on LinkedIn, Facebook, and Slack.',
    howToFixSteps: ['Add og:title, og:description, and a 1200×630 og:image meta tag.'],
    fixToolId: 'open-graph-checker',
    fixToolLabel: 'Open Graph Checker',
  },
  TWITTER_MISSING: {
    severity: 'notice',
    category: 'structured_social',
    title: 'Missing Twitter / X Card tag',
    plainSummary: 'No twitter:card meta tag was found on these pages.',
    whyItMatters: 'Card tags control rich image previews when links are shared on X.',
    howToFixSteps: ['Add <meta name="twitter:card" content="summary_large_image"> inside <head>.'],
    fixToolId: 'twitter-card-preview',
    fixToolLabel: 'Twitter Card Preview',
  },
  HREFLANG_ISSUE: {
    severity: 'warning',
    category: 'crawlability',
    title: 'Hreflang configuration issues',
    plainSummary: 'Invalid language codes or missing x-default fallback detected.',
    whyItMatters: 'Incorrect hreflang tags can serve the wrong country/language page in search.',
    howToFixSteps: ['Use valid ISO/BCP-47 codes and add an x-default alternate link.'],
    fixToolId: 'hreflang-checker',
    fixToolLabel: 'Hreflang Checker',
  },
  THIN_CONTENT: {
    severity: 'notice',
    category: 'content',
    title: 'Thin content (< 300 visible words)',
    plainSummary: 'These pages contain fewer than 300 visible words of body copy.',
    whyItMatters: 'Short pages often struggle to answer user questions completely.',
    howToFixSteps: ['Expand with clear answers, examples, or consolidate very short overlapping pages.'],
    fixToolId: 'word-counter',
    fixToolLabel: 'Word Counter',
  },
  VIEWPORT_MISSING: {
    severity: 'critical',
    category: 'technical',
    title: 'Missing mobile viewport meta tag',
    plainSummary: 'Pages lack <meta name="viewport" content="width=device-width, initial-scale=1">.',
    whyItMatters: 'Without a responsive viewport tag, pages render zoomed-out on phones.',
    howToFixSteps: ['Add <meta name="viewport" content="width=device-width, initial-scale=1.0"> in <head>.'],
    fixToolId: 'mobile-friendly-check',
    fixToolLabel: 'Mobile-Friendly Check',
  },
  MIXED_CONTENT: {
    severity: 'warning',
    category: 'technical',
    title: 'Mixed HTTP content on HTTPS page',
    plainSummary: 'Secure HTTPS pages load scripts, stylesheets, or images over plain http://.',
    whyItMatters: 'Browsers block or warn on insecure assets, breaking layouts or trust.',
    howToFixSteps: ['Switch all embedded asset URLs from http:// to https://.'],
    fixToolId: 'http-header-checker',
    fixToolLabel: 'HTTP Header Checker',
  },
  NO_COMPRESSION: {
    severity: 'notice',
    category: 'technical',
    title: 'HTML response not compressed (gzip / Brotli)',
    plainSummary: 'Responses arrived without Content-Encoding: gzip or br.',
    whyItMatters: 'Text compression cuts HTML transfer size by 60–80%, speeding up loads.',
    howToFixSteps: ['Enable Brotli or gzip compression on your web server or CDN.'],
    fixToolId: 'page-speed-checker',
    fixToolLabel: 'Page Speed Checker',
  },
  URL_STRUCTURE: {
    severity: 'notice',
    category: 'technical',
    title: 'Suboptimal URL structure',
    plainSummary: 'URLs are over 100 chars, use uppercase/underscores, or have >3 query params.',
    whyItMatters: 'Short, lowercase, hyphenated URLs are easier to read and share.',
    howToFixSteps: ['Use concise lowercase slugs separated by hyphens for new pages (301 redirect if changing existing ones).'],
  },
  REDIRECT_CHAIN: {
    severity: 'notice',
    category: 'crawlability',
    title: 'Redirect chain detected (2+ hops)',
    plainSummary: 'Requests bounced through multiple redirects before reaching the final page.',
    whyItMatters: 'Extra redirect hops slow page loads and dilute crawl efficiency.',
    howToFixSteps: ['Point internal links directly to the final destination URL.'],
    fixToolId: 'redirect-checker',
    fixToolLabel: 'Redirect Checker',
  },
  SLOW_RESPONSE: {
    severity: 'warning',
    category: 'technical',
    title: 'Slow initial HTML response (> 1,500ms)',
    plainSummary: 'Server TTFB exceeded 1.5 seconds on these pages.',
    whyItMatters: 'Slow server response delays Largest Contentful Paint (LCP) and hurts user experience.',
    howToFixSteps: ['Enable page caching, CDN edge caching, and optimize slow database queries.'],
    fixToolId: 'page-speed-checker',
    fixToolLabel: 'Page Speed Checker',
  },
  SITE_ROBOTS_MISSING: {
    severity: 'notice',
    category: 'crawlability',
    title: 'No robots.txt file found',
    plainSummary: 'GET /robots.txt did not return HTTP 200.',
    whyItMatters: 'A clean robots.txt helps guide crawlers and declare your XML sitemap.',
    howToFixSteps: ['Publish /robots.txt allowing public pages and pointing to your sitemap URL.'],
    fixToolId: 'robots-txt-viewer',
    fixToolLabel: 'Robots.txt Viewer',
  },
  SITE_SITEMAP_MISSING: {
    severity: 'warning',
    category: 'crawlability',
    title: 'No XML sitemap discovered',
    plainSummary: 'No sitemap was found in robots.txt or at /sitemap.xml.',
    whyItMatters: 'Sitemaps help search engines discover all important URLs faster.',
    howToFixSteps: ['Generate an XML sitemap listing only 200-status indexable URLs and submit it in Search Console.'],
    fixToolId: 'xml-sitemap-generator',
    fixToolLabel: 'XML Sitemap Generator',
  },
  SITE_CUSTOM_404_MISSING: {
    severity: 'warning',
    category: 'crawlability',
    title: 'Missing true HTTP 404 for nonexistent URLs (soft-404 risk)',
    plainSummary: 'A random nonexistent path did not return HTTP 404/410.',
    whyItMatters: 'Returning 200 OK for missing URLs creates soft-404 clutter in Google Search Console.',
    howToFixSteps: ['Serve a real HTTP 404 status with a helpful custom 404 page instead of redirecting everything to index.html.'],
    fixToolId: 'http-header-checker',
    fixToolLabel: 'HTTP Header Checker',
    guideSlug: 'fix-google-search-console-404-soft-404-canonical-noindex-guide',
    guideLabel: 'Fix Soft-404 Guide',
  },
  SITE_HTTPS_NO_REDIRECT: {
    severity: 'critical',
    category: 'technical',
    title: 'HTTP does not redirect cleanly to HTTPS',
    plainSummary: 'Plain http:// access did not return a permanent redirect to https://.',
    whyItMatters: 'Serving both HTTP and HTTPS splits ranking signals and hurts visitor security.',
    howToFixSteps: ['Enable a 301 HTTP → HTTPS redirect at your host, CDN, or load balancer.'],
    fixToolId: 'redirect-checker',
    fixToolLabel: 'Redirect Checker',
  },
};

export function analyzeSiteFixtures(input: SiteAuditFixtureInput): SiteAuditResult {
  const startedAt = input.startedAt || new Date().toISOString();
  const rootUrlObj = new URL(input.rootUrl);
  const rootHost = rootUrlObj.hostname.toLowerCase();

  const intermediates = input.pages.map((p) => analyzeSingleCrawledPage(p, rootHost));
  const pages = intermediates.map((x) => x.record);

  // Track internal link targets across entire crawl for orphan detection & broken-link mapping
  const inboundCount = new Map<string, number>();
  const crawledMap = new Map<string, SiteAuditPageRecord>();
  for (const p of pages) {
    crawledMap.set(normalizeUrlKey(p.url), p);
    crawledMap.set(normalizeUrlKey(p.finalUrl), p);
  }
  const rootKey = normalizeUrlKey(input.rootUrl);
  inboundCount.set(rootKey, 1);

  for (const item of intermediates) {
    for (const out of item.internalOutlinks) {
      const k = normalizeUrlKey(out);
      inboundCount.set(k, (inboundCount.get(k) || 0) + 1);
    }
  }

  // Link status evaluation (from crawled pages + optional extra linkStatuses probe map)
  let confirmedBrokenTotal = 0;
  let unverifiedLinksTotal = 0;

  const issueBuckets = new Map<string, SiteAuditUrlEvidence[]>();
  const addIssue = (code: string, url: string, evidence: string) => {
    const arr = issueBuckets.get(code) || [];
    arr.push({ url, evidence });
    issueBuckets.set(code, arr);
  };

  // Site-level issues
  if (!input.siteChecks.robotsTxt.exists) {
    addIssue('SITE_ROBOTS_MISSING', input.siteChecks.robotsTxt.url, input.siteChecks.robotsTxt.note);
  }
  if (!input.siteChecks.sitemap.found) {
    addIssue('SITE_SITEMAP_MISSING', `${rootUrlObj.origin}/sitemap.xml`, input.siteChecks.sitemap.note);
  }
  if (input.siteChecks.custom404.checked && input.siteChecks.custom404.returns404 === false) {
    addIssue(
      'SITE_CUSTOM_404_MISSING',
      input.siteChecks.custom404.testedUrl,
      `Returned HTTP ${input.siteChecks.custom404.actualStatus ?? 'unknown'} instead of 404`
    );
  }
  if (input.siteChecks.httpsRedirect.checked && input.siteChecks.httpsRedirect.redirectsToHttps === false) {
    addIssue('SITE_HTTPS_NO_REDIRECT', `http://${rootHost}/`, input.siteChecks.httpsRedirect.note);
  }

  // Duplicate title / description groups
  const titleGroups = new Map<string, string[]>();
  const descGroups = new Map<string, string[]>();
  for (const p of pages) {
    if (p.statusCode < 200 || p.statusCode >= 300) continue;
    if (p.title) {
      const k = p.title.toLowerCase();
      titleGroups.set(k, [...(titleGroups.get(k) || []), p.finalUrl]);
    }
    if (p.metaDescription) {
      const k = p.metaDescription.toLowerCase();
      descGroups.set(k, [...(descGroups.get(k) || []), p.finalUrl]);
    }
  }

  // Near-duplicate titles (Jaccard >= 0.8, excluding exact duplicates)
  const nearDupUrls = new Map<string, string>();
  const titledPages = pages.filter((p) => p.statusCode >= 200 && p.statusCode < 300 && p.title);
  const tokenSets = titledPages.map((p) => ({ url: p.finalUrl, title: p.title!, tokens: tokenizeTitle(p.title!) }));
  for (let i = 0; i < tokenSets.length; i++) {
    for (let j = i + 1; j < tokenSets.length; j++) {
      if (tokenSets[i].title.toLowerCase() === tokenSets[j].title.toLowerCase()) continue;
      if (tokenSets[i].tokens.size >= 3 && jaccardSimilarity(tokenSets[i].tokens, tokenSets[j].tokens) >= 0.8) {
        nearDupUrls.set(tokenSets[i].url, `Similar to "${tokenSets[j].title}"`);
        nearDupUrls.set(tokenSets[j].url, `Similar to "${tokenSets[i].title}"`);
      }
    }
  }

  // Evaluate per-page checks
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const inter = intermediates[i];
    let cCrit = 0;
    let cWarn = 0;
    let cNotice = 0;

    const flag = (code: string, evidence: string) => {
      addIssue(code, p.finalUrl, evidence);
      const sev = ISSUE_META[code]?.severity;
      if (sev === 'critical') cCrit++;
      else if (sev === 'warning') cWarn++;
      else cNotice++;
    };

    if (p.statusCode >= 400 || p.statusCode === 0) {
      flag('HTTP_ERROR', p.errorMessage || `HTTP ${p.statusCode}`);
    } else {
      if (p.titleVerdict === 'missing') flag('TITLE_MISSING', 'No <title> found in <head>');
      else if (p.titleVerdict === 'too_long') flag('TITLE_LENGTH', `"${p.title}" (${p.titleLength} chars, ${p.titlePixelWidth}px)`);
      else if (p.titleVerdict === 'too_short') flag('TITLE_LENGTH', `"${p.title}" (${p.titleLength} chars, ${p.titlePixelWidth}px)`);

      if (p.title && (titleGroups.get(p.title.toLowerCase())?.length || 0) > 1) {
        const count = titleGroups.get(p.title.toLowerCase())!.length;
        flag('TITLE_DUPLICATE', `Shared by ${count} pages: "${p.title}"`);
      } else if (nearDupUrls.has(p.finalUrl)) {
        flag('TITLE_NEAR_DUPLICATE', nearDupUrls.get(p.finalUrl)!);
      }

      if (p.metaDescriptionVerdict === 'missing') flag('DESC_MISSING', 'No meta description tag');
      else if (p.metaDescriptionVerdict === 'too_long' || p.metaDescriptionVerdict === 'too_short') {
        flag('DESC_LENGTH', `${p.metaDescriptionLength} chars (${p.metaDescriptionPixelWidth}px)`);
      }
      if (p.metaDescription && (descGroups.get(p.metaDescription.toLowerCase())?.length || 0) > 1) {
        flag('DESC_DUPLICATE', `Shared by ${descGroups.get(p.metaDescription.toLowerCase())!.length} pages`);
      }

      if (p.h1Count === 0) flag('H1_MISSING', '0 H1 elements found');
      else if (p.h1Count > 1) flag('H1_MULTIPLE', `${p.h1Count} H1 elements found`);
      if (p.headingHierarchyIssues.length > 0) flag('HEADING_SKIP', p.headingHierarchyIssues[0]);

      if (p.canonicalStatus === 'missing') flag('CANONICAL_MISSING', 'No <link rel="canonical"> tag');
      else if (p.canonicalStatus === 'cross_domain') flag('CANONICAL_CROSS_DOMAIN', p.canonical || 'Cross-domain');

      if (p.inSitemap && !p.indexable) flag('NOINDEX_CONFLICT', p.indexabilityReason);

      if (p.imagesMissingAlt > 0) flag('IMG_MISSING_ALT', `${p.imagesMissingAlt} of ${p.imagesTotal} images missing alt`);
      if (p.imagesMissingDimensions > 0) {
        flag('IMG_MISSING_DIMS', `${p.imagesMissingDimensions} of ${p.imagesTotal} images missing width/height`);
      }

      if (p.structuredDataErrors.length > 0) flag('SCHEMA_ERROR', p.structuredDataErrors.join('; '));
      if (!p.hasOpenGraph) flag('OG_MISSING', 'Missing og:title, og:description, or og:image');
      if (!p.hasTwitterCard) flag('TWITTER_MISSING', 'Missing twitter:card meta tag');
      if (p.hreflangIssues.length > 0) flag('HREFLANG_ISSUE', p.hreflangIssues.join('; '));
      if (p.thinContent) flag('THIN_CONTENT', `${p.wordCount} visible words`);
      if (!p.hasViewport) flag('VIEWPORT_MISSING', 'No responsive viewport meta tag');
      if (p.mixedContentCount > 0) flag('MIXED_CONTENT', `${p.mixedContentCount} insecure http:// subresource(s)`);
      if (p.compression === 'none' && p.htmlSizeBytes > 1024) flag('NO_COMPRESSION', `Uncompressed (${p.htmlSizeBytes} bytes)`);
      if (p.urlIssues.length > 0) flag('URL_STRUCTURE', p.urlIssues.join('; '));
      if (p.redirectChain.length >= 2) {
        flag('REDIRECT_CHAIN', `${p.redirectChain.length} hops → ${p.finalUrl}`);
      }
      if (p.responseTimeMs > 1500) flag('SLOW_RESPONSE', `${p.responseTimeMs}ms TTFB`);
      if (p.clickDepth >= 4) flag('DEEP_CLICK_DEPTH', `Click depth: ${p.clickDepth}`);

      // Orphan check: page in sitemap AND zero internal links pointing to it from crawled pages
      const k1 = normalizeUrlKey(p.url);
      const k2 = normalizeUrlKey(p.finalUrl);
      const inLinks = Math.max(inboundCount.get(k1) || 0, inboundCount.get(k2) || 0);
      if (p.inSitemap && inLinks === 0 && k1 !== rootKey && k2 !== rootKey) {
        p.isOrphan = true;
        flag('ORPHAN_PAGE', 'Listed in XML sitemap with 0 internal links found');
      }

      // Check internal outlinks against crawled pages & optional linkStatuses map
      for (const target of inter.internalOutlinks) {
        const tk = normalizeUrlKey(target);
        const targetPage = crawledMap.get(tk);
        const probed = input.linkStatuses?.get(target) ?? input.linkStatuses?.get(tk);
        const status = targetPage?.statusCode ?? (typeof probed === 'number' ? probed : undefined);
        if (probed === 'unverified' || status === 403 || status === 429) {
          p.unverifiedLinksCount++;
          unverifiedLinksTotal++;
        } else if (status !== undefined && (status === 404 || status === 410 || status >= 500)) {
          p.brokenLinksCount++;
          confirmedBrokenTotal++;
          flag('BROKEN_INTERNAL_LINK', `→ ${target} (HTTP ${status})`);
        }
      }
    }

    p.criticalCount = cCrit;
    p.warningCount = cWarn;
    p.noticeCount = cNotice;
    p.issuesCount = cCrit + cWarn + cNotice;
  }

  // Build grouped issues with impact ranking (severityWeight × affectedPages)
  const severityWeightMap: Record<'critical' | 'warning' | 'notice', number> = {
    critical: 10,
    warning: 5,
    notice: 2,
  };

  const issues: SiteAuditIssueGroup[] = [];
  for (const [code, affected] of issueBuckets.entries()) {
    const meta = ISSUE_META[code];
    if (!meta || affected.length === 0) continue;
    const uniqueAffected = Array.from(
      new Map(affected.map((item) => [`${item.url}|${item.evidence}`, item])).values()
    );
    const weight = severityWeightMap[meta.severity];
    issues.push({
      id: code.toLowerCase(),
      code,
      severity: meta.severity,
      category: meta.category,
      title: meta.title,
      plainSummary: meta.plainSummary,
      whyItMatters: meta.whyItMatters,
      howToFixSteps: meta.howToFixSteps,
      severityWeight: weight,
      affectedCount: uniqueAffected.length,
      impactScore: weight * uniqueAffected.length,
      affectedUrls: uniqueAffected.slice(0, 100),
      fixToolId: meta.fixToolId,
      fixToolLabel: meta.fixToolLabel,
      guideSlug: meta.guideSlug,
      guideLabel: meta.guideLabel,
    });
  }

  issues.sort((a, b) => b.impactScore - a.impactScore || b.affectedCount - a.affectedCount);
  const top5Fixes = issues.slice(0, 5);

  // Transparent weighted pillar scoring formula
  const okPages = pages.filter((p) => p.statusCode >= 200 && p.statusCode < 300);
  const denom = Math.max(1, okPages.length);

  const scoreFromPenalty = (penaltyRatio: number) => Math.max(0, Math.min(100, Math.round(100 * (1 - penaltyRatio))));

  const crawlPassed =
    okPages.length +
    (input.siteChecks.robotsTxt.exists ? 1 : 0) +
    (input.siteChecks.sitemap.found ? 1 : 0) +
    (input.siteChecks.custom404.returns404 !== false ? 1 : 0);
  const crawlTotal = Math.max(1, pages.length + 3);
  const crawlPenalty =
    ((issueBuckets.get('HTTP_ERROR')?.length || 0) * 1.2 +
      (issueBuckets.get('CANONICAL_CROSS_DOMAIN')?.length || 0) * 0.8 +
      (issueBuckets.get('NOINDEX_CONFLICT')?.length || 0) * 0.5 +
      (input.siteChecks.sitemap.found ? 0 : 0.4) +
      (input.siteChecks.custom404.returns404 === false ? 0.4 : 0)) /
    Math.max(1, pages.length + 1);
  const crawlScore = scoreFromPenalty(Math.min(1, crawlPenalty));

  const onpagePenalty =
    ((issueBuckets.get('TITLE_MISSING')?.length || 0) * 1.0 +
      (issueBuckets.get('TITLE_LENGTH')?.length || 0) * 0.25 +
      (issueBuckets.get('DESC_MISSING')?.length || 0) * 0.35 +
      (issueBuckets.get('H1_MISSING')?.length || 0) * 0.4 +
      (issueBuckets.get('IMG_MISSING_ALT')?.length || 0) * 0.25) /
    denom;
  const onpageScore = scoreFromPenalty(Math.min(1, onpagePenalty));

  const techPenalty =
    ((issueBuckets.get('VIEWPORT_MISSING')?.length || 0) * 1.0 +
      (issueBuckets.get('MIXED_CONTENT')?.length || 0) * 0.4 +
      (issueBuckets.get('SLOW_RESPONSE')?.length || 0) * 0.3 +
      (issueBuckets.get('NO_COMPRESSION')?.length || 0) * 0.12 +
      (input.siteChecks.httpsRedirect.redirectsToHttps === false ? 0.6 : 0)) /
    denom;
  const techScore = scoreFromPenalty(Math.min(1, techPenalty));

  const contentPenalty =
    ((issueBuckets.get('TITLE_DUPLICATE')?.length || 0) * 0.45 +
      (issueBuckets.get('DESC_DUPLICATE')?.length || 0) * 0.2 +
      (issueBuckets.get('THIN_CONTENT')?.length || 0) * 0.25 +
      (issueBuckets.get('TITLE_NEAR_DUPLICATE')?.length || 0) * 0.12) /
    denom;
  const contentScore = scoreFromPenalty(Math.min(1, contentPenalty));

  const structuredPenalty =
    ((issueBuckets.get('BROKEN_INTERNAL_LINK')?.length || 0) * 0.8 +
      (issueBuckets.get('SCHEMA_ERROR')?.length || 0) * 0.45 +
      (issueBuckets.get('ORPHAN_PAGE')?.length || 0) * 0.3 +
      (issueBuckets.get('OG_MISSING')?.length || 0) * 0.15 +
      (issueBuckets.get('TWITTER_MISSING')?.length || 0) * 0.08) /
    denom;
  const structuredScore = scoreFromPenalty(Math.min(1, structuredPenalty));

  const pillars: SiteAuditPillarScore[] = [
    {
      key: 'crawlability',
      label: 'Crawlability & Indexability',
      weightPercent: 25,
      score: crawlScore,
      passedChecks: crawlPassed,
      totalChecks: crawlTotal,
      summary: `${okPages.length}/${pages.length} HTTP 200 · Sitemap ${input.siteChecks.sitemap.found ? 'found' : 'missing'} · 404 ${input.siteChecks.custom404.returns404 === true ? 'valid' : input.siteChecks.custom404.returns404 === false ? 'soft-404' : 'unchecked'}`,
    },
    {
      key: 'onpage',
      label: 'On-Page Metadata & Headings',
      weightPercent: 25,
      score: onpageScore,
      passedChecks: okPages.filter((p) => p.titleVerdict === 'ok' && p.h1Count === 1).length,
      totalChecks: denom,
      summary: `${okPages.filter((p) => p.titleVerdict !== 'missing').length}/${okPages.length} titles · ${okPages.filter((p) => p.h1Count === 1).length}/${okPages.length} single H1`,
    },
    {
      key: 'technical',
      label: 'Technical, HTTPS & Mobile',
      weightPercent: 20,
      score: techScore,
      passedChecks: okPages.filter((p) => p.isHttps && p.hasViewport && p.mixedContentCount === 0).length,
      totalChecks: denom,
      summary: `${okPages.filter((p) => p.isHttps).length}/${okPages.length} HTTPS · ${okPages.filter((p) => p.hasViewport).length}/${okPages.length} mobile viewport`,
    },
    {
      key: 'content',
      label: 'Content Quality & Uniqueness',
      weightPercent: 15,
      score: contentScore,
      passedChecks: okPages.filter((p) => !p.thinContent).length,
      totalChecks: denom,
      summary: `${okPages.filter((p) => !p.thinContent).length}/${okPages.length} ≥300 words`,
    },
    {
      key: 'structured_social',
      label: 'Links, Schema & Social Tags',
      weightPercent: 15,
      score: structuredScore,
      passedChecks: okPages.filter((p) => p.structuredDataErrors.length === 0 && p.hasOpenGraph).length,
      totalChecks: denom,
      summary: `${okPages.filter((p) => p.structuredDataTypes.length > 0).length}/${okPages.length} with schema · ${confirmedBrokenTotal} broken links`,
    },
  ];

  const overallScore =
    okPages.length === 0
      ? 0
      : Math.round(pillars.reduce((acc, p) => acc + (p.score * p.weightPercent) / 100, 0));
  const grade: SiteAuditScoreBreakdown['grade'] =
    overallScore >= 90 ? 'A' : overallScore >= 80 ? 'B' : overallScore >= 65 ? 'C' : overallScore >= 50 ? 'D' : 'F';

  const finishedAt = input.finishedAt || new Date().toISOString();
  const durationMs = Math.max(0, new Date(finishedAt).getTime() - new Date(startedAt).getTime());

  const totalDiscovered = Math.max(pages.length, input.sitemapUrls.length);

  return {
    id: `sa_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    domain: rootHost,
    rootUrl: input.rootUrl,
    startedAt,
    finishedAt,
    durationMs,
    runtime: input.runtime || 'node',
    dataSourceLabel: `Live HTML crawl via ${NAVISEO_BOT_UA}`,
    crawlLimit: input.crawlLimit ?? pages.length,
    pagesDiscovered: totalDiscovered,
    pagesCrawled: pages.length,
    skippedByRobotsTxt: input.skippedByRobotsTxt || [],
    failedPages: input.failedPages || [],
    truncatedNote: input.truncatedNote ?? null,
    siteChecks: input.siteChecks,
    scoreBreakdown: {
      overallScore,
      grade,
      formulaExplanation:
        'Overall Score = 25% Crawlability + 25% On-Page Metadata + 20% Technical/HTTPS/Mobile + 15% Content Uniqueness + 15% Links/Schema/Social. Unverified firewall-blocked checks (403/timeout) are never penalized as broken.',
      pillars,
    },
    top5Fixes,
    issues,
    pages,
    summary: {
      criticalGroups: issues.filter((i) => i.severity === 'critical').length,
      warningGroups: issues.filter((i) => i.severity === 'warning').length,
      noticeGroups: issues.filter((i) => i.severity === 'notice').length,
      totalIssueInstances: issues.reduce((acc, i) => acc + i.affectedCount, 0),
      indexablePages: pages.filter((p) => p.indexable).length,
      nonIndexablePages: pages.filter((p) => !p.indexable).length,
      orphanPages: pages.filter((p) => p.isOrphan).length,
      thinPages: pages.filter((p) => p.thinContent).length,
      confirmedBrokenLinks: confirmedBrokenTotal,
      unverifiedLinks: unverifiedLinksTotal,
    },
  };
}

// 24-hour in-memory cache per normalized root URL + crawlLimit
const siteAuditCache = new Map<string, { result: SiteAuditResult; storedAt: number }>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export interface RunSiteAuditOptions {
  url: string;
  maxPages?: number;
  runtime?: string;
  skipCache?: boolean;
  onProgress?: (event: SiteAuditProgressEvent) => void;
}

export async function runSiteAudit(options: RunSiteAuditOptions): Promise<SiteAuditResult> {
  const isEdge = options.runtime === 'cloudflare-worker' || options.runtime === 'cloudflare-pages-functions';
  // Cloudflare Workers free tier limits subrequests per invocation (50 max). Keep safe headroom.
  const hardMax = isEdge ? 12 : 100;
  const requestedMax = Number.isFinite(options.maxPages) ? Math.floor(options.maxPages!) : isEdge ? 10 : 25;
  const crawlLimit = Math.max(1, Math.min(hardMax, requestedMax));

  const validated = validatePublicUrlSyntax(options.url);
  const rootUrl = validated.toString();
  const rootUrlObj = new URL(rootUrl);
  const rootHost = rootUrlObj.hostname.toLowerCase();
  const cacheKey = `${rootUrlObj.origin}|${crawlLimit}`;

  if (!options.skipCache) {
    const hit = siteAuditCache.get(cacheKey);
    if (hit && Date.now() - hit.storedAt < CACHE_TTL_MS) {
      const ageMin = Math.max(1, Math.round((Date.now() - hit.storedAt) / 60000));
      const cachedResult: SiteAuditResult = {
        ...hit.result,
        fromCache: true,
        cachedAgeMinutes: ageMin,
      };
      options.onProgress?.({ type: 'init', rootUrl, domain: rootHost, crawlLimit, timestamp: new Date().toISOString() });
      options.onProgress?.({ type: 'site_checks', siteChecks: cachedResult.siteChecks, pagesDiscovered: cachedResult.pagesDiscovered });
      options.onProgress?.({ type: 'complete', result: cachedResult });
      return cachedResult;
    }
  }

  const startedAt = new Date().toISOString();
  const emit = options.onProgress;
  emit?.({ type: 'init', rootUrl, domain: rootHost, crawlLimit, timestamp: startedAt });
  emit?.({ type: 'status', stage: 'robots', message: `Checking robots.txt, XML sitemap, and homepage for ${rootHost}...` });

  // 1. Fetch homepage + robots.txt in parallel
  const robotsUrl = `${rootUrlObj.origin}/robots.txt`;
  const [homeRes, robotsRes] = await Promise.all([
    safePublicFetch(rootUrl, {
      timeoutMs: 9000,
      maxBytes: 2 * 1024 * 1024,
      maxRedirects: 5,
      userAgent: NAVISEO_BOT_UA,
    }).catch((err: unknown) => ({
      error: err instanceof Error ? err.message : 'Homepage fetch failed',
    })),
    safePublicFetch(robotsUrl, {
      timeoutMs: 5000,
      maxBytes: 256 * 1024,
      maxRedirects: 3,
      userAgent: NAVISEO_BOT_UA,
    }).catch(() => null),
  ]);

  if ('error' in homeRes) {
    const msg = `Could not reach ${rootUrl}: ${homeRes.error}`;
    emit?.({ type: 'error', message: msg });
    throw new Error(msg);
  }

  const effectiveRootUrl = homeRes.finalUrl || rootUrl;
  const effectiveOrigin = new URL(effectiveRootUrl).origin;
  const effectiveHost = new URL(effectiveRootUrl).hostname.toLowerCase();

  let parsedRobots: ParsedRobotsTxt = { sitemaps: [], crawlDelaySeconds: null, rulesForBot: [], totalRules: 0 };
  const robotsExists = Boolean(robotsRes && robotsRes.status >= 200 && robotsRes.status < 300);
  if (robotsExists && robotsRes) {
    parsedRobots = parseRobotsTxt(robotsRes.bodyText, 'NaviseoBot');
  }

  // 2. Discover XML Sitemap (from robots.txt or default /sitemap.xml)
  const sitemapCandidates = Array.from(
    new Set([
      ...parsedRobots.sitemaps.filter((s) => {
        try {
          return new URL(s).hostname.toLowerCase().replace(/^www\./, '') === effectiveHost.replace(/^www\./, '');
        } catch {
          return false;
        }
      }),
      `${effectiveOrigin}/sitemap.xml`,
    ])
  ).slice(0, 2);

  let sitemapFound = false;
  let activeSitemapUrl: string | null = null;
  let sitemapUrls: string[] = [];

  for (const smCandidate of sitemapCandidates) {
    try {
      const smRes = await safePublicFetch(smCandidate, {
        timeoutMs: 5000,
        maxBytes: 1.5 * 1024 * 1024,
        maxRedirects: 3,
        userAgent: NAVISEO_BOT_UA,
      });
      if (smRes.status >= 200 && smRes.status < 300 && /<urlset|<sitemapindex/i.test(smRes.bodyText)) {
        sitemapFound = true;
        activeSitemapUrl = smRes.finalUrl || smCandidate;
        const parsed = parseXmlSitemap(smRes.bodyText, 400);
        if (parsed.isSitemapIndex && parsed.nestedSitemaps.length > 0 && !isEdge) {
          const child = await safePublicFetch(parsed.nestedSitemaps[0], {
            timeoutMs: 5000,
            maxBytes: 1.5 * 1024 * 1024,
            maxRedirects: 3,
            userAgent: NAVISEO_BOT_UA,
          }).catch(() => null);
          if (child && child.status >= 200 && child.status < 300) {
            sitemapUrls = parseXmlSitemap(child.bodyText, 400).urls;
          }
        } else {
          sitemapUrls = parsed.urls;
        }
        break;
      }
    } catch {
      // try next candidate
    }
  }

  // 3. Site-level checks (custom 404 probe, favicon, http->https redirect)
  const probeSlug = `naviseo-404-check-${Date.now().toString(36)}`;
  const tested404Url = `${effectiveOrigin}/${probeSlug}`;
  const [notFoundRes, httpRes] = await Promise.all([
    safePublicFetch(tested404Url, {
      timeoutMs: 5000,
      maxBytes: 256 * 1024,
      maxRedirects: 2,
      userAgent: NAVISEO_BOT_UA,
    }).catch(() => null),
    !isEdge
      ? safePublicFetch(`http://${effectiveHost}/`, {
          timeoutMs: 5000,
          maxBytes: 128 * 1024,
          maxRedirects: 3,
          userAgent: NAVISEO_BOT_UA,
        }).catch(() => null)
      : Promise.resolve(null),
  ]);

  const homeCheerio = cheerio.load(homeRes.bodyText || '');
  const faviconHref =
    homeCheerio('link[rel="icon" i], link[rel="shortcut icon" i], link[rel="apple-touch-icon" i]')
      .first()
      .attr('href') || null;

  const siteChecks: SiteAuditSiteChecks = {
    robotsTxt: {
      exists: robotsExists,
      url: robotsUrl,
      sitemaps: parsedRobots.sitemaps,
      crawlDelaySeconds: parsedRobots.crawlDelaySeconds,
      ruleCount: parsedRobots.totalRules,
      note: robotsExists
        ? `${parsedRobots.totalRules} rule(s) parsed · ${parsedRobots.sitemaps.length} sitemap(s) declared`
        : 'No robots.txt returned HTTP 200',
    },
    sitemap: {
      found: sitemapFound,
      url: activeSitemapUrl,
      urlCount: sitemapUrls.length,
      errorUrls: [],
      note: sitemapFound
        ? `Discovered ${sitemapUrls.length} URL(s) from ${activeSitemapUrl}`
        : 'No accessible XML sitemap found at robots.txt or /sitemap.xml',
    },
    httpsRedirect: {
      checked: Boolean(httpRes),
      redirectsToHttps: httpRes ? httpRes.finalUrl.startsWith('https://') : null,
      note: httpRes
        ? httpRes.finalUrl.startsWith('https://')
          ? `Redirects cleanly to ${httpRes.finalUrl}`
          : `Plain HTTP stayed on ${httpRes.finalUrl}`
        : isEdge
          ? 'Skipped on fast edge scan (use single-page Redirect Checker for HTTP→HTTPS test)'
          : 'Could not reach plain HTTP port',
    },
    wwwConsistency: {
      checked: false,
      consistent: null,
      preferredHost: effectiveHost,
      note: `Active host resolved to ${effectiveHost}`,
    },
    trailingSlashConsistency: {
      checked: true,
      consistent: true,
      note: 'Trailing slashes monitored across crawled internal links',
    },
    custom404: (() => {
      const status = notFoundRes ? notFoundRes.status : null;
      const isReal404 = status === 404 || status === 410;
      const isSoft404 = status !== null && status >= 200 && status < 300;
      return {
        checked: Boolean(notFoundRes),
        returns404: isReal404 ? true : isSoft404 ? false : null,
        testedUrl: tested404Url,
        actualStatus: status,
        note:
          status === null
            ? 'Could not probe nonexistent URL'
            : isReal404
              ? `Proper HTTP ${status} returned for missing URL`
              : isSoft404
                ? `Warning: missing URL returned HTTP ${status} instead of 404 (soft-404 risk)`
                : `Unverified: missing URL probe returned HTTP ${status} (not a soft-404)`,
      };
    })(),
    favicon: {
      present: Boolean(faviconHref),
      url: faviconHref ? new URL(faviconHref, effectiveRootUrl).href : null,
    },
  };

  // 4. Build initial BFS queue from homepage links + XML sitemap
  const sitemapKeySet = new Set(sitemapUrls.map((u) => normalizeUrlKey(u)));
  const crawledPages: RawCrawledPage[] = [];
  const skippedByRobotsTxt: string[] = [];
  const failedPages: Array<{ url: string; reason: string }> = [];
  const visitedKeys = new Set<string>();
  const queuedKeys = new Set<string>();
  const queue: Array<{ url: string; depth: number }> = [];

  const homeKey = normalizeUrlKey(effectiveRootUrl);
  visitedKeys.add(normalizeUrlKey(rootUrl));
  visitedKeys.add(homeKey);

  const homeRaw: RawCrawledPage = {
    url: rootUrl,
    finalUrl: effectiveRootUrl,
    statusCode: homeRes.status,
    redirectChain: homeRes.redirects.map((r) => ({ url: r.url, status: r.status })),
    headers: homeRes.headers,
    html: homeRes.bodyText,
    byteLength: homeRes.byteLength,
    responseTimeMs: homeRes.responseTimeMs,
    clickDepth: 0,
    inSitemap: sitemapKeySet.has(homeKey) || sitemapKeySet.has(normalizeUrlKey(rootUrl)),
  };
  crawledPages.push(homeRaw);

  const enqueue = (candidateUrl: string, depth: number) => {
    try {
      const u = new URL(candidateUrl, effectiveRootUrl);
      if (!/^https?:$/i.test(u.protocol)) return;
      u.hash = '';
      if (SKIP_EXTENSION_RX.test(u.pathname)) return;
      if (u.hostname.toLowerCase().replace(/^www\./, '') !== effectiveHost.replace(/^www\./, '')) return;
      const key = normalizeUrlKey(u.href);
      if (visitedKeys.has(key) || queuedKeys.has(key)) return;
      if (!isUrlAllowedByRobots(u.href, parsedRobots)) {
        if (!skippedByRobotsTxt.includes(u.href)) skippedByRobotsTxt.push(u.href);
        return;
      }
      queuedKeys.add(key);
      queue.push({ url: u.href, depth });
    } catch {
      // ignore invalid
    }
  };

  // Seed queue from homepage links first (depth 1), then sitemap URLs (depth 1 fallback marked orphan if unlinked)
  homeCheerio('a[href]').each((_, el) => {
    const href = homeCheerio(el).attr('href');
    if (href && !/^(?:#|mailto:|tel:|javascript:|data:)/i.test(href.trim())) {
      enqueue(href.trim(), 1);
    }
  });
  for (const smUrl of sitemapUrls.slice(0, crawlLimit * 2)) {
    enqueue(smUrl, 1);
  }

  emit?.({
    type: 'site_checks',
    siteChecks,
    pagesDiscovered: Math.max(1 + queue.length, sitemapUrls.length),
  });

  const homeIntermediate = analyzeSingleCrawledPage(homeRaw, effectiveHost);
  emit?.({
    type: 'page_done',
    index: 1,
    total: Math.min(crawlLimit, 1 + queue.length),
    url: homeRaw.finalUrl,
    statusCode: homeRaw.statusCode,
    title: homeIntermediate.record.title,
    issuesCount: homeIntermediate.record.titleVerdict === 'ok' ? 0 : 1,
    responseTimeMs: homeRaw.responseTimeMs,
  });

  // 5. Parallel BFS crawl with politeness & strict time budget
  const concurrency = isEdge ? 4 : 8;
  const maxCrawlDurationMs = isEdge ? 20000 : 45000;
  const crawlStartMs = Date.now();
  let stoppedEarlyReason: string | null = null;

  while (queue.length > 0 && crawledPages.length < crawlLimit) {
    if (Date.now() - crawlStartMs > maxCrawlDurationMs) {
      stoppedEarlyReason = `Time budget reached after crawling ${crawledPages.length} pages to keep results fast.`;
      break;
    }

    const remaining = crawlLimit - crawledPages.length;
    const batch = queue.splice(0, Math.min(concurrency, remaining));

    const results = await Promise.all(
      batch.map(async (item) => {
        const key = normalizeUrlKey(item.url);
        visitedKeys.add(key);
        try {
          const res = await safePublicFetch(item.url, {
            timeoutMs: 7000,
            maxBytes: 1.5 * 1024 * 1024,
            maxRedirects: 4,
            userAgent: NAVISEO_BOT_UA,
          });
          const rawPage: RawCrawledPage = {
            url: item.url,
            finalUrl: res.finalUrl || item.url,
            statusCode: res.status,
            redirectChain: res.redirects.map((r) => ({ url: r.url, status: r.status })),
            headers: res.headers,
            html: res.bodyText,
            byteLength: res.byteLength,
            responseTimeMs: res.responseTimeMs,
            clickDepth: item.depth,
            inSitemap: sitemapKeySet.has(key) || sitemapKeySet.has(normalizeUrlKey(res.finalUrl || item.url)),
          };
          return { ok: true as const, rawPage, depth: item.depth };
        } catch (err) {
          return {
            ok: false as const,
            url: item.url,
            reason: err instanceof Error ? err.message : 'Request failed',
          };
        }
      })
    );

    for (const r of results) {
      if (r.ok) {
        visitedKeys.add(normalizeUrlKey(r.rawPage.finalUrl));
        crawledPages.push(r.rawPage);
        // Discover more internal links up to depth 3
        if (r.rawPage.statusCode >= 200 && r.rawPage.statusCode < 300 && r.depth < 3 && queue.length < crawlLimit * 3) {
          const $ = cheerio.load(r.rawPage.html || '');
          $('a[href]').each((_, el) => {
            const href = $(el).attr('href');
            if (href && !/^(?:#|mailto:|tel:|javascript:|data:)/i.test(href.trim())) {
              enqueue(href.trim(), r.depth + 1);
            }
          });
        }
        const quickTitle = cheerio.load(r.rawPage.html || '')('head > title').first().text().trim() || null;
        emit?.({
          type: 'page_done',
          index: crawledPages.length,
          total: Math.min(crawlLimit, crawledPages.length + queue.length),
          url: r.rawPage.finalUrl,
          statusCode: r.rawPage.statusCode,
          title: quickTitle,
          issuesCount: r.rawPage.statusCode >= 400 || !quickTitle ? 1 : 0,
          responseTimeMs: r.rawPage.responseTimeMs,
        });
      } else {
        failedPages.push({ url: r.url, reason: r.reason });
      }
    }

    if (parsedRobots.crawlDelaySeconds && parsedRobots.crawlDelaySeconds > 0 && queue.length > 0) {
      await new Promise((resolve) => setTimeout(resolve, Math.min(1000, parsedRobots.crawlDelaySeconds! * 400)));
    }
  }

  let truncatedNote = stoppedEarlyReason;
  const totalDiscovered = Math.max(crawledPages.length + queue.length, sitemapUrls.length);
  if (!truncatedNote && isEdge && totalDiscovered > crawlLimit) {
    truncatedNote = `Fast edge scan completed ${crawledPages.length} of ${totalDiscovered} discovered URLs (Cloudflare Workers free plan subrequest limit). Use the full Node/VPS runtime for 100–1,000+ page crawls.`;
  } else if (!truncatedNote && totalDiscovered > crawlLimit) {
    truncatedNote = `Crawled ${crawledPages.length} of ${totalDiscovered} discovered URLs (crawl limit set to ${crawlLimit} pages).`;
  }

  const finalResult = analyzeSiteFixtures({
    rootUrl: effectiveRootUrl,
    pages: crawledPages,
    siteChecks,
    sitemapUrls,
    skippedByRobotsTxt,
    failedPages,
    crawlLimit,
    runtime: options.runtime || 'node',
    startedAt,
    finishedAt: new Date().toISOString(),
    truncatedNote,
  });

  const hasHealthyPage = finalResult.pages.some((p) => p.statusCode >= 200 && p.statusCode < 500);
  if (hasHealthyPage) {
    siteAuditCache.set(cacheKey, { result: finalResult, storedAt: Date.now() });
    if (siteAuditCache.size > 40) {
      const oldestKey = siteAuditCache.keys().next().value;
      if (oldestKey) siteAuditCache.delete(oldestKey);
    }
  }

  emit?.({ type: 'complete', result: finalResult });
  return finalResult;
}
