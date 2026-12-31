import fs from 'node:fs';
import path from 'node:path';
import { buildRobotsTxt, buildSitemapXml } from '../src/lib/seo/toolInspector.ts';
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

// 1. Prerender Root Homepage `/` (single canonical homepage)
writeRouteSnapshot('/', 'index.html');

// 2. Prerender genuine 404.html (with noindex, nofollow & HTTP 404 fallback)
writeRouteSnapshot('/nonexistent-404-page', '404.html');

// 3. Prerender canonical English core routes as flat .html files (zero trailing-slash 301s, zero non-English noindex clones)
const coreSubPaths = ['/checker', '/tools', '/pricing', '/services', '/about', '/contact', '/faq'];
let count = 2;

for (const sub of coreSubPaths) {
  const route = `/en${sub}`;
  const outFile = `${route.slice(1)}.html`;
  writeRouteSnapshot(route, outFile);
  count++;
}

// 4. Prerender canonical English editorial pages (blog index, 44 tools, 10 blog categories, all blog articles)
writeRouteSnapshot('/en/blog', path.join('en', 'blog.html'));
count++;

for (const tool of SEO_TOOLS_CATALOG) {
  writeRouteSnapshot(`/en/tools/${tool.id}`, path.join('en', 'tools', `${tool.id}.html`));
  count++;
}

for (const cat of BLOG_CATEGORIES) {
  writeRouteSnapshot(`/en/blog/category/${cat.slug}`, path.join('en', 'blog', 'category', `${cat.slug}.html`));
  count++;
}

for (const article of BLOG_ARTICLES) {
  writeRouteSnapshot(`/en/blog/${article.slug}`, path.join('en', 'blog', `${article.slug}.html`));
  count++;
}

// 5. Prerender Legal pages & noindex workspace shells under /en
for (const slug of ['privacy', 'terms', 'cookies', 'disclaimer', 'data-sources', 'bot', 'dashboard', 'audit']) {
  writeRouteSnapshot(`/en/${slug}`, path.join('en', `${slug}.html`));
  count++;
}

// 6. Emit static fallback robots.txt & sitemap.xml in dist/ as well
fs.writeFileSync(path.join(distDir, 'robots.txt'), buildRobotsTxt(ORIGIN), 'utf-8');
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), buildSitemapXml(ORIGIN), 'utf-8');

console.log(`Prerendered ${count} static HTML routes + robots.txt + sitemap.xml into dist/`);
