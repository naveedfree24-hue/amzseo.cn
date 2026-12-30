import dns from 'node:dns/promises';
import { URL } from 'node:url';
import {
  BacklinkHttpError,
  extractApexDomain,
  normalizeTargetHost,
  runBacklinkVerification,
  type BacklinkCheckResponse,
  type BacklinkMatchMode,
  type BacklinkResultItem,
  type TargetReadinessReport,
} from './backlinkChecker.ts';
import { validatePublicUrlSyntax } from '../security/ssrf.ts';

export type BacklinkScope = 'domain_subdomains' | 'domain_exact' | 'exact_url';

export interface DiscoveredCitation {
  sourceUrl: string;
  sourceLabel: string;
  sourceType: 'wikipedia' | 'wikidata' | 'hackernews' | 'github' | 'stackexchange';
  title: string;
  citedUrl: string;
  referringDomain: string;
  metaNote: string;
  relHint: 'nofollow' | 'ugc' | 'follow';
  points?: number;
  comments?: number;
}

export interface DiscoverySourceStat {
  source: string;
  returnedCount: number;
  totalHits: number;
  ok: boolean;
}

export interface DiscoveryResult {
  citations: DiscoveredCitation[];
  wikipediaCount: number;
  hackerNewsTotalHits: number;
  githubTotalHits: number;
  stackExchangeCount: number;
  wikidataCount: number;
  sourceStats: DiscoverySourceStat[];
  sourcesQueried: string[];
  sourcesSucceeded: string[];
}

export interface AuthorityMetric {
  score: number;
  label: string;
  isExternalRank: boolean;
  provider: string;
  globalRank: number | null;
  breakdown: string[];
}

const DISCOVERY_TIMEOUT_MS = 4500;
const DNS_TIMEOUT_MS = 2000;
const UA = 'naviseo.org-BacklinkChecker/1.0 (+https://naviseo.org)';

function isValidPublicHostForQuery(host: string): boolean {
  const clean = host.trim().toLowerCase();
  if (!clean || clean.length > 253) return false;
  if (clean === 'localhost' || clean.endsWith('.local') || clean.endsWith('.internal')) return false;
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(clean);
}

function normalizeUrlPath(raw: string): string {
  try {
    const u = new URL(raw);
    const h = normalizeTargetHost(u.hostname);
    const p = u.pathname === '/' ? '/' : u.pathname.replace(/\/+$/, '');
    return `${h}${p}${u.search}`;
  } catch {
    return raw.toLowerCase().trim();
  }
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function containsExactDomain(text: string, queryHost: string): boolean {
  if (!text || !queryHost) return false;
  const hostPattern = escapeRegex(queryHost.toLowerCase());
  const re = new RegExp(`(?<![a-z0-9.-])${hostPattern}(?![a-z0-9.-])`, 'i');
  return re.test(text);
}

function extractMatchedUrl(text: string, queryHost: string): string | null {
  if (!text || !queryHost) return null;
  const hostPattern = escapeRegex(queryHost.toLowerCase());
  const re = new RegExp(`https?://(?:[a-z0-9-]+\\.)*${hostPattern}(?:/[^\\s"'<>)]*)?`, 'i');
  const m = text.match(re);
  if (!m) return null;
  return m[0].replace(/[.,;:!?)]+$/, '');
}

function matchesScope(citedUrl: string, targetUrl: URL, scope: BacklinkScope): boolean {
  let parsed: URL;
  try {
    parsed = new URL(citedUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
  if (scope === 'exact_url') {
    return normalizeUrlPath(parsed.toString()) === normalizeUrlPath(targetUrl.toString());
  }
  const candHost = normalizeTargetHost(parsed.hostname);
  const targetHost = normalizeTargetHost(targetUrl.hostname);
  if (scope === 'domain_exact') {
    return candHost === targetHost;
  }
  const apex = extractApexDomain(targetHost);
  return candHost === apex || candHost.endsWith(`.${apex}`);
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs: number, headers: Record<string, string> = {}): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': UA,
        Accept: 'application/json',
        ...headers,
      },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

interface WikiExtUrlResponse {
  query?: {
    exturlusage?: Array<{
      pageid: number;
      title: string;
      url: string;
    }>;
  };
}

interface HnSearchResponse {
  nbHits?: number;
  hits?: Array<{
    objectID: string;
    story_id?: number;
    title?: string;
    story_title?: string;
    url?: string;
    story_url?: string;
    comment_text?: string;
    points?: number;
    num_comments?: number;
    created_at?: string;
  }>;
}

interface GitHubRepoSearchResponse {
  total_count?: number;
  items?: Array<{
    full_name?: string;
    html_url?: string;
    description?: string | null;
    homepage?: string | null;
    stargazers_count?: number;
    pushed_at?: string;
  }>;
}

interface StackExchangeSearchResponse {
  total?: number;
  items?: Array<{
    question_id?: number;
    answer_id?: number;
    item_type?: string;
    title?: string;
    excerpt?: string;
    score?: number;
    is_answered?: boolean;
    creation_date?: number;
  }>;
}

type WikiLang = 'en' | 'fr' | 'de' | 'es' | 'it' | 'pt' | 'nl' | 'pl' | 'ru' | 'ja';

const WIKI_LANG_LABELS: Record<WikiLang, string> = {
  en: 'Wikipedia (EN)',
  fr: 'Wikipedia (FR)',
  de: 'Wikipedia (DE)',
  es: 'Wikipedia (ES)',
  it: 'Wikipedia (IT)',
  pt: 'Wikipedia (PT)',
  nl: 'Wikipedia (NL)',
  pl: 'Wikipedia (PL)',
  ru: 'Wikipedia (RU)',
  ja: 'Wikipedia (JA)',
};

async function queryWikipediaLocale(
  lang: WikiLang,
  queryHost: string,
  targetUrl: URL,
  scope: BacklinkScope
): Promise<{ ok: boolean; items: DiscoveredCitation[] }> {
  const euQuery = scope === 'domain_subdomains' ? `*.${queryHost}` : queryHost;
  const apiUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&list=exturlusage&euquery=${encodeURIComponent(euQuery)}&eulimit=50&eunamespace=0`;
  let data = await fetchJsonWithTimeout<WikiExtUrlResponse>(apiUrl, DISCOVERY_TIMEOUT_MS);
  let rawItems = data?.query?.exturlusage || [];
  // Fallback without wildcard for MediaWiki instances that return empty on *.domain
  if (scope === 'domain_subdomains' && (!data || rawItems.length === 0)) {
    const fallbackUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&list=exturlusage&euquery=${encodeURIComponent(queryHost)}&eulimit=50&eunamespace=0`;
    const fb = await fetchJsonWithTimeout<WikiExtUrlResponse>(fallbackUrl, DISCOVERY_TIMEOUT_MS);
    if (fb) {
      data = fb;
      rawItems = fb.query?.exturlusage || [];
    }
  }
  if (!data) return { ok: false, items: [] };

  const items: DiscoveredCitation[] = [];
  for (const row of rawItems) {
    if (!row.title || !row.url) continue;
    if (!matchesScope(row.url, targetUrl, scope)) continue;
    const slug = encodeURIComponent(row.title.replace(/ /g, '_'));
    items.push({
      sourceUrl: `https://${lang}.wikipedia.org/wiki/${slug}`,
      sourceLabel: WIKI_LANG_LABELS[lang],
      sourceType: 'wikipedia',
      title: row.title,
      citedUrl: row.url,
      referringDomain: `${lang}.wikipedia.org`,
      metaNote: 'Public Wikipedia article citation (exturlusage API)',
      relHint: 'nofollow',
    });
  }
  return { ok: true, items };
}

async function queryWikidata(
  queryHost: string,
  targetUrl: URL,
  scope: BacklinkScope
): Promise<{ ok: boolean; items: DiscoveredCitation[] }> {
  const apiUrl = `https://www.wikidata.org/w/api.php?action=query&format=json&list=exturlusage&euquery=${encodeURIComponent(queryHost)}&eulimit=20`;
  const data = await fetchJsonWithTimeout<WikiExtUrlResponse>(apiUrl, DISCOVERY_TIMEOUT_MS);
  if (!data) return { ok: false, items: [] };

  const items: DiscoveredCitation[] = [];
  for (const row of data.query?.exturlusage || []) {
    if (!row.title || !row.url) continue;
    if (!matchesScope(row.url, targetUrl, scope)) continue;
    const qSlug = encodeURIComponent(row.title.replace(/ /g, '_'));
    items.push({
      sourceUrl: `https://www.wikidata.org/wiki/${qSlug}`,
      sourceLabel: 'Wikidata',
      sourceType: 'wikidata',
      title: `Wikidata item ${row.title}`,
      citedUrl: row.url,
      referringDomain: 'www.wikidata.org',
      metaNote: 'Structured Wikidata entity citation (exturlusage API)',
      relHint: 'nofollow',
    });
  }
  return { ok: true, items };
}

async function queryHackerNews(
  queryHost: string,
  targetUrl: URL,
  scope: BacklinkScope
): Promise<{ ok: boolean; totalHits: number; items: DiscoveredCitation[] }> {
  const [stories, comments] = await Promise.all([
    fetchJsonWithTimeout<HnSearchResponse>(
      `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(queryHost)}&tags=story&restrictSearchableAttributes=url&hitsPerPage=15`,
      DISCOVERY_TIMEOUT_MS
    ),
    fetchJsonWithTimeout<HnSearchResponse>(
      `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(queryHost)}&tags=comment&hitsPerPage=10`,
      DISCOVERY_TIMEOUT_MS
    ),
  ]);
  if (!stories && !comments) return { ok: false, totalHits: 0, items: [] };

  const items: DiscoveredCitation[] = [];
  for (const hit of stories?.hits || []) {
    if (!hit.objectID || !hit.url) continue;
    if (!matchesScope(hit.url, targetUrl, scope)) continue;
    const dateStr = hit.created_at ? hit.created_at.slice(0, 10) : '';
    const pts = typeof hit.points === 'number' ? hit.points : 0;
    const cmts = typeof hit.num_comments === 'number' ? hit.num_comments : 0;
    items.push({
      sourceUrl: `https://news.ycombinator.com/item?id=${encodeURIComponent(hit.objectID)}`,
      sourceLabel: 'Hacker News',
      sourceType: 'hackernews',
      title: hit.title || queryHost,
      citedUrl: hit.url,
      referringDomain: 'news.ycombinator.com',
      metaNote: `${pts} pts · ${cmts} comments${dateStr ? ` · ${dateStr}` : ''}`,
      relHint: 'ugc',
      points: pts,
      comments: cmts,
    });
  }
  let verifiedCommentHits = 0;
  for (const hit of comments?.hits || []) {
    if (!hit.objectID) continue;
    const rawComment = hit.comment_text || '';
    const plain = stripHtmlTags(rawComment);
    if (!containsExactDomain(plain, queryHost)) continue;
    const extractedUrl = extractMatchedUrl(plain, queryHost) || `https://${queryHost}`;
    if (!matchesScope(extractedUrl, targetUrl, scope)) continue;
    verifiedCommentHits += 1;
    const dateStr = hit.created_at ? hit.created_at.slice(0, 10) : '';
    items.push({
      sourceUrl: `https://news.ycombinator.com/item?id=${encodeURIComponent(hit.objectID)}`,
      sourceLabel: 'Hacker News (Comment)',
      sourceType: 'hackernews',
      title: hit.story_title || `HN comment citing ${queryHost}`,
      citedUrl: extractedUrl,
      referringDomain: 'news.ycombinator.com',
      metaNote: `Verified domain mention${dateStr ? ` · ${dateStr}` : ''}`,
      relHint: 'ugc',
    });
  }

  const storyCount = typeof stories?.nbHits === 'number' ? stories.nbHits : items.filter((i) => i.sourceLabel === 'Hacker News').length;
  const totalHits = storyCount + verifiedCommentHits;

  return { ok: true, totalHits: Math.max(totalHits, items.length), items };
}

async function queryGitHubRepos(
  queryHost: string,
  targetUrl: URL,
  scope: BacklinkScope
): Promise<{ ok: boolean; totalHits: number; items: DiscoveredCitation[] }> {
  // Query quoted domain string, then strictly verify homepage or description contains the exact domain (eliminates fuzzy README/arXiv noise)
  const apiUrl = `https://api.github.com/search/repositories?q=${encodeURIComponent(`"${queryHost}"`)}&per_page=20&sort=stars&order=desc`;
  const data = await fetchJsonWithTimeout<GitHubRepoSearchResponse>(apiUrl, DISCOVERY_TIMEOUT_MS, {
    Accept: 'application/vnd.github+json',
  });
  if (!data) return { ok: false, totalHits: 0, items: [] };

  const items: DiscoveredCitation[] = [];
  for (const repo of data.items || []) {
    if (!repo.html_url || !repo.full_name) continue;
    const hp = (repo.homepage || '').trim();
    const hpMatches = Boolean(hp && /^https?:\/\//i.test(hp) && matchesScope(hp, targetUrl, scope));
    const desc = (repo.description || '').replace(/\s+/g, ' ').trim();
    const descMatches = containsExactDomain(desc, queryHost);
    if (!hpMatches && !descMatches) continue;
    const stars = typeof repo.stargazers_count === 'number' ? repo.stargazers_count : 0;
    const pushed = repo.pushed_at ? repo.pushed_at.slice(0, 10) : '';
    const citedUrl = hpMatches ? hp : extractMatchedUrl(desc, queryHost) || `https://${queryHost}`;
    items.push({
      sourceUrl: repo.html_url,
      sourceLabel: 'GitHub',
      sourceType: 'github',
      title: repo.full_name,
      citedUrl,
      referringDomain: 'github.com',
      metaNote: `${stars}★${pushed ? ` · Updated ${pushed}` : ''}${desc ? ` · ${desc.slice(0, 85)}` : ''}`,
      relHint: 'nofollow',
      points: stars,
    });
  }
  return {
    ok: true,
    totalHits: items.length,
    items,
  };
}

async function queryStackExchangeSite(
  site: 'stackoverflow' | 'superuser' | 'serverfault',
  label: string,
  domain: string,
  queryHost: string,
  targetUrl: URL,
  scope: BacklinkScope
): Promise<{ ok: boolean; items: DiscoveredCitation[] }> {
  const apiUrl = `https://api.stackexchange.com/2.3/search/excerpts?order=desc&sort=votes&q=${encodeURIComponent(`url:"${queryHost}"`)}&site=${site}&pagesize=15`;
  const data = await fetchJsonWithTimeout<StackExchangeSearchResponse>(apiUrl, DISCOVERY_TIMEOUT_MS);
  if (!data) return { ok: false, items: [] };

  const items: DiscoveredCitation[] = [];
  for (const row of data.items || []) {
    if (!row.question_id || !row.title) continue;
    const title = stripHtmlTags(row.title);
    const excerpt = stripHtmlTags(row.excerpt || '');
    // Strictly verify the exact domain appears in the excerpt or title (prevents wkhtmltopdf.org / partial-word noise)
    if (!containsExactDomain(excerpt, queryHost) && !containsExactDomain(title, queryHost)) continue;
    const citedUrl = extractMatchedUrl(excerpt, queryHost) || `https://${queryHost}`;
    if (!matchesScope(citedUrl, targetUrl, scope)) continue;
    const path = row.item_type === 'answer' && row.answer_id ? `a/${row.answer_id}` : `questions/${row.question_id}`;
    const score = typeof row.score === 'number' ? row.score : 0;
    items.push({
      sourceUrl: `https://${domain}/${path}`,
      sourceLabel: label,
      sourceType: 'stackexchange',
      title,
      citedUrl,
      referringDomain: domain,
      metaNote: `Score ${score} · Verified ${row.item_type === 'answer' ? 'answer' : 'question'} citing ${queryHost}`,
      relHint: 'ugc',
      points: score,
    });
  }
  return { ok: true, items };
}

export async function discoverPublicBacklinks(targetUrl: URL, scope: BacklinkScope): Promise<DiscoveryResult> {
  const queryHost =
    scope === 'domain_exact' || scope === 'exact_url'
      ? normalizeTargetHost(targetUrl.hostname)
      : extractApexDomain(targetUrl.hostname);

  const wikiLangs: WikiLang[] = ['en', 'fr', 'de', 'es', 'it', 'pt', 'nl', 'pl', 'ru', 'ja'];
  const sourcesQueried = [
    'Wikipedia (10 langs)',
    'Wikidata',
    'GitHub',
    'Hacker News',
    'Stack Overflow',
    'Super User',
    'Server Fault',
  ];

  if (!isValidPublicHostForQuery(queryHost)) {
    return {
      citations: [],
      wikipediaCount: 0,
      hackerNewsTotalHits: 0,
      githubTotalHits: 0,
      stackExchangeCount: 0,
      wikidataCount: 0,
      sourceStats: [],
      sourcesQueried,
      sourcesSucceeded: [],
    };
  }

  const [wikiResults, wikidataRes, githubRes, hnRes, soRes, suRes, sfRes] = await Promise.all([
    Promise.all(wikiLangs.map((lang) => queryWikipediaLocale(lang, queryHost, targetUrl, scope))),
    queryWikidata(queryHost, targetUrl, scope),
    queryGitHubRepos(queryHost, targetUrl, scope),
    queryHackerNews(queryHost, targetUrl, scope),
    queryStackExchangeSite('stackoverflow', 'Stack Overflow', 'stackoverflow.com', queryHost, targetUrl, scope),
    queryStackExchangeSite('superuser', 'Super User', 'superuser.com', queryHost, targetUrl, scope),
    queryStackExchangeSite('serverfault', 'Server Fault', 'serverfault.com', queryHost, targetUrl, scope),
  ]);

  const wikiItems = wikiResults.flatMap((r) => r.items);
  const wikiOk = wikiResults.some((r) => r.ok);

  const sourceStats: DiscoverySourceStat[] = [
    { source: 'Wikipedia (10 langs)', returnedCount: wikiItems.length, totalHits: wikiItems.length, ok: wikiOk },
    { source: 'Wikidata', returnedCount: wikidataRes.items.length, totalHits: wikidataRes.items.length, ok: wikidataRes.ok },
    { source: 'GitHub Repos', returnedCount: githubRes.items.length, totalHits: githubRes.totalHits, ok: githubRes.ok },
    { source: 'Hacker News', returnedCount: hnRes.items.length, totalHits: hnRes.totalHits, ok: hnRes.ok },
    { source: 'Stack Overflow', returnedCount: soRes.items.length, totalHits: soRes.items.length, ok: soRes.ok },
    { source: 'Super User', returnedCount: suRes.items.length, totalHits: suRes.items.length, ok: suRes.ok },
    { source: 'Server Fault', returnedCount: sfRes.items.length, totalHits: sfRes.items.length, ok: sfRes.ok },
  ];

  const sourcesSucceeded = sourceStats.filter((s) => s.ok).map((s) => s.source);

  const seen = new Set<string>();
  const citations: DiscoveredCitation[] = [];
  // Interleave diverse domains first so the top rows showcase real domain variety
  const all = [
    ...wikiItems.slice(0, 6),
    ...githubRes.items,
    ...soRes.items,
    ...hnRes.items,
    ...suRes.items,
    ...wikidataRes.items,
    ...sfRes.items,
    ...wikiItems.slice(6),
  ];
  for (const item of all) {
    if (!seen.has(item.sourceUrl)) {
      seen.add(item.sourceUrl);
      citations.push(item);
    }
  }

  return {
    citations,
    wikipediaCount: wikiItems.length,
    hackerNewsTotalHits: hnRes.totalHits,
    githubTotalHits: githubRes.totalHits,
    stackExchangeCount: soRes.items.length + suRes.items.length + sfRes.items.length,
    wikidataCount: wikidataRes.items.length,
    sourceStats,
    sourcesQueried,
    sourcesSucceeded,
  };
}

export async function fetchOptionalOpenPageRank(
  apexDomain: string
): Promise<{ score: number; rank: number | null } | null> {
  const apiKey = (process.env.OPENPAGERANK_API_KEY || '').trim();
  if (!apiKey || !isValidPublicHostForQuery(apexDomain)) return null;

  const url = `https://openpagerank.com/api/v1.0/getPageRank?domains%5B0%5D=${encodeURIComponent(apexDomain)}`;
  const data = await fetchJsonWithTimeout<{
    response?: Array<{ page_rank_decimal?: number; rank?: string | number | null; status_code?: number }>;
  }>(url, 4000, { 'API-OPR': apiKey });

  const first = data?.response?.[0];
  if (!first || typeof first.page_rank_decimal !== 'number') return null;
  const score = Math.max(0, Math.min(100, Math.round(first.page_rank_decimal * 10)));
  const rankNum = first.rank !== null && first.rank !== undefined ? Number(first.rank) : NaN;
  return {
    score,
    rank: Number.isFinite(rankNum) && rankNum > 0 ? rankNum : null,
  };
}

interface DataForSeoSummaryResult {
  rank?: number;
  backlinks?: number;
  referring_domains?: number;
  referring_ips?: number;
  referring_main_domains?: number;
  broken_backlinks?: number;
  referring_links_attributes?: {
    nofollow?: number;
    ugc?: number;
    sponsored?: number;
  };
}

interface DataForSeoBacklinkItem {
  domain_from?: string;
  url_from?: string;
  url_to?: string;
  domain_from_ip?: string;
  page_from_title?: string;
  page_from_status_code?: number;
  anchor?: string;
  dofollow?: boolean;
  attributes?: string[];
  item_type?: string;
  rank?: number;
}

interface DataForSeoEnvelope<T> {
  status_code?: number;
  tasks?: Array<{
    status_code?: number;
    result?: T[];
  }>;
}

interface DataForSeoFullResult {
  summary: {
    rankScore: number;
    totalBacklinks: number;
    referringDomains: number;
    referringIps: number;
    brokenBacklinks: number;
    nofollowCount: number;
    ugcOrSponsoredCount: number;
    followCount: number;
    followPercent: number;
  };
  rows: UnifiedBacklinkRow[];
}

async function fetchOptionalDataForSeoBacklinks(
  targetUrl: URL,
  scope: BacklinkScope
): Promise<DataForSeoFullResult | null> {
  const login = (process.env.DATAFORSEO_LOGIN || '').trim();
  const password = (process.env.DATAFORSEO_PASSWORD || '').trim();
  if (!login || !password) return null;

  const target =
    scope === 'exact_url'
      ? targetUrl.toString()
      : scope === 'domain_exact'
        ? normalizeTargetHost(targetUrl.hostname)
        : extractApexDomain(targetUrl.hostname);
  const authHeader = `Basic ${Buffer.from(`${login}:${password}`).toString('base64')}`;

  const postJson = async <T>(endpoint: string, body: unknown): Promise<T | null> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const res = await fetch(`https://api.dataforseo.com/v3/${endpoint}`, {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
          'User-Agent': UA,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (!res.ok) return null;
      return (await res.json()) as T;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  };

  const [sumEnv, listEnv] = await Promise.all([
    postJson<DataForSeoEnvelope<DataForSeoSummaryResult>>('backlinks/summary/live', [
      { target, include_subdomains: scope === 'domain_subdomains', internal_list_limit: 1 },
    ]),
    postJson<DataForSeoEnvelope<{ items?: DataForSeoBacklinkItem[] }>>('backlinks/backlinks/live', [
      {
        target,
        include_subdomains: scope === 'domain_subdomains',
        mode: 'one_per_domain',
        limit: 50,
        order_by: ['rank,desc'],
      },
    ]),
  ]);

  const sum = sumEnv?.tasks?.[0]?.result?.[0];
  if (!sum || typeof sum.backlinks !== 'number') return null;

  const totalBacklinks = Math.max(0, Math.round(sum.backlinks));
  const referringDomains = Math.max(0, Math.round(sum.referring_domains || sum.referring_main_domains || 0));
  const referringIps = Math.max(0, Math.round(sum.referring_ips || 0));
  const brokenBacklinks = Math.max(0, Math.round(sum.broken_backlinks || 0));
  const nofollowRaw = Math.max(0, Math.round(sum.referring_links_attributes?.nofollow || 0));
  const ugcRaw = Math.max(0, Math.round(sum.referring_links_attributes?.ugc || 0));
  const sponsoredRaw = Math.max(0, Math.round(sum.referring_links_attributes?.sponsored || 0));
  const ugcOrSponsoredCount = ugcRaw + sponsoredRaw;
  const followCount = Math.max(0, totalBacklinks - nofollowRaw - ugcOrSponsoredCount);
  const followPercent = totalBacklinks > 0 ? Math.round((followCount / totalBacklinks) * 100) : 0;
  // DataForSEO rank is 0..1000
  const rankScore = Math.max(0, Math.min(100, Math.round((sum.rank || 0) / 10)));

  const items = listEnv?.tasks?.[0]?.result?.[0]?.items || [];
  const rows: UnifiedBacklinkRow[] = [];
  for (const item of items) {
    if (!item.url_from) continue;
    const attrs = Array.isArray(item.attributes) ? item.attributes : [];
    const relLabel: UnifiedBacklinkRow['relLabel'] = attrs.includes('sponsored')
      ? 'Sponsored'
      : attrs.includes('ugc')
        ? 'UGC'
        : item.dofollow === false || attrs.includes('nofollow')
          ? 'Nofollow'
          : 'Follow';
    const anchor = (item.anchor || '').trim();
    const anchorCategory = !anchor
      ? 'empty'
      : /^https?:\/\//i.test(anchor)
        ? 'naked_url'
        : item.item_type === 'image'
          ? 'image_alt'
          : 'contextual';
    rows.push({
      id: item.url_from,
      sourceUrl: item.url_from,
      referringDomain: item.domain_from || extractApexDomain(item.url_from),
      referringIp: item.domain_from_ip || '—',
      originBadge: 'DataForSEO Index',
      title: item.page_from_title || item.domain_from || item.url_from,
      targetHref: item.url_to || targetUrl.toString(),
      anchorText: anchor || '(no anchor text)',
      anchorCategory,
      relLabel,
      relRaw: attrs.join(' ') || (item.dofollow === false ? 'nofollow' : 'follow'),
      placement: 'content',
      httpStatus: typeof item.page_from_status_code === 'number' ? item.page_from_status_code : null,
      status: item.page_from_status_code && item.page_from_status_code >= 400 ? 'Broken Source' : 'Indexed Live',
      contextSnippet: '',
      sourceRobots: '',
      sourceNoindex: false,
      sourceCanonicalMismatch: false,
      totalExternalLinksOnPage: 0,
      matchesFoundOnPage: 1,
      latencyMs: 0,
      riskFlags: [],
      metaNote: `Full web index · Page Rank ${item.rank ?? 0}`,
    });
  }

  return {
    summary: {
      rankScore,
      totalBacklinks,
      referringDomains,
      referringIps,
      brokenBacklinks,
      nofollowCount: nofollowRaw,
      ugcOrSponsoredCount,
      followCount,
      followPercent,
    },
    rows,
  };
}

async function lookupHostIpWithTimeout(hostname: string): Promise<string | null> {
  if (!hostname) return null;
  const g = globalThis as { WebSocketPair?: unknown; navigator?: { userAgent?: string } };
  const isWorkers =
    g.navigator?.userAgent === 'Cloudflare-Workers' || typeof g.WebSocketPair !== 'undefined';
  if (!isWorkers) {
    try {
      const res = await Promise.race([
        dns.lookup(hostname),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('dns timeout')), DNS_TIMEOUT_MS)),
      ]);
      if (res.address) return res.address;
    } catch {
      // fall through to DoH
    }
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DNS_TIMEOUT_MS);
  try {
    const res = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(hostname)}&type=A`,
      { headers: { Accept: 'application/dns-json' }, signal: controller.signal }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { Answer?: Array<{ type?: number; data?: string }> };
    const hit = (data.Answer ?? []).find((a) => a.type === 1 && typeof a.data === 'string');
    return hit?.data || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function resolveUniqueIps(
  hostnames: string[]
): Promise<{ ipMap: Record<string, string>; uniqueIps: string[] }> {
  const uniqueHosts = Array.from(new Set(hostnames.map((h) => h.trim().toLowerCase()).filter(Boolean))).slice(0, 30);
  const ipMap: Record<string, string> = {};
  let cursor = 0;

  async function worker() {
    while (cursor < uniqueHosts.length) {
      const host = uniqueHosts[cursor++];
      const ip = await lookupHostIpWithTimeout(host);
      if (ip) ipMap[host] = ip;
    }
  }

  await Promise.all(Array.from({ length: Math.min(6, uniqueHosts.length) }, () => worker()));
  const uniqueIps = Array.from(new Set(Object.values(ipMap)));
  return { ipMap, uniqueIps };
}

export function scopeToMatchOptions(scope: BacklinkScope): {
  matchMode: BacklinkMatchMode;
  includeSubdomains: boolean;
} {
  if (scope === 'exact_url') {
    return { matchMode: 'exact_url', includeSubdomains: false };
  }
  if (scope === 'domain_exact') {
    return { matchMode: 'domain', includeSubdomains: false };
  }
  return { matchMode: 'domain', includeSubdomains: true };
}

export function computeAuthorityOrReadiness(params: {
  openPageRank: { score: number; rank: number | null } | null;
  targetAudit: TargetReadinessReport;
  liveResults: BacklinkResultItem[];
  discoveredCount: number;
  uniqueDomains: number;
}): AuthorityMetric {
  const { openPageRank, targetAudit, liveResults, discoveredCount, uniqueDomains } = params;
  if (openPageRank) {
    return {
      score: openPageRank.score,
      label: 'Domain Rank (OpenPageRank)',
      isExternalRank: true,
      provider: 'OpenPageRank',
      globalRank: openPageRank.rank,
      breakdown: [
        `Real OpenPageRank score (${openPageRank.score}/100) fetched server-side.`,
        openPageRank.rank ? `Global OpenPageRank position: #${openPageRank.rank.toLocaleString('en-US')}.` : 'Global rank not reported for this domain.',
      ],
    };
  }

  let score = 0;
  const breakdown: string[] = [];
  if (targetAudit.finalUrl.startsWith('https://')) {
    score += 12;
    breakdown.push('HTTPS enabled (+12)');
  }
  if (targetAudit.httpStatus && targetAudit.httpStatus >= 200 && targetAudit.httpStatus < 300) {
    score += 18;
    breakdown.push(`Target returns HTTP ${targetAudit.httpStatus} (+18)`);
  }
  if (!targetAudit.isNoindex && targetAudit.httpStatus !== null) {
    score += 15;
    breakdown.push('Indexable page — no noindex directive (+15)');
  }
  if (targetAudit.canonicalSelfMatch === true) {
    score += 10;
    breakdown.push('Self-referencing canonical tag (+10)');
  }
  if (targetAudit.title) {
    score += 7;
    breakdown.push('Title tag present (+7)');
  }
  if (targetAudit.h1) {
    score += 8;
    breakdown.push('H1 heading present (+8)');
  }
  const totalSignals = Math.max(uniqueDomains, discoveredCount > 0 ? 1 : 0);
  if (totalSignals > 0) {
    const signalPts = Math.min(20, Math.round(Math.log2(discoveredCount + liveResults.length + 1) * 5));
    score += signalPts;
    breakdown.push(`Verified/public citations detected (+${signalPts})`);
  }
  const liveHits = liveResults.filter((r) => r.status === 'live' || r.status === 'redirected_live');
  const followHits = liveHits.filter((r) => r.followType === 'follow').length;
  if (followHits > 0) {
    const followPts = Math.min(10, Math.round((followHits / liveHits.length) * 10));
    score += followPts;
    breakdown.push(`Editorial follow link ratio (+${followPts})`);
  }

  return {
    score: Math.min(100, score),
    label: 'Link Readiness Score',
    isExternalRank: false,
    provider: 'naviseo.org deterministic check',
    globalRank: null,
    breakdown,
  };
}

export interface UnifiedBacklinkRow {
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

export interface FullBacklinkAnalysisResponse extends BacklinkCheckResponse {
  scope: BacklinkScope;
  dataMode: 'full_web_index' | 'public_citations_sample';
  dataProviderLabel: string;
  authority: AuthorityMetric;
  discovery: {
    wikipediaCount: number;
    hackerNewsTotalHits: number;
    githubTotalHits: number;
    stackExchangeCount: number;
    wikidataCount: number;
    sourceStats: DiscoverySourceStat[];
    sourcesQueried: string[];
    sourcesSucceeded: string[];
    totalDiscovered: number;
  };
  targetIp: string;
  uniqueReferringIps: number;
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
}

export async function runFullBacklinkAnalysis(params: {
  targetUrl: string;
  scope: BacklinkScope;
  customReferringUrls?: string[];
  brandTerms?: string[];
  keywordTerms?: string[];
}): Promise<FullBacklinkAnalysisResponse> {
  let targetUrl: URL;
  try {
    targetUrl = validatePublicUrlSyntax(params.targetUrl);
  } catch (err) {
    throw new BacklinkHttpError(400, err instanceof Error ? err.message : 'Invalid domain or URL.');
  }

  const scope: BacklinkScope = params.scope;
  const { matchMode, includeSubdomains } = scopeToMatchOptions(scope);
  const apex = extractApexDomain(targetUrl.hostname);

  const customUrls = Array.from(
    new Set(
      (Array.isArray(params.customReferringUrls) ? params.customReferringUrls : [])
        .map((u) => String(u || '').trim().slice(0, 2048))
        .filter(Boolean)
    )
  ).slice(0, 25);

  // Step 1: Query optional DataForSEO full-web index, free public citations, and optional OpenPageRank in parallel
  const [dataForSeo, discovery, openPageRank] = await Promise.all([
    fetchOptionalDataForSeoBacklinks(targetUrl, scope),
    discoverPublicBacklinks(targetUrl, scope),
    fetchOptionalOpenPageRank(apex),
  ]);

  // Live-verify all custom URLs (up to 25), or top 5 real discovered Wikipedia/HN URLs when no custom URLs given
  const autoVerifyTargets =
    customUrls.length > 0
      ? customUrls
      : discovery.citations
          .filter((c) => c.sourceType === 'wikipedia')
          .slice(0, 4)
          .map((c) => c.sourceUrl);

  const baseReport = await runBacklinkVerification({
    targetUrl: targetUrl.toString(),
    referringUrls: autoVerifyTargets,
    brandTerms: params.brandTerms,
    keywordTerms: params.keywordTerms,
    matchMode,
    includeSubdomains,
  });

  // Resolve real IPs for target + referring domains
  const allHosts = [
    baseReport.targetAudit.hostname,
    ...baseReport.results.map((r) => r.referringDomain),
    ...discovery.citations.map((c) => c.referringDomain),
  ].filter(Boolean);
  const { ipMap, uniqueIps } = await resolveUniqueIps(allHosts);

  const verifiedMap = new Map<string, BacklinkResultItem>();
  for (const r of baseReport.results) {
    verifiedMap.set(r.sourceUrl, r);
  }

  const unifiedRows: UnifiedBacklinkRow[] = [];
  const seenRowUrls = new Set<string>();

  const toRelLabel = (r: BacklinkResultItem): UnifiedBacklinkRow['relLabel'] => {
    if (r.status === 'missing') return 'Missing';
    if (r.status === 'blocked') return 'Blocked';
    if (r.status === 'error' || r.status === 'broken_source' || r.status === 'non_html') return 'Error';
    if (/\bsponsored\b/i.test(r.rel)) return 'Sponsored';
    if (/\bugc\b/i.test(r.rel)) return 'UGC';
    if (/\bnofollow\b/i.test(r.rel)) return 'Nofollow';
    return 'Follow';
  };

  // Add user-supplied live verified URLs first
  if (customUrls.length > 0) {
    for (const r of baseReport.results) {
      if (seenRowUrls.has(r.sourceUrl)) continue;
      seenRowUrls.add(r.sourceUrl);
      unifiedRows.push({
        id: r.sourceUrl,
        sourceUrl: r.sourceFinalUrl || r.sourceUrl,
        referringDomain: r.referringDomain,
        referringIp: ipMap[r.referringDomain.toLowerCase()] || '—',
        originBadge: 'Live Verified',
        title: r.sourceTitle || r.referringDomain || r.sourceUrl,
        targetHref: r.targetHref,
        anchorText: r.anchorText || (r.imageAlt ? `[img] ${r.imageAlt}` : r.errorMessage || '(no anchor text)'),
        anchorCategory: r.anchorCategory,
        relLabel: toRelLabel(r),
        relRaw: r.rel || 'follow',
        placement: r.placement,
        httpStatus: r.httpStatus,
        status: r.statusLabel,
        contextSnippet: r.contextSnippet,
        sourceRobots: r.sourceRobots,
        sourceNoindex: r.sourceNoindex,
        sourceCanonicalMismatch: r.sourceCanonicalMismatch,
        totalExternalLinksOnPage: r.totalExternalLinksOnPage,
        matchesFoundOnPage: r.matchesFoundOnPage,
        latencyMs: r.latencyMs,
        riskFlags: r.riskFlags,
        metaNote: r.httpStatus ? `HTTP ${r.httpStatus} · ${r.latencyMs}ms` : r.errorMessage || 'Unreachable',
      });
    }
  }

  // When full-web DataForSEO index is active, show top globally ranked referring domains first
  if (dataForSeo && dataForSeo.rows.length > 0) {
    for (const row of dataForSeo.rows) {
      if (seenRowUrls.has(row.sourceUrl)) continue;
      seenRowUrls.add(row.sourceUrl);
      unifiedRows.push(row);
    }
  }

  // Merge discovered real public citations (enriching with live HTML verification when available)
  for (const c of discovery.citations) {
    if (seenRowUrls.has(c.sourceUrl)) continue;
    seenRowUrls.add(c.sourceUrl);
    const live = verifiedMap.get(c.sourceUrl);
    if (live && (live.status === 'live' || live.status === 'redirected_live')) {
      unifiedRows.push({
        id: c.sourceUrl,
        sourceUrl: c.sourceUrl,
        referringDomain: live.referringDomain || c.referringDomain,
        referringIp: ipMap[(live.referringDomain || c.referringDomain).toLowerCase()] || '—',
        originBadge: c.sourceLabel,
        title: live.sourceTitle || c.title,
        targetHref: live.targetHref || c.citedUrl,
        anchorText: live.anchorText || c.title,
        anchorCategory: live.anchorCategory,
        relLabel: toRelLabel(live),
        relRaw: live.rel || 'follow',
        placement: live.placement,
        httpStatus: live.httpStatus,
        status: live.statusLabel,
        contextSnippet: live.contextSnippet,
        sourceRobots: live.sourceRobots,
        sourceNoindex: live.sourceNoindex,
        sourceCanonicalMismatch: live.sourceCanonicalMismatch,
        totalExternalLinksOnPage: live.totalExternalLinksOnPage,
        matchesFoundOnPage: live.matchesFoundOnPage,
        latencyMs: live.latencyMs,
        riskFlags: live.riskFlags,
        metaNote: `${c.metaNote} · Live HTTP ${live.httpStatus}`,
      });
    } else {
      unifiedRows.push({
        id: c.sourceUrl,
        sourceUrl: c.sourceUrl,
        referringDomain: c.referringDomain,
        referringIp: ipMap[c.referringDomain.toLowerCase()] || '—',
        originBadge: c.sourceLabel,
        title: c.title,
        targetHref: c.citedUrl,
        anchorText: c.title,
        anchorCategory: c.sourceType === 'wikipedia' ? 'contextual' : 'branded',
        relLabel: c.relHint === 'ugc' ? 'UGC' : 'Nofollow',
        relRaw: c.relHint,
        placement: 'content',
        httpStatus: live?.httpStatus ?? null,
        status: 'Public Citation',
        contextSnippet: '',
        sourceRobots: '',
        sourceNoindex: false,
        sourceCanonicalMismatch: false,
        totalExternalLinksOnPage: 0,
        matchesFoundOnPage: 1,
        latencyMs: live?.latencyMs ?? 0,
        riskFlags: [],
        metaNote: c.metaNote,
      });
    }
  }

  const refDomains = new Set(
    unifiedRows
      .filter((r) => r.relLabel !== 'Missing' && r.relLabel !== 'Error')
      .map((r) => extractApexDomain(r.referringDomain || ''))
      .filter(Boolean)
  );
  const refIps = new Set(
    unifiedRows
      .filter((r) => r.referringIp && r.referringIp !== '—')
      .map((r) => r.referringIp)
  );

  const followCount = unifiedRows.filter((r) => r.relLabel === 'Follow').length;
  const nofollowCount = unifiedRows.filter((r) => r.relLabel === 'Nofollow').length;
  const sponsoredOrUgcCount = unifiedRows.filter((r) => r.relLabel === 'Sponsored' || r.relLabel === 'UGC').length;
  const liveVerifiedCount = unifiedRows.filter((r) => r.httpStatus && r.httpStatus >= 200 && r.httpStatus < 400 && r.relLabel !== 'Missing').length;
  const missingOrErrorCount = unifiedRows.filter((r) => r.relLabel === 'Missing' || r.relLabel === 'Error' || r.relLabel === 'Blocked').length;
  const activeCount = followCount + nofollowCount + sponsoredOrUgcCount;

  const isFullWebIndex = Boolean(dataForSeo);
  const authority: AuthorityMetric = isFullWebIndex && dataForSeo
    ? {
        score: dataForSeo.summary.rankScore,
        label: 'Domain Rank (DataForSEO)',
        isExternalRank: true,
        provider: 'DataForSEO Backlinks Index',
        globalRank: null,
        breakdown: [
          `Real full-web Backlink Rank (${dataForSeo.summary.rankScore}/100) from DataForSEO v3.`,
          `${dataForSeo.summary.totalBacklinks.toLocaleString('en-US')} total backlinks across ${dataForSeo.summary.referringDomains.toLocaleString('en-US')} referring domains.`,
        ],
      }
    : computeAuthorityOrReadiness({
        openPageRank,
        targetAudit: baseReport.targetAudit,
        liveResults: baseReport.results,
        discoveredCount: discovery.citations.length,
        uniqueDomains: refDomains.size,
      });

  const combinedInsights = [...baseReport.insights];
  if (isFullWebIndex && dataForSeo) {
    combinedInsights.unshift(
      `Full web index active (DataForSEO): ${dataForSeo.summary.totalBacklinks.toLocaleString('en-US')} total backlinks from ${dataForSeo.summary.referringDomains.toLocaleString('en-US')} referring domains and ${dataForSeo.summary.referringIps.toLocaleString('en-US')} unique IPs.`
    );
  } else if (discovery.citations.length === 0 && customUrls.length === 0) {
    combinedInsights.unshift(
      `No exact-domain public Wikipedia, Wikidata, GitHub, Stack Exchange, or Hacker News citations were found for ${apex}. Free public sources only cover a tiny fraction of the web—import your Google Search Console CSV for your full link list or enable server-side DataForSEO credentials for full-web counts.`
    );
  } else if (discovery.citations.length > 0) {
    combinedInsights.unshift(
      `Found ${discovery.citations.length} verified exact-domain public citation${discovery.citations.length === 1 ? '' : 's'} across ${discovery.sourcesSucceeded.length} free public sources (${discovery.wikipediaCount} Wikipedia, ${discovery.wikidataCount} Wikidata, ${discovery.githubTotalHits} GitHub, ${discovery.stackExchangeCount} Stack Exchange, ${discovery.hackerNewsTotalHits} Hacker News). This is a public sample—not the full web total.`
    );
  }

  return {
    ...baseReport,
    scope,
    dataMode: isFullWebIndex ? 'full_web_index' : 'public_citations_sample',
    dataProviderLabel: isFullWebIndex
      ? 'DataForSEO Full Web Index'
      : 'Verified Free Public Citations (Sample)',
    authority,
    discovery: {
      wikipediaCount: discovery.wikipediaCount,
      hackerNewsTotalHits: discovery.hackerNewsTotalHits,
      githubTotalHits: discovery.githubTotalHits,
      stackExchangeCount: discovery.stackExchangeCount,
      wikidataCount: discovery.wikidataCount,
      sourceStats: discovery.sourceStats,
      sourcesQueried: discovery.sourcesQueried,
      sourcesSucceeded: discovery.sourcesSucceeded,
      totalDiscovered: discovery.citations.length,
    },
    targetIp: ipMap[baseReport.targetAudit.hostname.toLowerCase()] || uniqueIps[0] || '—',
    uniqueReferringIps: refIps.size,
    unifiedRows,
    combinedSummary:
      isFullWebIndex && dataForSeo
        ? {
            totalBacklinksFound: dataForSeo.summary.totalBacklinks,
            uniqueReferringDomains: dataForSeo.summary.referringDomains,
            uniqueReferringIps: dataForSeo.summary.referringIps,
            followCount: dataForSeo.summary.followCount,
            nofollowCount: dataForSeo.summary.nofollowCount,
            sponsoredOrUgcCount: dataForSeo.summary.ugcOrSponsoredCount,
            liveVerifiedCount,
            missingOrErrorCount: dataForSeo.summary.brokenBacklinks,
            followPercent: dataForSeo.summary.followPercent,
          }
        : {
            totalBacklinksFound: unifiedRows.length,
            uniqueReferringDomains: refDomains.size,
            uniqueReferringIps: refIps.size,
            followCount,
            nofollowCount,
            sponsoredOrUgcCount,
            liveVerifiedCount,
            missingOrErrorCount,
            followPercent: activeCount > 0 ? Math.round((followCount / activeCount) * 100) : 0,
          },
    insights: combinedInsights,
  };
}
