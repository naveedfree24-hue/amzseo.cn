import * as cheerio from 'cheerio';
import { URL } from 'node:url';
import { safePublicFetch, validatePublicUrlSyntax } from '../security/ssrf.ts';

export type BacklinkMatchMode = 'domain' | 'exact_url';

export type BacklinkStatus =
  | 'live'
  | 'redirected_live'
  | 'missing'
  | 'broken_source'
  | 'blocked'
  | 'non_html'
  | 'error';

export type AnchorCategory =
  | 'branded'
  | 'keyword'
  | 'naked_url'
  | 'generic'
  | 'image_alt'
  | 'empty'
  | 'contextual';

export type LinkPlacement = 'content' | 'nav_header' | 'sidebar' | 'footer' | 'other';

export type FollowType = 'follow' | 'nofollow' | 'sponsored' | 'ugc' | 'mixed';

export interface BacklinkCheckRequest {
  targetUrl: string;
  referringUrls: string[];
  brandTerms?: string[];
  keywordTerms?: string[];
  matchMode?: BacklinkMatchMode;
  includeSubdomains?: boolean;
}

export interface BacklinkResultItem {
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

export interface TargetReadinessReport {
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

export interface DistributionBucket {
  key: string;
  label: string;
  count: number;
  percent: number;
}

export interface BacklinkCheckSummary {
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

export interface BacklinkCheckResponse {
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

export class BacklinkHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const MAX_REFERRING_URLS = 25;
const BATCH_CONCURRENCY = 5;
const REQUEST_TIMEOUT_MS = 6500;
const MAX_HTML_BYTES = 900 * 1024;

const GENERIC_ANCHORS = new Set([
  'click here',
  'here',
  'read more',
  'learn more',
  'more',
  'more info',
  'visit',
  'visit site',
  'visit website',
  'website',
  'site',
  'link',
  'this link',
  'this page',
  'this site',
  'this article',
  'source',
  'web',
  'homepage',
  'home',
  'check it out',
  'see more',
  'details',
  'view more',
  'continue reading',
  'go here',
  'info',
  'page',
  'url',
  'via',
  'ref',
  'reference',
]);

const TWO_PART_PUBLIC_SUFFIXES = new Set([
  'co.uk',
  'org.uk',
  'gov.uk',
  'ac.uk',
  'com.au',
  'net.au',
  'org.au',
  'co.nz',
  'co.jp',
  'com.br',
  'com.mx',
  'co.in',
  'com.pk',
  'co.za',
  'com.tr',
  'com.sg',
]);

export function extractApexDomain(hostname: string): string {
  const clean = hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
  const parts = clean.split('.').filter(Boolean);
  if (parts.length <= 2) return clean;
  const lastTwo = parts.slice(-2).join('.');
  if (TWO_PART_PUBLIC_SUFFIXES.has(lastTwo) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return lastTwo;
}

export function extractDomainRoot(hostname: string): string {
  const apex = extractApexDomain(hostname);
  return apex.split('.')[0] || apex;
}

function normalizeUrlForExactMatch(raw: string): string {
  try {
    const u = new URL(raw);
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    const pathname = u.pathname === '/' ? '/' : u.pathname.replace(/\/+$/, '');
    return `${host}${pathname}${u.search}`;
  } catch {
    return raw.toLowerCase().trim();
  }
}

export function normalizeTargetHost(host: string): string {
  return host.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
}

export function doesHrefMatchTarget(
  candidateUrl: URL,
  targetUrl: URL,
  matchMode: BacklinkMatchMode,
  includeSubdomains: boolean
): boolean {
  if (candidateUrl.protocol !== 'http:' && candidateUrl.protocol !== 'https:') {
    return false;
  }
  if (matchMode === 'exact_url') {
    return normalizeUrlForExactMatch(candidateUrl.toString()) === normalizeUrlForExactMatch(targetUrl.toString());
  }
  const candHost = normalizeTargetHost(candidateUrl.hostname);
  const targetHost = normalizeTargetHost(targetUrl.hostname);
  const targetApex = extractApexDomain(targetHost);

  if (candHost === targetHost) return true;
  if (includeSubdomains && (candHost === targetApex || candHost.endsWith(`.${targetApex}`))) {
    return true;
  }
  return false;
}

export function classifyFollowType(rel: string): FollowType {
  const tokens = rel
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const hasNofollow = tokens.includes('nofollow');
  const hasSponsored = tokens.includes('sponsored');
  const hasUgc = tokens.includes('ugc');

  const qualCount = Number(hasNofollow) + Number(hasSponsored) + Number(hasUgc);
  if (qualCount === 0) return 'follow';
  if (qualCount > 1) return 'mixed';
  if (hasSponsored) return 'sponsored';
  if (hasUgc) return 'ugc';
  return 'nofollow';
}

export function classifyAnchorText(params: {
  anchorText: string;
  imageAlt: string;
  linkType: 'text' | 'image' | 'mixed' | 'empty';
  targetDomain: string;
  brandTerms: string[];
  keywordTerms: string[];
}): AnchorCategory {
  const { anchorText, imageAlt, linkType, targetDomain, brandTerms, keywordTerms } = params;
  const text = anchorText.replace(/\s+/g, ' ').trim();
  const lower = text.toLowerCase();

  if (!text) {
    if (linkType === 'image' && imageAlt.trim()) return 'image_alt';
    return 'empty';
  }

  // Naked URL check
  const compact = lower.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');
  const apex = extractApexDomain(targetDomain);
  if (
    /^https?:\/\//i.test(text) ||
    compact === apex ||
    compact.startsWith(`${apex}/`) ||
    /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(text)
  ) {
    return 'naked_url';
  }

  // Generic check
  const cleanedGeneric = lower.replace(/[^a-z0-9\s]/g, '').trim();
  if (GENERIC_ANCHORS.has(cleanedGeneric)) {
    return 'generic';
  }

  // Branded check (domain root + user brand terms)
  const root = extractDomainRoot(targetDomain);
  const normalizedBrands = Array.from(
    new Set([root, apex, ...brandTerms.map((b) => b.trim().toLowerCase())].filter((b) => b.length >= 2))
  );
  if (normalizedBrands.some((b) => lower.includes(b))) {
    return 'branded';
  }

  // Exact / partial keyword check
  const normalizedKeywords = keywordTerms.map((k) => k.trim().toLowerCase()).filter((k) => k.length >= 2);
  if (normalizedKeywords.some((k) => lower.includes(k))) {
    return 'keyword';
  }

  return 'contextual';
}

export function detectLinkPlacement($: cheerio.CheerioAPI, el: Parameters<cheerio.CheerioAPI>[0]): LinkPlacement {
  const ancestors = $(el).parents();
  for (let i = 0; i < ancestors.length; i++) {
    const node = ancestors[i];
    const tag = ('tagName' in node ? String(node.tagName || '') : '').toLowerCase();
    if (tag === 'footer') return 'footer';
    if (tag === 'nav' || tag === 'header') return 'nav_header';
    if (tag === 'aside') return 'sidebar';
    if (tag === 'article' || tag === 'main') return 'content';

    const clsId = `${$(node).attr('class') || ''} ${$(node).attr('id') || ''} ${$(node).attr('role') || ''}`.toLowerCase();
    if (/\b(footer|site-footer|page-footer)\b/.test(clsId)) return 'footer';
    if (/\b(navbar|navigation|site-header|main-nav|menu|topbar|breadcrumb)\b/.test(clsId)) return 'nav_header';
    if (/\b(sidebar|widget-area|aside|complementary)\b/.test(clsId)) return 'sidebar';
    if (/\b(article|post-content|entry-content|main-content|prose|content)\b/.test(clsId)) return 'content';
  }
  return 'other';
}

function extractContextSnippet($: cheerio.CheerioAPI, el: Parameters<cheerio.CheerioAPI>[0], anchorText: string): string {
  const block = $(el).closest('p, li, td, blockquote, div, section').first();
  const raw = (block.length ? block.text() : $(el).parent().text()).replace(/\s+/g, ' ').trim();
  if (!raw) return anchorText || '';
  if (raw.length <= 160) return raw;
  const idx = anchorText ? raw.toLowerCase().indexOf(anchorText.toLowerCase()) : -1;
  if (idx >= 0) {
    const start = Math.max(0, idx - 60);
    const end = Math.min(raw.length, idx + anchorText.length + 75);
    const prefix = start > 0 ? '…' : '';
    const suffix = end < raw.length ? '…' : '';
    return `${prefix}${raw.slice(start, end).trim()}${suffix}`;
  }
  return `${raw.slice(0, 157).trim()}…`;
}

function isBotChallenge(status: number, html: string): boolean {
  if (status === 403 || status === 429 || status === 503) return true;
  if (/<title[^>]*>\s*(just a moment|attention required|access denied|verify you are human)/i.test(html)) {
    return true;
  }
  if (/cf-browser-verification|challenges\.cloudflare\.com\/turnstile|__cf_chl_opt/i.test(html)) {
    return true;
  }
  return false;
}

export function parseBacklinksFromHtml(params: {
  sourceUrl: string;
  sourceFinalUrl: string;
  httpStatus: number;
  headers: Record<string, string>;
  redirectCount: number;
  latencyMs: number;
  html: string;
  targetUrl: URL;
  matchMode: BacklinkMatchMode;
  includeSubdomains: boolean;
  brandTerms: string[];
  keywordTerms: string[];
}): BacklinkResultItem {
  const {
    sourceUrl,
    sourceFinalUrl,
    httpStatus,
    headers,
    redirectCount,
    latencyMs,
    html,
    targetUrl,
    matchMode,
    includeSubdomains,
    brandTerms,
    keywordTerms,
  } = params;

  const $ = cheerio.load(html);
  const referringDomain = new URL(sourceFinalUrl).hostname;
  const sourceTitle = $('title').first().text().replace(/\s+/g, ' ').trim().slice(0, 140);
  const robotsMeta = $('meta[name="robots" i]').first().attr('content')?.trim() || '';
  const googlebotMeta = $('meta[name="googlebot" i]').first().attr('content')?.trim() || '';
  const xRobotsTag = headers['x-robots-tag'] || '';
  const combinedRobots = [robotsMeta, googlebotMeta, xRobotsTag].filter(Boolean).join(' | ');
  const sourceNoindex = /\bnoindex\b/i.test(combinedRobots);

  const canonicalRaw = $('link[rel="canonical" i]').first().attr('href')?.trim() || '';
  let sourceCanonical = '';
  let sourceCanonicalMismatch = false;
  if (canonicalRaw) {
    try {
      sourceCanonical = new URL(canonicalRaw, sourceFinalUrl).toString();
      sourceCanonicalMismatch =
        normalizeUrlForExactMatch(sourceCanonical) !== normalizeUrlForExactMatch(sourceFinalUrl);
    } catch {
      sourceCanonical = canonicalRaw;
    }
  }

  let totalExternalLinksOnPage = 0;
  const sourceOriginHost = normalizeTargetHost(new URL(sourceFinalUrl).hostname);
  const matches: Array<{
    targetHref: string;
    anchorText: string;
    imageAlt: string;
    linkType: 'text' | 'image' | 'mixed' | 'empty';
    rel: string;
    followType: FollowType;
    targetBlank: boolean;
    placement: LinkPlacement;
    contextSnippet: string;
  }> = [];

  $('a[href]').each((_, el) => {
    const href = $(el).attr('href')?.trim();
    if (
      !href ||
      href.startsWith('#') ||
      href.startsWith('mailto:') ||
      href.startsWith('tel:') ||
      href.toLowerCase().startsWith('javascript:')
    ) {
      return;
    }
    let abs: URL;
    try {
      abs = new URL(href, sourceFinalUrl);
    } catch {
      return;
    }
    if (abs.protocol !== 'http:' && abs.protocol !== 'https:') return;

    if (normalizeTargetHost(abs.hostname) !== sourceOriginHost) {
      totalExternalLinksOnPage++;
    }

    if (doesHrefMatchTarget(abs, targetUrl, matchMode, includeSubdomains)) {
      const anchorText = $(el).text().replace(/\s+/g, ' ').trim().slice(0, 120);
      const imgEl = $(el).find('img').first();
      const hasImg = imgEl.length > 0;
      const imageAlt = hasImg ? (imgEl.attr('alt') || '').replace(/\s+/g, ' ').trim().slice(0, 120) : '';
      const linkType: 'text' | 'image' | 'mixed' | 'empty' =
        hasImg && anchorText ? 'mixed' : hasImg ? 'image' : anchorText ? 'text' : 'empty';
      const rel = ($(el).attr('rel') || '').replace(/\s+/g, ' ').trim();
      const followType = classifyFollowType(rel);
      const placement = detectLinkPlacement($, el);
      const contextSnippet = extractContextSnippet($, el, anchorText || imageAlt);

      matches.push({
        targetHref: abs.toString(),
        anchorText,
        imageAlt,
        linkType,
        rel: rel || 'follow',
        followType,
        targetBlank: ($(el).attr('target') || '').toLowerCase() === '_blank',
        placement,
        contextSnippet,
      });
    }
  });

  // Prefer an in-content / followed match when multiple links exist on the same page
  const placementRank: Record<LinkPlacement, number> = {
    content: 4,
    other: 3,
    sidebar: 2,
    nav_header: 1,
    footer: 0,
  };
  const chosen =
    matches.length > 0
      ? [...matches].sort((a, b) => {
          const followDelta = Number(b.followType === 'follow') - Number(a.followType === 'follow');
          if (followDelta !== 0) return followDelta;
          return placementRank[b.placement] - placementRank[a.placement];
        })[0]
      : null;

  const riskFlags: string[] = [];
  if (sourceNoindex) riskFlags.push('source_noindex');
  if (sourceCanonicalMismatch) riskFlags.push('source_canonical_mismatch');
  if (redirectCount > 0) riskFlags.push('source_redirected');
  if (totalExternalLinksOnPage > 100) riskFlags.push('high_outbound_density');

  if (!chosen) {
    riskFlags.push('missing_link');
    return {
      sourceUrl,
      sourceFinalUrl,
      referringDomain,
      status: 'missing',
      statusLabel: 'Missing / Not Found',
      httpStatus,
      redirectCount,
      latencyMs,
      sourceTitle,
      sourceRobots: combinedRobots,
      sourceNoindex,
      sourceCanonical,
      sourceCanonicalMismatch,
      totalExternalLinksOnPage,
      matchesFoundOnPage: 0,
      targetHref: '',
      anchorText: '',
      imageAlt: '',
      linkType: 'empty',
      anchorCategory: 'empty',
      rel: '',
      followType: 'follow',
      targetBlank: false,
      placement: 'other',
      contextSnippet: '',
      riskFlags,
    };
  }

  if (chosen.targetHref.startsWith('http://')) riskFlags.push('insecure_http_target');
  if (chosen.placement === 'footer' || chosen.placement === 'sidebar') {
    riskFlags.push('sitewide_template_placement');
  }
  if (chosen.followType === 'sponsored' || chosen.followType === 'ugc') {
    riskFlags.push('sponsored_or_ugc');
  } else if (chosen.followType === 'nofollow') {
    riskFlags.push('nofollow_only');
  }

  const anchorCategory = classifyAnchorText({
    anchorText: chosen.anchorText,
    imageAlt: chosen.imageAlt,
    linkType: chosen.linkType,
    targetDomain: targetUrl.hostname,
    brandTerms,
    keywordTerms,
  });

  const isRedirected = redirectCount > 0;
  return {
    sourceUrl,
    sourceFinalUrl,
    referringDomain,
    status: isRedirected ? 'redirected_live' : 'live',
    statusLabel: isRedirected ? 'Live (Source Redirected)' : 'Live',
    httpStatus,
    redirectCount,
    latencyMs,
    sourceTitle,
    sourceRobots: combinedRobots,
    sourceNoindex,
    sourceCanonical,
    sourceCanonicalMismatch,
    totalExternalLinksOnPage,
    matchesFoundOnPage: matches.length,
    targetHref: chosen.targetHref,
    anchorText: chosen.anchorText,
    imageAlt: chosen.imageAlt,
    linkType: chosen.linkType,
    anchorCategory,
    rel: chosen.rel,
    followType: chosen.followType,
    targetBlank: chosen.targetBlank,
    placement: chosen.placement,
    contextSnippet: chosen.contextSnippet,
    riskFlags,
  };
}

async function verifySingleReferringUrl(
  rawSourceUrl: string,
  targetUrl: URL,
  matchMode: BacklinkMatchMode,
  includeSubdomains: boolean,
  brandTerms: string[],
  keywordTerms: string[]
): Promise<BacklinkResultItem> {
  const started = Date.now();
  let parsedSource: URL;
  try {
    parsedSource = validatePublicUrlSyntax(rawSourceUrl);
  } catch (err) {
    return {
      sourceUrl: rawSourceUrl,
      sourceFinalUrl: rawSourceUrl,
      referringDomain: '',
      status: 'error',
      statusLabel: 'Invalid URL',
      httpStatus: null,
      redirectCount: 0,
      latencyMs: Date.now() - started,
      sourceTitle: '',
      sourceRobots: '',
      sourceNoindex: false,
      sourceCanonical: '',
      sourceCanonicalMismatch: false,
      totalExternalLinksOnPage: 0,
      matchesFoundOnPage: 0,
      targetHref: '',
      anchorText: '',
      imageAlt: '',
      linkType: 'empty',
      anchorCategory: 'empty',
      rel: '',
      followType: 'follow',
      targetBlank: false,
      placement: 'other',
      contextSnippet: '',
      riskFlags: ['source_error'],
      errorMessage: err instanceof Error ? err.message : 'Invalid source URL.',
    };
  }

  try {
    const fetched = await safePublicFetch(parsedSource.toString(), {
      method: 'GET',
      timeoutMs: REQUEST_TIMEOUT_MS,
      maxBytes: MAX_HTML_BYTES,
      maxRedirects: 4,
      allowedContentTypes: ['text/html', 'application/xhtml+xml'],
      acceptHeader: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
      truncateOnMaxBytes: true,
    });
    const latencyMs = Date.now() - started;
    const redirectCount = fetched.redirects.length;
    const referringDomain = new URL(fetched.finalUrl).hostname;

    if (isBotChallenge(fetched.status, fetched.bodyText)) {
      return {
        sourceUrl: parsedSource.toString(),
        sourceFinalUrl: fetched.finalUrl,
        referringDomain,
        status: 'blocked',
        statusLabel: `Blocked (${fetched.status})`,
        httpStatus: fetched.status,
        redirectCount,
        latencyMs,
        sourceTitle: '',
        sourceRobots: fetched.headers['x-robots-tag'] || '',
        sourceNoindex: /\bnoindex\b/i.test(fetched.headers['x-robots-tag'] || ''),
        sourceCanonical: '',
        sourceCanonicalMismatch: false,
        totalExternalLinksOnPage: 0,
        matchesFoundOnPage: 0,
        targetHref: '',
        anchorText: '',
        imageAlt: '',
        linkType: 'empty',
        anchorCategory: 'empty',
        rel: '',
        followType: 'follow',
        targetBlank: false,
        placement: 'other',
        contextSnippet: '',
        riskFlags: ['source_error'],
        errorMessage: 'Source page blocked automated inspection (WAF/bot challenge or rate limit).',
      };
    }

    if (fetched.status >= 400) {
      return {
        sourceUrl: parsedSource.toString(),
        sourceFinalUrl: fetched.finalUrl,
        referringDomain,
        status: 'broken_source',
        statusLabel: `Broken (${fetched.status})`,
        httpStatus: fetched.status,
        redirectCount,
        latencyMs,
        sourceTitle: '',
        sourceRobots: fetched.headers['x-robots-tag'] || '',
        sourceNoindex: /\bnoindex\b/i.test(fetched.headers['x-robots-tag'] || ''),
        sourceCanonical: '',
        sourceCanonicalMismatch: false,
        totalExternalLinksOnPage: 0,
        matchesFoundOnPage: 0,
        targetHref: '',
        anchorText: '',
        imageAlt: '',
        linkType: 'empty',
        anchorCategory: 'empty',
        rel: '',
        followType: 'follow',
        targetBlank: false,
        placement: 'other',
        contextSnippet: '',
        riskFlags: ['source_error'],
        errorMessage: `Referring page returned HTTP ${fetched.status}.`,
      };
    }

    const ct = fetched.contentType.toLowerCase();
    if (ct && !ct.includes('html') && !ct.includes('xhtml')) {
      return {
        sourceUrl: parsedSource.toString(),
        sourceFinalUrl: fetched.finalUrl,
        referringDomain,
        status: 'non_html',
        statusLabel: 'Non-HTML Resource',
        httpStatus: fetched.status,
        redirectCount,
        latencyMs,
        sourceTitle: '',
        sourceRobots: fetched.headers['x-robots-tag'] || '',
        sourceNoindex: false,
        sourceCanonical: '',
        sourceCanonicalMismatch: false,
        totalExternalLinksOnPage: 0,
        matchesFoundOnPage: 0,
        targetHref: '',
        anchorText: '',
        imageAlt: '',
        linkType: 'empty',
        anchorCategory: 'empty',
        rel: '',
        followType: 'follow',
        targetBlank: false,
        placement: 'other',
        contextSnippet: '',
        riskFlags: ['source_error'],
        errorMessage: `Unsupported content type: ${ct}.`,
      };
    }

    return parseBacklinksFromHtml({
      sourceUrl: parsedSource.toString(),
      sourceFinalUrl: fetched.finalUrl,
      httpStatus: fetched.status,
      headers: fetched.headers,
      redirectCount,
      latencyMs,
      html: fetched.bodyText,
      targetUrl,
      matchMode,
      includeSubdomains,
      brandTerms,
      keywordTerms,
    });
  } catch (err) {
    return {
      sourceUrl: parsedSource.toString(),
      sourceFinalUrl: parsedSource.toString(),
      referringDomain: parsedSource.hostname,
      status: 'error',
      statusLabel: 'Unreachable',
      httpStatus: null,
      redirectCount: 0,
      latencyMs: Date.now() - started,
      sourceTitle: '',
      sourceRobots: '',
      sourceNoindex: false,
      sourceCanonical: '',
      sourceCanonicalMismatch: false,
      totalExternalLinksOnPage: 0,
      matchesFoundOnPage: 0,
      targetHref: '',
      anchorText: '',
      imageAlt: '',
      linkType: 'empty',
      anchorCategory: 'empty',
      rel: '',
      followType: 'follow',
      targetBlank: false,
      placement: 'other',
      contextSnippet: '',
      riskFlags: ['source_error'],
      errorMessage: err instanceof Error ? err.message : 'Unable to fetch referring page.',
    };
  }
}

async function auditTargetReadiness(targetUrl: URL): Promise<TargetReadinessReport> {
  const apexDomain = extractApexDomain(targetUrl.hostname);
  const discoveryQueries = [
    {
      label: 'Web mentions (excluding your site)',
      query: `"${apexDomain}" -site:${apexDomain}`,
      searchUrl: `https://www.google.com/search?q=${encodeURIComponent(`"${apexDomain}" -site:${apexDomain}`)}`,
    },
    {
      label: 'Guest posts & resource mentions',
      query: `"${apexDomain}" -site:${apexDomain} (resources OR guide OR tools)`,
      searchUrl: `https://www.google.com/search?q=${encodeURIComponent(`"${apexDomain}" -site:${apexDomain} (resources OR guide OR tools)`)}`,
    },
    {
      label: 'Bing external brand mentions',
      query: `"${apexDomain}" -site:${apexDomain}`,
      searchUrl: `https://www.bing.com/search?q=${encodeURIComponent(`"${apexDomain}" -site:${apexDomain}`)}`,
    },
  ];

  const started = Date.now();
  try {
    const fetched = await safePublicFetch(targetUrl.toString(), {
      method: 'GET',
      timeoutMs: 6000,
      maxBytes: 750 * 1024,
      maxRedirects: 4,
      allowedContentTypes: ['text/html', 'application/xhtml+xml'],
      acceptHeader: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
      truncateOnMaxBytes: true,
    });
    const $ = cheerio.load(fetched.bodyText || '');
    const title = $('title').first().text().replace(/\s+/g, ' ').trim().slice(0, 140);
    const h1 = $('h1').first().text().replace(/\s+/g, ' ').trim().slice(0, 140);
    const robotsMeta = $('meta[name="robots" i]').first().attr('content')?.trim() || '';
    const xRobotsTag = fetched.headers['x-robots-tag'] || '';
    const isNoindex = /\bnoindex\b/i.test(`${robotsMeta} ${xRobotsTag}`);
    const canonicalRaw = $('link[rel="canonical" i]').first().attr('href')?.trim() || '';
    let canonical = '';
    let canonicalSelfMatch: boolean | null = null;
    if (canonicalRaw) {
      try {
        canonical = new URL(canonicalRaw, fetched.finalUrl).toString();
        canonicalSelfMatch =
          normalizeUrlForExactMatch(canonical) === normalizeUrlForExactMatch(fetched.finalUrl);
      } catch {
        canonical = canonicalRaw;
      }
    }

    const originHost = normalizeTargetHost(new URL(fetched.finalUrl).hostname);
    let internalLinksCount = 0;
    let externalLinksCount = 0;
    let externalNofollowCount = 0;
    let externalSponsoredCount = 0;
    $('a[href]').each((_, el) => {
      const href = $(el).attr('href')?.trim();
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      try {
        const abs = new URL(href, fetched.finalUrl);
        if (abs.protocol !== 'http:' && abs.protocol !== 'https:') return;
        if (normalizeTargetHost(abs.hostname) === originHost) {
          internalLinksCount++;
        } else {
          externalLinksCount++;
          const rel = ($(el).attr('rel') || '').toLowerCase();
          if (/\bnofollow\b/.test(rel)) externalNofollowCount++;
          if (/\bsponsored\b/.test(rel)) externalSponsoredCount++;
        }
      } catch {
        // skip
      }
    });

    return {
      requestedUrl: targetUrl.toString(),
      finalUrl: fetched.finalUrl,
      hostname: new URL(fetched.finalUrl).hostname,
      apexDomain,
      httpStatus: fetched.status,
      title,
      h1,
      canonical,
      canonicalSelfMatch,
      robotsMeta,
      xRobotsTag,
      isNoindex,
      internalLinksCount,
      externalLinksCount,
      externalNofollowCount,
      externalSponsoredCount,
      latencyMs: Date.now() - started,
      discoveryQueries,
    };
  } catch (err) {
    return {
      requestedUrl: targetUrl.toString(),
      finalUrl: targetUrl.toString(),
      hostname: targetUrl.hostname,
      apexDomain,
      httpStatus: null,
      title: '',
      h1: '',
      canonical: '',
      canonicalSelfMatch: null,
      robotsMeta: '',
      xRobotsTag: '',
      isNoindex: false,
      internalLinksCount: 0,
      externalLinksCount: 0,
      externalNofollowCount: 0,
      externalSponsoredCount: 0,
      latencyMs: Date.now() - started,
      errorMessage: err instanceof Error ? err.message : 'Target page could not be fetched.',
      discoveryQueries,
    };
  }
}

function buildDistribution(
  counts: Array<{ key: string; label: string; count: number }>,
  total: number
): DistributionBucket[] {
  return counts.map((item) => ({
    ...item,
    percent: total > 0 ? Math.round((item.count / total) * 100) : 0,
  }));
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;

  async function next(): Promise<void> {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx]);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => next());
  await Promise.all(workers);
  return results;
}

export function buildBacklinkReport(params: {
  targetAudit: TargetReadinessReport;
  results: BacklinkResultItem[];
  matchMode: BacklinkMatchMode;
  includeSubdomains: boolean;
}): BacklinkCheckResponse {
  const { targetAudit, results, matchMode, includeSubdomains } = params;
  const liveItems = results.filter((r) => r.status === 'live' || r.status === 'redirected_live');
  const uniqueReferringDomains = new Set(liveItems.map((r) => extractApexDomain(r.referringDomain))).size;

  const followCount = liveItems.filter((r) => r.followType === 'follow').length;
  const nofollowCount = liveItems.filter((r) => /\bnofollow\b/i.test(r.rel)).length;
  const sponsoredCount = liveItems.filter((r) => /\bsponsored\b/i.test(r.rel)).length;
  const ugcCount = liveItems.filter((r) => /\bugc\b/i.test(r.rel)).length;
  const noindexSourceCount = liveItems.filter((r) => r.sourceNoindex).length;
  const contentPlacementCount = liveItems.filter((r) => r.placement === 'content').length;

  const latencyItems = results.filter((r) => r.latencyMs > 0);
  const avgLatencyMs =
    latencyItems.length > 0
      ? Math.round(latencyItems.reduce((sum, r) => sum + r.latencyMs, 0) / latencyItems.length)
      : 0;

  const summary: BacklinkCheckSummary = {
    totalChecked: results.length,
    liveCount: liveItems.length,
    redirectedLiveCount: results.filter((r) => r.status === 'redirected_live').length,
    missingCount: results.filter((r) => r.status === 'missing').length,
    brokenCount: results.filter((r) => r.status === 'broken_source').length,
    blockedCount: results.filter((r) => r.status === 'blocked' || r.status === 'error' || r.status === 'non_html').length,
    uniqueReferringDomains,
    followCount,
    nofollowCount,
    sponsoredCount,
    ugcCount,
    noindexSourceCount,
    contentPlacementCount,
    avgLatencyMs,
  };

  const countAnchor = (cat: AnchorCategory) => liveItems.filter((r) => r.anchorCategory === cat).length;
  const anchorDistribution = buildDistribution(
    [
      { key: 'branded', label: 'Branded', count: countAnchor('branded') },
      { key: 'contextual', label: 'Contextual / Other', count: countAnchor('contextual') },
      { key: 'keyword', label: 'Exact / Partial Keyword', count: countAnchor('keyword') },
      { key: 'naked_url', label: 'Naked URL', count: countAnchor('naked_url') },
      { key: 'generic', label: 'Generic', count: countAnchor('generic') },
      { key: 'image_alt', label: 'Image Alt', count: countAnchor('image_alt') },
      { key: 'empty', label: 'Empty', count: countAnchor('empty') },
    ],
    liveItems.length
  );

  const relDistribution = buildDistribution(
    [
      { key: 'follow', label: 'Follow (Editorial)', count: followCount },
      { key: 'nofollow', label: 'Nofollow', count: nofollowCount },
      { key: 'sponsored', label: 'Sponsored', count: sponsoredCount },
      { key: 'ugc', label: 'UGC', count: ugcCount },
    ],
    liveItems.length
  );

  const countPlace = (p: LinkPlacement) => liveItems.filter((r) => r.placement === p).length;
  const placementDistribution = buildDistribution(
    [
      { key: 'content', label: 'In-Content / Article', count: countPlace('content') },
      { key: 'nav_header', label: 'Header / Nav', count: countPlace('nav_header') },
      { key: 'sidebar', label: 'Sidebar / Aside', count: countPlace('sidebar') },
      { key: 'footer', label: 'Footer', count: countPlace('footer') },
      { key: 'other', label: 'Other / General DOM', count: countPlace('other') },
    ],
    liveItems.length
  );

  // Transparent, deterministic insights (no made-up DA/DR or spam scores)
  const insights: string[] = [];
  if (targetAudit.isNoindex) {
    insights.push('Target page currently emits a noindex directive — inbound links will not help it appear in Google search until indexability is enabled.');
  }
  if (targetAudit.canonicalSelfMatch === false) {
    insights.push(`Target page canonical points to ${targetAudit.canonical} rather than itself — backlink signals may consolidate toward that canonical URL.`);
  }
  if (liveItems.length > 0) {
    const keywordPct = Math.round((countAnchor('keyword') / liveItems.length) * 100);
    const genericPct = Math.round((countAnchor('generic') / liveItems.length) * 100);
    const contentPct = Math.round((contentPlacementCount / liveItems.length) * 100);
    if (keywordPct >= 35 && liveItems.length >= 3) {
      insights.push(`Keyword-matched anchors represent ${keywordPct}% of verified live links — balance future mentions with natural branded and contextual phrasing.`);
    }
    if (genericPct >= 40 && liveItems.length >= 3) {
      insights.push(`${genericPct}% of verified live links use generic anchor text ("click here", "read more"). Request descriptive anchors on editorial placements.`);
    }
    if (contentPct > 0) {
      insights.push(`${contentPct}% of verified live links sit inside editorial article/main content containers rather than boilerplate nav or footer regions.`);
    }
    if (noindexSourceCount > 0) {
      insights.push(`${noindexSourceCount} live referring page${noindexSourceCount === 1 ? '' : 's'} carry a noindex directive (meta robots or X-Robots-Tag).`);
    }
    if (summary.missingCount > 0) {
      insights.push(`${summary.missingCount} checked URL${summary.missingCount === 1 ? '' : 's'} returned HTTP 200 without a matching link — review for lost or JavaScript-only links.`);
    }
    if (summary.brokenCount > 0) {
      insights.push(`${summary.brokenCount} referring page${summary.brokenCount === 1 ? '' : 's'} returned HTTP 4xx/5xx error status codes.`);
    }
    const domainRatio = Math.round((uniqueReferringDomains / liveItems.length) * 100);
    if (liveItems.length >= 3 && domainRatio < 60) {
      insights.push(`Multiple links come from the same domains (${uniqueReferringDomains} unique domains across ${liveItems.length} live links).`);
    }
  } else if (results.length === 0) {
    insights.push('Add referring page URLs (or import a Google Search Console Links CSV) to live-verify status codes, anchors, rel attributes, and DOM placements.');
  }

  return {
    checkedAt: new Date().toISOString(),
    matchMode,
    includeSubdomains,
    targetAudit,
    results,
    summary,
    anchorDistribution,
    relDistribution,
    placementDistribution,
    insights,
  };
}

export async function runBacklinkVerification(input: BacklinkCheckRequest): Promise<BacklinkCheckResponse> {
  let targetUrl: URL;
  try {
    targetUrl = validatePublicUrlSyntax(input.targetUrl);
  } catch (err) {
    throw new BacklinkHttpError(400, err instanceof Error ? err.message : 'Invalid target URL.');
  }

  const matchMode: BacklinkMatchMode = input.matchMode === 'exact_url' ? 'exact_url' : 'domain';
  const includeSubdomains = input.includeSubdomains !== false;
  const brandTerms = (Array.isArray(input.brandTerms) ? input.brandTerms : [])
    .map((b) => String(b || '').trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, 12);
  const keywordTerms = (Array.isArray(input.keywordTerms) ? input.keywordTerms : [])
    .map((k) => String(k || '').trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, 20);

  const uniqueSources: string[] = [];
  const seen = new Set<string>();
  for (const raw of Array.isArray(input.referringUrls) ? input.referringUrls : []) {
    const trimmed = String(raw || '').trim().slice(0, 2048);
    if (!trimmed) continue;
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    uniqueSources.push(normalized);
    if (uniqueSources.length >= MAX_REFERRING_URLS) break;
  }

  // Run target readiness check in parallel with bounded referring-page verification
  const [targetAudit, results] = await Promise.all([
    auditTargetReadiness(targetUrl),
    uniqueSources.length > 0
      ? runWithConcurrency(uniqueSources, BATCH_CONCURRENCY, (src) =>
          verifySingleReferringUrl(src, targetUrl, matchMode, includeSubdomains, brandTerms, keywordTerms)
        )
      : Promise.resolve([]),
  ]);

  return buildBacklinkReport({
    targetAudit,
    results,
    matchMode,
    includeSubdomains,
  });
}
