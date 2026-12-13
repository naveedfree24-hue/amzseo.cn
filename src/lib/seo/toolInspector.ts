import * as cheerio from 'cheerio';
import { URL } from 'node:url';
import { safePublicFetch, validatePublicUrlSyntax } from '../security/ssrf.ts';
import { SEO_TOOLS_CATALOG } from '../../content/toolsCatalog.ts';
import { BLOG_ARTICLES, BLOG_CATEGORIES } from '../../content/blogData.ts';

export const SUPPORTED_LOCALE_CODES = [
  'en', 'fr', 'es', 'de', 'it', 'pt', 'nl', 'tr',
  'ar', 'ur', 'pa', 'hi', 'bn', 'zh', 'ja', 'ko',
  'pl', 'ru', 'uk', 'id', 'vi', 'th', 'sv', 'el',
];

export class ToolInspectHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function inspectSeoToolUrl(mode: string, rawUrl: string): Promise<Record<string, unknown>> {
  let parsedUrl: URL;
  try {
    parsedUrl = validatePublicUrlSyntax(rawUrl);
  } catch (err) {
    throw new ToolInspectHttpError(400, err instanceof Error ? err.message : 'Invalid URL.');
  }

  try {
    if (mode === 'robots') {
      const robotsUrl = `${parsedUrl.origin}/robots.txt`;
      const fetched = await safePublicFetch(robotsUrl, {
        method: 'GET',
        timeoutMs: 6000,
        maxBytes: 512 * 1024,
        maxRedirects: 3,
        allowedContentTypes: ['text/plain', 'text/html'],
        acceptHeader: 'text/plain,*/*;q=0.5',
      });
      const isNotFoundOrHtml = fetched.status >= 400 || fetched.contentType.includes('text/html');
      if (isNotFoundOrHtml) {
        return {
          url: fetched.finalUrl,
          status: fetched.status,
          notFound: true,
          content: '',
          sitemaps: [],
          userAgents: [],
        };
      }
      const lines = fetched.bodyText.split(/\r?\n/);
      const sitemaps = lines
        .filter((l) => /^sitemap:/i.test(l.trim()))
        .map((l) => l.trim().replace(/^sitemap:\s*/i, ''));
      const userAgents = lines
        .filter((l) => /^user-agent:/i.test(l.trim()))
        .map((l) => l.trim().replace(/^user-agent:\s*/i, ''));

      return {
        url: fetched.finalUrl,
        status: fetched.status,
        notFound: false,
        content: fetched.bodyText.slice(0, 60000),
        sitemaps,
        userAgents: Array.from(new Set(userAgents)),
      };
    }

    if (mode === 'sitemap') {
      const sitemapTarget =
        parsedUrl.pathname.endsWith('.xml') ? parsedUrl.toString() : `${parsedUrl.origin}/sitemap.xml`;
      const fetched = await safePublicFetch(sitemapTarget, {
        method: 'GET',
        timeoutMs: 7000,
        maxBytes: 1536 * 1024,
        maxRedirects: 3,
        allowedContentTypes: ['xml', 'text/plain', 'text/html'],
        acceptHeader: 'application/xml,text/xml,*/*;q=0.5',
      });
      if (fetched.status >= 400 || (!fetched.contentType.includes('xml') && !fetched.bodyText.trim().startsWith('<'))) {
        throw new ToolInspectHttpError(
          422,
          `No XML sitemap found at ${fetched.finalUrl} (HTTP ${fetched.status}). Try entering an explicit .xml sitemap URL or check robots.txt.`
        );
      }
      const $ = cheerio.load(fetched.bodyText, { xmlMode: true });
      const locs: string[] = [];
      $('url > loc, sitemap > loc').each((_, el) => {
        if (locs.length < 150) locs.push($(el).text().trim());
      });
      const totalUrlsParsed = $('url > loc, sitemap > loc').length;
      if (totalUrlsParsed === 0 && fetched.contentType.includes('text/html')) {
        throw new ToolInspectHttpError(
          422,
          `Expected XML sitemap at ${fetched.finalUrl}, but server returned an HTML page (HTTP ${fetched.status}).`
        );
      }
      const isSitemapIndex = $('sitemapindex').length > 0;
      return {
        url: fetched.finalUrl,
        status: fetched.status,
        isSitemapIndex,
        totalUrlsParsed,
        urls: locs,
        rawPreview: fetched.bodyText.slice(0, 8000),
      };
    }

    if (mode === 'redirects') {
      const fetched = await safePublicFetch(parsedUrl.toString(), {
        method: 'GET',
        timeoutMs: 8000,
        maxBytes: 256 * 1024,
        maxRedirects: 8,
      });
      return {
        requestedUrl: parsedUrl.toString(),
        finalUrl: fetched.finalUrl,
        finalStatus: fetched.status,
        hops: fetched.redirects,
        responseTimeMs: fetched.responseTimeMs,
      };
    }

    if (mode === 'page_tags' || mode === 'broken_links') {
      const fetched = await safePublicFetch(parsedUrl.toString(), {
        method: 'GET',
        timeoutMs: 9000,
        maxBytes: 1536 * 1024,
        maxRedirects: 5,
        allowedContentTypes: ['text/html', 'application/xhtml+xml'],
      });
      const $ = cheerio.load(fetched.bodyText);

      if (mode === 'page_tags') {
        const title = $('head > title').first().text().trim() || '';
        const description = $('meta[name="description" i]').first().attr('content')?.trim() || '';
        const canonical = $('link[rel~="canonical" i]').first().attr('href')?.trim() || '';
        const h1s = $('h1').map((_, el) => $(el).text().replace(/\s+/g, ' ').trim()).get();
        const og = {
          title: $('meta[property="og:title" i]').first().attr('content')?.trim() || '',
          description: $('meta[property="og:description" i]').first().attr('content')?.trim() || '',
          image: $('meta[property="og:image" i]').first().attr('content')?.trim() || '',
          url: $('meta[property="og:url" i]').first().attr('content')?.trim() || '',
          type: $('meta[property="og:type" i]').first().attr('content')?.trim() || '',
        };
        const images = $('img')
          .slice(0, 50)
          .map((_, el) => ({
            src: $(el).attr('src') || '',
            alt: $(el).attr('alt') ?? null,
            width: $(el).attr('width') || '',
            height: $(el).attr('height') || '',
          }))
          .get();
        const jsonLd = $('script[type="application/ld+json" i]')
          .map((_, el) => $(el).html()?.trim() || '')
          .get()
          .filter(Boolean);

        return {
          finalUrl: fetched.finalUrl,
          status: fetched.status,
          title,
          description,
          canonical,
          h1s,
          og,
          images,
          jsonLd,
        };
      }

      // mode === 'broken_links'
      const candidateLinks: Array<{ url: string; anchor: string; internal: boolean }> = [];
      const seen = new Set<string>();
      const originHost = new URL(fetched.finalUrl).hostname;

      $('a[href]').each((_, el) => {
        if (candidateLinks.length >= 15) return;
        const href = $(el).attr('href')?.trim();
        if (
          !href ||
          href.startsWith('#') ||
          href.startsWith('mailto:') ||
          href.startsWith('tel:') ||
          href.toLowerCase().startsWith('javascript:')
        ) {
          return;
        }
        try {
          const abs = new URL(href, fetched.finalUrl);
          if ((abs.protocol === 'http:' || abs.protocol === 'https:') && !seen.has(abs.toString())) {
            seen.add(abs.toString());
            candidateLinks.push({
              url: abs.toString(),
              anchor: $(el).text().replace(/\s+/g, ' ').trim().slice(0, 60) || '(no text)',
              internal: abs.hostname === originHost,
            });
          }
        } catch {
          // skip malformed
        }
      });

      const checked = await Promise.all(
        candidateLinks.map(async (item) => {
          try {
            const r = await safePublicFetch(item.url, {
              method: 'HEAD',
              timeoutMs: 3500,
              maxBytes: 64 * 1024,
              maxRedirects: 3,
            });
            const state =
              r.status >= 200 && r.status < 400
                ? 'ok'
                : r.status === 404 || r.status === 410 || r.status >= 500
                  ? 'broken'
                  : 'unverified';
            return { ...item, httpStatus: r.status, state };
          } catch (err) {
            return {
              ...item,
              httpStatus: null,
              state: 'unverified',
              note: err instanceof Error ? err.message : 'Timeout',
            };
          }
        })
      );

      return {
        finalUrl: fetched.finalUrl,
        sampledCount: checked.length,
        results: checked,
      };
    }

    throw new ToolInspectHttpError(400, 'Unknown inspection mode.');
  } catch (err) {
    if (err instanceof ToolInspectHttpError) throw err;
    throw new ToolInspectHttpError(422, err instanceof Error ? err.message : 'Inspection failed.');
  }
}

export function buildRobotsTxt(origin: string): string {
  const cleanOrigin = origin.replace(/\/$/, '');
  const lines = [
    'User-agent: *',
    'Allow: /',
    ...SUPPORTED_LOCALE_CODES.flatMap((loc) => [`Disallow: /${loc}/dashboard`, `Disallow: /${loc}/audit`]),
    'Disallow: /api/',
    `Sitemap: ${cleanOrigin}/sitemap.xml`,
  ];
  return lines.join('\n');
}

export function buildSitemapXml(origin: string): string {
  const cleanOrigin = origin.replace(/\/$/, '');
  const staticEntries: Array<{ path: string; lastmod: string; freq: string }> = [
    { path: '', lastmod: '2026-12-13', freq: 'weekly' },
    { path: '/checker', lastmod: '2026-12-13', freq: 'weekly' },
    { path: '/tools', lastmod: '2026-12-13', freq: 'weekly' },
    { path: '/pricing', lastmod: '2026-12-13', freq: 'monthly' },
    { path: '/services', lastmod: '2026-12-13', freq: 'monthly' },
    { path: '/blog', lastmod: '2026-12-13', freq: 'weekly' },
    { path: '/about', lastmod: '2026-12-13', freq: 'monthly' },
    { path: '/contact', lastmod: '2026-12-13', freq: 'monthly' },
    { path: '/faq', lastmod: '2026-12-13', freq: 'monthly' },
    { path: '/privacy', lastmod: '2026-12-13', freq: 'yearly' },
    { path: '/terms', lastmod: '2026-12-13', freq: 'yearly' },
    { path: '/cookies', lastmod: '2026-12-13', freq: 'yearly' },
    { path: '/disclaimer', lastmod: '2026-12-13', freq: 'yearly' },
    ...SEO_TOOLS_CATALOG.map((tool) => ({
      path: `/tools/${tool.id}`,
      lastmod: '2026-12-13',
      freq: 'weekly',
    })),
    ...BLOG_CATEGORIES.map((cat) => ({
      path: `/blog/category/${cat.slug}`,
      lastmod: '2026-12-13',
      freq: 'weekly',
    })),
    ...BLOG_ARTICLES.map((article) => ({
      path: `/blog/${article.slug}`,
      lastmod: article.updatedAt,
      freq: 'weekly',
    })),
  ];

  const urlEntries = SUPPORTED_LOCALE_CODES.flatMap((loc) =>
    staticEntries.map((entry) => {
      const full = `${cleanOrigin}/${loc}${entry.path}`;
      return `  <url>\n    <loc>${full}</loc>\n    <lastmod>${entry.lastmod}</lastmod>\n    <changefreq>${entry.freq}</changefreq>\n  </url>`;
    })
  );

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries.join('\n')}\n</urlset>`;
}
