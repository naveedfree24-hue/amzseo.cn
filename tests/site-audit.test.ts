import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRobotsTxt, isUrlAllowedByRobots, parseXmlSitemap } from '../src/lib/seo/robotsParser.ts';
import { measureSerpPixelWidth, truncateToSerpPixels, SERP_LIMITS } from '../src/lib/seo/pixelWidth.ts';
import { analyzeSiteFixtures, type RawCrawledPage } from '../src/lib/seo/siteCrawler.ts';
import { generateSiteAuditPdfBytes } from '../src/lib/reports/siteAuditPdfGenerator.ts';
import { isPrivateOrReservedIp, validatePublicUrlSyntax } from '../src/lib/security/ssrf.ts';

test('robots.txt parser respects NaviseoBot precedence, Allow longest-match, Sitemap, and 2s crawl-delay cap', () => {
  const txt = `
User-agent: *
Disallow: /admin/
Allow: /admin/public
Crawl-delay: 10
Sitemap: https://example.com/sitemap.xml

User-agent: NaviseoBot
Disallow: /private/
Allow: /private/help
Crawl-delay: 1.5
`;
  const parsed = parseRobotsTxt(txt, 'NaviseoBot');
  assert.equal(parsed.crawlDelaySeconds, 1.5);
  assert.deepEqual(parsed.sitemaps, ['https://example.com/sitemap.xml']);
  assert.equal(isUrlAllowedByRobots('https://example.com/private/secret', parsed), false);
  assert.equal(isUrlAllowedByRobots('https://example.com/private/help/guide', parsed), true);
  assert.equal(isUrlAllowedByRobots('https://example.com/blog/post', parsed), true);

  const generic = parseRobotsTxt(txt, 'OtherBot');
  assert.equal(generic.crawlDelaySeconds, 2); // capped at 2s
  assert.equal(isUrlAllowedByRobots('https://example.com/admin/settings', generic), false);
  assert.equal(isUrlAllowedByRobots('https://example.com/admin/public/page', generic), true);
});

test('XML sitemap parser handles urlset and sitemapindex safely', () => {
  const urlset = `<?xml version="1.0" encoding="UTF-8"?>
    <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
      <url><loc>https://example.com/</loc></url>
      <url><loc>https://example.com/about?a=1&amp;b=2</loc></url>
      <url><loc>https://example.com/</loc></url>
    </urlset>`;
  const parsedSet = parseXmlSitemap(urlset);
  assert.equal(parsedSet.isSitemapIndex, false);
  assert.deepEqual(parsedSet.urls, ['https://example.com/', 'https://example.com/about?a=1&b=2']);

  const idx = `<sitemapindex><sitemap><loc>https://example.com/sitemap-posts.xml</loc></sitemap></sitemapindex>`;
  const parsedIdx = parseXmlSitemap(idx);
  assert.equal(parsedIdx.isSitemapIndex, true);
  assert.deepEqual(parsedIdx.nestedSitemaps, ['https://example.com/sitemap-posts.xml']);
});

test('Pixel-width estimator measures real Arial glyph proportions and marks truncation', () => {
  const wide = measureSerpPixelWidth('WWWWW', 20);
  const narrow = measureSerpPixelWidth('iiiii', 20);
  assert.ok(wide > narrow * 3, `Expected WWWWW (${wide}px) to be much wider than iiiii (${narrow}px)`);

  const longTitle = 'Complete Technical SEO Audit Guide and Checklist for Small Business Websites in 2026';
  const trunc = truncateToSerpPixels(longTitle, SERP_LIMITS.desktopTitlePx, 20);
  assert.equal(trunc.truncated, true);
  assert.ok(trunc.displayText.endsWith('…'));
  assert.ok(trunc.cutIndex < longTitle.length);
});

test('SSRF safeguards block private, loopback, metadata, and non-HTTP URLs', () => {
  assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('10.0.0.5'), true);
  assert.equal(isPrivateOrReservedIp('169.254.169.254'), true);
  assert.equal(isPrivateOrReservedIp('192.168.1.10'), true);
  assert.throws(() => validatePublicUrlSyntax('http://localhost:3000/admin'));
  assert.throws(() => validatePublicUrlSyntax('http://169.254.169.254/latest/meta-data'));
  assert.throws(() => validatePublicUrlSyntax('file:///etc/passwd'));
});

test('Multi-page Site Audit detects exact issues on fixture site without penalizing unverified 403 links', async () => {
  const pages: RawCrawledPage[] = [
    {
      url: 'https://fixture.test/',
      finalUrl: 'https://fixture.test/',
      statusCode: 200,
      redirectChain: [],
      headers: { 'content-type': 'text/html; charset=utf-8', 'content-encoding': 'br' },
      byteLength: 4000,
      responseTimeMs: 120,
      clickDepth: 0,
      inSitemap: true,
      html: `<!doctype html><html><head>
        <title>Duplicate Site Title for Testing</title>
        <meta name="description" content="A clear homepage description that explains the fixture site purpose nicely for readers." />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="canonical" href="https://fixture.test/" />
        <meta property="og:title" content="Fixture Home" />
        <meta property="og:description" content="Fixture description" />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Fixture"}</script>
      </head><body>
        <h1>Fixture Home</h1>
        <p>${'word '.repeat(350)}</p>
        <img src="/hero.jpg" width="800" height="400" alt="Hero image" />
        <a href="https://fixture.test/broken-target">Dead Link</a>
        <a href="https://fixture.test/waf-target">WAF Link</a>
        <a href="https://fixture.test/issues-page">Issues Page</a>
      </body></html>`,
    },
    {
      url: 'https://fixture.test/issues-page',
      finalUrl: 'https://fixture.test/issues-page',
      statusCode: 200,
      redirectChain: [],
      headers: { 'content-type': 'text/html; charset=utf-8' },
      byteLength: 2000,
      responseTimeMs: 1800,
      clickDepth: 1,
      inSitemap: true,
      html: `<!doctype html><html><head>
        <title>Duplicate Site Title for Testing</title>
        <link rel="canonical" href="https://other-domain.example/copied" />
        <script type="application/ld+json">{ bad json</script>
      </head><body>
        <p>Short thin page with very few words.</p>
        <img src="/noalt.jpg" />
      </body></html>`,
    },
    {
      url: 'https://fixture.test/orphan-page',
      finalUrl: 'https://fixture.test/orphan-page',
      statusCode: 200,
      redirectChain: [],
      headers: { 'content-type': 'text/html; charset=utf-8', 'content-encoding': 'gzip' },
      byteLength: 1800,
      responseTimeMs: 150,
      clickDepth: 1,
      inSitemap: true,
      html: `<!doctype html><html><head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="canonical" href="https://fixture.test/orphan-page" />
      </head><body><h1>Orphan</h1><p>${'content '.repeat(320)}</p></body></html>`,
    },
  ];

  const linkStatuses = new Map<string, number | 'unverified'>([
    ['https://fixture.test/broken-target', 404],
    ['https://fixture.test/waf-target', 403],
  ]);

  const result = analyzeSiteFixtures({
    rootUrl: 'https://fixture.test/',
    pages,
    sitemapUrls: ['https://fixture.test/', 'https://fixture.test/issues-page', 'https://fixture.test/orphan-page'],
    linkStatuses,
    siteChecks: {
      robotsTxt: { exists: true, url: 'https://fixture.test/robots.txt', sitemaps: [], crawlDelaySeconds: null, ruleCount: 0, note: 'OK' },
      sitemap: { found: true, url: 'https://fixture.test/sitemap.xml', urlCount: 3, errorUrls: [], note: 'OK' },
      httpsRedirect: { checked: true, redirectsToHttps: true, note: 'OK' },
      wwwConsistency: { checked: false, consistent: null, preferredHost: 'fixture.test', note: 'OK' },
      trailingSlashConsistency: { checked: true, consistent: true, note: 'OK' },
      custom404: { checked: true, returns404: false, testedUrl: 'https://fixture.test/missing-xyz', actualStatus: 200, note: 'Soft-404' },
      favicon: { present: true, url: 'https://fixture.test/favicon.ico' },
    },
  });

  const codes = new Set(result.issues.map((i) => i.code));
  assert.ok(codes.has('TITLE_MISSING'), 'Should flag missing title on orphan-page');
  assert.ok(codes.has('TITLE_DUPLICATE'), 'Should flag duplicate titles');
  assert.ok(codes.has('DESC_MISSING'), 'Should flag missing meta description');
  assert.ok(codes.has('H1_MISSING'), 'Should flag missing H1');
  assert.ok(codes.has('IMG_MISSING_ALT'), 'Should flag missing alt attribute');
  assert.ok(codes.has('CANONICAL_CROSS_DOMAIN'), 'Should flag cross-domain canonical');
  assert.ok(codes.has('SCHEMA_ERROR'), 'Should flag invalid JSON-LD syntax');
  assert.ok(codes.has('VIEWPORT_MISSING'), 'Should flag missing viewport');
  assert.ok(codes.has('THIN_CONTENT'), 'Should flag thin content <300 words');
  assert.ok(codes.has('ORPHAN_PAGE'), 'Should flag orphan page in sitemap with 0 internal links');
  assert.ok(codes.has('BROKEN_INTERNAL_LINK'), 'Should flag confirmed 404 link');
  assert.ok(codes.has('SITE_CUSTOM_404_MISSING'), 'Should flag soft-404 site check');
  assert.ok(codes.has('SLOW_RESPONSE'), 'Should flag >1500ms TTFB');

  assert.equal(result.summary.confirmedBrokenLinks, 1);
  assert.equal(result.summary.unverifiedLinks, 1, '403 link must be labelled Unverified, not broken');
  assert.equal(result.top5Fixes.length, 5);
  assert.equal(result.scoreBreakdown.pillars.reduce((a, p) => a + p.weightPercent, 0), 100);

  const pdfBytes = await generateSiteAuditPdfBytes(result);
  assert.ok(pdfBytes.length > 500, 'PDF should be non-empty');
  const header = new TextDecoder().decode(pdfBytes.slice(0, 5));
  assert.equal(header, '%PDF-');
});
