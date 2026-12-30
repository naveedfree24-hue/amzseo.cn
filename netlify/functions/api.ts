import fs from 'node:fs';
import pathNode from 'node:path';
import { URL } from 'node:url';
import { buildRobotsTxt, buildSitemapXml } from '../../src/lib/seo/toolInspector.ts';
import { resolveRouteSeoResult } from '../../src/lib/seo/routeHtmlShell.ts';
import { handleWebApiRequest } from '../../src/lib/server/webApiHandler.ts';

const FALLBACK_HTML_SHELL = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>naviseo.org</title>
    <meta name="description" content="naviseo.org Technical SEO Platform" />
    <link rel="canonical" href="https://naviseo.org/" />
    <meta property="og:title" content="naviseo.org" />
    <meta property="og:description" content="naviseo.org Technical SEO Platform" />
    <meta property="og:url" content="https://naviseo.org/" />
    <meta property="og:image" content="https://naviseo.org/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png" />
    <meta name="twitter:title" content="naviseo.org" />
    <meta name="twitter:description" content="naviseo.org Technical SEO Platform" />
    <meta name="twitter:image" content="https://naviseo.org/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png" />
  </head>
  <body class="bg-[#FAF5EC] text-[#2A180D]">
    <div id="root"></div>
  </body>
</html>`;

let cachedHtmlTemplate: string | null = null;
function loadBaseHtmlTemplate(): string {
  if (cachedHtmlTemplate) return cachedHtmlTemplate;
  const candidates = [
    pathNode.resolve(process.cwd(), 'dist', 'index.html'),
    pathNode.resolve(import.meta.dirname, '..', '..', 'dist', 'index.html'),
    pathNode.resolve(process.cwd(), 'index.html'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      cachedHtmlTemplate = fs.readFileSync(candidate, 'utf-8');
      return cachedHtmlTemplate;
    }
  }
  return FALLBACK_HTML_SHELL;
}

function resolveNetlifyOrigin(reqUrl: URL): string {
  if (reqUrl.hostname === 'naviseo.org' || reqUrl.hostname.endsWith('.naviseo.org')) {
    return 'https://naviseo.org';
  }
  return (process.env.URL || process.env.APP_URL || reqUrl.origin).replace(/\/$/, '');
}

function readPublicTextFile(filename: string): string | null {
  const candidates = [
    pathNode.resolve(process.cwd(), 'dist', filename),
    pathNode.resolve(import.meta.dirname, '..', '..', 'dist', filename),
    pathNode.resolve(process.cwd(), 'public', filename),
    pathNode.resolve(import.meta.dirname, '..', '..', 'public', filename),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return fs.readFileSync(candidate, 'utf-8');
    }
  }
  return null;
}

export default async function handler(req: Request): Promise<Response> {
  const reqUrl = new URL(req.url);
  const path = reqUrl.pathname.replace(/^\/\.netlify\/functions\/api/, '') || '/';
  const method = req.method.toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  if (path === '/robots.txt' && method === 'GET') {
    return new Response(buildRobotsTxt(resolveNetlifyOrigin(reqUrl)), {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  if ((path === '/llms.txt' || path === '/llms-full.txt') && method === 'GET') {
    const content = readPublicTextFile(path.slice(1));
    if (content !== null) {
      return new Response(content, {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
    return new Response(`${path.slice(1)} not found`, { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }

  if (path === '/sitemap.xml' && method === 'GET') {
    return new Response(buildSitemapXml(resolveNetlifyOrigin(reqUrl)), {
      status: 200,
      headers: { 'Content-Type': 'application/xml; charset=utf-8' },
    });
  }

  if (path.startsWith('/api/')) {
    return handleWebApiRequest(req, path, 'netlify-functions');
  }

  if (method === 'GET' || method === 'HEAD') {
    if (/\.[a-z0-9]{1,8}$/i.test(path) && !path.endsWith('.html')) {
      return new Response('Not Found', {
        status: 404,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' },
      });
    }
    const origin = resolveNetlifyOrigin(reqUrl);
    if (path === '/en' || path === '/en/') {
      return new Response(null, {
        status: 301,
        headers: { Location: `${origin}/${reqUrl.search}` },
      });
    }
    const normalizedPath = path.length > 1 && path.endsWith('/') ? path.replace(/\/+$/, '') : path;
    const legacyUtmMatch = normalizedPath.match(/^\/(en|fr)\/blog\/(how-to-build-clean-utm-tracking-urls-without-breaking-canonical-tags|how-to-standardize-lowercase-utm-parameters-without-hurting-seo)$/);
    if (legacyUtmMatch) {
      return new Response(null, {
        status: 301,
        headers: { Location: `${origin}/${legacyUtmMatch[1]}/blog/utm-url-builder-complete-ga4-and-seo-guide${reqUrl.search}` },
      });
    }
    if (path.length > 1 && path.endsWith('/')) {
      return new Response(null, {
        status: 301,
        headers: { Location: `${origin}${path.replace(/\/+$/, '')}${reqUrl.search}` },
      });
    }
    const seo = resolveRouteSeoResult(loadBaseHtmlTemplate(), path, origin);
    const headers: Record<string, string> = {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    };
    if (!seo.indexable) {
      const metaRobots = seo.html.match(/<meta\s+name="robots"\s+content="([^"]+)"/i)?.[1];
      headers['X-Robots-Tag'] = metaRobots || (seo.status === 404 ? 'noindex, nofollow' : 'noindex, follow');
    }
    return new Response(method === 'HEAD' ? null : seo.html, {
      status: seo.status,
      headers,
    });
  }

  return new Response(JSON.stringify({ error: `Endpoint not found: ${path}` }), {
    status: 404,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' },
  });
}
