export type SiteIssueSeverity = 'critical' | 'warning' | 'notice';

export interface SiteAuditUrlEvidence {
  url: string;
  evidence: string;
}

export interface SiteAuditIssueGroup {
  id: string;
  code: string;
  severity: SiteIssueSeverity;
  category: 'crawlability' | 'onpage' | 'technical' | 'content' | 'structured_social' | 'links';
  title: string;
  plainSummary: string;
  whyItMatters: string;
  howToFixSteps: string[];
  severityWeight: number;
  affectedCount: number;
  impactScore: number;
  affectedUrls: SiteAuditUrlEvidence[];
  fixToolId?: string;
  fixToolLabel?: string;
  guideSlug?: string;
  guideLabel?: string;
}

export interface SiteAuditPageRecord {
  url: string;
  finalUrl: string;
  statusCode: number;
  redirectChain: Array<{ url: string; status: number }>;
  responseTimeMs: number;
  htmlSizeBytes: number;
  compression: 'br' | 'gzip' | 'deflate' | 'none';
  cacheControl: string | null;
  isHttps: boolean;
  mixedContentCount: number;
  title: string | null;
  titleLength: number;
  titlePixelWidth: number;
  titleVerdict: 'ok' | 'missing' | 'too_short' | 'too_long';
  metaDescription: string | null;
  metaDescriptionLength: number;
  metaDescriptionPixelWidth: number;
  metaDescriptionVerdict: 'ok' | 'missing' | 'too_short' | 'too_long';
  h1Count: number;
  h1Text: string | null;
  headingHierarchyIssues: string[];
  canonical: string | null;
  canonicalStatus: 'self' | 'other' | 'cross_domain' | 'missing';
  indexable: boolean;
  indexabilityReason: string;
  robotsMeta: string | null;
  xRobotsTag: string | null;
  blockedByRobotsTxt: boolean;
  imagesTotal: number;
  imagesMissingAlt: number;
  imagesEmptyAlt: number;
  imagesMissingDimensions: number;
  internalLinksCount: number;
  externalLinksCount: number;
  brokenLinksCount: number;
  unverifiedLinksCount: number;
  structuredDataTypes: string[];
  structuredDataErrors: string[];
  hasOpenGraph: boolean;
  hasTwitterCard: boolean;
  ogImage: string | null;
  hreflangCount: number;
  hreflangIssues: string[];
  wordCount: number;
  thinContent: boolean;
  hasViewport: boolean;
  urlIssues: string[];
  clickDepth: number;
  inSitemap: boolean;
  isOrphan: boolean;
  issuesCount: number;
  criticalCount: number;
  warningCount: number;
  noticeCount: number;
  checkedAt: string;
  errorMessage?: string;
}

export interface SiteAuditSiteChecks {
  robotsTxt: {
    exists: boolean;
    url: string;
    sitemaps: string[];
    crawlDelaySeconds: number | null;
    ruleCount: number;
    note: string;
  };
  sitemap: {
    found: boolean;
    url: string | null;
    urlCount: number;
    errorUrls: Array<{ url: string; status: number }>;
    note: string;
  };
  httpsRedirect: {
    checked: boolean;
    redirectsToHttps: boolean | null;
    note: string;
  };
  wwwConsistency: {
    checked: boolean;
    consistent: boolean | null;
    preferredHost: string;
    note: string;
  };
  trailingSlashConsistency: {
    checked: boolean;
    consistent: boolean;
    note: string;
  };
  custom404: {
    checked: boolean;
    returns404: boolean | null;
    testedUrl: string;
    actualStatus: number | null;
    note: string;
  };
  favicon: {
    present: boolean;
    url: string | null;
  };
}

export interface SiteAuditPillarScore {
  key: 'crawlability' | 'onpage' | 'technical' | 'content' | 'structured_social';
  label: string;
  weightPercent: number;
  score: number;
  passedChecks: number;
  totalChecks: number;
  summary: string;
}

export interface SiteAuditScoreBreakdown {
  overallScore: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  formulaExplanation: string;
  pillars: SiteAuditPillarScore[];
}

export interface SiteAuditResult {
  id: string;
  domain: string;
  rootUrl: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  runtime: string;
  dataSourceLabel: string;
  fromCache?: boolean;
  cachedAgeMinutes?: number;
  crawlLimit: number;
  pagesDiscovered: number;
  pagesCrawled: number;
  skippedByRobotsTxt: string[];
  failedPages: Array<{ url: string; reason: string }>;
  truncatedNote: string | null;
  siteChecks: SiteAuditSiteChecks;
  scoreBreakdown: SiteAuditScoreBreakdown;
  top5Fixes: SiteAuditIssueGroup[];
  issues: SiteAuditIssueGroup[];
  pages: SiteAuditPageRecord[];
  summary: {
    criticalGroups: number;
    warningGroups: number;
    noticeGroups: number;
    totalIssueInstances: number;
    indexablePages: number;
    nonIndexablePages: number;
    orphanPages: number;
    thinPages: number;
    confirmedBrokenLinks: number;
    unverifiedLinks: number;
  };
}

export type SiteAuditProgressEvent =
  | { type: 'init'; rootUrl: string; domain: string; crawlLimit: number; timestamp: string }
  | { type: 'status'; message: string; stage: string }
  | { type: 'site_checks'; siteChecks: SiteAuditSiteChecks; pagesDiscovered: number }
  | {
      type: 'page_done';
      index: number;
      total: number;
      url: string;
      statusCode: number;
      title: string | null;
      issuesCount: number;
      responseTimeMs: number;
    }
  | { type: 'complete'; result: SiteAuditResult }
  | { type: 'error'; message: string };

export interface SiteAuditComparison {
  previousAuditId: string;
  previousAuditedAt: string;
  previousScore: number;
  scoreDelta: number;
  pagesDelta: number;
  newIssueCodes: string[];
  fixedIssueCodes: string[];
}
