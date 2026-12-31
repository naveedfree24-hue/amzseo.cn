import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSession,
  createUser,
  createUserProject,
  deleteUserAccount,
  deleteUserSiteAudit,
  exportUserData,
  getDb,
  getUserBySessionToken,
  getUserSiteAuditById,
  listUserProjects,
  listUserSiteAudits,
  saveAuditRecord,
  saveSiteAuditRecord,
} from '../src/lib/database/db.ts';
import {
  computeLocalDomainDelta,
  extractNormalizedDomain,
  type LocalSiteAuditEntry,
} from '../src/lib/workspace/localWorkspace.ts';
import type { SiteAuditResult } from '../src/types/siteAudit.ts';
import type { AuditResult } from '../src/types/seo.ts';

function makeMockSiteAudit(id: string, domain: string, score: number, grade: 'A' | 'B' | 'C' | 'D' | 'F'): SiteAuditResult {
  return {
    id,
    rootUrl: `https://${domain}`,
    domain,
    startedAt: '2026-12-31T10:00:00.000Z',
    finishedAt: '2026-12-31T10:00:05.000Z',
    durationMs: 5000,
    crawlLimit: 100,
    pagesDiscovered: 5,
    pagesCrawled: 5,
    skippedByRobotsTxt: [],
    failedPages: [],
    truncatedNote: null,
    fromCache: false,
    dataSourceLabel: 'Live crawl',
    runtime: 'node',
    scoreBreakdown: {
      overallScore: score,
      grade,
      formulaExplanation: 'Transparent 5-pillar weighted formula.',
      pillars: [],
    },
    siteChecks: {
      robotsTxt: { exists: true, url: `https://${domain}/robots.txt`, sitemaps: [], crawlDelaySeconds: null, ruleCount: 1, note: 'ok' },
      sitemap: { found: true, url: `https://${domain}/sitemap.xml`, urlCount: 5, errorUrls: [], note: 'ok' },
      httpsRedirect: { checked: true, redirectsToHttps: true, note: 'ok' },
      wwwConsistency: { checked: true, consistent: true, preferredHost: domain, note: 'ok' },
      trailingSlashConsistency: { checked: true, consistent: true, note: 'ok' },
      custom404: { checked: true, returns404: true, testedUrl: `https://${domain}/404-test`, actualStatus: 404, note: 'ok' },
      favicon: { present: true, url: `https://${domain}/favicon.ico` },
    },
    top5Fixes: [],
    issues: [],
    pages: [],
    summary: {
      criticalGroups: 0,
      warningGroups: 0,
      noticeGroups: 0,
      totalIssueInstances: 0,
      indexablePages: 5,
      nonIndexablePages: 0,
      orphanPages: 0,
      thinPages: 0,
      confirmedBrokenLinks: 0,
      unverifiedLinks: 0,
    },
  };
}

test('site_audits CRUD enforces strict user ownership isolation', () => {
  const db = getDb(':memory:');
  const userA = createUser(db, 'Alice Owner', 'alice@example.com', 'StrongPass123!');
  const userB = createUser(db, 'Bob Other', 'bob@example.com', 'StrongPass456!');

  const auditA = makeMockSiteAudit('sa_alpha', 'alpha.example.com', 91, 'A');
  saveSiteAuditRecord(db, userA.id, auditA);

  assert.equal(listUserSiteAudits(db, userA.id).length, 1);
  assert.equal(listUserSiteAudits(db, userB.id).length, 0);
  assert.equal(getUserSiteAuditById(db, 'sa_alpha', userA.id)?.scoreBreakdown.overallScore, 91);
  assert.equal(getUserSiteAuditById(db, 'sa_alpha', userB.id), null);

  // User B cannot delete User A's audit
  assert.equal(deleteUserSiteAudit(db, 'sa_alpha', userB.id), false);
  assert.equal(listUserSiteAudits(db, userA.id).length, 1);

  // User A can delete their own audit
  assert.equal(deleteUserSiteAudit(db, 'sa_alpha', userA.id), true);
  assert.equal(listUserSiteAudits(db, userA.id).length, 0);
  db.close();
});

test('exportUserData returns full bundle without password_hash or tokens', () => {
  const db = getDb(':memory:');
  const user = createUser(db, 'Export User', 'export@example.com', 'SecurePassword99!');
  const token = createSession(db, user.id);
  createUserProject(db, user.id, 'https://alpha.example.com', 'Alpha Site');
  saveSiteAuditRecord(db, user.id, makeMockSiteAudit('sa_exp_1', 'alpha.example.com', 88, 'B'));

  const pageAudit: AuditResult = {
    id: 'pa_exp_1',
    targetUrl: 'https://alpha.example.com/',
    finalUrl: 'https://alpha.example.com/',
    auditedAt: '2026-12-31T10:05:00.000Z',
    overallScore: 84,
    scoringFormulaExplanation: 'Weighted average across verified checks.',
    categories: [],
    issues: [],
    metrics: {} as AuditResult['metrics'],
    summary: {
      passedCount: 10,
      partialCount: 1,
      failedCount: 0,
      unverifiedCount: 0,
      criticalCount: 0,
      warningCount: 1,
      infoCount: 0,
    },
    disclaimer: 'Live check only.',
  };
  saveAuditRecord(db, pageAudit, user.id, null);

  const bundle = exportUserData(db, user.id);
  assert.ok(bundle);
  assert.equal(bundle.user.email, 'export@example.com');
  assert.equal(bundle.projects.length, 1);
  assert.equal(bundle.audits.length, 1);
  assert.equal(bundle.siteAudits.length, 1);
  assert.equal(bundle.subscriptions.length, 1);

  const serialized = JSON.stringify(bundle);
  assert.ok(!serialized.includes('password_hash'));
  assert.ok(!serialized.includes('passwordHash'));
  assert.ok(!serialized.includes('SecurePassword99!'));
  assert.ok(!serialized.includes(token));
  db.close();
});

test('deleteUserAccount cascades removal of sessions, projects, site_audits, and audits', () => {
  const db = getDb(':memory:');
  const user = createUser(db, 'Delete Me', 'delete@example.com', 'DeletePass123!');
  const token = createSession(db, user.id);
  createUserProject(db, user.id, 'https://gone.example.com', 'Gone Site');
  saveSiteAuditRecord(db, user.id, makeMockSiteAudit('sa_del_1', 'gone.example.com', 72, 'C'));

  const pageAudit: AuditResult = {
    id: 'pa_del_1',
    targetUrl: 'https://gone.example.com/',
    finalUrl: 'https://gone.example.com/',
    auditedAt: '2026-12-31T10:05:00.000Z',
    overallScore: 70,
    scoringFormulaExplanation: 'Weighted average across verified checks.',
    categories: [],
    issues: [],
    metrics: {} as AuditResult['metrics'],
    summary: {
      passedCount: 8,
      partialCount: 2,
      failedCount: 1,
      unverifiedCount: 0,
      criticalCount: 1,
      warningCount: 1,
      infoCount: 0,
    },
    disclaimer: 'Live check only.',
  };
  saveAuditRecord(db, pageAudit, user.id, null);

  assert.equal(deleteUserAccount(db, user.id), true);
  assert.equal(getUserBySessionToken(db, token), null);
  assert.equal(listUserProjects(db, user.id).length, 0);
  assert.equal(listUserSiteAudits(db, user.id).length, 0);
  assert.equal(exportUserData(db, user.id), null);

  const remainingAudits = db.prepare('SELECT COUNT(*) AS cnt FROM audits WHERE id = ?').get('pa_del_1');
  assert.equal(Number(remainingAudits?.cnt ?? 0), 0);
  db.close();
});

test('localWorkspace helpers normalize domains and compute score/issue deltas', () => {
  const norm = extractNormalizedDomain('  EXAMPLE.com/pricing?a=1 ');
  assert.equal(norm.url, 'https://example.com');
  assert.equal(norm.domain, 'example.com');
  assert.throws(() => extractNormalizedDomain('ftp://example.com/file'));

  const entries: LocalSiteAuditEntry[] = [
    {
      id: 'run_1',
      domain: 'example.com',
      rootUrl: 'https://example.com',
      overallScore: 62,
      grade: 'D',
      pagesCrawled: 5,
      criticalCount: 2,
      warningCount: 3,
      issueCodes: ['MISSING_H1', 'HTTP_NO_REDIRECT', 'SHORT_DESC'],
      finishedAt: '2026-12-30T10:00:00.000Z',
    },
    {
      id: 'run_2',
      domain: 'example.com',
      rootUrl: 'https://example.com',
      overallScore: 84,
      grade: 'B',
      pagesCrawled: 6,
      criticalCount: 1,
      warningCount: 1,
      issueCodes: ['SHORT_DESC', 'LARGE_IMAGE'],
      finishedAt: '2026-12-31T10:00:00.000Z',
    },
  ];

  const delta = computeLocalDomainDelta(entries, 'EXAMPLE.COM');
  assert.ok(delta);
  assert.equal(delta.scoreDelta, 22);
  assert.deepEqual(delta.fixedCodes.sort(), ['HTTP_NO_REDIRECT', 'MISSING_H1']);
  assert.deepEqual(delta.newCodes, ['LARGE_IMAGE']);
});
