import type { SiteAuditResult } from '../../types/siteAudit.ts';

export interface LocalSavedWebsite {
  id: string;
  name: string;
  domain: string;
  url: string;
  addedAt: string;
}

export interface LocalSiteAuditEntry {
  id: string;
  domain: string;
  rootUrl: string;
  overallScore: number;
  grade: string;
  pagesCrawled: number;
  criticalCount: number;
  warningCount: number;
  issueCodes: string[];
  finishedAt: string;
}

export const FREE_LOCAL_WEBSITE_LIMIT = 10;
const SITES_KEY = 'naviseo_local_saved_sites_v1';
const AUDITS_KEY = 'naviseo_local_site_audits_v1';

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota error
  }
}

export function extractNormalizedDomain(rawUrl: string): { url: string; domain: string } {
  const trimmed = rawUrl.trim();
  const hasExplicitScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed);
  const withScheme = hasExplicitScheme ? trimmed : `https://${trimmed}`;
  const parsed = new URL(withScheme);
  if (!/^https?:$/i.test(parsed.protocol)) {
    throw new Error('Only http:// or https:// websites are allowed.');
  }
  return {
    url: parsed.origin,
    domain: parsed.hostname.toLowerCase(),
  };
}

export function listLocalSavedWebsites(): LocalSavedWebsite[] {
  const items = readJson<LocalSavedWebsite[]>(SITES_KEY, []);
  return Array.isArray(items) ? items : [];
}

export function saveLocalWebsite(name: string, rawUrl: string): { ok: true; site: LocalSavedWebsite } | { ok: false; error: string } {
  const current = listLocalSavedWebsites();
  let normalized: { url: string; domain: string };
  try {
    normalized = extractNormalizedDomain(rawUrl);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Enter a valid website URL.' };
  }

  const existing = current.find((s) => s.domain === normalized.domain);
  if (existing) {
    return { ok: false, error: `${normalized.domain} is already in your saved websites.` };
  }

  if (current.length >= FREE_LOCAL_WEBSITE_LIMIT) {
    return {
      ok: false,
      error: `Free browser workspace limit reached (${FREE_LOCAL_WEBSITE_LIMIT} websites). Remove one or upgrade to Pro (€9.99/mo for 100 sites).`,
    };
  }

  const site: LocalSavedWebsite = {
    id: `ls_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || normalized.domain,
    domain: normalized.domain,
    url: normalized.url,
    addedAt: new Date().toISOString(),
  };
  writeJson(SITES_KEY, [site, ...current]);
  return { ok: true, site };
}

export function deleteLocalWebsite(id: string): void {
  const next = listLocalSavedWebsites().filter((s) => s.id !== id);
  writeJson(SITES_KEY, next);
}

export function listLocalSiteAudits(domainFilter?: string): LocalSiteAuditEntry[] {
  const items = readJson<LocalSiteAuditEntry[]>(AUDITS_KEY, []);
  const list = Array.isArray(items) ? items : [];
  if (!domainFilter) return list;
  const target = domainFilter.toLowerCase();
  return list.filter((a) => a.domain.toLowerCase() === target);
}

export function recordLocalSiteAudit(audit: SiteAuditResult): void {
  const entry: LocalSiteAuditEntry = {
    id: audit.id,
    domain: audit.domain.toLowerCase(),
    rootUrl: audit.rootUrl,
    overallScore: audit.scoreBreakdown.overallScore,
    grade: audit.scoreBreakdown.grade,
    pagesCrawled: audit.pagesCrawled,
    criticalCount: audit.summary.criticalGroups,
    warningCount: audit.summary.warningGroups,
    issueCodes: audit.issues.map((i) => i.code),
    finishedAt: audit.finishedAt,
  };
  const current = listLocalSiteAudits().filter((a) => a.id !== entry.id);
  writeJson(AUDITS_KEY, [entry, ...current].slice(0, 40));
}

export function deleteLocalSiteAudit(id: string): void {
  writeJson(AUDITS_KEY, listLocalSiteAudits().filter((a) => a.id !== id));
}

export function computeLocalDomainDelta(entries: LocalSiteAuditEntry[], domain: string): {
  latest: LocalSiteAuditEntry;
  previous: LocalSiteAuditEntry | null;
  scoreDelta: number | null;
  newCodes: string[];
  fixedCodes: string[];
} | null {
  const matches = entries
    .filter((a) => a.domain.toLowerCase() === domain.toLowerCase())
    .sort((a, b) => new Date(b.finishedAt).getTime() - new Date(a.finishedAt).getTime());
  if (matches.length === 0) return null;
  const latest = matches[0];
  const previous = matches[1] || null;
  if (!previous) {
    return { latest, previous: null, scoreDelta: null, newCodes: [], fixedCodes: [] };
  }
  const latestSet = new Set(latest.issueCodes);
  const prevSet = new Set(previous.issueCodes);
  return {
    latest,
    previous,
    scoreDelta: latest.overallScore - previous.overallScore,
    newCodes: Array.from(latestSet).filter((c) => !prevSet.has(c)),
    fixedCodes: Array.from(prevSet).filter((c) => !latestSet.has(c)),
  };
}

export function exportLocalWorkspaceBundle() {
  return {
    exportedAt: new Date().toISOString(),
    source: 'naviseo.org (browser-local workspace)',
    websites: listLocalSavedWebsites(),
    siteAudits: listLocalSiteAudits(),
  };
}

export function clearAllLocalWorkspaceData(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SITES_KEY);
    window.localStorage.removeItem(AUDITS_KEY);
    window.localStorage.removeItem('naviseo_site_audit_history_v1');
    window.localStorage.removeItem('seo_inspector_anon_history_v1');
  } catch {
    // ignore
  }
}
