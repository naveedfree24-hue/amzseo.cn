import test from 'node:test';
import assert from 'node:assert/strict';
import { createPinnedLookup, isPrivateOrReservedIp, validatePublicUrlSyntax } from '../src/lib/security/ssrf.ts';
import { analyzeHtmlDocument } from '../src/lib/seo/analyzer.ts';
import { calculateSeoScores } from '../src/lib/scoring/engine.ts';
import { generateAuditPdfBytes } from '../src/lib/reports/pdfGenerator.ts';
import {
  authenticateUser,
  createSession,
  createUser,
  createUserProject,
  deleteUserAudit,
  getDb,
  getPlanSpec,
  getUserAuditById,
  getUserBySessionToken,
  PlanQuotaError,
  saveAuditRecord,
  updateUserPlan,
} from '../src/lib/database/db.ts';

test('SSRF protection blocks localhost, private ranges, metadata IP, non-HTTP schemes, and invalid ports', () => {
  assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('10.12.0.5'), true);
  assert.equal(isPrivateOrReservedIp('172.16.5.4'), true);
  assert.equal(isPrivateOrReservedIp('192.168.1.10'), true);
  assert.equal(isPrivateOrReservedIp('169.254.169.254'), true);
  assert.equal(isPrivateOrReservedIp('::1'), true);
  assert.equal(isPrivateOrReservedIp('::ffff:127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('93.184.216.34'), false);

  assert.throws(() => validatePublicUrlSyntax('http://localhost:3000'));
  assert.throws(() => validatePublicUrlSyntax('http://127.0.0.1/admin'));
  assert.throws(() => validatePublicUrlSyntax('http://169.254.169.254/latest/meta-data'));
  assert.throws(() => validatePublicUrlSyntax('file:///etc/passwd'));
  assert.throws(() => validatePublicUrlSyntax('https://user:pass@example.com'));
  assert.throws(() => validatePublicUrlSyntax('https://example.com:8080'));

  const valid = validatePublicUrlSyntax('example.com/blog');
  assert.equal(valid.protocol, 'https:');
  assert.equal(valid.hostname, 'example.com');

  const lookup = createPinnedLookup({ address: '93.184.216.34', family: 4 });
  lookup('example.com', { all: true, hints: 32 }, (err: unknown, addresses: unknown) => {
    assert.equal(err, null);
    assert.deepEqual(addresses, [{ address: '93.184.216.34', family: 4 }]);
  });
  lookup('example.com', { family: 4 }, (err: unknown, addr: unknown, fam: unknown) => {
    assert.equal(err, null);
    assert.equal(addr, '93.184.216.34');
    assert.equal(fam, 4);
  });
  lookup('example.com', (err: unknown, addr: unknown, fam: unknown) => {
    assert.equal(err, null);
    assert.equal(addr, '93.184.216.34');
    assert.equal(fam, 4);
  });
});

test('HTML analyzer detects title, meta description, headings, canonical, images, links, JSON-LD, and Open Graph', () => {
  const sampleHtml = `
    <!doctype html>
    <html lang="en">
      <head>
        <title>Technical SEO Audit Guide for Modern Websites</title>
        <meta name="description" content="Learn how to audit your website metadata, canonical tags, headings, and internal links cleanly without guesswork." />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="canonical" href="https://example.com/guide" />
        <meta property="og:title" content="Technical SEO Audit Guide" />
        <meta property="og:description" content="Step-by-step technical audit guide." />
        <meta property="og:image" content="https://example.com/cover.jpg" />
        <meta property="og:url" content="https://example.com/guide" />
        <script type="application/ld+json">{"@context":"https://schema.org","@type":"Article","headline":"SEO Guide"}</script>
      </head>
      <body>
        <main>
          <h1>Complete Technical SEO Audit Guide</h1>
          <h2>Why Metadata Matters</h2>
          <p>${'Structured semantic HTML helps search engines parse content reliably. '.repeat(25)}</p>
          <img src="/diagram.png" alt="Technical architecture diagram" width="800" height="600" />
          <img src="/missing-alt.png" />
          <a href="/tools">SEO Tools</a>
          <a href="https://external-site.org/broken">Broken Reference</a>
        </main>
      </body>
    </html>
  `;

  const verifiedLinks = new Map<string, { status: 'verified_ok' | 'confirmed_broken' | 'unverified'; httpStatus?: number }>([
    ['https://example.com/tools', { status: 'verified_ok', httpStatus: 200 }],
    ['https://external-site.org/broken', { status: 'confirmed_broken', httpStatus: 404 }],
  ]);

  const result = analyzeHtmlDocument({
    requestedUrl: 'https://example.com/guide',
    finalUrl: 'https://example.com/guide',
    httpStatus: 200,
    headers: { 'content-type': 'text/html; charset=utf-8' },
    contentType: 'text/html; charset=utf-8',
    html: sampleHtml,
    byteLength: Buffer.byteLength(sampleHtml),
    responseTimeMs: 140,
    redirects: [],
    robotsTxt: { accessible: true, url: 'https://example.com/robots.txt', sitemaps: ['https://example.com/sitemap.xml'] },
    verifiedLinksMap: verifiedLinks,
  });

  assert.equal(result.metrics.titleLength, 45);
  assert.equal(result.metrics.h1Count, 1);
  assert.equal(result.metrics.totalImages, 2);
  assert.equal(result.metrics.missingAltCount, 1);
  assert.equal(result.metrics.confirmedBrokenLinksCount, 1);
  assert.equal(result.metrics.structuredDataBlocks[0]?.types[0], 'Article');
  assert.ok(result.overallScore > 50 && result.overallScore < 100);

  const missingAltIssue = result.issues.find((i) => i.issueCode === 'IMAGES_MISSING_ALT');
  assert.ok(missingAltIssue?.priorityLabel, 'Expected priorityLabel on audit issue');
  assert.ok(missingAltIssue?.estimatedEffort, 'Expected estimatedEffort on audit issue');
  assert.ok(missingAltIssue?.correctExample, 'Expected correctExample on audit issue');
  assert.equal(missingAltIssue?.affectedUrl, 'https://example.com/guide');

  // Optional JSON-LD absence must NOT penalize score
  const noSchemaAudit = analyzeHtmlDocument({
    requestedUrl: 'https://example.com/plain',
    finalUrl: 'https://example.com/plain',
    httpStatus: 200,
    headers: { 'content-type': 'text/html; charset=utf-8' },
    contentType: 'text/html; charset=utf-8',
    html: `<!doctype html><html lang="en"><head><title>Plain Technical Utility Page Title Here</title><meta name="description" content="A clean informational description explaining what this page covers in full detail within recommended snippet lengths." /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><link rel="canonical" href="https://example.com/plain" /><meta property="og:title" content="Plain Page" /><meta property="og:description" content="Desc" /><meta property="og:image" content="https://example.com/og.png" /><meta property="og:url" content="https://example.com/plain" /></head><body><h1>Plain Utility Page</h1><p>${'Helpful plain semantic HTML copy without optional structured data blocks. '.repeat(20)}</p><a href="https://example.com/">Home</a></body></html>`,
    byteLength: 1024,
    responseTimeMs: 50,
    redirects: [],
    robotsTxt: { accessible: true, url: 'https://example.com/robots.txt', sitemaps: ['https://example.com/sitemap.xml'] },
    verifiedLinksMap: new Map([['https://example.com/', { status: 'verified_ok', httpStatus: 200 }]]),
  });
  assert.equal(noSchemaAudit.overallScore, 100, 'Missing optional JSON-LD must not penalize score');
});

test('Scoring engine excludes unverified checks from category denominator', () => {
  const res = calculateSeoScores([
    {
      issueCode: 'T1',
      category: 'technical',
      severity: 'pass',
      status: 'pass',
      weight: 50,
      title: 'HTTPS',
      description: 'OK',
      evidence: 'HTTPS',
      whyItMatters: 'Security',
      howToFix: 'None',
    },
    {
      issueCode: 'T2',
      category: 'technical',
      severity: 'info',
      status: 'unable_to_verify',
      weight: 50,
      title: 'Unverified item',
      description: 'Timed out',
      evidence: 'Timeout',
      whyItMatters: 'Info',
      howToFix: 'Retry',
    },
  ]);

  const tech = res.categories.find((c) => c.id === 'technical');
  assert.equal(tech?.score, 100);
  assert.equal(tech?.unverified, 1);
});

test('PDF generator produces valid %PDF binary output', async () => {
  const sample = analyzeHtmlDocument({
    requestedUrl: 'https://example.com',
    finalUrl: 'https://example.com',
    httpStatus: 200,
    headers: {},
    contentType: 'text/html',
    html: '<html lang="en"><head><title>Example Domain Test Title</title></head><body><h1>Hello</h1></body></html>',
    byteLength: 100,
    responseTimeMs: 50,
    redirects: [],
  });

  const pdfBytes = await generateAuditPdfBytes(sample);
  const header = Buffer.from(pdfBytes.slice(0, 5)).toString('ascii');
  assert.equal(header, '%PDF-');
  assert.ok(pdfBytes.length > 1000);
});

test('SQLite database enforces password hashing, session lookup, and user ownership isolation', () => {
  const db = getDb(':memory:');
  const alice = createUser(db, 'Alice', 'alice@example.com', 'StrongPass123!');
  const bob = createUser(db, 'Bob', 'bob@example.com', 'AnotherPass456!');

  assert.equal(authenticateUser(db, 'alice@example.com', 'wrongpass'), null);
  const authedAlice = authenticateUser(db, 'alice@example.com', 'StrongPass123!');
  assert.equal(authedAlice?.id, alice.id);

  const token = createSession(db, alice.id);
  const sessionUser = getUserBySessionToken(db, token);
  assert.equal(sessionUser?.email, 'alice@example.com');

  const proj = createUserProject(db, alice.id, 'https://alice-site.com', 'Alice Site');
  const audit = analyzeHtmlDocument({
    requestedUrl: 'https://alice-site.com',
    finalUrl: 'https://alice-site.com',
    httpStatus: 200,
    headers: {},
    contentType: 'text/html',
    html: '<html><head><title>Alice Site</title></head><body><h1>Alice</h1></body></html>',
    byteLength: 80,
    responseTimeMs: 40,
    redirects: [],
  });

  saveAuditRecord(db, audit, alice.id, proj.id);

  // Alice can access and delete her audit; Bob cannot
  assert.ok(getUserAuditById(db, audit.id, alice.id));
  assert.equal(getUserAuditById(db, audit.id, bob.id), null);
  assert.equal(deleteUserAudit(db, audit.id, bob.id), false);
  assert.equal(deleteUserAudit(db, audit.id, alice.id), true);
  db.close();
});

test('SQLite workspace plans enforce 10 websites Free (€0), 100 Pro (€9.99/mo), and Unlimited (€29/mo)', () => {
  const db = getDb(':memory:');
  const user = createUser(db, 'Quota Tester', 'quota@naviseo.org', 'StrongPass123!');
  assert.equal(user.plan, 'free');
  assert.equal(getPlanSpec(user.plan).maxProjects, 10);
  assert.equal(getPlanSpec('pro').priceEurMonth, 9.99);
  assert.equal(getPlanSpec('pro').maxProjects, 100);
  assert.equal(getPlanSpec('unlimited').priceEurMonth, 29);
  assert.equal(getPlanSpec('unlimited').maxProjects, null);

  // Free plan allows 10 websites
  for (let i = 1; i <= 10; i++) {
    createUserProject(db, user.id, `https://site-${i}.example.com`, `Site ${i}`);
  }
  assert.throws(
    () => createUserProject(db, user.id, 'https://site-11.example.com', 'Site 11'),
    (err: unknown) => err instanceof PlanQuotaError && err.code === 'PLAN_QUOTA_EXCEEDED' && err.limit === 10
  );

  // Upgrade to Pro (€9.99/mo for 100 websites)
  const proUser = updateUserPlan(db, user.id, 'pro');
  assert.equal(proUser.plan, 'pro');
  for (let i = 11; i <= 100; i++) {
    createUserProject(db, user.id, `https://site-${i}.example.com`, `Site ${i}`);
  }
  assert.throws(
    () => createUserProject(db, user.id, 'https://site-101.example.com', 'Site 101'),
    (err: unknown) => err instanceof PlanQuotaError && err.code === 'PLAN_QUOTA_EXCEEDED' && err.limit === 100
  );

  // Cannot downgrade back to Free while holding 100 websites
  assert.throws(
    () => updateUserPlan(db, user.id, 'free'),
    (err: unknown) => err instanceof PlanQuotaError && err.code === 'DOWNGRADE_QUOTA_CONFLICT'
  );

  // Upgrade to Unlimited (€29/mo) unlocks 101+
  const unlimitedUser = updateUserPlan(db, user.id, 'unlimited');
  assert.equal(unlimitedUser.plan, 'unlimited');
  const p101 = createUserProject(db, user.id, 'https://site-101.example.com', 'Site 101');
  const p102 = createUserProject(db, user.id, 'https://site-102.example.com', 'Site 102');
  assert.equal(p101.name, 'Site 101');
  assert.equal(p102.name, 'Site 102');
  db.close();
});

import fs from 'node:fs';
import path from 'node:path';
import { SEO_TOOLS_CATALOG } from '../src/content/toolsCatalog.ts';
import { BLOG_ARTICLES, BLOG_CATEGORIES } from '../src/content/blogData.ts';
import { MASTER_BLOG_POSTS_BATCH_1 } from '../src/content/masterBlogPostsBatch1.ts';
import { MASTER_BLOG_POSTS_BATCH_2 } from '../src/content/masterBlogPostsBatch2.ts';
import { MASTER_BLOG_POSTS_BATCH_3 } from '../src/content/masterBlogPostsBatch3.ts';
import { MASTER_BLOG_POSTS_BATCH_4 } from '../src/content/masterBlogPostsBatch4.ts';
import { MASTER_BLOG_POSTS_BATCH_5 } from '../src/content/masterBlogPostsBatch5.ts';
import { MASTER_BLOG_POSTS_BATCH_6 } from '../src/content/masterBlogPostsBatch6.ts';
import { MASTER_BLOG_POSTS_BATCH_7 } from '../src/content/masterBlogPostsBatch7.ts';
import { MASTER_BLOG_POSTS_BATCH_8 } from '../src/content/masterBlogPostsBatch8.ts';
import { MASTER_BLOG_POSTS_BATCH_9 } from '../src/content/masterBlogPostsBatch9.ts';
import { MASTER_BLOG_POSTS_BATCH_10 } from '../src/content/masterBlogPostsBatch10.ts';

import { buildRobotsTxt, buildSitemapXml } from '../src/lib/seo/toolInspector.ts';
import { renderSeoHtmlShell, resolveRouteSeoResult } from '../src/lib/seo/routeHtmlShell.ts';
import { getToolGuideDetails } from '../src/content/toolDetailsGuide.ts';
import { classifyKeywordIntent, normalizeCleanDomain } from '../src/lib/seo/advancedTools.ts';

test('Catalog and blog integrity: 44 unique tools, 101 unique blog articles, zero broken links, and 91 AEO/GEO guides verified', () => {
  assert.equal(SEO_TOOLS_CATALOG.length, 44);
  const toolIds = new Set(SEO_TOOLS_CATALOG.map((t) => t.id));
  assert.equal(toolIds.size, 44);
  const densityChecker = SEO_TOOLS_CATALOG.find((t) => t.id === 'keyword-density-checker');
  assert.ok(densityChecker, 'Missing keyword-density-checker catalog entry');
  assert.equal(densityChecker.usesServerFetch, false);

  const expectedNewTools = [
    'http-header-checker',
    'meta-robots-checker',
    'hreflang-checker',
    'heading-hierarchy-checker',
    'internal-external-link-extractor',
    'faq-schema-generator',
    'article-schema-generator',
    'hreflang-tag-generator',
    'readability-checker',
    'open-graph-generator',
    'backlink-checker',
    'page-speed-checker',
    'core-web-vitals-checker',
    'google-autocomplete-keyword-generator',
    'people-also-ask-finder',
    'keyword-cluster-generator',
    'ai-meta-title-generator',
    'ai-meta-description-generator',
    'dns-lookup',
    'domain-age-checker',
    'llms-txt-generator',
    'keyword-research-tool',
    'keyword-search-volume-checker',
  ];
  for (const newId of expectedNewTools) {
    assert.ok(toolIds.has(newId), `Missing expected new tool ${newId}`);
  }

  const blogSlugs = new Set(BLOG_ARTICLES.map((a) => a.slug));
  for (const tool of SEO_TOOLS_CATALOG) {
    assert.ok(tool.bestWayToUse.length >= 3);
    assert.ok(tool.howItImprovesSite.length >= 3);
    for (const cid of tool.companionToolIds) {
      assert.ok(toolIds.has(cid), `Unknown companion tool ${cid} on ${tool.id}`);
    }
    for (const rslug of tool.relatedBlogSlugs) {
      assert.ok(blogSlugs.has(rslug), `Unknown related blog slug ${rslug} on ${tool.id}`);
    }
  }

  const sitemapXml = buildSitemapXml('https://naviseo.org');
  for (const newId of expectedNewTools) {
    assert.ok(sitemapXml.includes(`/en/tools/${newId}`), `Sitemap missing /en/tools/${newId}`);
  }
  for (const post of [
    ...MASTER_BLOG_POSTS_BATCH_4,
    ...MASTER_BLOG_POSTS_BATCH_5,
    ...MASTER_BLOG_POSTS_BATCH_6,
    ...MASTER_BLOG_POSTS_BATCH_7,
    ...MASTER_BLOG_POSTS_BATCH_8,
    ...MASTER_BLOG_POSTS_BATCH_9,
    ...MASTER_BLOG_POSTS_BATCH_10,
  ]) {
    assert.ok(sitemapXml.includes(`/en/blog/${post.slug}`), `Sitemap missing /en/blog/${post.slug}`);
  }

  assert.equal(BLOG_ARTICLES.length, 101);
  assert.equal(blogSlugs.size, 101);

  const categorySlugs = new Set(BLOG_CATEGORIES.map((c) => c.slug));
  for (const article of BLOG_ARTICLES) {
    assert.ok(categorySlugs.has(article.categorySlug), `Invalid category ${article.categorySlug} on ${article.slug}`);
    for (const tid of article.relatedToolIds) {
      assert.ok(toolIds.has(tid), `Broken tool link ${tid} on ${article.slug}`);
    }
    for (const rel of article.relatedArticleSlugs) {
      assert.ok(blogSlugs.has(rel), `Broken related blog slug ${rel} on ${article.slug}`);
    }
  }

  assert.equal(MASTER_BLOG_POSTS_BATCH_1.length, 11);
  assert.equal(MASTER_BLOG_POSTS_BATCH_2.length, 5);
  assert.equal(MASTER_BLOG_POSTS_BATCH_3.length, 9);
  assert.equal(MASTER_BLOG_POSTS_BATCH_4.length, 10);
  assert.equal(MASTER_BLOG_POSTS_BATCH_5.length, 12);
  assert.equal(MASTER_BLOG_POSTS_BATCH_6.length, 10);
  assert.equal(MASTER_BLOG_POSTS_BATCH_7.length, 6);
  assert.equal(MASTER_BLOG_POSTS_BATCH_8.length, 10);
  assert.equal(MASTER_BLOG_POSTS_BATCH_9.length, 6);
  assert.equal(MASTER_BLOG_POSTS_BATCH_10.length, 12);
  const aeoGuides = [
    ...MASTER_BLOG_POSTS_BATCH_1,
    ...MASTER_BLOG_POSTS_BATCH_2,
    ...MASTER_BLOG_POSTS_BATCH_3,
    ...MASTER_BLOG_POSTS_BATCH_4,
    ...MASTER_BLOG_POSTS_BATCH_5,
    ...MASTER_BLOG_POSTS_BATCH_6,
    ...MASTER_BLOG_POSTS_BATCH_7,
    ...MASTER_BLOG_POSTS_BATCH_8,
    ...MASTER_BLOG_POSTS_BATCH_9,
    ...MASTER_BLOG_POSTS_BATCH_10,
  ];
  const primaryKeywords = new Set(aeoGuides.map((g) => g.primaryKeyword));
  assert.equal(primaryKeywords.size, 91);
  for (const post of aeoGuides) {
    assert.equal(post.author.name, 'Naveed Afzal');
    assert.ok(post.sections.length >= 3);
    assert.equal(post.faqs.length, 4);
    assert.ok(post.sections.some((s) => Boolean(s.tableData)));
    for (const sec of post.sections) {
      assert.ok(sec.heading.endsWith('?'), `Heading must be Q&A on ${post.slug}: ${sec.heading}`);
      assert.ok(sec.directAnswer && sec.directAnswer.length > 20, `Missing directAnswer on ${post.slug}`);
    }
  }
  for (const post of MASTER_BLOG_POSTS_BATCH_4) {
    assert.ok(post.plusPoint && post.plusPoint.title.length > 5, `Missing plusPoint on ${post.slug}`);
    assert.ok(post.plusPoint.insight.length > 20, `Missing plusPoint insight on ${post.slug}`);
    assert.ok(post.plusPoint.actionTip.length > 10, `Missing plusPoint actionTip on ${post.slug}`);
  }
  for (const post of [...MASTER_BLOG_POSTS_BATCH_5, ...MASTER_BLOG_POSTS_BATCH_6]) {
    assert.ok(Array.isArray(post.shortTailKeywords) && post.shortTailKeywords.length >= 2, `Missing shortTailKeywords on ${post.slug}`);
    assert.ok(Array.isArray(post.longTailKeywords) && post.longTailKeywords.length >= 2, `Missing longTailKeywords on ${post.slug}`);
    assert.ok(post.backlinkAnchorText && post.backlinkAnchorText.length >= 5, `Missing backlinkAnchorText on ${post.slug}`);
    const primaryTool = SEO_TOOLS_CATALOG.find((t) => t.id === post.relatedToolIds[0]);
    assert.ok(primaryTool, `Missing primary tool for ${post.slug}`);
    assert.ok(primaryTool.relatedBlogSlugs.includes(post.slug), `Missing reciprocal backlink on tool ${primaryTool.id} for ${post.slug}`);
  }
});

test('naviseo.org root index.html and SSR route shells pass full SEO checks with score >= 95 and zero critical issues', () => {
  const indexPath = path.resolve(process.cwd(), 'index.html');
  const rawHtml = fs.readFileSync(indexPath, 'utf-8');
  assert.ok(rawHtml.includes('g-Oq1WUEjzP6h2rEgmaaPjjXXfJW6vqGZO0DW1VN_Zg'), 'Missing Google Search Console verification tag');
  assert.ok(rawHtml.includes('/favicon.png') && rawHtml.includes('/favicon.ico'), 'Missing favicon links');

  const rootAudit = analyzeHtmlDocument({
    requestedUrl: 'https://naviseo.org/',
    finalUrl: 'https://naviseo.org/',
    httpStatus: 200,
    headers: { 'content-type': 'text/html; charset=utf-8' },
    contentType: 'text/html; charset=utf-8',
    html: rawHtml,
    byteLength: Buffer.byteLength(rawHtml),
    responseTimeMs: 45,
    redirects: [],
    robotsTxt: { accessible: true, url: 'https://naviseo.org/robots.txt', sitemaps: ['https://naviseo.org/sitemap.xml'] },
  });

  assert.equal(rootAudit.summary.criticalCount, 0, `Root HTML critical errors: ${JSON.stringify(rootAudit.issues.filter((i) => i.severity === 'critical'))}`);
  assert.ok(rootAudit.overallScore >= 95, `Expected root HTML score >= 95, got ${rootAudit.overallScore}`);
  assert.equal(rootAudit.metrics.h1Count, 1);
  assert.ok(rootAudit.metrics.wordCount >= 200, `Expected visible wordCount >= 200, got ${rootAudit.metrics.wordCount}`);
  assert.equal(rootAudit.metrics.canonicals.length, 1);
  assert.equal(rootAudit.metrics.canonicals[0], 'https://naviseo.org/');
  assert.equal(rootAudit.metrics.openGraph.url, 'https://naviseo.org/');
  assert.ok(rootAudit.metrics.structuredDataBlocks.length >= 1, 'Expected JSON-LD structured data on root HTML');
  assert.ok(rootAudit.metrics.totalImages >= 1 && rootAudit.metrics.missingAltCount === 0);
  assert.ok(rootAudit.metrics.internalLinksCount >= 10);

  const toolHtml = renderSeoHtmlShell(rawHtml, '/en/tools/http-header-checker', 'https://naviseo.org');
  const toolAudit = analyzeHtmlDocument({
    requestedUrl: 'https://naviseo.org/en/tools/http-header-checker',
    finalUrl: 'https://naviseo.org/en/tools/http-header-checker',
    httpStatus: 200,
    headers: { 'content-type': 'text/html; charset=utf-8' },
    contentType: 'text/html; charset=utf-8',
    html: toolHtml,
    byteLength: Buffer.byteLength(toolHtml),
    responseTimeMs: 40,
    redirects: [],
    robotsTxt: { accessible: true, url: 'https://naviseo.org/robots.txt', sitemaps: ['https://naviseo.org/sitemap.xml'] },
  });
  assert.equal(toolAudit.metrics.canonicals[0], 'https://naviseo.org/en/tools/http-header-checker');
  assert.equal(toolAudit.metrics.openGraph.url, 'https://naviseo.org/en/tools/http-header-checker');
  assert.equal(toolAudit.metrics.h1Count, 1);
  assert.ok(toolAudit.overallScore >= 95, `Expected tool HTML score >= 95, got ${toolAudit.overallScore}`);
});
import { SUPPORTED_LOCALES, getTranslations } from '../src/i18n/locales.ts';
import {
  isSearchCrawlerUserAgent,
  resolveLocaleFromAcceptLanguage,
  resolveLocaleFromCountry,
  resolveLocaleFromRequestHeaders,
} from '../src/i18n/geoLocale.ts';

test('Internationalization: 24 languages with country flags, RTL codes, and full UI dictionaries', () => {
  assert.equal(SUPPORTED_LOCALES.length, 24);
  const codes = new Set(SUPPORTED_LOCALES.map((l) => l.code));
  assert.equal(codes.size, 24);

  for (const loc of SUPPORTED_LOCALES) {
    assert.ok(loc.flag.length >= 2, `Missing country flag for ${loc.code}`);
    assert.equal(loc.countryCode.length, 2, `Invalid countryCode for ${loc.code}`);
    assert.ok(loc.nativeName.length > 0, `Missing nativeName for ${loc.code}`);

    const dict = getTranslations(loc.code);
    assert.ok(dict.hero.headline.length > 5, `Missing hero.headline for ${loc.code}`);
    assert.ok(dict.toolsUi.directoryTitle.length > 3, `Missing toolsUi.directoryTitle for ${loc.code}`);
    assert.ok(dict.pricingUi.freeName.length > 2, `Missing pricingUi.freeName for ${loc.code}`);
    assert.ok(dict.footer.language.length > 1, `Missing footer.language for ${loc.code}`);
  }

  assert.equal(SUPPORTED_LOCALES.find((l) => l.code === 'ar')?.dir, 'rtl');
  assert.equal(SUPPORTED_LOCALES.find((l) => l.code === 'ur')?.dir, 'rtl');
});

test('SEO Repair Verification: unique route metadata, canonical / vs /en, non-English noindex, real 404s, robots/sitemap/llms parity, and full SSR depth', () => {
  const indexPath = path.resolve(process.cwd(), 'index.html');
  const rawHtml = fs.readFileSync(indexPath, 'utf-8');
  const origin = 'https://naviseo.org';

  // 1. Root '/' must serve HTTP 200, indexable=true, exact homepage title & H1, and self-canonical https://naviseo.org/
  const rootRes = resolveRouteSeoResult(rawHtml, '/', origin);
  assert.equal(rootRes.status, 200);
  assert.equal(rootRes.indexable, true);
  assert.equal(rootRes.html.match(/<title>([\s\S]*?)<\/title>/i)?.[1], 'Free SEO Checker &amp; 44 SEO Tools | Naviseo');
  assert.equal(rootRes.html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1], 'Free SEO Checker: Find and Fix Website SEO Problems');
  assert.equal(
    rootRes.html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1],
    'Analyze your website for technical SEO issues, missing metadata, indexing problems and broken links. Get a clear SEO report with practical recommendations to improve your website.'
  );
  assert.equal(rootRes.html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i)?.[1], 'https://naviseo.org/');
  assert.ok(rootRes.html.includes('hreflang="x-default" href="https://naviseo.org/"'));

  // Partial/non-English fallback routes must stay HTTP 200 for users while emitting noindex, follow (preventing Crawled - currently not indexed duplicate bloat)
  for (const fallbackRoute of ['/fr', '/fr/tools/meta-title-checker', '/es/checker', '/pa/pricing']) {
    const res = resolveRouteSeoResult(rawHtml, fallbackRoute, origin);
    assert.equal(res.status, 200, `Expected HTTP 200 for ${fallbackRoute}`);
    assert.equal(res.indexable, false, `Expected indexable=false on fallback locale ${fallbackRoute}`);
    assert.ok(res.html.includes('<meta name="robots" content="noindex, follow"'), `Expected noindex, follow on ${fallbackRoute}`);
    assert.equal(/<link\s+rel="canonical"/i.test(res.html), false, `Fallback locale ${fallbackRoute} must omit conflicting canonical`);
  }

  // Meta Title Checker editorial guidance verification (no fixed ranking rule claims)
  const metaTitleTool = SEO_TOOLS_CATALOG.find((t) => t.id === 'meta-title-checker');
  assert.ok(metaTitleTool, 'meta-title-checker missing from catalog');
  const metaTitleGuide = getToolGuideDetails(metaTitleTool);
  assert.ok(metaTitleGuide.limitations.join(' ').includes('no fixed character limit'));
  assert.ok(metaTitleGuide.faqs[0].a.includes('available display width'));

  // 2. Unknown routes must return true 404 status, noindex/nofollow, zero canonicals, and zero hreflang links
  const missingRoutes = [
    '/en/does-not-exist-404-test',
    '/unknown-404-page',
    '/en/tools/nonexistent-tool-xyz',
    '/en/blog/nonexistent-article-xyz',
    '/xx/tools',
  ];
  for (const missing of missingRoutes) {
    const res = resolveRouteSeoResult(rawHtml, missing, origin);
    assert.equal(res.status, 404, `Expected HTTP 404 for ${missing}`);
    assert.equal(res.indexable, false, `Expected indexable=false for ${missing}`);
    assert.ok(res.html.includes('<meta name="robots" content="noindex, nofollow"'), `Missing noindex on ${missing}`);
    assert.equal(/<link\s+rel="canonical"/i.test(res.html), false, `404 page ${missing} must NOT emit canonical`);
    assert.equal(/rel="alternate"\s+hreflang=/i.test(res.html), false, `404 page ${missing} must NOT emit hreflang`);
  }

  // 3. Private/utility workspace routes must emit noindex, nofollow
  for (const privateRoute of ['/en/dashboard', '/en/audit']) {
    const res = resolveRouteSeoResult(rawHtml, privateRoute, origin);
    assert.equal(res.indexable, false, `Expected non-indexable for ${privateRoute}`);
    assert.ok(res.html.includes('<meta name="robots" content="noindex, nofollow"'), `Missing noindex on ${privateRoute}`);
  }

  // 4. Sitemap must emit only the 150 canonical, 100%-complete English URLs with 0 duplicates and valid XML
  const sitemapXml = buildSitemapXml(origin);
  assert.ok(sitemapXml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(sitemapXml.endsWith('</urlset>'));
  assert.ok(sitemapXml.includes('<loc>https://naviseo.org/</loc>'));
  assert.ok(sitemapXml.includes('<loc>https://naviseo.org/en/tools</loc>'));
  assert.equal(sitemapXml.includes('<loc>https://naviseo.org/en</loc>'), false, 'Sitemap must use https://naviseo.org/ instead of /en');
  assert.equal(sitemapXml.includes('/dashboard'), false, 'Sitemap must exclude /dashboard');
  assert.equal(sitemapXml.includes('/audit'), false, 'Sitemap must exclude /audit');
  assert.equal(sitemapXml.includes('/api/'), false, 'Sitemap must exclude /api/');
  assert.equal(sitemapXml.includes('/fr/'), false, 'Sitemap must exclude partial-translation /fr/ clones');
  assert.equal(sitemapXml.includes('/de/'), false, 'Sitemap must exclude partial-translation /de/ clones');
  const locMatches = [...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.equal(locMatches.length, 168, `Expected 168 canonical sitemap URLs, got ${locMatches.length}`);
  assert.equal(new Set(locMatches).size, 168, 'Sitemap contains duplicate <loc> URLs');

  // Exhaustive check across ALL 150 sitemap URLs: every URL returns 200, indexable=true, unique title, unique description, unique H1, exact self-canonical, and zero broken /src/assets/images/ SSR paths
  const allTitles = new Map<string, string>();
  const allDescs = new Map<string, string>();
  const allH1s = new Map<string, string>();
  for (const locUrl of locMatches) {
    const pathname = new URL(locUrl).pathname;
    const res = resolveRouteSeoResult(rawHtml, pathname, origin);
    assert.equal(res.status, 200, `Expected HTTP 200 for ${pathname}`);
    assert.equal(res.indexable, true, `Expected indexable=true for ${pathname}`);
    assert.ok(res.html.includes('<meta name="robots" content="index, follow"'), `Missing index, follow on ${pathname}`);
    assert.equal(res.html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i)?.[1], locUrl, `Canonical mismatch on ${pathname}`);
    assert.equal(res.html.includes('/src/assets/images/'), false, `Broken /src/assets/images/ SSR path on ${pathname}`);

    const t = res.html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '';
    const d = res.html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1] || '';
    const h = res.html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || '';
    assert.equal(allTitles.has(t), false, `Duplicate title "${t}" between ${allTitles.get(t)} and ${pathname}`);
    assert.equal(allDescs.has(d), false, `Duplicate description between ${allDescs.get(d)} and ${pathname}`);
    assert.equal(allH1s.has(h), false, `Duplicate H1 "${h}" between ${allH1s.get(h)} and ${pathname}`);
    allTitles.set(t, pathname);
    allDescs.set(d, pathname);
    allH1s.set(h, pathname);
  }

  // Verify full SSR depth on blog article (includes tables, code examples, pro tip, and internal links)
  const auditGuideHtml = resolveRouteSeoResult(rawHtml, '/en/blog/how-to-perform-complete-website-seo-audit', origin).html;
  assert.ok(auditGuideHtml.includes('<pre'), 'Expected SSR code example on blog article');
  assert.ok(auditGuideHtml.includes('/en/tools/meta-title-checker'), 'Expected tool backlink in SSR blog HTML');

  // Verify Batch 7, Batch 8, Batch 9 & Batch 10 SSR depth & zero broken dev-only asset paths
  for (const post of [...MASTER_BLOG_POSTS_BATCH_7, ...MASTER_BLOG_POSTS_BATCH_8, ...MASTER_BLOG_POSTS_BATCH_9, ...MASTER_BLOG_POSTS_BATCH_10]) {
    const postHtml = resolveRouteSeoResult(rawHtml, `/en/blog/${post.slug}`, origin).html;
    assert.ok(postHtml.includes('<table'), `Expected SSR table on ${post.slug}`);
    assert.ok(postHtml.includes('FAQPage'), `Expected FAQPage JSON-LD on ${post.slug}`);
    assert.equal(postHtml.includes('/src/assets/images/'), false, `Broken SSR image path on ${post.slug}`);
  }

  // 5. robots.txt crawler declarations, unblocked noindex routes & sitemap directive
  const robots = buildRobotsTxt(origin);
  for (const ua of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'GPTBot']) {
    assert.ok(robots.includes(`User-agent: ${ua}`), `Missing ${ua} in robots.txt`);
  }
  assert.ok(robots.includes('Disallow: /api/'));
  assert.equal(robots.includes('Disallow: /en/dashboard'), false, 'robots.txt must not block Googlebot from reading noindex on /en/dashboard');
  assert.equal(robots.includes('Disallow: /en/audit'), false, 'robots.txt must not block Googlebot from reading noindex on /en/audit');
  assert.ok(robots.includes('Sitemap: https://naviseo.org/sitemap.xml'));

  // 6. llms.txt & llms-full.txt completeness: must list all 44 tool URLs and all 101 blog guide URLs without stale Latest 49 copy
  const llmsTxt = fs.readFileSync(path.resolve(process.cwd(), 'public', 'llms.txt'), 'utf-8');
  const llmsFullTxt = fs.readFileSync(path.resolve(process.cwd(), 'public', 'llms-full.txt'), 'utf-8');
  assert.equal(llmsTxt.includes('Latest 49'), false, 'llms.txt still contains stale Latest 49 count');
  assert.equal(llmsFullTxt.includes('Latest 49'), false, 'llms-full.txt contains stale Latest 49 count');
  for (const tool of SEO_TOOLS_CATALOG) {
    assert.ok(llmsTxt.includes(`/en/tools/${tool.id}`), `llms.txt missing tool ${tool.id}`);
    assert.ok(llmsFullTxt.includes(`/en/tools/${tool.id}`), `llms-full.txt missing tool ${tool.id}`);
  }
  for (const article of BLOG_ARTICLES) {
    assert.ok(llmsTxt.includes(`/en/blog/${article.slug}`), `llms.txt missing blog article ${article.slug}`);
    assert.ok(llmsFullTxt.includes(`/en/blog/${article.slug}`), `llms-full.txt missing blog article ${article.slug}`);
  }

  // 7. All 44 tools must have complete worked guide details & 3 FAQs
  for (const tool of SEO_TOOLS_CATALOG) {
    const details = getToolGuideDetails(tool);
    assert.ok(details.exampleInput.length > 10, `Missing exampleInput for ${tool.id}`);
    assert.ok(details.exampleOutputExplanation.length > 20, `Missing exampleOutputExplanation for ${tool.id}`);
    assert.ok(details.commonProblems.length >= 1, `Missing commonProblems for ${tool.id}`);
    assert.ok(details.limitations.length >= 1 && details.limitations[0].length > 20, `Missing limitations for ${tool.id}`);
    assert.equal(details.faqs.length, 3, `Expected 3 FAQs for ${tool.id}`);
  }
  assert.equal(normalizeCleanDomain('https://www.Example.COM/path?x=1'), 'www.example.com');
  assert.equal(normalizeCleanDomain('naviseo.org.'), 'naviseo.org');
  assert.equal(classifyKeywordIntent('how to fix dns records'), 'Informational');
  assert.equal(classifyKeywordIntent('best free seo tool vs'), 'Comparison');
});

import {
  classifyAnchorText,
  classifyFollowType,
  extractApexDomain,
  parseBacklinksFromHtml,
} from '../src/lib/seo/backlinkChecker.ts';

test('Backlink Checker engine classifies anchors, rel types, DOM placement, noindex flags, and lost links accurately', () => {
  assert.equal(extractApexDomain('blog.example.co.uk'), 'example.co.uk');
  assert.equal(extractApexDomain('www.naviseo.org'), 'naviseo.org');

  assert.equal(classifyFollowType(''), 'follow');
  assert.equal(classifyFollowType('noopener noreferrer'), 'follow');
  assert.equal(classifyFollowType('nofollow'), 'nofollow');
  assert.equal(classifyFollowType('sponsored nofollow'), 'mixed');
  assert.equal(classifyFollowType('ugc'), 'ugc');

  assert.equal(
    classifyAnchorText({
      anchorText: 'naviseo.org',
      imageAlt: '',
      linkType: 'text',
      targetDomain: 'naviseo.org',
      brandTerms: ['Naviseo'],
      keywordTerms: ['seo checker'],
    }),
    'naked_url'
  );
  assert.equal(
    classifyAnchorText({
      anchorText: 'click here',
      imageAlt: '',
      linkType: 'text',
      targetDomain: 'naviseo.org',
      brandTerms: ['Naviseo'],
      keywordTerms: ['seo checker'],
    }),
    'generic'
  );
  assert.equal(
    classifyAnchorText({
      anchorText: 'best free seo checker',
      imageAlt: '',
      linkType: 'text',
      targetDomain: 'naviseo.org',
      brandTerms: ['Naviseo'],
      keywordTerms: ['seo checker'],
    }),
    'keyword'
  );
  assert.equal(
    classifyAnchorText({
      anchorText: '',
      imageAlt: 'Logo badge',
      linkType: 'image',
      targetDomain: 'naviseo.org',
      brandTerms: [],
      keywordTerms: [],
    }),
    'image_alt'
  );

  const live = parseBacklinksFromHtml({
    sourceUrl: 'https://guide.example.org/seo',
    sourceFinalUrl: 'https://guide.example.org/seo',
    httpStatus: 200,
    headers: {},
    redirectCount: 0,
    latencyMs: 120,
    html: '<html><head><title>Guide</title></head><body><header><a href="https://example.com">Header</a></header><article><p>Read the <a href="https://example.com/audit">Example SEO Audit</a> guide.</p><p><a href="https://example.com/ad" rel="sponsored nofollow">Ad</a></p></article></body></html>',
    targetUrl: new URL('https://example.com'),
    matchMode: 'domain',
    includeSubdomains: true,
    brandTerms: ['Example SEO'],
    keywordTerms: [],
  });
  assert.equal(live.status, 'live');
  assert.equal(live.matchesFoundOnPage, 3);
  assert.equal(live.placement, 'content');
  assert.equal(live.followType, 'follow');
  assert.equal(live.anchorCategory, 'branded');
  assert.ok(live.contextSnippet.includes('Example SEO Audit'));

  const missing = parseBacklinksFromHtml({
    sourceUrl: 'https://old.example.net/post',
    sourceFinalUrl: 'https://old.example.net/post',
    httpStatus: 200,
    headers: {},
    redirectCount: 0,
    latencyMs: 90,
    html: '<html><head><meta name="robots" content="noindex"></head><body><p>Gone</p></body></html>',
    targetUrl: new URL('https://example.com'),
    matchMode: 'domain',
    includeSubdomains: true,
    brandTerms: [],
    keywordTerms: [],
  });
  assert.equal(missing.status, 'missing');
  assert.equal(missing.sourceNoindex, true);
  assert.ok(missing.riskFlags.includes('source_noindex'));
  assert.ok(missing.riskFlags.includes('missing_link'));
});

test('Auto Geo-Locale Detection: country mapping, Accept-Language parsing, header priority, and crawler guard', () => {
  assert.equal(resolveLocaleFromCountry('DE'), 'de');
  assert.equal(resolveLocaleFromCountry('at'), 'de');
  assert.equal(resolveLocaleFromCountry('FR'), 'fr');
  assert.equal(resolveLocaleFromCountry('IT'), 'it');
  assert.equal(resolveLocaleFromCountry('ES'), 'es');
  assert.equal(resolveLocaleFromCountry('BR'), 'pt');
  assert.equal(resolveLocaleFromCountry('NL'), 'nl');
  assert.equal(resolveLocaleFromCountry('TR'), 'tr');
  assert.equal(resolveLocaleFromCountry('PK'), 'ur');
  assert.equal(resolveLocaleFromCountry('IN'), 'hi');
  assert.equal(resolveLocaleFromCountry('BD'), 'bn');
  assert.equal(resolveLocaleFromCountry('JP'), 'ja');
  assert.equal(resolveLocaleFromCountry('XX'), null);
  assert.equal(resolveLocaleFromCountry(null), null);

  assert.equal(resolveLocaleFromAcceptLanguage('de-DE,de;q=0.9,en;q=0.8'), 'de');
  assert.equal(resolveLocaleFromAcceptLanguage('en;q=0.2, fr-FR;q=0.9'), 'fr');
  assert.equal(resolveLocaleFromAcceptLanguage('zh-Hans-CN,en;q=0.5'), 'zh');
  assert.equal(resolveLocaleFromAcceptLanguage('de;q=0, fr;q=0.7'), 'fr');
  assert.equal(resolveLocaleFromAcceptLanguage(''), null);

  const byCountry = resolveLocaleFromRequestHeaders({
    'cf-ipcountry': 'DE',
    'accept-language': 'en-US,en;q=0.9',
  });
  assert.deepEqual(byCountry, { locale: 'de', countryCode: 'DE', source: 'country' });

  const byNetlifyGeo = resolveLocaleFromRequestHeaders({
    'x-nf-geo': JSON.stringify({ country: { code: 'FR' } }),
    'accept-language': 'en-US',
  });
  assert.deepEqual(byNetlifyGeo, { locale: 'fr', countryCode: 'FR', source: 'country' });

  const byAcceptHeader = resolveLocaleFromRequestHeaders({
    'cf-ipcountry': 'XX',
    'accept-language': 'it-IT,it;q=0.9,en;q=0.5',
  });
  assert.deepEqual(byAcceptHeader, { locale: 'it', countryCode: null, source: 'accept-language' });

  const fallback = resolveLocaleFromRequestHeaders({});
  assert.deepEqual(fallback, { locale: 'en', countryCode: null, source: 'default' });

  assert.equal(isSearchCrawlerUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'), true);
  assert.equal(isSearchCrawlerUserAgent('Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)'), true);
  assert.equal(isSearchCrawlerUserAgent('PerplexityBot/1.0'), true);
  assert.equal(isSearchCrawlerUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36'), false);
});
