import * as cheerio from 'cheerio';
import crypto from 'node:crypto';
import { URL } from 'node:url';
import type {
  AuditIssueItem,
  AuditResult,
  ExtractedPageMetrics,
  HeadingNode,
  ImageAuditItem,
  LinkAuditItem,
  RedirectHop,
  StructuredDataBlock,
} from '../../types/seo.ts';
import { safePublicFetch } from '../security/ssrf.ts';
import { calculateSeoScores } from '../scoring/engine.ts';

export interface AnalyzeHtmlInput {
  requestedUrl: string;
  finalUrl: string;
  httpStatus: number;
  headers: Record<string, string>;
  contentType: string;
  html: string;
  byteLength: number;
  responseTimeMs: number;
  redirects: RedirectHop[];
  robotsTxt?: {
    accessible: boolean;
    url: string;
    sitemaps: string[];
  };
  verifiedLinksMap?: Map<string, { status: 'verified_ok' | 'confirmed_broken' | 'unverified'; httpStatus?: number; errorNote?: string }>;
}

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function extractSchemaTypes(parsed: unknown): string[] {
  const types: string[] = [];
  const visit = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    const obj = node as Record<string, unknown>;
    if (typeof obj['@type'] === 'string') {
      types.push(obj['@type']);
    } else if (Array.isArray(obj['@type'])) {
      for (const t of obj['@type']) {
        if (typeof t === 'string') types.push(t);
      }
    }
    if (obj['@graph']) {
      visit(obj['@graph']);
    }
  };
  visit(parsed);
  return Array.from(new Set(types));
}

export function analyzeHtmlDocument(input: AnalyzeHtmlInput): AuditResult {
  const $ = cheerio.load(input.html);
  const issues: AuditIssueItem[] = [];

  const finalUrlObj = new URL(input.finalUrl);
  const isHttps = finalUrlObj.protocol === 'https:';

  // A. Title Analysis
  const titleEl = $('head > title').first();
  const titleExists = titleEl.length > 0;
  const rawTitle = titleExists ? normalizeWhitespace(titleEl.text()) : null;
  const titleLength = rawTitle ? rawTitle.length : 0;

  if (!titleExists || !rawTitle) {
    issues.push({
      issueCode: 'TITLE_MISSING',
      category: 'onpage',
      severity: 'critical',
      status: 'fail',
      weight: 25,
      title: !titleExists ? 'Missing <title> tag' : 'Empty <title> tag',
      description: 'The HTML document does not contain a populated <title> element in the <head>.',
      evidence: titleExists ? '<title></title> (0 characters)' : 'No <title> element found',
      whyItMatters: 'Search engines use the title tag as the primary headline in search snippets and to understand page topic.',
      howToFix:
        'Add a unique, descriptive <title> tag inside <head> with important words early (concise editorial length around 30–60 chars fits typical display widths, though Google has no fixed limit).',
    });
  } else if (titleLength < 25 || titleLength > 65) {
    issues.push({
      issueCode: 'TITLE_LENGTH',
      category: 'onpage',
      severity: 'warning',
      status: 'partial',
      weight: 25,
      title: titleLength < 25 ? 'Page title is very brief' : 'Page title may truncate on narrower displays',
      description: `Title length is ${titleLength} characters. Editorial guidance often targets concise phrasing (~30–60 chars) because Google truncates by available display width, though there is no fixed character limit or ranking length rule.`,
      evidence: `"${rawTitle}" (${titleLength} chars)`,
      whyItMatters:
        'Google truncates titles based on available display width rather than a fixed character limit. Descriptive, unique titles with important words early improve readability.',
      howToFix:
        'Ensure the title is descriptive and unique with important words placed naturally and early; character/pixel figures are editorial guidance, not Google ranking rules.',
    });
  } else {
    issues.push({
      issueCode: 'TITLE_OK',
      category: 'onpage',
      severity: 'pass',
      status: 'pass',
      weight: 25,
      title: 'Title tag length is well balanced',
      description: `Title is present and ${titleLength} characters long.`,
      evidence: `"${rawTitle}" (${titleLength} chars)`,
      whyItMatters: 'Clear, concise titles improve snippet readability and topical clarity.',
      howToFix: 'No action needed; keep titles unique across pages.',
    });
  }

  // B. Meta Description Analysis
  const metaDescRaw = $('meta[name="description" i]').first().attr('content');
  const metaDesc = metaDescRaw !== undefined ? normalizeWhitespace(metaDescRaw) : null;
  const metaDescLen = metaDesc ? metaDesc.length : 0;

  if (metaDesc === null || metaDescLen === 0) {
    issues.push({
      issueCode: 'META_DESC_MISSING',
      category: 'onpage',
      severity: 'warning',
      status: 'fail',
      weight: 20,
      title: metaDesc === null ? 'Missing meta description' : 'Empty meta description',
      description: 'No populated <meta name="description"> tag was found in the page head.',
      evidence: metaDesc === null ? 'Tag absent' : 'content="" (0 characters)',
      whyItMatters: 'Search engines frequently display the meta description below your title to summarize the page for searchers.',
      howToFix: 'Write a concise 120–160 character summary explaining what visitors will find on this page.',
    });
  } else if (metaDescLen < 70 || metaDescLen > 165) {
    issues.push({
      issueCode: 'META_DESC_LENGTH',
      category: 'onpage',
      severity: 'warning',
      status: 'partial',
      weight: 20,
      title: metaDescLen < 70 ? 'Meta description is quite short' : 'Meta description exceeds 165 characters',
      description: `Detected ${metaDescLen} characters. Ideal snippet display range is 120 to 160 characters.`,
      evidence: `"${metaDesc.slice(0, 180)}${metaDesc.length > 180 ? '...' : ''}" (${metaDescLen} chars)`,
      whyItMatters: 'Overly short descriptions under-inform searchers; overly long ones are cut off mid-sentence.',
      howToFix: 'Adjust the meta description to 120–160 characters with a clear summary of page value.',
    });
  } else {
    issues.push({
      issueCode: 'META_DESC_OK',
      category: 'onpage',
      severity: 'pass',
      status: 'pass',
      weight: 20,
      title: 'Meta description is present and well sized',
      description: `Meta description length is ${metaDescLen} characters.`,
      evidence: `"${metaDesc}"`,
      whyItMatters: 'A clear meta description helps searchers decide to click your result.',
      howToFix: 'No action needed.',
    });
  }

  // C. Heading Analysis (H1, H2, H3)
  const headings: HeadingNode[] = [];
  let h1Count = 0;
  let h2Count = 0;
  let h3Count = 0;
  const headingHierarchyIssues: string[] = [];
  let previousLevel = 0;

  $('h1, h2, h3').each((_, el) => {
    const tag = el.tagName.toUpperCase() as 'H1' | 'H2' | 'H3';
    const text = normalizeWhitespace($(el).text());
    if (!text) return;
    if (tag === 'H1') h1Count++;
    if (tag === 'H2') h2Count++;
    if (tag === 'H3') h3Count++;

    const levelNum = tag === 'H1' ? 1 : tag === 'H2' ? 2 : 3;
    if (previousLevel === 1 && levelNum === 3) {
      headingHierarchyIssues.push(`Skipped H2 between H1 and H3 ("${text.slice(0, 60)}")`);
    } else if (previousLevel === 0 && levelNum > 1) {
      headingHierarchyIssues.push(`Document starts with ${tag} before any H1 ("${text.slice(0, 60)}")`);
    }
    previousLevel = levelNum;
    if (headings.length < 40) {
      headings.push({ level: tag, text: text.slice(0, 140) });
    }
  });

  if (h1Count === 0) {
    issues.push({
      issueCode: 'H1_MISSING',
      category: 'onpage',
      severity: 'critical',
      status: 'fail',
      weight: 20,
      title: 'Missing H1 heading',
      description: 'The page has no non-empty <h1> heading.',
      evidence: `H1: 0, H2: ${h2Count}, H3: ${h3Count}`,
      whyItMatters: 'The H1 heading establishes the primary visible topic of the page for visitors and assistive screen readers.',
      howToFix: 'Add one clear <h1> element near the top of the main content describing the page subject.',
    });
  } else if (h1Count > 1) {
    issues.push({
      issueCode: 'H1_MULTIPLE',
      category: 'onpage',
      severity: 'warning',
      status: 'partial',
      weight: 20,
      title: `Multiple H1 headings detected (${h1Count})`,
      description: 'Using a single primary H1 creates a clearer document outline than multiple H1 tags.',
      evidence: headings
        .filter((h) => h.level === 'H1')
        .map((h) => `"${h.text}"`)
        .slice(0, 4)
        .join(', '),
      whyItMatters: 'A single H1 clarifies the main page subject and improves accessibility outline structure.',
      howToFix: 'Keep one primary H1 for the page title and demote secondary headings to H2.',
    });
  } else if (headingHierarchyIssues.length > 0) {
    issues.push({
      issueCode: 'HEADING_HIERARCHY',
      category: 'onpage',
      severity: 'warning',
      status: 'partial',
      weight: 20,
      title: 'Heading hierarchy skips levels',
      description: 'One or more headings jump levels (for example, H1 directly to H3 without an H2).',
      evidence: headingHierarchyIssues[0],
      whyItMatters: 'Sequential heading levels (H1 -> H2 -> H3) help both users and crawlers parse section structure.',
      howToFix: 'Ensure subheadings descend sequentially from H1 to H2 and then H3.',
    });
  } else {
    issues.push({
      issueCode: 'HEADINGS_OK',
      category: 'onpage',
      severity: 'pass',
      status: 'pass',
      weight: 20,
      title: 'Heading structure is clean',
      description: `Single H1 found alongside ${h2Count} H2 and ${h3Count} H3 headings with valid nesting.`,
      evidence: headings[0] ? `H1: "${headings[0].text}"` : '1 H1 heading',
      whyItMatters: 'Logical heading hierarchy improves readability, accessibility, and topical structure.',
      howToFix: 'No action needed.',
    });
  }

  // J. Content & Language Analysis
  const htmlLangRaw = $('html').attr('lang');
  const htmlLang = htmlLangRaw ? normalizeWhitespace(htmlLangRaw) : null;

  const bodyClone = $('body').clone();
  bodyClone.find('script, style, noscript, svg').remove();
  const visibleText = normalizeWhitespace(bodyClone.text());
  const words = visibleText ? visibleText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const textToHtmlRatio =
    input.html.length > 0 ? Math.round((visibleText.length / input.html.length) * 1000) / 10 : 0;

  if (wordCount < 120) {
    issues.push({
      issueCode: 'CONTENT_THIN',
      category: 'onpage',
      severity: wordCount < 30 ? 'critical' : 'warning',
      status: wordCount < 30 ? 'fail' : 'partial',
      weight: 20,
      title: wordCount < 30 ? 'Very little visible text detected' : 'Low visible word count',
      description: `Extracted approximately ${wordCount} visible words from the HTML response.`,
      evidence: `${wordCount} words (${textToHtmlRatio}% text-to-HTML ratio)`,
      whyItMatters: 'Pages with minimal HTML text provide little context to search crawlers—especially if content relies solely on client-side rendering.',
      howToFix: 'Ensure meaningful primary copy is rendered in the initial HTML document.',
    });
  } else {
    issues.push({
      issueCode: 'CONTENT_OK',
      category: 'onpage',
      severity: 'pass',
      status: 'pass',
      weight: 20,
      title: 'Substantial visible text content present',
      description: `Extracted approximately ${wordCount} visible words.`,
      evidence: `${wordCount} words · ${textToHtmlRatio}% text-to-HTML ratio`,
      whyItMatters: 'Rich, server-rendered text helps search engines index your page accurately.',
      howToFix: 'No action needed.',
    });
  }

  if (!htmlLang) {
    issues.push({
      issueCode: 'HTML_LANG_MISSING',
      category: 'onpage',
      severity: 'info',
      status: 'partial',
      weight: 15,
      title: 'Missing HTML lang attribute',
      description: 'The root <html> tag does not declare a language attribute (e.g. lang="en").',
      evidence: '<html> without lang attribute',
      whyItMatters: 'Declaring the page language assists screen readers, browsers, and international search targeting.',
      howToFix: 'Add an appropriate BCP-47 language code to your root tag, such as <html lang="en">.',
    });
  } else {
    issues.push({
      issueCode: 'HTML_LANG_OK',
      category: 'onpage',
      severity: 'pass',
      status: 'pass',
      weight: 15,
      title: `HTML language declared (${htmlLang})`,
      description: `Root element specifies lang="${htmlLang}".`,
      evidence: `<html lang="${htmlLang}">`,
      whyItMatters: 'Helps assistive tools and search engines identify the primary language.',
      howToFix: 'No action needed.',
    });
  }

  // D. Canonical & Indexability Analysis
  const canonicals: string[] = [];
  $('link[rel~="canonical" i]').each((_, el) => {
    const href = $(el).attr('href');
    if (href !== undefined) {
      canonicals.push(normalizeWhitespace(href));
    }
  });

  if (canonicals.length === 0) {
    issues.push({
      issueCode: 'CANONICAL_MISSING',
      category: 'indexability',
      severity: 'warning',
      status: 'partial',
      weight: 25,
      title: 'Missing canonical link tag',
      description: 'No <link rel="canonical"> tag was found in the document.',
      evidence: '0 canonical declarations found',
      whyItMatters: 'Canonical URLs help search engines consolidate duplicate URL variants (such as query parameters or trailing slashes).',
      howToFix: `Add <link rel="canonical" href="${input.finalUrl}" /> inside the <head> element.`,
    });
  } else if (canonicals.length > 1) {
    issues.push({
      issueCode: 'CANONICAL_MULTIPLE',
      category: 'indexability',
      severity: 'critical',
      status: 'fail',
      weight: 25,
      title: `Multiple canonical tags detected (${canonicals.length})`,
      description: 'More than one canonical link tag exists in the HTML, which can confuse search engines.',
      evidence: canonicals.join(' | '),
      whyItMatters: 'Conflicting or duplicate canonical declarations may cause search engines to ignore all canonical hints.',
      howToFix: 'Remove duplicate canonical tags so only one authoritative canonical URL remains.',
    });
  } else {
    const canVal = canonicals[0];
    let validCanonicalUrl = false;
    let isCrossDomain = false;
    try {
      const parsedCan = new URL(canVal, input.finalUrl);
      validCanonicalUrl = parsedCan.protocol === 'http:' || parsedCan.protocol === 'https:';
      isCrossDomain = parsedCan.hostname !== finalUrlObj.hostname;
    } catch {
      validCanonicalUrl = false;
    }

    if (!validCanonicalUrl || !canVal) {
      issues.push({
        issueCode: 'CANONICAL_MALFORMED',
        category: 'indexability',
        severity: 'critical',
        status: 'fail',
        weight: 25,
        title: 'Malformed or empty canonical URL',
        description: 'The canonical link tag exists but contains an invalid or empty href value.',
        evidence: `"${canVal}"`,
        whyItMatters: 'An invalid canonical tag cannot be processed by crawlers.',
        howToFix: 'Set a complete absolute HTTPS URL in the canonical href attribute.',
      });
    } else if (isCrossDomain) {
      issues.push({
        issueCode: 'CANONICAL_CROSS_DOMAIN',
        category: 'indexability',
        severity: 'info',
        status: 'partial',
        weight: 25,
        title: 'Cross-domain canonical detected',
        description: `Canonical points to a different domain (${canVal}).`,
        evidence: `Page: ${input.finalUrl} -> Canonical: ${canVal}`,
        whyItMatters: 'A cross-domain canonical tells search engines to index the target domain instead of this page.',
        howToFix: 'Confirm this is intentional; otherwise update the canonical to point to this domain.',
      });
    } else {
      issues.push({
        issueCode: 'CANONICAL_OK',
        category: 'indexability',
        severity: 'pass',
        status: 'pass',
        weight: 25,
        title: 'Canonical URL is properly configured',
        description: 'A single valid canonical URL tag is present.',
        evidence: canVal,
        whyItMatters: 'Consolidates duplicate URL variations into one preferred address.',
        howToFix: 'No action needed.',
      });
    }
  }

  // Robots Meta & X-Robots-Tag
  const robotsMetaRaw = $('meta[name="robots" i]').first().attr('content');
  const robotsMeta = robotsMetaRaw ? normalizeWhitespace(robotsMetaRaw) : null;
  const xRobotsTag = input.headers['x-robots-tag'] ?? null;
  const combinedRobots = `${robotsMeta ?? ''} ${xRobotsTag ?? ''}`.toLowerCase();
  const hasNoindex = /\bnoindex\b/.test(combinedRobots);

  if (hasNoindex) {
    issues.push({
      issueCode: 'ROBOTS_NOINDEX',
      category: 'indexability',
      severity: 'critical',
      status: 'fail',
      weight: 35,
      title: 'Page is blocked from indexing (noindex)',
      description: 'A robots meta tag or X-Robots-Tag HTTP header contains "noindex".',
      evidence: `meta robots: ${robotsMeta ?? 'none'} | X-Robots-Tag: ${xRobotsTag ?? 'none'}`,
      whyItMatters: 'Search engines will exclude pages marked with noindex from their search results.',
      howToFix: 'Remove the noindex directive if you intend for this page to appear in search results.',
    });
  } else {
    issues.push({
      issueCode: 'ROBOTS_INDEXABLE',
      category: 'indexability',
      severity: 'pass',
      status: 'pass',
      weight: 35,
      title: 'No noindex directive blocking search indexing',
      description: 'Neither meta robots nor X-Robots-Tag blocks this page from indexing.',
      evidence: `meta robots: ${robotsMeta ?? 'not set'} | X-Robots-Tag: ${xRobotsTag ?? 'not set'}`,
      whyItMatters: 'Ensures search engines are permitted to index the page.',
      howToFix: 'No action needed.',
    });
  }

  // robots.txt & sitemap reference
  const robotsTxt = input.robotsTxt;
  if (!robotsTxt) {
    issues.push({
      issueCode: 'ROBOTS_TXT_UNVERIFIED',
      category: 'indexability',
      severity: 'info',
      status: 'unable_to_verify',
      weight: 20,
      title: 'robots.txt could not be verified',
      description: 'The robots.txt check was skipped or could not reach the host.',
      evidence: 'Not fetched',
      whyItMatters: 'robots.txt guides crawler access and often declares XML sitemap locations.',
      howToFix: 'Verify /robots.txt returns HTTP 200 and references your XML sitemap.',
    });
  } else if (!robotsTxt.accessible) {
    issues.push({
      issueCode: 'ROBOTS_TXT_MISSING',
      category: 'indexability',
      severity: 'warning',
      status: 'partial',
      weight: 20,
      title: 'robots.txt file not found or inaccessible',
      description: `Fetching ${robotsTxt.url} did not return a valid robots.txt response.`,
      evidence: `${robotsTxt.url} inaccessible`,
      whyItMatters: 'A valid robots.txt file manages crawler access and directs search engines to your XML sitemap.',
      howToFix: 'Publish a clean robots.txt file at the root of your domain with a Sitemap directive.',
    });
  } else if (robotsTxt.sitemaps.length === 0) {
    issues.push({
      issueCode: 'ROBOTS_SITEMAP_MISSING',
      category: 'indexability',
      severity: 'info',
      status: 'partial',
      weight: 20,
      title: 'robots.txt accessible, but no Sitemap directive found',
      description: `${robotsTxt.url} is reachable, though no Sitemap: line was detected inside it.`,
      evidence: `0 Sitemap lines in ${robotsTxt.url}`,
      whyItMatters: 'Listing your XML sitemap in robots.txt helps crawlers discover URLs reliably.',
      howToFix: `Add "Sitemap: ${finalUrlObj.origin}/sitemap.xml" to your robots.txt file.`,
    });
  } else {
    issues.push({
      issueCode: 'ROBOTS_TXT_OK',
      category: 'indexability',
      severity: 'pass',
      status: 'pass',
      weight: 20,
      title: 'robots.txt and XML sitemap reference found',
      description: `Detected ${robotsTxt.sitemaps.length} sitemap reference(s) in robots.txt.`,
      evidence: robotsTxt.sitemaps.join(', '),
      whyItMatters: 'Helps search engine crawlers locate and prioritize your site structure.',
      howToFix: 'No action needed.',
    });
  }

  // HTTP Status & Technical SEO checks
  if (input.httpStatus >= 200 && input.httpStatus < 300) {
    issues.push({
      issueCode: 'HTTP_STATUS_OK',
      category: 'technical',
      severity: 'pass',
      status: 'pass',
      weight: 25,
      title: `HTTP response status ${input.httpStatus}`,
      description: 'The server returned a healthy 2xx success status code.',
      evidence: `HTTP ${input.httpStatus} · ${input.responseTimeMs} ms`,
      whyItMatters: 'Pages must return HTTP 200 OK to be indexed cleanly by search engines.',
      howToFix: 'No action needed.',
    });
  } else {
    issues.push({
      issueCode: 'HTTP_STATUS_ERROR',
      category: 'technical',
      severity: 'critical',
      status: 'fail',
      weight: 25,
      title: `Non-200 HTTP status (${input.httpStatus})`,
      description: `The audited URL returned HTTP status ${input.httpStatus}.`,
      evidence: `HTTP ${input.httpStatus} at ${input.finalUrl}`,
      whyItMatters: '4xx or 5xx responses prevent search engines from indexing the page.',
      howToFix: 'Resolve the server error or update links pointing to this URL.',
    });
  }

  if (isHttps) {
    issues.push({
      issueCode: 'HTTPS_OK',
      category: 'technical',
      severity: 'pass',
      status: 'pass',
      weight: 25,
      title: 'Served securely over HTTPS',
      description: 'The final URL uses an encrypted HTTPS connection.',
      evidence: input.finalUrl,
      whyItMatters: 'HTTPS protects visitor privacy and is expected by modern browsers and search engines.',
      howToFix: 'No action needed.',
    });
  } else {
    issues.push({
      issueCode: 'HTTPS_MISSING',
      category: 'technical',
      severity: 'critical',
      status: 'fail',
      weight: 25,
      title: 'Page is not served over HTTPS',
      description: 'The page loaded over unencrypted HTTP.',
      evidence: input.finalUrl,
      whyItMatters: 'Browsers mark HTTP pages as "Not Secure", hurting trust and search visibility.',
      howToFix: 'Install a TLS certificate and redirect all HTTP requests permanently (301) to HTTPS.',
    });
  }

  const viewportRaw = $('meta[name="viewport" i]').first().attr('content');
  const viewport = viewportRaw ? normalizeWhitespace(viewportRaw) : null;
  if (!viewport) {
    issues.push({
      issueCode: 'VIEWPORT_MISSING',
      category: 'technical',
      severity: 'critical',
      status: 'fail',
      weight: 20,
      title: 'Missing mobile viewport meta tag',
      description: 'No <meta name="viewport"> tag was detected.',
      evidence: 'Tag absent',
      whyItMatters: 'Without a viewport tag, mobile browsers render desktop layouts zoomed out, hurting mobile usability.',
      howToFix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1.0"> to <head>.',
    });
  } else {
    issues.push({
      issueCode: 'VIEWPORT_OK',
      category: 'technical',
      severity: 'pass',
      status: 'pass',
      weight: 20,
      title: 'Mobile viewport meta tag configured',
      description: 'Responsive viewport meta directive is present.',
      evidence: viewport,
      whyItMatters: 'Ensures proper scaling on phones and tablets.',
      howToFix: 'No action needed.',
    });
  }

  if (input.redirects.length > 2) {
    issues.push({
      issueCode: 'REDIRECT_CHAIN',
      category: 'technical',
      severity: 'warning',
      status: 'partial',
      weight: 15,
      title: `Redirect chain detected (${input.redirects.length} hops)`,
      description: 'Multiple sequential redirects add latency before the final page loads.',
      evidence: input.redirects.map((r) => `${r.status} ${r.url}`).join(' -> '),
      whyItMatters: 'Long redirect chains slow down page delivery and waste crawl budget.',
      howToFix: 'Update redirects so the original URL points directly to the final destination in 1 hop.',
    });
  } else {
    issues.push({
      issueCode: 'REDIRECTS_OK',
      category: 'technical',
      severity: 'pass',
      status: 'pass',
      weight: 15,
      title: input.redirects.length === 0 ? 'No unnecessary redirects' : `Clean single redirect (${input.redirects.length} hop)`,
      description: input.redirects.length === 0 ? 'URL resolved directly without redirects.' : 'Resolved in a single hop.',
      evidence: input.redirects.length === 0 ? input.finalUrl : `${input.redirects[0].status} -> ${input.finalUrl}`,
      whyItMatters: 'Direct URL resolution minimizes latency for users and crawlers.',
      howToFix: 'No action needed.',
    });
  }

  const sizeKb = Math.round(input.byteLength / 1024);
  if (input.responseTimeMs > 2500 || sizeKb > 1500) {
    issues.push({
      issueCode: 'RESPONSE_SLOW_OR_LARGE',
      category: 'technical',
      severity: 'warning',
      status: 'partial',
      weight: 15,
      title: 'Slow server response or heavy HTML payload',
      description: `Server responded in ${input.responseTimeMs} ms with ${sizeKb} KB of HTML.`,
      evidence: `${input.responseTimeMs} ms · ${sizeKb} KB`,
      whyItMatters: 'Fast HTML delivery improves Time to First Byte (TTFB) and user experience.',
      howToFix: 'Enable compression (Brotli/gzip), page caching, and trim inline scripts from the HTML document.',
    });
  } else {
    issues.push({
      issueCode: 'RESPONSE_FAST',
      category: 'technical',
      severity: 'pass',
      status: 'pass',
      weight: 15,
      title: 'Healthy HTML response time and payload size',
      description: `Delivered ${sizeKb} KB HTML in ${input.responseTimeMs} ms.`,
      evidence: `${input.responseTimeMs} ms · ${sizeKb} KB`,
      whyItMatters: 'Quick initial document responses support strong Core Web Vitals.',
      howToFix: 'No action needed.',
    });
  }

  // E. Image Analysis
  const imagesSample: ImageAuditItem[] = [];
  let totalImages = 0;
  let missingAltCount = 0;
  let emptyAltCount = 0;
  let missingDimensionsCount = 0;

  $('img').each((_, el) => {
    totalImages++;
    const src = $(el).attr('src') || $(el).attr('data-src') || '(no src)';
    const altAttr = $(el).attr('alt');
    const hasAltAttribute = altAttr !== undefined;
    const isEmptyAlt = hasAltAttribute && normalizeWhitespace(altAttr) === '';
    const width = $(el).attr('width');
    const height = $(el).attr('height');
    const hasDimensions = Boolean(width && height);

    if (!hasAltAttribute) missingAltCount++;
    else if (isEmptyAlt) emptyAltCount++;
    if (!hasDimensions) missingDimensionsCount++;

    if (imagesSample.length < 30) {
      imagesSample.push({
        src: src.slice(0, 200),
        alt: altAttr ?? null,
        hasAltAttribute,
        isEmptyAlt,
        hasDimensions,
        width,
        height,
      });
    }
  });

  if (totalImages === 0) {
    issues.push({
      issueCode: 'IMAGES_NONE',
      category: 'images_links',
      severity: 'info',
      status: 'not_applicable',
      weight: 50,
      title: 'No <img> elements found on page',
      description: 'The HTML markup does not include standard <img> tags.',
      evidence: '0 images',
      whyItMatters: 'Informational notice; visual media is optional depending on page type.',
      howToFix: 'No action needed unless images were expected.',
    });
  } else if (missingAltCount > 0) {
    issues.push({
      issueCode: 'IMAGES_MISSING_ALT',
      category: 'images_links',
      severity: 'warning',
      status: missingAltCount > totalImages / 2 ? 'fail' : 'partial',
      weight: 50,
      title: `${missingAltCount} of ${totalImages} image(s) missing alt attributes`,
      description: 'Images without alt attributes reduce accessibility and image search context.',
      evidence: `${missingAltCount} missing alt · ${emptyAltCount} empty alt · ${missingDimensionsCount} missing width/height`,
      whyItMatters: 'Screen readers rely on alt text to describe visuals, and search crawlers use it to understand image content.',
      howToFix: 'Add concise, descriptive alt attributes to informative images (use alt="" only for purely decorative visuals).',
    });
  } else {
    issues.push({
      issueCode: 'IMAGES_ALT_OK',
      category: 'images_links',
      severity: 'pass',
      status: 'pass',
      weight: 50,
      title: `All ${totalImages} image(s) include alt attributes`,
      description: `Checked ${totalImages} image(s); ${missingDimensionsCount} lack explicit width/height attributes.`,
      evidence: `${totalImages} images · ${emptyAltCount} decorative empty alts`,
      whyItMatters: 'Alt attributes ensure accessibility compliance and clear image indexing.',
      howToFix: missingDimensionsCount > 0 ? 'Consider adding width and height attributes to prevent layout shift (CLS).' : 'No action needed.',
    });
  }

  // F. Link Analysis
  const linksSample: LinkAuditItem[] = [];
  let internalLinksCount = 0;
  let externalLinksCount = 0;
  let malformedLinksCount = 0;
  let verifiedOkLinksCount = 0;
  let confirmedBrokenLinksCount = 0;
  let unverifiedLinksCount = 0;

  $('a').each((_, el) => {
    const hrefRaw = $(el).attr('href');
    const anchorText = normalizeWhitespace($(el).text()) || '(no anchor text)';
    const rel = normalizeWhitespace($(el).attr('rel') ?? '');

    if (!hrefRaw || hrefRaw.trim() === '' || hrefRaw.trim().toLowerCase().startsWith('javascript:')) {
      malformedLinksCount++;
      if (linksSample.length < 40) {
        linksSample.push({
          url: hrefRaw ?? '(empty)',
          anchorText: anchorText.slice(0, 80),
          type: 'malformed',
          rel,
          verificationStatus: 'unverified',
          errorNote: 'Empty or javascript: href',
        });
      }
      return;
    }

    const trimmedHref = hrefRaw.trim();
    if (trimmedHref.startsWith('#') || trimmedHref.startsWith('mailto:') || trimmedHref.startsWith('tel:')) {
      return;
    }

    let resolvedHref: URL;
    try {
      resolvedHref = new URL(trimmedHref, input.finalUrl);
    } catch {
      malformedLinksCount++;
      if (linksSample.length < 40) {
        linksSample.push({
          url: trimmedHref.slice(0, 200),
          anchorText: anchorText.slice(0, 80),
          type: 'malformed',
          rel,
          verificationStatus: 'unverified',
          errorNote: 'Invalid URL syntax',
        });
      }
      return;
    }

    if (resolvedHref.protocol !== 'http:' && resolvedHref.protocol !== 'https:') {
      return;
    }

    const isInternal = resolvedHref.hostname === finalUrlObj.hostname;
    if (isInternal) internalLinksCount++;
    else externalLinksCount++;

    const normalizedUrl = resolvedHref.toString();
    const check = input.verifiedLinksMap?.get(normalizedUrl);
    const verificationStatus = check?.status ?? 'unverified';
    if (verificationStatus === 'verified_ok') verifiedOkLinksCount++;
    else if (verificationStatus === 'confirmed_broken') confirmedBrokenLinksCount++;
    else unverifiedLinksCount++;

    if (linksSample.length < 50) {
      linksSample.push({
        url: normalizedUrl,
        anchorText: anchorText.slice(0, 80),
        type: isInternal ? 'internal' : 'external',
        rel,
        verificationStatus,
        httpStatus: check?.httpStatus,
        errorNote: check?.errorNote,
      });
    }
  });

  if (confirmedBrokenLinksCount > 0) {
    issues.push({
      issueCode: 'BROKEN_LINKS_DETECTED',
      category: 'images_links',
      severity: 'critical',
      status: 'fail',
      weight: 50,
      title: `${confirmedBrokenLinksCount} confirmed broken link(s) detected`,
      description: 'Sampling links on the page confirmed HTTP 4xx/5xx error responses.',
      evidence: linksSample
        .filter((l) => l.verificationStatus === 'confirmed_broken')
        .slice(0, 3)
        .map((l) => `${l.url} (HTTP ${l.httpStatus})`)
        .join(' | '),
      whyItMatters: 'Broken links frustrate visitors and prevent crawlers from following navigation paths.',
      howToFix: 'Update or remove broken href targets, or configure a 301 redirect on the destination.',
    });
  } else if (malformedLinksCount > 0) {
    issues.push({
      issueCode: 'MALFORMED_LINKS',
      category: 'images_links',
      severity: 'warning',
      status: 'partial',
      weight: 50,
      title: `${malformedLinksCount} malformed or non-crawlable link(s)`,
      description: 'Links with empty or javascript: href attributes were found.',
      evidence: `${internalLinksCount} internal · ${externalLinksCount} external · ${malformedLinksCount} malformed`,
      whyItMatters: 'Use semantic <button> elements for actions and valid URLs in <a href> elements.',
      howToFix: 'Replace javascript: or empty anchors with standard URLs or accessible buttons.',
    });
  } else if (internalLinksCount + externalLinksCount === 0) {
    issues.push({
      issueCode: 'LINKS_NONE',
      category: 'images_links',
      severity: 'info',
      status: 'partial',
      weight: 50,
      title: 'No crawlable internal or external links found',
      description: 'The HTML document contains 0 standard HTTP/HTTPS links.',
      evidence: '0 internal · 0 external',
      whyItMatters: 'Internal links help users and crawlers discover related content across your website.',
      howToFix: 'Include relevant internal links to your key pages.',
    });
  } else {
    issues.push({
      issueCode: 'LINKS_HEALTHY',
      category: 'images_links',
      severity: 'pass',
      status: 'pass',
      weight: 50,
      title: 'Sampled links returned healthy HTTP responses',
      description: `Found ${internalLinksCount} internal and ${externalLinksCount} external links. Verified ${verifiedOkLinksCount} sampled link(s) cleanly (${unverifiedLinksCount} unverified due to sample limit or host restrictions).`,
      evidence: `${verifiedOkLinksCount} verified OK · ${confirmedBrokenLinksCount} broken · ${unverifiedLinksCount} unverified`,
      whyItMatters: 'Healthy link architecture distributes authority and keeps navigation reliable.',
      howToFix: 'No action needed.',
    });
  }

  // H. Structured Data (JSON-LD)
  const structuredDataBlocks: StructuredDataBlock[] = [];
  let hasMalformedJsonLd = false;

  $('script[type="application/ld+json" i]').each((idx, el) => {
    const raw = $(el).html()?.trim() ?? '';
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      const types = extractSchemaTypes(parsed);
      structuredDataBlocks.push({
        index: idx + 1,
        validJson: true,
        types,
        rawPreview: raw.slice(0, 220),
      });
    } catch (err) {
      hasMalformedJsonLd = true;
      structuredDataBlocks.push({
        index: idx + 1,
        validJson: false,
        types: [],
        error: err instanceof Error ? err.message : 'Invalid JSON syntax',
        rawPreview: raw.slice(0, 220),
      });
    }
  });

  if (hasMalformedJsonLd) {
    issues.push({
      issueCode: 'JSONLD_MALFORMED',
      category: 'structured_social',
      severity: 'critical',
      status: 'fail',
      weight: 50,
      title: 'Malformed JSON-LD structured data block',
      description: 'One or more <script type="application/ld+json"> blocks failed JSON parsing.',
      evidence: structuredDataBlocks.find((b) => !b.validJson)?.error ?? 'JSON syntax error',
      whyItMatters: 'Search engines discard invalid JSON-LD blocks and cannot render rich results.',
      howToFix: 'Validate JSON syntax (double quotes, trailing commas) inside every JSON-LD script block.',
    });
  } else if (structuredDataBlocks.length === 0) {
    issues.push({
      issueCode: 'JSONLD_MISSING',
      category: 'structured_social',
      severity: 'info',
      status: 'not_applicable',
      weight: 0,
      title: 'No JSON-LD structured data detected (Optional)',
      description: 'No Schema.org JSON-LD markup was found in the initial HTML. Structured data is optional and not penalized in your score.',
      evidence: '0 JSON-LD blocks',
      whyItMatters: 'Structured data helps search engines understand entities (Article, Product, Organization, FAQPage) when relevant to your page content.',
      howToFix: 'If this page represents an article, product, local business, or FAQ, optionally add matching Schema.org JSON-LD markup.',
    });
  } else {
    const allTypes = Array.from(new Set(structuredDataBlocks.flatMap((b) => b.types)));
    issues.push({
      issueCode: 'JSONLD_OK',
      category: 'structured_social',
      severity: 'pass',
      status: 'pass',
      weight: 50,
      title: `Valid JSON-LD structured data detected (${structuredDataBlocks.length} block${structuredDataBlocks.length > 1 ? 's' : ''})`,
      description: `Detected schema types: ${allTypes.length > 0 ? allTypes.join(', ') : 'Unspecified @type'}.`,
      evidence: allTypes.join(', ') || 'Valid JSON-LD',
      whyItMatters: 'Valid structured data enables eligibility for enhanced search features.',
      howToFix: 'No action needed.',
    });
  }

  // I. Open Graph & Twitter Metadata
  const ogTitle = $('meta[property="og:title" i]').first().attr('content')?.trim() || null;
  const ogDescription = $('meta[property="og:description" i]').first().attr('content')?.trim() || null;
  const ogImage = $('meta[property="og:image" i]').first().attr('content')?.trim() || null;
  const ogUrl = $('meta[property="og:url" i]').first().attr('content')?.trim() || null;
  const ogType = $('meta[property="og:type" i]').first().attr('content')?.trim() || null;
  const twitterCard = $('meta[name="twitter:card" i]').first().attr('content')?.trim() || null;

  const missingOg: string[] = [];
  if (!ogTitle) missingOg.push('og:title');
  if (!ogDescription) missingOg.push('og:description');
  if (!ogImage) missingOg.push('og:image');
  if (!ogUrl) missingOg.push('og:url');

  if (missingOg.length === 4) {
    issues.push({
      issueCode: 'OG_MISSING',
      category: 'structured_social',
      severity: 'warning',
      status: 'fail',
      weight: 50,
      title: 'Missing Open Graph social tags',
      description: 'None of the core Open Graph tags (og:title, og:description, og:image, og:url) were found.',
      evidence: '0 of 4 core Open Graph tags present',
      whyItMatters: 'Social platforms and messaging apps rely on Open Graph metadata to render rich preview cards.',
      howToFix: 'Add og:title, og:description, og:image, and og:url meta tags to <head>.',
    });
  } else if (missingOg.length > 0) {
    issues.push({
      issueCode: 'OG_PARTIAL',
      category: 'structured_social',
      severity: 'info',
      status: 'partial',
      weight: 50,
      title: `Incomplete Open Graph metadata (missing ${missingOg.join(', ')})`,
      description: 'Some Open Graph tags are present, while others are missing.',
      evidence: `Present: ${[ogTitle && 'og:title', ogDescription && 'og:description', ogImage && 'og:image', ogUrl && 'og:url'].filter(Boolean).join(', ')}`,
      whyItMatters: 'Complete Open Graph tags ensure predictable social sharing cards.',
      howToFix: `Add the missing tags (${missingOg.join(', ')}) inside <head>.`,
    });
  } else {
    issues.push({
      issueCode: 'OG_OK',
      category: 'structured_social',
      severity: 'pass',
      status: 'pass',
      weight: 50,
      title: 'Complete Open Graph social metadata present',
      description: 'og:title, og:description, og:image, and og:url are all defined.',
      evidence: `og:title="${ogTitle?.slice(0, 60)}" · twitter:card=${twitterCard ?? 'not set'}`,
      whyItMatters: 'Provides rich, consistent link previews across social networks and chat apps.',
      howToFix: 'No action needed.',
    });
  }

  const correctExampleMap: Record<string, string> = {
    TITLE_MISSING: `<title>Primary Service or Topic Name | Brand Name</title>`,
    TITLE_LENGTH: `<title>Descriptive Primary Topic With Early Key Terms | Brand</title>`,
    META_DESC_MISSING: `<meta name="description" content="Concise 120–160 character summary explaining what visitors will find on this page and why it helps." />`,
    META_DESC_LENGTH: `<meta name="description" content="Keep summaries clear, accurate, and within 120–160 characters so Google displays the full message cleanly." />`,
    H1_MISSING: `<h1>Clear Main Topic Heading Matching Your Page</h1>`,
    H1_MULTIPLE: `<!-- Use one primary <h1> and demote secondary section headers to <h2> -->\n<h1>Primary Page Topic</h1>\n<h2>Secondary Section</h2>`,
    HEADING_HIERARCHY: `<h1>Main Topic</h1>\n<h2>Section Heading</h2>\n<h3>Subsection Detail</h3>`,
    CONTENT_THIN: `<main>\n  <h1>Main Service or Guide Heading</h1>\n  <p>Render helpful, descriptive primary copy directly in server HTML rather than empty JS containers.</p>\n</main>`,
    HTML_LANG_MISSING: `<html lang="en">`,
    CANONICAL_MISSING: `<link rel="canonical" href="${input.finalUrl}" />`,
    CANONICAL_MULTIPLE: `<!-- Keep exactly one canonical tag inside <head> -->\n<link rel="canonical" href="${input.finalUrl}" />`,
    CANONICAL_MALFORMED: `<link rel="canonical" href="${input.finalUrl}" />`,
    CANONICAL_CROSS_DOMAIN: `<link rel="canonical" href="${input.finalUrl}" />`,
    ROBOTS_NOINDEX: `<meta name="robots" content="index, follow" />`,
    ROBOTS_TXT_MISSING: `User-agent: *\nAllow: /\nSitemap: ${finalUrlObj.origin}/sitemap.xml`,
    ROBOTS_SITEMAP_MISSING: `Sitemap: ${finalUrlObj.origin}/sitemap.xml`,
    HTTP_STATUS_ERROR: `HTTP/1.1 200 OK`,
    HTTPS_MISSING: `# Redirect http:// requests permanently (301) to:\nhttps://${finalUrlObj.hostname}${finalUrlObj.pathname}`,
    VIEWPORT_MISSING: `<meta name="viewport" content="width=device-width, initial-scale=1.0" />`,
    REDIRECT_CHAIN: `# Point legacy URL directly in 1 hop:\n301 -> ${input.finalUrl}`,
    RESPONSE_SLOW_OR_LARGE: `Content-Encoding: br\nCache-Control: public, max-age=3600`,
    IMAGES_MISSING_ALT: `<img src="/product-photo.jpg" alt="Descriptive summary of the image" width="800" height="600" loading="lazy" />`,
    BROKEN_LINKS_DETECTED: `<a href="/working-destination-page">Descriptive Anchor Text</a>`,
    MALFORMED_LINKS: `<button type="button" onClick={handleAction}>Interactive Action</button>\n<!-- Or standard link: -->\n<a href="/target-page">Target Page</a>`,
    LINKS_NONE: `<nav><a href="${finalUrlObj.origin}/">Home</a> <a href="${finalUrlObj.origin}/contact">Contact</a></nav>`,
    JSONLD_MALFORMED: `<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "WebPage",\n  "name": "Page Title"\n}\n</script>`,
    JSONLD_MISSING: `<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "Organization",\n  "name": "Your Brand",\n  "url": "${finalUrlObj.origin}/"\n}\n</script>`,
    OG_MISSING: `<meta property="og:title" content="Page Title" />\n<meta property="og:description" content="Concise social preview summary." />\n<meta property="og:image" content="${finalUrlObj.origin}/social-preview.jpg" />\n<meta property="og:url" content="${input.finalUrl}" />`,
    OG_PARTIAL: `<meta property="og:image" content="${finalUrlObj.origin}/social-preview.jpg" />\n<meta property="og:url" content="${input.finalUrl}" />`,
  };

  for (const item of issues) {
    item.affectedUrl = item.issueCode.startsWith('ROBOTS_TXT') || item.issueCode === 'ROBOTS_SITEMAP_MISSING'
      ? `${finalUrlObj.origin}/robots.txt`
      : input.finalUrl;

    if (!item.priorityLabel) {
      if (item.severity === 'critical' || item.issueCode === 'CANONICAL_MISSING' || item.issueCode === 'TITLE_LENGTH') {
        item.priorityLabel = 'High Priority';
      } else if (item.severity === 'warning') {
        item.priorityLabel = 'Medium Priority';
      } else {
        item.priorityLabel = 'Low Priority';
      }
    }

    if (!item.estimatedEffort && item.status !== 'pass') {
      item.estimatedEffort =
        item.priorityLabel === 'High Priority'
          ? 'Estimated: 15–30 min'
          : item.priorityLabel === 'Medium Priority'
            ? 'Estimated: 10–20 min'
            : 'Estimated: 5–15 min';
    }

    if (!item.correctExample && correctExampleMap[item.issueCode]) {
      item.correctExample = correctExampleMap[item.issueCode];
    }
  }

  const scoring = calculateSeoScores(issues);

  const metrics: ExtractedPageMetrics = {
    requestedUrl: input.requestedUrl,
    finalUrl: input.finalUrl,
    httpStatus: input.httpStatus,
    isHttps,
    responseTimeMs: input.responseTimeMs,
    contentType: input.contentType,
    pageSizeBytes: input.byteLength,
    htmlLang,
    viewport,
    robotsMeta,
    xRobotsTag,
    robotsTxtAccessible: robotsTxt?.accessible ?? false,
    robotsTxtUrl: robotsTxt?.url ?? null,
    robotsTxtSitemaps: robotsTxt?.sitemaps ?? [],
    redirects: input.redirects,
    title: rawTitle,
    titleLength,
    metaDescription: metaDesc,
    metaDescriptionLength: metaDescLen,
    canonicals,
    headings,
    h1Count,
    h2Count,
    h3Count,
    headingHierarchyIssues,
    totalImages,
    missingAltCount,
    emptyAltCount,
    missingDimensionsCount,
    imagesSample,
    internalLinksCount,
    externalLinksCount,
    malformedLinksCount,
    verifiedOkLinksCount,
    confirmedBrokenLinksCount,
    unverifiedLinksCount,
    linksSample,
    structuredDataBlocks,
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      image: ogImage,
      url: ogUrl,
      type: ogType,
    },
    twitterCard,
    wordCount,
    textToHtmlRatio,
  };

  return {
    id: crypto.randomUUID(),
    targetUrl: input.requestedUrl,
    finalUrl: input.finalUrl,
    auditedAt: new Date().toISOString(),
    overallScore: scoring.overallScore,
    scoringFormulaExplanation: scoring.scoringFormulaExplanation,
    categories: scoring.categories,
    issues,
    metrics,
    summary: {
      passedCount: issues.filter((i) => i.status === 'pass').length,
      partialCount: issues.filter((i) => i.status === 'partial').length,
      failedCount: issues.filter((i) => i.status === 'fail').length,
      unverifiedCount: issues.filter((i) => i.status === 'unable_to_verify').length,
      criticalCount: issues.filter((i) => i.severity === 'critical' && i.status !== 'pass').length,
      warningCount: issues.filter((i) => i.severity === 'warning' && i.status !== 'pass').length,
      infoCount: issues.filter((i) => i.severity === 'info' && i.status !== 'pass').length,
    },
    disclaimer:
      'These results reflect live technical and on-page HTML inspection of the single URL requested. Technical checks alone do not determine or guarantee Google search rankings.',
  };
}

export async function runFullSeoAudit(targetUrl: string): Promise<AuditResult> {
  const pageRes = await safePublicFetch(targetUrl, {
    method: 'GET',
    timeoutMs: 9000,
    maxBytes: 3 * 1024 * 1024,
    truncateOnMaxBytes: true,
    maxRedirects: 5,
    allowedContentTypes: ['text/html', 'application/xhtml+xml'],
  });

  const finalObj = new URL(pageRes.finalUrl);
  const robotsUrl = `${finalObj.origin}/robots.txt`;

  // Safely collect up to 10 unique links from the page
  const $ = cheerio.load(pageRes.bodyText);
  const uniqueUrls: string[] = [];
  const seen = new Set<string>();
  $('a[href]').each((_, el) => {
    if (uniqueUrls.length >= 10) return;
    const raw = $(el).attr('href')?.trim();
    if (!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:') || raw.toLowerCase().startsWith('javascript:')) {
      return;
    }
    try {
      const resolved = new URL(raw, pageRes.finalUrl);
      if ((resolved.protocol === 'http:' || resolved.protocol === 'https:') && !seen.has(resolved.toString())) {
        seen.add(resolved.toString());
        uniqueUrls.push(resolved.toString());
      }
    } catch {
      // Skip malformed
    }
  });

  const verifiedLinksMap = new Map<
    string,
    { status: 'verified_ok' | 'confirmed_broken' | 'unverified'; httpStatus?: number; errorNote?: string }
  >();

  // Fetch robots.txt and verify sampled links concurrently within a bounded budget
  const robotsPromise: Promise<AnalyzeHtmlInput['robotsTxt']> = (async () => {
    try {
      const robotsRes = await safePublicFetch(robotsUrl, {
        method: 'GET',
        timeoutMs: 3000,
        maxBytes: 256 * 1024,
        maxRedirects: 3,
        allowedContentTypes: ['text/plain', 'text/html'],
        acceptHeader: 'text/plain,*/*;q=0.5',
      });
      if (robotsRes.status >= 200 && robotsRes.status < 300 && !robotsRes.contentType.includes('text/html')) {
        const sitemaps = robotsRes.bodyText
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter((line) => /^sitemap:\s*/i.test(line))
          .map((line) => line.replace(/^sitemap:\s*/i, '').trim())
          .filter(Boolean);
        return {
          accessible: true,
          url: robotsUrl,
          sitemaps: Array.from(new Set(sitemaps)).slice(0, 10),
        };
      }
    } catch {
      // Fall through to inaccessible
    }
    return { accessible: false, url: robotsUrl, sitemaps: [] };
  })();

  const linkChecksPromise = Promise.all(
    uniqueUrls.map(async (linkUrl) => {
      try {
        const res = await safePublicFetch(linkUrl, {
          method: 'HEAD',
          timeoutMs: 2500,
          maxBytes: 64 * 1024,
          maxRedirects: 3,
        });
        if (res.status >= 200 && res.status < 400) {
          verifiedLinksMap.set(linkUrl, { status: 'verified_ok', httpStatus: res.status });
        } else if (res.status === 405) {
          const getRes = await safePublicFetch(linkUrl, {
            method: 'GET',
            timeoutMs: 2500,
            maxBytes: 128 * 1024,
            maxRedirects: 3,
          });
          if (getRes.status >= 200 && getRes.status < 400) {
            verifiedLinksMap.set(linkUrl, { status: 'verified_ok', httpStatus: getRes.status });
          } else if (getRes.status === 404 || getRes.status === 410 || getRes.status >= 500) {
            verifiedLinksMap.set(linkUrl, { status: 'confirmed_broken', httpStatus: getRes.status });
          } else {
            verifiedLinksMap.set(linkUrl, {
              status: 'unverified',
              httpStatus: getRes.status,
              errorNote: `HTTP ${getRes.status} (bot/access restricted)`,
            });
          }
        } else if (res.status === 403 || res.status === 429) {
          verifiedLinksMap.set(linkUrl, {
            status: 'unverified',
            httpStatus: res.status,
            errorNote: `HTTP ${res.status} (bot protection)`,
          });
        } else if (res.status === 404 || res.status === 410 || res.status >= 500) {
          verifiedLinksMap.set(linkUrl, { status: 'confirmed_broken', httpStatus: res.status });
        } else {
          verifiedLinksMap.set(linkUrl, { status: 'unverified', httpStatus: res.status });
        }
      } catch (err) {
        verifiedLinksMap.set(linkUrl, {
          status: 'unverified',
          errorNote: err instanceof Error ? err.message : 'Verification timed out',
        });
      }
    })
  );

  const linkBudget = new Promise<void>((resolve) => setTimeout(resolve, 3800));
  const [robotsTxt] = await Promise.all([robotsPromise, Promise.race([linkChecksPromise, linkBudget])]);

  return analyzeHtmlDocument({
    requestedUrl: targetUrl,
    finalUrl: pageRes.finalUrl,
    httpStatus: pageRes.status,
    headers: pageRes.headers,
    contentType: pageRes.contentType,
    html: pageRes.bodyText,
    byteLength: pageRes.byteLength,
    responseTimeMs: pageRes.responseTimeMs,
    redirects: pageRes.redirects,
    robotsTxt,
    verifiedLinksMap,
  });
}
