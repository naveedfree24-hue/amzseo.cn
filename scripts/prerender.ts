import fs from 'node:fs';
import path from 'node:path';
import { SUPPORTED_LOCALE_CODES, buildRobotsTxt, buildSitemapXml } from '../src/lib/seo/toolInspector.ts';
import { resolveRouteSeoResult } from '../src/lib/seo/routeHtmlShell.ts';
import { SEO_TOOLS_CATALOG } from '../src/content/toolsCatalog.ts';
import { BLOG_ARTICLES, BLOG_CATEGORIES } from '../src/content/blogData.ts';

const ORIGIN = 'https://naviseo.org';
const distDir = path.resolve(import.meta.dirname, '..', 'dist');
const templatePath = path.join(distDir, 'index.html');

if (!fs.existsSync(templatePath)) {
  console.error(`Prerender error: ${templatePath} does not exist. Run vite build first.`);
  process.exit(1);
}

const baseTemplate = fs.readFileSync(templatePath, 'utf-8');

function writeRouteSnapshot(routePath: string, outRelativeFile: string) {
  const result = resolveRouteSeoResult(baseTemplate, routePath, ORIGIN);
  const target = path.join(distDir, outRelativeFile);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, result.html, 'utf-8');
}

// 1. Prerender Root Homepage `/`
writeRouteSnapshot('/', 'index.html');

// 2. Prerender genuine 404.html (with noindex, nofollow & HTTP 404 fallback)
writeRouteSnapshot('/nonexistent-404-page', '404.html');

// 3. Prerender all 24 localized core pages (`/:loc/{,checker,tools,pricing,services,about,contact,faq}`)
const coreSubPaths = ['', '/checker', '/tools', '/pricing', '/services', '/about', '/contact', '/faq'];
let count = 2;

for (const loc of SUPPORTED_LOCALE_CODES) {
  for (const sub of coreSubPaths) {
    const route = `/${loc}${sub}`;
    const outFile = path.join(loc, sub ? sub.slice(1) : '', 'index.html');
    writeRouteSnapshot(route, outFile);
    count++;
  }
}

// 4. Prerender EN & FR editorial pages (blog index, 31 dedicated tools, 10 blog categories, 79 blog articles)
for (const loc of ['en', 'fr'] as const) {
  writeRouteSnapshot(`/${loc}/blog`, path.join(loc, 'blog', 'index.html'));
  count++;

  for (const tool of SEO_TOOLS_CATALOG) {
    writeRouteSnapshot(`/${loc}/tools/${tool.id}`, path.join(loc, 'tools', tool.id, 'index.html'));
    count++;
  }

  for (const cat of BLOG_CATEGORIES) {
    writeRouteSnapshot(`/${loc}/blog/category/${cat.slug}`, path.join(loc, 'blog', 'category', cat.slug, 'index.html'));
    count++;
  }

  for (const article of BLOG_ARTICLES) {
    writeRouteSnapshot(`/${loc}/blog/${article.slug}`, path.join(loc, 'blog', article.slug, 'index.html'));
    count++;
  }
}

// 5. Prerender Legal pages & noindex workspace shells under /en
for (const slug of ['privacy', 'terms', 'cookies', 'disclaimer', 'dashboard', 'audit']) {
  writeRouteSnapshot(`/en/${slug}`, path.join('en', slug, 'index.html'));
  count++;
}

// 6. Emit static fallback robots.txt & sitemap.xml in dist/ as well
fs.writeFileSync(path.join(distDir, 'robots.txt'), buildRobotsTxt(ORIGIN), 'utf-8');
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), buildSitemapXml(ORIGIN), 'utf-8');

console.log(`Prerendered ${count} static HTML routes + robots.txt + sitemap.xml into dist/`);
