import fs from 'node:fs';
import pathNode from 'node:path';
import { URL } from 'node:url';
import { runFullSeoAudit } from '../../src/lib/seo/analyzer.ts';
import { BacklinkHttpError, runBacklinkVerification } from '../../src/lib/seo/backlinkChecker.ts';
import { runFullBacklinkAnalysis, type BacklinkScope } from '../../src/lib/seo/backlinkDiscovery.ts';
import {
  AdvancedToolHttpError,
  runAiMetaGenerate,
  runDnsLookup,
  runDomainAgeCheck,
  runGoogleAutocomplete,
  runKeywordResearch,
  runKeywordVolumeSignals,
  runPageSpeedCheck,
  runPeopleAlsoAskFinder,
} from '../../src/lib/seo/advancedTools.ts';
import {
  buildRobotsTxt,
  buildSitemapXml,
  inspectSeoToolUrl,
  SUPPORTED_LOCALE_CODES,
  ToolInspectHttpError,
} from '../../src/lib/seo/toolInspector.ts';
import { resolveRouteSeoResult } from '../../src/lib/seo/routeHtmlShell.ts';
import { generateAuditPdfBytes } from '../../src/lib/reports/pdfGenerator.ts';
import { checkRateLimit, isValidEmail, sanitizePlainText } from '../../src/lib/security/rateLimit.ts';
import { validatePublicUrlSyntax } from '../../src/lib/security/ssrf.ts';
import { SEO_TOOLS_CATALOG } from '../../src/content/toolsCatalog.ts';
import { BLOG_ARTICLES } from '../../src/content/blogData.ts';
import { resolveLocaleFromRequestHeaders } from '../../src/i18n/geoLocale.ts';
import type { AuditResult } from '../../src/types/seo.ts';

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

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function getRequestClientIp(req: Request): string {
  const xff = req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return 'unknown';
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

  if (path === '/api/health' && method === 'GET') {
    return jsonResponse({
      status: 'ok',
      service: 'naviseo.org',
      runtime: 'netlify-functions',
      toolsCount: SEO_TOOLS_CATALOG.length,
      blogGuidesCount: BLOG_ARTICLES.length,
      timestamp: new Date().toISOString(),
    });
  }

  if (path === '/api/plans' && method === 'GET') {
    return jsonResponse({
      plans: [
        { id: 'free', label: 'Free Plan', priceEurMonth: 0, maxProjects: 10 },
        { id: 'pro', label: 'Pro Plan', priceEurMonth: 9.99, maxProjects: 100 },
        { id: 'unlimited', label: 'Unlimited Plan', priceEurMonth: 29, maxProjects: null },
      ],
    });
  }

  if (path === '/api/geo-locale' && method === 'GET') {
    const result = resolveLocaleFromRequestHeaders(req.headers);
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
        Vary: 'Accept-Language, CF-IPCountry, X-NF-Country, X-Vercel-IP-Country, X-Country-Code, X-Geo-Country, X-NF-Geo',
      },
    });
  }

  let body: Record<string, unknown> = {};
  if (method === 'POST') {
    try {
      const text = await req.text();
      if (text.trim()) {
        body = JSON.parse(text) as Record<string, unknown>;
      }
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
    }
  }

  const clientIp = getRequestClientIp(req);

  if (path === '/api/audits' && method === 'POST') {
    const rl = checkRateLimit(`audit:${clientIp}`, 25, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonResponse({ error: `Audit rate limit reached. Please try again in ${rl.retryAfterSeconds} seconds.` }, 429);
    }

    const rawUrl = sanitizePlainText(body.url, 2048);
    try {
      validatePublicUrlSyntax(rawUrl);
    } catch (err) {
      return jsonResponse({ error: err instanceof Error ? err.message : 'Invalid URL provided.' }, 400);
    }

    try {
      const result = await runFullSeoAudit(rawUrl);
      return jsonResponse({ audit: result });
    } catch (err) {
      return jsonResponse({ error: err instanceof Error ? err.message : 'Failed to audit target webpage.' }, 422);
    }
  }

  if (path === '/api/tools/inspect' && method === 'POST') {
    const rl = checkRateLimit(`tool:${clientIp}`, 60, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonResponse({ error: `Tool rate limit reached. Retry in ${rl.retryAfterSeconds}s.` }, 429);
    }

    const mode = sanitizePlainText(body.mode, 40);
    const rawUrl = sanitizePlainText(body.url, 2048);
    try {
      const result = await inspectSeoToolUrl(mode, rawUrl);
      return jsonResponse(result);
    } catch (err) {
      if (err instanceof ToolInspectHttpError) {
        return jsonResponse({ error: err.message }, err.status);
      }
      return jsonResponse({ error: err instanceof Error ? err.message : 'Inspection failed.' }, 422);
    }
  }

  if (path === '/api/tools/backlink-check' && method === 'POST') {
    const rl = checkRateLimit(`backlink:${clientIp}`, 15, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonResponse({ error: `Backlink check rate limit reached. Retry in ${rl.retryAfterSeconds}s.` }, 429);
    }

    const targetUrl = sanitizePlainText(body.targetUrl, 2048);
    const rawSources = Array.isArray(body.referringUrls) ? body.referringUrls.slice(0, 25) : [];
    const referringUrls = rawSources.map((u: unknown) => sanitizePlainText(u, 2048)).filter(Boolean);
    const brandTerms = (Array.isArray(body.brandTerms) ? body.brandTerms.slice(0, 12) : [])
      .map((b: unknown) => sanitizePlainText(b, 60))
      .filter(Boolean);
    const keywordTerms = (Array.isArray(body.keywordTerms) ? body.keywordTerms.slice(0, 20) : [])
      .map((k: unknown) => sanitizePlainText(k, 80))
      .filter(Boolean);
    const matchMode = body.matchMode === 'exact_url' ? 'exact_url' : 'domain';
    const includeSubdomains = body.includeSubdomains !== false;

    try {
      const report = await runBacklinkVerification({
        targetUrl,
        referringUrls,
        brandTerms,
        keywordTerms,
        matchMode,
        includeSubdomains,
      });
      return jsonResponse(report);
    } catch (err) {
      if (err instanceof BacklinkHttpError) {
        return jsonResponse({ error: err.message }, err.status);
      }
      return jsonResponse({ error: err instanceof Error ? err.message : 'Backlink verification failed.' }, 422);
    }
  }

  if (path === '/api/tools/backlink-analyze' && method === 'POST') {
    const rl = checkRateLimit(`backlink-analyze:${clientIp}`, 20, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonResponse({ error: `Backlink analysis rate limit reached. Retry in ${rl.retryAfterSeconds}s.` }, 429);
    }

    const targetUrl = sanitizePlainText(body.targetUrl, 2048);
    const rawScope = sanitizePlainText(body.scope, 32);
    const scope: BacklinkScope =
      rawScope === 'exact_url' || rawScope === 'domain_exact' ? rawScope : 'domain_subdomains';
    const rawCustom = Array.isArray(body.customReferringUrls) ? body.customReferringUrls.slice(0, 25) : [];
    const customReferringUrls = rawCustom.map((u: unknown) => sanitizePlainText(u, 2048)).filter(Boolean);
    const brandTerms = (Array.isArray(body.brandTerms) ? body.brandTerms.slice(0, 12) : [])
      .map((b: unknown) => sanitizePlainText(b, 60))
      .filter(Boolean);
    const keywordTerms = (Array.isArray(body.keywordTerms) ? body.keywordTerms.slice(0, 20) : [])
      .map((k: unknown) => sanitizePlainText(k, 80))
      .filter(Boolean);

    try {
      const result = await runFullBacklinkAnalysis({
        targetUrl,
        scope,
        customReferringUrls,
        brandTerms,
        keywordTerms,
      });
      return jsonResponse(result);
    } catch (err) {
      if (err instanceof BacklinkHttpError) {
        return jsonResponse({ error: err.message }, err.status);
      }
      return jsonResponse({ error: err instanceof Error ? err.message : 'Backlink analysis failed.' }, 422);
    }
  }

  const handleAdvErr = (err: unknown, fallback: string) => {
    if (err instanceof AdvancedToolHttpError) {
      return jsonResponse({ error: err.message }, err.status);
    }
    return jsonResponse({ error: err instanceof Error ? err.message : fallback }, 422);
  };

  if ((path === '/api/tools/page-speed' || path === '/api/tools/core-web-vitals') && method === 'POST') {
    const rl = checkRateLimit(`speed:${clientIp}`, 25, 15 * 60 * 1000);
    if (!rl.allowed) return jsonResponse({ error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.` }, 429);
    try {
      const strategy = body.strategy === 'desktop' ? 'desktop' : 'mobile';
      return jsonResponse(await runPageSpeedCheck(typeof body.url === 'string' ? body.url : '', strategy));
    } catch (err) {
      return handleAdvErr(err, 'Performance check failed.');
    }
  }

  if (path === '/api/tools/autocomplete' && method === 'POST') {
    const rl = checkRateLimit(`suggest:${clientIp}`, 40, 15 * 60 * 1000);
    if (!rl.allowed) return jsonResponse({ error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.` }, 429);
    try {
      const mode = body.mode === 'alpha' || body.mode === 'questions' ? body.mode : 'basic';
      return jsonResponse(
        await runGoogleAutocomplete(
          sanitizePlainText(body.seed, 120),
          sanitizePlainText(body.lang, 10) || 'en',
          sanitizePlainText(body.country, 4) || 'us',
          mode
        )
      );
    } catch (err) {
      return handleAdvErr(err, 'Autocomplete lookup failed.');
    }
  }

  if (path === '/api/tools/people-also-ask' && method === 'POST') {
    const rl = checkRateLimit(`paa:${clientIp}`, 30, 15 * 60 * 1000);
    if (!rl.allowed) return jsonResponse({ error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.` }, 429);
    try {
      return jsonResponse(
        await runPeopleAlsoAskFinder(
          sanitizePlainText(body.seed, 120),
          sanitizePlainText(body.lang, 10) || 'en',
          sanitizePlainText(body.country, 4) || 'us'
        )
      );
    } catch (err) {
      return handleAdvErr(err, 'People Also Ask lookup failed.');
    }
  }

  if (path === '/api/tools/keyword-research' && method === 'POST') {
    const rl = checkRateLimit(`kwres:${clientIp}`, 30, 15 * 60 * 1000);
    if (!rl.allowed) return jsonResponse({ error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.` }, 429);
    try {
      return jsonResponse(
        await runKeywordResearch(
          sanitizePlainText(body.seed, 120),
          sanitizePlainText(body.lang, 10) || 'en',
          sanitizePlainText(body.country, 4) || 'us'
        )
      );
    } catch (err) {
      return handleAdvErr(err, 'Keyword research failed.');
    }
  }

  if (path === '/api/tools/keyword-volume' && method === 'POST') {
    const rl = checkRateLimit(`kwvol:${clientIp}`, 30, 15 * 60 * 1000);
    if (!rl.allowed) return jsonResponse({ error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.` }, 429);
    try {
      const keywords = Array.isArray(body.keywords)
        ? body.keywords.slice(0, 12).map((k: unknown) => sanitizePlainText(k, 100)).filter(Boolean)
        : [];
      return jsonResponse(
        await runKeywordVolumeSignals(
          keywords,
          sanitizePlainText(body.lang, 10) || 'en',
          sanitizePlainText(body.country, 4) || 'us'
        )
      );
    } catch (err) {
      return handleAdvErr(err, 'Keyword demand signal check failed.');
    }
  }

  if (path === '/api/tools/dns-lookup' && method === 'POST') {
    const rl = checkRateLimit(`dns:${clientIp}`, 50, 15 * 60 * 1000);
    if (!rl.allowed) return jsonResponse({ error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.` }, 429);
    try {
      return jsonResponse(await runDnsLookup(sanitizePlainText(body.domain, 253)));
    } catch (err) {
      return handleAdvErr(err, 'DNS lookup failed.');
    }
  }

  if (path === '/api/tools/domain-age' && method === 'POST') {
    const rl = checkRateLimit(`rdap:${clientIp}`, 35, 15 * 60 * 1000);
    if (!rl.allowed) return jsonResponse({ error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.` }, 429);
    try {
      return jsonResponse(await runDomainAgeCheck(sanitizePlainText(body.domain, 253)));
    } catch (err) {
      return handleAdvErr(err, 'Domain age check failed.');
    }
  }

  if (path === '/api/tools/ai-meta' && method === 'POST') {
    const rl = checkRateLimit(`aimeta:${clientIp}`, 40, 15 * 60 * 1000);
    if (!rl.allowed) return jsonResponse({ error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.` }, 429);
    try {
      const mode = body.mode === 'description' ? 'description' : 'title';
      const tone =
        body.tone === 'professional' || body.tone === 'friendly' || body.tone === 'technical' ? body.tone : 'direct';
      return jsonResponse(
        await runAiMetaGenerate({
          mode,
          topic: sanitizePlainText(body.topic, 200),
          primaryKeyword: sanitizePlainText(body.primaryKeyword, 120),
          brandName: sanitizePlainText(body.brandName, 80),
          audience: sanitizePlainText(body.audience, 100),
          tone,
          url: typeof body.url === 'string' ? body.url.trim() : '',
        })
      );
    } catch (err) {
      return handleAdvErr(err, 'Meta generation failed.');
    }
  }

  if (path === '/api/reports/pdf' && method === 'POST') {
    const rl = checkRateLimit(`pdf:${clientIp}`, 30, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonResponse({ error: 'Too many PDF requests. Please wait a moment.' }, 429);
    }

    try {
      const auditData = body.audit as AuditResult | undefined;
      if (!auditData || !auditData.finalUrl || !Array.isArray(auditData.categories)) {
        return jsonResponse({ error: 'Valid audit report payload is required.' }, 400);
      }
      const pdfBytes = await generateAuditPdfBytes(auditData);
      const safeHostname = new URL(auditData.finalUrl).hostname.replace(/[^a-zA-Z0-9.-]/g, '_');
      return new Response(pdfBytes.buffer as ArrayBuffer, {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="naviseo-org-${safeHostname}.pdf"`,
        },
      });
    } catch {
      return jsonResponse({ error: 'Unable to generate PDF report.' }, 500);
    }
  }

  if (path === '/api/leads' && method === 'POST') {
    const rl = checkRateLimit(`leads:${clientIp}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonResponse({ error: `Too many submissions. Please retry in ${rl.retryAfterSeconds}s.` }, 429);
    }
    if (body.companyFax && String(body.companyFax).trim().length > 0) {
      return jsonResponse({ ok: true });
    }
    const name = sanitizePlainText(body.name, 100);
    const email = sanitizePlainText(body.email, 254);
    const message = sanitizePlainText(body.message, 2500);
    const consent = Boolean(body.consent);
    const locale = SUPPORTED_LOCALE_CODES.includes(String(body.locale)) ? String(body.locale) : 'en';

    if (name.length < 2) return jsonResponse({ error: 'Please provide your name.' }, 400);
    if (!isValidEmail(email)) return jsonResponse({ error: 'Please provide a valid email address.' }, 400);
    if (message.length < 10) {
      return jsonResponse({ error: 'Please enter a brief message describing your website or goals.' }, 400);
    }
    if (!consent) {
      return jsonResponse({ error: 'Please accept the privacy consent checkbox before submitting.' }, 400);
    }
    return jsonResponse({ ok: true, locale, referenceId: Date.now() }, 201);
  }

  if (path === '/api/newsletter' && method === 'POST') {
    const rl = checkRateLimit(`newsletter:${clientIp}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) return jsonResponse({ error: 'Too many requests.' }, 429);
    const email = sanitizePlainText(body.email, 254);
    if (!isValidEmail(email)) return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
    return jsonResponse({ ok: true, alreadySubscribed: false }, 201);
  }

  if (path.startsWith('/api/auth/') || path.startsWith('/api/dashboard/')) {
    return jsonResponse(
      {
        error:
          'Cloud account storage requires the persistent Node/SQLite runtime. All anonymous SEO audits, PDF downloads, browser history, and all 44 tools work free without signing in.',
      },
      501
    );
  }

  if (path.startsWith('/api/')) {
    return jsonResponse({ error: `API endpoint not found: ${path}` }, 404);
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

  return jsonResponse({ error: `Endpoint not found: ${path}` }, 404);
}
