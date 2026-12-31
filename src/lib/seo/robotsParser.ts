export interface ParsedRobotsRule {
  type: 'allow' | 'disallow';
  path: string;
}

export interface ParsedRobotsTxt {
  sitemaps: string[];
  crawlDelaySeconds: number | null;
  rulesForBot: ParsedRobotsRule[];
  totalRules: number;
}

function normalizeRobotsPattern(pattern: string): string {
  const cleaned = pattern.trim();
  if (!cleaned) return '';
  return cleaned;
}

function matchRobotsRule(pathnameAndQuery: string, pattern: string): number {
  if (!pattern) return -1;
  const anchoredEnd = pattern.endsWith('$');
  const raw = anchoredEnd ? pattern.slice(0, -1) : pattern;
  // Convert robots wildcard (*) and literal characters safely into RegExp
  const escaped = raw
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*');
  const rx = new RegExp(`^${escaped}${anchoredEnd ? '$' : ''}`);
  return rx.test(pathnameAndQuery) ? raw.length : -1;
}

export function parseRobotsTxt(content: string, botName = 'NaviseoBot'): ParsedRobotsTxt {
  const lines = (content || '').split(/\r?\n/);
  const sitemaps: string[] = [];
  const groups: Array<{ agents: string[]; rules: ParsedRobotsRule[]; crawlDelay: number | null }> = [];

  let currentGroup: { agents: string[]; rules: ParsedRobotsRule[]; crawlDelay: number | null } | null = null;
  let sawRuleInGroup = false;
  let totalRules = 0;

  for (const rawLine of lines) {
    const line = rawLine.split('#')[0].trim();
    if (!line) continue;
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;

    const directive = line.slice(0, colonIdx).trim().toLowerCase();
    const value = line.slice(colonIdx + 1).trim();

    if (directive === 'sitemap') {
      if (/^https?:\/\//i.test(value)) {
        sitemaps.push(value);
      }
      continue;
    }

    if (directive === 'user-agent') {
      if (!currentGroup || sawRuleInGroup) {
        currentGroup = { agents: [], rules: [], crawlDelay: null };
        groups.push(currentGroup);
        sawRuleInGroup = false;
      }
      currentGroup.agents.push(value.toLowerCase());
      continue;
    }

    if (!currentGroup) continue;

    if (directive === 'allow' || directive === 'disallow') {
      sawRuleInGroup = true;
      const p = normalizeRobotsPattern(value);
      if (p) {
        currentGroup.rules.push({ type: directive, path: p });
        totalRules++;
      }
    } else if (directive === 'crawl-delay') {
      sawRuleInGroup = true;
      const parsedDelay = Number(value);
      if (Number.isFinite(parsedDelay) && parsedDelay >= 0) {
        // Respect crawl-delay up to a sane 2-second cap per prompt spec
        currentGroup.crawlDelay = Math.min(2, parsedDelay);
      }
    }
  }

  const lowerBot = botName.toLowerCase();
  const specific = groups.find((g) => g.agents.some((a) => a !== '*' && lowerBot.includes(a)));
  const wildcard = groups.find((g) => g.agents.includes('*'));
  const active = specific || wildcard;

  return {
    sitemaps: Array.from(new Set(sitemaps)),
    crawlDelaySeconds: active?.crawlDelay ?? null,
    rulesForBot: active?.rules ?? [],
    totalRules,
  };
}

export function isUrlAllowedByRobots(urlStr: string, parsed: ParsedRobotsTxt): boolean {
  if (parsed.rulesForBot.length === 0) return true;
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(urlStr);
  } catch {
    return false;
  }
  const target = `${parsedUrl.pathname || '/'}${parsedUrl.search || ''}`;

  let bestLen = -1;
  let bestType: 'allow' | 'disallow' = 'allow';

  for (const rule of parsed.rulesForBot) {
    const matchLen = matchRobotsRule(target, rule.path);
    if (matchLen > bestLen || (matchLen === bestLen && rule.type === 'allow')) {
      bestLen = matchLen;
      bestType = rule.type;
    }
  }

  return bestType !== 'disallow';
}

function unescapeXmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export function parseXmlSitemap(xml: string, maxUrls = 500): {
  isSitemapIndex: boolean;
  urls: string[];
  nestedSitemaps: string[];
} {
  const clean = xml || '';
  const isSitemapIndex = /<(?:\w+:)?sitemapindex[\s>]/i.test(clean);
  const locMatches = clean.matchAll(/<(?:\w+:)?loc[^>]*>\s*(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?\s*<\/(?:\w+:)?loc>/gi);
  const collected: string[] = [];

  for (const m of locMatches) {
    const raw = unescapeXmlEntities(m[1].trim());
    if (/^https?:\/\//i.test(raw)) {
      collected.push(raw);
    }
    if (collected.length >= maxUrls) break;
  }

  const unique = Array.from(new Set(collected));
  if (isSitemapIndex) {
    return { isSitemapIndex: true, urls: [], nestedSitemaps: unique.slice(0, 20) };
  }
  return { isSitemapIndex: false, urls: unique, nestedSitemaps: [] };
}
