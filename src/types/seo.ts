export type AuditCheckStatus =
  | 'pass'
  | 'partial'
  | 'fail'
  | 'not_applicable'
  | 'unable_to_verify';

export type IssueSeverity = 'critical' | 'warning' | 'info' | 'pass';

export type AuditCategoryId =
  | 'technical'
  | 'onpage'
  | 'indexability'
  | 'images_links'
  | 'structured_social';

export interface AuditIssueItem {
  issueCode: string;
  category: AuditCategoryId;
  severity: IssueSeverity;
  status: AuditCheckStatus;
  weight: number;
  title: string;
  description: string;
  evidence: string;
  whyItMatters: string;
  howToFix: string;
  priorityLabel?: 'High Priority' | 'Medium Priority' | 'Low Priority';
  estimatedEffort?: string;
  affectedUrl?: string;
  correctExample?: string;
}

export interface CategoryScore {
  id: AuditCategoryId;
  name: string;
  weightPercentage: number;
  score: number | null;
  passed: number;
  partial: number;
  failed: number;
  unverified: number;
  notApplicable: number;
  calculationExplanation: string;
}

export interface HeadingNode {
  level: 'H1' | 'H2' | 'H3';
  text: string;
}

export interface ImageAuditItem {
  src: string;
  alt: string | null;
  hasAltAttribute: boolean;
  isEmptyAlt: boolean;
  hasDimensions: boolean;
  width?: string;
  height?: string;
}

export interface LinkAuditItem {
  url: string;
  anchorText: string;
  type: 'internal' | 'external' | 'malformed';
  rel: string;
  verificationStatus: 'verified_ok' | 'confirmed_broken' | 'unverified';
  httpStatus?: number;
  errorNote?: string;
}

export interface RedirectHop {
  url: string;
  status: number;
}

export interface StructuredDataBlock {
  index: number;
  validJson: boolean;
  types: string[];
  error?: string;
  rawPreview: string;
}

export interface ExtractedPageMetrics {
  requestedUrl: string;
  finalUrl: string;
  httpStatus: number;
  isHttps: boolean;
  responseTimeMs: number;
  contentType: string;
  pageSizeBytes: number;
  htmlLang: string | null;
  viewport: string | null;
  robotsMeta: string | null;
  xRobotsTag: string | null;
  robotsTxtAccessible: boolean;
  robotsTxtUrl: string | null;
  robotsTxtSitemaps: string[];
  redirects: RedirectHop[];
  title: string | null;
  titleLength: number;
  metaDescription: string | null;
  metaDescriptionLength: number;
  canonicals: string[];
  headings: HeadingNode[];
  h1Count: number;
  h2Count: number;
  h3Count: number;
  headingHierarchyIssues: string[];
  totalImages: number;
  missingAltCount: number;
  emptyAltCount: number;
  missingDimensionsCount: number;
  imagesSample: ImageAuditItem[];
  internalLinksCount: number;
  externalLinksCount: number;
  malformedLinksCount: number;
  verifiedOkLinksCount: number;
  confirmedBrokenLinksCount: number;
  unverifiedLinksCount: number;
  linksSample: LinkAuditItem[];
  structuredDataBlocks: StructuredDataBlock[];
  openGraph: {
    title: string | null;
    description: string | null;
    image: string | null;
    url: string | null;
    type: string | null;
  };
  twitterCard: string | null;
  wordCount: number;
  textToHtmlRatio: number;
}

export interface AuditResult {
  id: string;
  targetUrl: string;
  finalUrl: string;
  auditedAt: string;
  overallScore: number;
  scoringFormulaExplanation: string;
  categories: CategoryScore[];
  issues: AuditIssueItem[];
  metrics: ExtractedPageMetrics;
  summary: {
    passedCount: number;
    partialCount: number;
    failedCount: number;
    unverifiedCount: number;
    criticalCount: number;
    warningCount: number;
    infoCount: number;
  };
  disclaimer: string;
}

export type WorkspacePlan = 'free' | 'pro' | 'unlimited';

export interface PlanSpec {
  id: WorkspacePlan;
  label: string;
  priceEurMonth: number;
  maxProjects: number | null;
}

export interface WorkspaceQuota {
  used: number;
  limit: number | null;
}

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  plan: WorkspacePlan;
  createdAt: string;
}

export interface SavedProject {
  id: number;
  userId: number;
  website: string;
  name: string;
  createdAt: string;
}

export interface StoredAuditSummary {
  id: string;
  projectId: number | null;
  targetUrl: string;
  finalUrl: string;
  score: number;
  status: string;
  createdAt: string;
}
