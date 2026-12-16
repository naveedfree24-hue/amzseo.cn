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
      const explicitXml = /\.xml(\?.*)?$/i.test(parsedUrl.pathname + parsedUrl.search);
      const candidates: Array<{ url: string; source: string }> = explicitXml
        ? [{ url: parsedUrl.toString(), source: 'direct' }]
        : [
            { url: `${parsedUrl.origin}/sitemap.xml`, source: '/sitemap.xml' },
            { url: `${parsedUrl.origin}/sitemap_index.xml`, source: '/sitemap_index.xml' },
            { url: `${parsedUrl.origin}/wp-sitemap.xml`, source: '/wp-sitemap.xml' },
          ];

      if (!explicitXml) {
        try {
          const robotsRes = await safePublicFetch(`${parsedUrl.origin}/robots.txt`, {
            method: 'GET',
            timeoutMs: 4000,
            maxBytes: 256 * 1024,
            maxRedirects: 3,
            allowedContentTypes: ['text/plain', 'text/html'],
          });
          if (robotsRes.status < 400 && !robotsRes.contentType.includes('text/html')) {
            const declared = robotsRes.bodyText
              .split(/\r?\n/)
              .filter((l) => /^sitemap:/i.test(l.trim()))
              .map((l) => l.trim().replace(/^sitemap:\s*/i, ''))
              .filter((u) => /^https?:\/\//i.test(u));
            for (const u of declared.reverse()) {
              if (!candidates.some((c) => c.url === u)) {
                candidates.unshift({ url: u, source: 'robots.txt' });
              }
            }
          }
        } catch {
          // ignore robots lookup errors during sitemap discovery
        }
      }

      let resolvedFetched: Awaited<ReturnType<typeof safePublicFetch>> | null = null;
      let resolvedSource = 'direct';
      let lastStatus = 404;
      let lastUrl = candidates[0]?.url || parsedUrl.toString();

      for (const cand of candidates) {
        try {
          const fetched = await safePublicFetch(cand.url, {
            method: 'GET',
            timeoutMs: 7000,
            maxBytes: 2048 * 1024,
            maxRedirects: 3,
            allowedContentTypes: ['xml', 'text/plain', 'text/html'],
            acceptHeader: 'application/xml,text/xml,*/*;q=0.5',
          });
          lastStatus = fetched.status;
          lastUrl = fetched.finalUrl;
          const looksXml =
            fetched.status < 400 &&
            (fetched.contentType.includes('xml') || /^\s*(<\?xml|<urlset|<sitemapindex)/i.test(fetched.bodyText));
          if (looksXml) {
            resolvedFetched = fetched;
            resolvedSource = cand.source;
            break;
          }
        } catch {
          // try next candidate
        }
      }

      if (!resolvedFetched) {
        throw new ToolInspectHttpError(
          422,
          `No XML sitemap found at ${lastUrl} (HTTP ${lastStatus}). Try entering a direct .xml sitemap URL or verify robots.txt declares a Sitemap line.`
        );
      }

      const $ = cheerio.load(resolvedFetched.bodyText, { xmlMode: true });
      const locs: string[] = [];
      $('url > loc, sitemap > loc').each((_, el) => {
        if (locs.length < 150) locs.push($(el).text().trim());
      });
      const totalUrlsParsed = $('url > loc, sitemap > loc').length;
      if (totalUrlsParsed === 0 && resolvedFetched.contentType.includes('text/html')) {
        throw new ToolInspectHttpError(
          422,
          `Expected XML sitemap at ${resolvedFetched.finalUrl}, but server returned an HTML page (HTTP ${resolvedFetched.status}).`
        );
      }
      const isSitemapIndex = $('sitemapindex').length > 0;
      return {
        url: resolvedFetched.finalUrl,
        status: resolvedFetched.status,
        discoveredVia: resolvedSource,
        isSitemapIndex,
        totalUrlsParsed,
        urls: locs,
        rawPreview: resolvedFetched.bodyText.slice(0, 8000),
      };
    }

    if (mode === 'redirects') {
      const fetched = await safePublicFetch(parsedUrl.toString(), {
        method: 'GET',
        timeoutMs: 8000,
        maxBytes: 512 * 1024,
        truncateOnMaxBytes: true,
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

    if (mode === 'headers') {
      let fetched;
      try {
        fetched = await safePublicFetch(parsedUrl.toString(), {
          method: 'HEAD',
          timeoutMs: 7000,
          maxBytes: 64 * 1024,
          maxRedirects: 6,
        });
        if (fetched.status === 400 || fetched.status === 403 || fetched.status === 405 || fetched.status === 501) {
          fetched = await safePublicFetch(parsedUrl.toString(), {
            method: 'GET',
            timeoutMs: 8000,
            maxBytes: 1024 * 1024,
            truncateOnMaxBytes: true,
            maxRedirects: 6,
          });
        }
      } catch {
        fetched = await safePublicFetch(parsedUrl.toString(), {
          method: 'GET',
          timeoutMs: 8000,
          maxBytes: 1024 * 1024,
          truncateOnMaxBytes: true,
          maxRedirects: 6,
        });
      }
      const botBlocked = Boolean(
        (fetched.headers['cf-mitigated'] || '').toLowerCase().includes('challenge') ||
          (fetched.status === 403 && /just a moment|attention required/i.test(fetched.bodyText.slice(0, 2000)))
      );
      return {
        requestedUrl: parsedUrl.toString(),
        finalUrl: fetched.finalUrl,
        status: fetched.status,
        responseTimeMs: fetched.responseTimeMs,
        hops: fetched.redirects,
        botBlocked,
        headers: fetched.headers,
      };
    }

    if (mode === 'page_tags' || mode === 'broken_links' || mode === 'links') {
      const fetched = await safePublicFetch(parsedUrl.toString(), {
        method: 'GET',
        timeoutMs: 9500,
        maxBytes: 3072 * 1024,
        truncateOnMaxBytes: true,
        maxRedirects: 5,
        allowedContentTypes: ['text/html', 'application/xhtml+xml'],
      });
      const botBlocked = Boolean(
        (fetched.headers['cf-mitigated'] || '').toLowerCase().includes('challenge') ||
          (fetched.status === 403 && /just a moment|attention required|enable javascript and cookies/i.test(fetched.bodyText.slice(0, 2500)))
      );
      const $ = cheerio.load(fetched.bodyText);

      if (mode === 'page_tags') {
        const title = $('head > title').first().text().trim() || '';
        const description = $('meta[name="description" i]').first().attr('content')?.trim() || '';
        const canonical = $('link[rel~="canonical" i]').first().attr('href')?.trim() || '';
        let resolvedCanonical = '';
        if (canonical) {
          try {
            resolvedCanonical = new URL(canonical, fetched.finalUrl).toString();
          } catch {
            resolvedCanonical = canonical;
          }
        }
        const h1s = $('h1').map((_, el) => $(el).text().replace(/\s+/g, ' ').trim()).get();
        const headings = $('h1, h2, h3, h4, h5, h6')
          .map((_, el) => ({
            level: el.tagName.toUpperCase(),
            text: $(el).text().replace(/\s+/g, ' ').trim(),
          }))
          .get()
          .filter((h) => h.text.length > 0)
          .slice(0, 120);
        const hreflangs = $('link[rel="alternate" i][hreflang]')
          .map((_, el) => ({
            hreflang: $(el).attr('hreflang')?.trim() || '',
            href: $(el).attr('href')?.trim() || '',
          }))
          .get()
          .slice(0, 80);
        const ogImageRaw =
          $('meta[property="og:image" i]').first().attr('content')?.trim() ||
          $('meta[name="twitter:image" i]').first().attr('content')?.trim() ||
          '';
        let resolvedOgImage = '';
        if (ogImageRaw) {
          try {
            resolvedOgImage = new URL(ogImageRaw, fetched.finalUrl).toString();
          } catch {
            resolvedOgImage = ogImageRaw;
          }
        }
        const og = {
          title:
            $('meta[property="og:title" i]').first().attr('content')?.trim() ||
            $('meta[name="twitter:title" i]').first().attr('content')?.trim() ||
            '',
          description:
            $('meta[property="og:description" i]').first().attr('content')?.trim() ||
            $('meta[name="twitter:description" i]').first().attr('content')?.trim() ||
            '',
          image: ogImageRaw,
          url: $('meta[property="og:url" i]').first().attr('content')?.trim() || '',
          type: $('meta[property="og:type" i]').first().attr('content')?.trim() || '',
        };
        const images = $('img')
          .slice(0, 50)
          .map((_, el) => ({
            src: $(el).attr('src') || $(el).attr('data-src') || '',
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
          botBlocked,
          title,
          description,
          canonical,
          resolvedCanonical,
          robotsMeta: $('meta[name="robots" i]').first().attr('content')?.trim() || '',
          googlebotMeta: $('meta[name="googlebot" i]').first().attr('content')?.trim() || '',
          xRobotsTag: fetched.headers['x-robots-tag'] || '',
          viewport: $('meta[name="viewport" i]').first().attr('content')?.trim() || '',
          htmlLang: $('html').attr('lang')?.trim() || '',
          charset: $('meta[charset]').attr('charset')?.trim() || '',
          h1s,
          headings,
          hreflangs,
          og,
          resolvedOgImage,
          images,
          jsonLd,
        };
      }

      if (mode === 'links') {
        const links: Array<{
          url: string;
          anchor: string;
          internal: boolean;
          rel: string;
          isNofollow: boolean;
          targetBlank: boolean;
        }> = [];
        const seen = new Set<string>();
        const originHost = new URL(fetched.finalUrl).hostname;
        let internalCount = 0;
        let externalCount = 0;
        let nofollowCount = 0;

        $('a[href]').each((_, el) => {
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
              const isInternal = abs.hostname === originHost;
              const rel = ($(el).attr('rel') || '').trim();
              const isNofollow = /\bnofollow\b/i.test(rel);
              if (isInternal) internalCount++;
              else externalCount++;
              if (isNofollow) nofollowCount++;
              if (links.length < 80) {
                links.push({
                  url: abs.toString(),
                  anchor: $(el).text().replace(/\s+/g, ' ').trim().slice(0, 80) || '(no anchor text)',
                  internal: isInternal,
                  rel,
                  isNofollow,
                  targetBlank: ($(el).attr('target') || '').toLowerCase() === '_blank',
                });
              }
            }
          } catch {
            // skip malformed href
          }
        });

        return {
          finalUrl: fetched.finalUrl,
          status: fetched.status,
          botBlocked,
          totalUniqueLinks: seen.size,
          internalCount,
          externalCount,
          nofollowCount,
          links,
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

      const classifyStatus = (status: number) =>
        status >= 200 && status < 400
          ? 'ok'
          : status === 404 || status === 410 || status >= 500
            ? 'broken'
            : 'unverified';

      const checked = await Promise.all(
        candidateLinks.map(async (item) => {
          try {
            let r = await safePublicFetch(item.url, {
              method: 'HEAD',
              timeoutMs: 3500,
              maxBytes: 32 * 1024,
              maxRedirects: 3,
            });
            if (r.status === 403 || r.status === 405 || r.status === 501) {
              try {
                r = await safePublicFetch(item.url, {
                  method: 'GET',
                  timeoutMs: 4000,
                  maxBytes: 64 * 1024,
                  maxRedirects: 3,
                });
              } catch {
                // keep HEAD response if GET fails or exceeds size
              }
            }
            return { ...item, httpStatus: r.status, state: classifyStatus(r.status) };
          } catch {
            try {
              const g = await safePublicFetch(item.url, {
                method: 'GET',
                timeoutMs: 4000,
                maxBytes: 64 * 1024,
                maxRedirects: 3,
              });
              return { ...item, httpStatus: g.status, state: classifyStatus(g.status) };
            } catch (err) {
              const msg = err instanceof Error ? err.message : 'Timeout';
              // Response exceeded maxBytes means target served >64KB cleanly with HTTP 200
              if (msg.includes('exceeded maximum allowed size')) {
                return { ...item, httpStatus: 200, state: 'ok' };
              }
              return {
                ...item,
                httpStatus: null,
                state: 'unverified',
                note: msg,
              };
            }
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
  const privatePaths = [
    ...SUPPORTED_LOCALE_CODES.flatMap((loc) => [`Disallow: /${loc}/dashboard`, `Disallow: /${loc}/audit`]),
    'Disallow: /api/',
  ];
  const makeAgentBlock = (agent: string) => [
    `User-agent: ${agent}`,
    'Allow: /',
    ...privatePaths,
  ];

  const lines = [
    '# naviseo.org crawler access rules',
    '# Static JS, CSS, image, and font assets remain open for full rendering.',
    '',
    ...makeAgentBlock('Googlebot'),
    '',
    ...makeAgentBlock('Bingbot'),
    '',
    ...makeAgentBlock('OAI-SearchBot'),
    '',
    ...makeAgentBlock('ChatGPT-User'),
    '',
    ...makeAgentBlock('PerplexityBot'),
    '',
    '# AI training crawler policy (explicitly separated from search discovery)',
    ...makeAgentBlock('GPTBot'),
    '',
    ...makeAgentBlock('*'),
    '',
    `Sitemap: ${cleanOrigin}/sitemap.xml`,
  ];
  return lines.join('\n');
}

function escapeXml(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildSitemapXml(origin: string): string {
  const cleanOrigin = origin.replace(/\/$/, '');

  // Core UI pages are translated across all 24 locale dictionaries
  const multilingualCorePaths: Array<{ path: string; lastmod: string; freq: string }> = [
    { path: '', lastmod: '2026-12-15', freq: 'weekly' },
    { path: '/checker', lastmod: '2026-12-15', freq: 'weekly' },
    { path: '/tools', lastmod: '2026-12-15', freq: 'weekly' },
    { path: '/pricing', lastmod: '2026-12-15', freq: 'monthly' },
    { path: '/services', lastmod: '2026-12-15', freq: 'monthly' },
    { path: '/about', lastmod: '2026-12-15', freq: 'monthly' },
    { path: '/contact', lastmod: '2026-12-15', freq: 'monthly' },
    { path: '/faq', lastmod: '2026-12-15', freq: 'monthly' },
  ];

  // English & French editorial pages (dedicated EN/FR titles & descriptions)
  const bilingualPaths: Array<{ path: string; lastmod: string; freq: string }> = [
    { path: '/blog', lastmod: '2026-12-15', freq: 'weekly' },
    ...SEO_TOOLS_CATALOG.map((tool) => ({
      path: `/tools/${tool.id}`,
      lastmod: '2026-12-15',
      freq: 'weekly',
    })),
    ...BLOG_CATEGORIES.map((cat) => ({
      path: `/blog/category/${cat.slug}`,
      lastmod: '2026-12-15',
      freq: 'weekly',
    })),
    ...BLOG_ARTICLES.map((article) => ({
      path: `/blog/${article.slug}`,
      lastmod: article.updatedAt,
      freq: 'weekly',
    })),
  ];

  // Canonical legal/trust pages
  const englishOnlyPaths: Array<{ path: string; lastmod: string; freq: string }> = [
    { path: '/privacy', lastmod: '2026-12-15', freq: 'yearly' },
    { path: '/terms', lastmod: '2026-12-15', freq: 'yearly' },
    { path: '/cookies', lastmod: '2026-12-15', freq: 'yearly' },
    { path: '/disclaimer', lastmod: '2026-12-15', freq: 'yearly' },
  ];

  const urlBlocks: string[] = [];

  // 1. All 24 locales for core translated pages with xhtml:link hreflang alternates
  for (const entry of multilingualCorePaths) {
    const alternates = [
      ...SUPPORTED_LOCALE_CODES.map(
        (altLoc) =>
          `    <xhtml:link rel="alternate" hreflang="${altLoc}" href="${escapeXml(`${cleanOrigin}/${altLoc}${entry.path}`)}" />`
      ),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(`${cleanOrigin}/en${entry.path}`)}" />`,
    ].join('\n');

    for (const loc of SUPPORTED_LOCALE_CODES) {
      const full = `${cleanOrigin}/${loc}${entry.path}`;
      urlBlocks.push(
        `  <url>\n    <loc>${escapeXml(full)}</loc>\n    <lastmod>${entry.lastmod}</lastmod>\n    <changefreq>${entry.freq}</changefreq>\n${alternates}\n  </url>`
      );
    }
  }

  // 2. Bilingual (en + fr) entries for Tools, Blog Index, Categories & 69 Guides
  for (const entry of bilingualPaths) {
    const alternates = [
      `    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(`${cleanOrigin}/en${entry.path}`)}" />`,
      `    <xhtml:link rel="alternate" hreflang="fr" href="${escapeXml(`${cleanOrigin}/fr${entry.path}`)}" />`,
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(`${cleanOrigin}/en${entry.path}`)}" />`,
    ].join('\n');

    for (const loc of ['en', 'fr'] as const) {
      const full = `${cleanOrigin}/${loc}${entry.path}`;
      urlBlocks.push(
        `  <url>\n    <loc>${escapeXml(full)}</loc>\n    <lastmod>${entry.lastmod}</lastmod>\n    <changefreq>${entry.freq}</changefreq>\n${alternates}\n  </url>`
      );
    }
  }

  // 3. English canonical legal pages
  for (const entry of englishOnlyPaths) {
    const full = `${cleanOrigin}/en${entry.path}`;
    urlBlocks.push(
      `  <url>\n    <loc>${escapeXml(full)}</loc>\n    <lastmod>${entry.lastmod}</lastmod>\n    <changefreq>${entry.freq}</changefreq>\n  </url>`
    );
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urlBlocks.join('\n')}\n</urlset>`;
}
