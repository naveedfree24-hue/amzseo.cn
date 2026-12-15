import { URL } from 'node:url';
import { runFullSeoAudit } from '../../src/lib/seo/analyzer.ts';
import {
  buildRobotsTxt,
  buildSitemapXml,
  inspectSeoToolUrl,
  SUPPORTED_LOCALE_CODES,
  ToolInspectHttpError,
} from '../../src/lib/seo/toolInspector.ts';
import { generateAuditPdfBytes } from '../../src/lib/reports/pdfGenerator.ts';
import { checkRateLimit, isValidEmail, sanitizePlainText } from '../../src/lib/security/rateLimit.ts';
import { validatePublicUrlSyntax } from '../../src/lib/security/ssrf.ts';
import { SEO_TOOLS_CATALOG } from '../../src/content/toolsCatalog.ts';
import { BLOG_ARTICLES } from '../../src/content/blogData.ts';
import type { AuditResult } from '../../src/types/seo.ts';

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

export default async function handler(req: Request): Promise<Response> {
  const reqUrl = new URL(req.url);
  const path = reqUrl.pathname.replace(/^\/\.netlify\/functions\/api/, '') || '/';
  const method = req.method.toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  if (path === '/robots.txt' && method === 'GET') {
    const origin = process.env.URL || process.env.APP_URL || reqUrl.origin;
    return new Response(buildRobotsTxt(origin), {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  if (path === '/sitemap.xml' && method === 'GET') {
    const origin = process.env.URL || process.env.APP_URL || reqUrl.origin;
    return new Response(buildSitemapXml(origin), {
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
          'Cloud account storage requires the persistent Node/SQLite runtime. All anonymous SEO audits, PDF downloads, browser history, and all 31 tools work free without signing in.',
      },
      501
    );
  }

  return jsonResponse({ error: `API endpoint not found: ${path}` }, 404);
}
