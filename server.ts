import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import { URL } from 'node:url';
import {
  authenticateUser,
  createSession,
  createUser,
  createUserProject,
  deleteSession,
  deleteUserAudit,
  deleteUserAccount,
  deleteUserProject,
  deleteUserSiteAudit,
  exportUserData,
  getDb,
  getPlanSpec,
  getUserAuditById,
  getUserSiteAuditById,
  getUserBySessionToken,
  getUserProjectCount,
  LIST_WORKSPACE_PLANS,
  listUserAudits,
  listUserProjects,
  listUserSiteAudits,
  PlanQuotaError,
  saveAuditRecord,
  saveSiteAuditRecord,
  saveLeadEnquiry,
  saveNewsletterSubscriber,
  updateUserPlan,
} from './src/lib/database/db.ts';
import { runFullSeoAudit } from './src/lib/seo/analyzer.ts';
import { BacklinkHttpError, runBacklinkVerification } from './src/lib/seo/backlinkChecker.ts';
import { runFullBacklinkAnalysis, type BacklinkScope } from './src/lib/seo/backlinkDiscovery.ts';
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
} from './src/lib/seo/advancedTools.ts';
import { generateAuditPdfBytes } from './src/lib/reports/pdfGenerator.ts';
import { generateSiteAuditPdfBytes } from './src/lib/reports/siteAuditPdfGenerator.ts';
import { runSiteAudit } from './src/lib/seo/siteCrawler.ts';
import type { SiteAuditResult } from './src/types/siteAudit.ts';
import { checkRateLimit, isValidEmail, sanitizePlainText } from './src/lib/security/rateLimit.ts';
import { safePublicFetch, validatePublicUrlSyntax } from './src/lib/security/ssrf.ts';
import { SEO_TOOLS_CATALOG } from './src/content/toolsCatalog.ts';
import { BLOG_ARTICLES, BLOG_CATEGORIES } from './src/content/blogData.ts';
import {
  buildRobotsTxt,
  buildSitemapXml,
  inspectSeoToolUrl,
  SUPPORTED_LOCALE_CODES,
  ToolInspectHttpError,
} from './src/lib/seo/toolInspector.ts';
import { resolveRouteSeoResult } from './src/lib/seo/routeHtmlShell.ts';
import { resolveLocaleFromRequestHeaders } from './src/i18n/geoLocale.ts';
import type { AuditResult, UserProfile } from './src/types/seo.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const SUPPORTED_LOCALES = [
  'en', 'fr', 'es', 'de', 'it', 'pt', 'nl', 'tr',
  'ar', 'ur', 'pa', 'hi', 'bn', 'zh', 'ja', 'ko',
  'pl', 'ru', 'uk', 'id', 'vi', 'th', 'sv', 'el',
];

interface AuthedRequest extends Request {
  user?: UserProfile;
  bearerToken?: string;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length >= 32 ? token : null;
}

async function startServer() {
  const app = express();
  const db = getDb();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  // Baseline security headers (compatible with AI Studio iframe embedding)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    res.setHeader('X-XSS-Protection', '0');
    next();
  });

  // Always serve portfolio, blog, and uploaded media assets in both dev and production
  app.use('/assets', express.static(path.resolve(__dirname, 'public', 'assets')));
  app.use('/src/assets', express.static(path.resolve(__dirname, 'src', 'assets')));

  // Optional auth attachment
  app.use((req: AuthedRequest, _res: Response, next: NextFunction) => {
    const token = extractBearerToken(req);
    if (token) {
      const user = getUserBySessionToken(db, token);
      if (user) {
        req.user = user;
        req.bearerToken = token;
      }
    }
    next();
  });

  const requireAuth = (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    next();
  };

  // Health endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'naviseo.org',
      toolsCount: SEO_TOOLS_CATALOG.length,
      blogGuidesCount: BLOG_ARTICLES.length,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/plans', (_req: Request, res: Response) => {
    res.json({ plans: LIST_WORKSPACE_PLANS });
  });

  app.get('/api/geo-locale', (req: Request, res: Response) => {
    const result = resolveLocaleFromRequestHeaders(req.headers);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader(
      'Vary',
      'Accept-Language, CF-IPCountry, X-NF-Country, X-Vercel-IP-Country, X-Country-Code, X-Geo-Country, X-NF-Geo'
    );
    res.json(result);
  });

  // Auth routes
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`auth:${ip}`, 15, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: `Too many requests. Retry in ${rl.retryAfterSeconds}s.` });
      return;
    }

    const name = sanitizePlainText(req.body?.name, 80);
    const email = sanitizePlainText(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    try {
      const user = createUser(db, name, email, password);
      const token = createSession(db, user.id);
      res.status(201).json({ user, token });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('unique')) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }
      res.status(500).json({ error: 'Failed to create account.' });
    }
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`auth:${ip}`, 20, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: `Too many login attempts. Retry in ${rl.retryAfterSeconds}s.` });
      return;
    }

    const email = sanitizePlainText(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = authenticateUser(db, email, password);
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = createSession(db, user.id);
    res.json({ user, token });
  });

  app.get('/api/auth/me', (req: AuthedRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Not signed in.' });
      return;
    }
    res.json({ user: req.user });
  });

  app.post('/api/auth/logout', (req: AuthedRequest, res: Response) => {
    if (req.bearerToken) {
      deleteSession(db, req.bearerToken);
    }
    res.json({ ok: true });
  });

  // Main SEO Audit endpoint (anonymous allowed; rate-limited + SSRF-hardened)
  app.post('/api/audits', async (req: AuthedRequest, res: Response) => {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`audit:${ip}`, 25, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({
        error: `Audit rate limit reached. Please try again in ${rl.retryAfterSeconds} seconds.`,
      });
      return;
    }

    const rawUrl = sanitizePlainText(req.body?.url, 2048);
    const projectId = typeof req.body?.projectId === 'number' ? req.body.projectId : null;

    try {
      validatePublicUrlSyntax(rawUrl);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid URL provided.' });
      return;
    }

    try {
      const result = await runFullSeoAudit(rawUrl);
      if (req.user) {
        saveAuditRecord(db, result, req.user.id, projectId);
      }
      res.json({ audit: result });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to audit target webpage.';
      res.status(422).json({ error: message });
    }
  });

  // Naviseo 2.0 Module A — Multi-page Site Audit (JSON & streaming NDJSON)
  app.post('/api/site-audit', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`siteaudit:${ip}`, 15, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: `Site audit rate limit reached. Retry in ${rl.retryAfterSeconds}s.` });
      return;
    }

    const rawUrl = sanitizePlainText(req.body?.url, 2048);
    const maxPages = typeof req.body?.maxPages === 'number' ? req.body.maxPages : undefined;
    const skipCache = Boolean(req.body?.skipCache);
    try {
      validatePublicUrlSyntax(rawUrl);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid URL provided.' });
      return;
    }

    try {
      const result = await runSiteAudit({ url: rawUrl, maxPages, runtime: 'node', skipCache });
      res.json({ siteAudit: result });
    } catch (err) {
      res.status(422).json({ error: err instanceof Error ? err.message : 'Site audit failed.' });
    }
  });

  app.post('/api/site-audit/stream', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`siteaudit:${ip}`, 15, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: `Site audit rate limit reached. Retry in ${rl.retryAfterSeconds}s.` });
      return;
    }

    const rawUrl = sanitizePlainText(req.body?.url, 2048);
    const maxPages = typeof req.body?.maxPages === 'number' ? req.body.maxPages : undefined;
    const skipCache = Boolean(req.body?.skipCache);
    try {
      validatePublicUrlSyntax(rawUrl);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid URL provided.' });
      return;
    }

    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const writeEvent = (ev: unknown) => {
      if (!res.writableEnded) {
        res.write(`${JSON.stringify(ev)}\n`);
      }
    };

    try {
      await runSiteAudit({
        url: rawUrl,
        maxPages,
        runtime: 'node',
        skipCache,
        onProgress: (ev) => writeEvent(ev),
      });
    } catch (err) {
      writeEvent({ type: 'error', message: err instanceof Error ? err.message : 'Site audit failed.' });
    } finally {
      if (!res.writableEnded) res.end();
    }
  });

  app.post('/api/reports/site-audit-pdf', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`pdf:${ip}`, 25, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: 'Too many PDF requests. Please wait a moment.' });
      return;
    }
    try {
      const siteAudit = req.body?.siteAudit as SiteAuditResult | undefined;
      if (!siteAudit || !siteAudit.domain || !Array.isArray(siteAudit.pages)) {
        res.status(400).json({ error: 'Valid site audit payload is required.' });
        return;
      }
      const pdfBytes = await generateSiteAuditPdfBytes(siteAudit);
      const safeDomain = siteAudit.domain.replace(/[^a-zA-Z0-9.-]/g, '_');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="naviseo-site-audit-${safeDomain}.pdf"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(Buffer.from(pdfBytes));
    } catch {
      res.status(500).json({ error: 'Unable to generate site audit PDF.' });
    }
  });

  // Generate PDF on server from submitted AuditResult or saved audit id
  app.post('/api/reports/pdf', async (req: AuthedRequest, res: Response) => {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`pdf:${ip}`, 30, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: 'Too many PDF requests. Please wait a moment.' });
      return;
    }

    try {
      let auditData: AuditResult | null = null;
      if (typeof req.body?.auditId === 'string' && req.user) {
        auditData = getUserAuditById(db, req.body.auditId, req.user.id);
      } else if (req.body?.audit && typeof req.body.audit === 'object') {
        auditData = req.body.audit as AuditResult;
      }

      if (!auditData || !auditData.finalUrl || !Array.isArray(auditData.categories)) {
        res.status(400).json({ error: 'Valid audit report payload is required.' });
        return;
      }

      const pdfBytes = await generateAuditPdfBytes(auditData);
      const safeHostname = new URL(auditData.finalUrl).hostname.replace(/[^a-zA-Z0-9.-]/g, '_');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="naviseo-org-${safeHostname}.pdf"`);
      res.send(Buffer.from(pdfBytes));
    } catch {
      res.status(500).json({ error: 'Unable to generate PDF report.' });
    }
  });

  // SSRF-safe server-side fetcher for standalone SEO Tools (robots.txt, sitemap.xml, redirects, broken links, HTML tags)
  app.post('/api/tools/inspect', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`tool:${ip}`, 60, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: `Tool rate limit reached. Retry in ${rl.retryAfterSeconds}s.` });
      return;
    }

    const mode = sanitizePlainText(req.body?.mode, 40);
    const rawUrl = sanitizePlainText(req.body?.url, 2048);

    try {
      const result = await inspectSeoToolUrl(mode, rawUrl);
      res.json(result);
    } catch (err) {
      if (err instanceof ToolInspectHttpError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(422).json({ error: err instanceof Error ? err.message : 'Inspection failed.' });
    }
  });

  // Backlink Checker & Live Verifier endpoint (rate-limited + SSRF-hardened batch worker)
  app.post('/api/tools/backlink-check', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`backlink:${ip}`, 15, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: `Backlink check rate limit reached. Retry in ${rl.retryAfterSeconds}s.` });
      return;
    }

    const targetUrl = sanitizePlainText(req.body?.targetUrl, 2048);
    const rawSources = Array.isArray(req.body?.referringUrls) ? req.body.referringUrls.slice(0, 25) : [];
    const referringUrls = rawSources.map((u: unknown) => sanitizePlainText(u, 2048)).filter(Boolean);
    const brandTerms = (Array.isArray(req.body?.brandTerms) ? req.body.brandTerms.slice(0, 12) : [])
      .map((b: unknown) => sanitizePlainText(b, 60))
      .filter(Boolean);
    const keywordTerms = (Array.isArray(req.body?.keywordTerms) ? req.body.keywordTerms.slice(0, 20) : [])
      .map((k: unknown) => sanitizePlainText(k, 80))
      .filter(Boolean);
    const matchMode = req.body?.matchMode === 'exact_url' ? 'exact_url' : 'domain';
    const includeSubdomains = req.body?.includeSubdomains !== false;

    try {
      const report = await runBacklinkVerification({
        targetUrl,
        referringUrls,
        brandTerms,
        keywordTerms,
        matchMode,
        includeSubdomains,
      });
      res.json(report);
    } catch (err) {
      if (err instanceof BacklinkHttpError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(422).json({ error: err instanceof Error ? err.message : 'Backlink verification failed.' });
    }
  });

  // Full instant Backlink Analysis (public discovery + live HTML verification + unique IPs + readiness)
  app.post('/api/tools/backlink-analyze', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`backlink-analyze:${ip}`, 20, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: `Backlink analysis rate limit reached. Retry in ${rl.retryAfterSeconds}s.` });
      return;
    }

    const targetUrl = sanitizePlainText(req.body?.targetUrl, 2048);
    const rawScope = sanitizePlainText(req.body?.scope, 32);
    const scope: BacklinkScope =
      rawScope === 'exact_url' || rawScope === 'domain_exact' ? rawScope : 'domain_subdomains';
    const rawCustom = Array.isArray(req.body?.customReferringUrls) ? req.body.customReferringUrls.slice(0, 25) : [];
    const customReferringUrls = rawCustom.map((u: unknown) => sanitizePlainText(u, 2048)).filter(Boolean);
    const brandTerms = (Array.isArray(req.body?.brandTerms) ? req.body.brandTerms.slice(0, 12) : [])
      .map((b: unknown) => sanitizePlainText(b, 60))
      .filter(Boolean);
    const keywordTerms = (Array.isArray(req.body?.keywordTerms) ? req.body.keywordTerms.slice(0, 20) : [])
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
      res.json(result);
    } catch (err) {
      if (err instanceof BacklinkHttpError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(422).json({ error: err instanceof Error ? err.message : 'Backlink analysis failed.' });
    }
  });

  // New 12-tool suite live API routes
  const handleAdvancedError = (res: Response, err: unknown, fallback: string) => {
    if (err instanceof AdvancedToolHttpError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    res.status(422).json({ error: err instanceof Error ? err.message : fallback });
  };

  app.post('/api/tools/page-speed', async (req: Request, res: Response) => {
    const rl = checkRateLimit(`speed:${getClientIp(req)}`, 25, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.` });
      return;
    }
    try {
      const strategy = req.body?.strategy === 'desktop' ? 'desktop' : 'mobile';
      const result = await runPageSpeedCheck(typeof req.body?.url === 'string' ? req.body.url : '', strategy);
      res.json(result);
    } catch (err) {
      handleAdvancedError(res, err, 'Page speed check failed.');
    }
  });

  app.post('/api/tools/core-web-vitals', async (req: Request, res: Response) => {
    const rl = checkRateLimit(`cwv:${getClientIp(req)}`, 25, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.` });
      return;
    }
    try {
      const strategy = req.body?.strategy === 'desktop' ? 'desktop' : 'mobile';
      const result = await runPageSpeedCheck(typeof req.body?.url === 'string' ? req.body.url : '', strategy);
      res.json(result);
    } catch (err) {
      handleAdvancedError(res, err, 'Core Web Vitals check failed.');
    }
  });

  app.post('/api/tools/autocomplete', async (req: Request, res: Response) => {
    const rl = checkRateLimit(`suggest:${getClientIp(req)}`, 40, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.` });
      return;
    }
    try {
      const mode = req.body?.mode === 'alpha' || req.body?.mode === 'questions' ? req.body.mode : 'basic';
      const result = await runGoogleAutocomplete(
        sanitizePlainText(req.body?.seed, 120),
        sanitizePlainText(req.body?.lang, 10) || 'en',
        sanitizePlainText(req.body?.country, 4) || 'us',
        mode
      );
      res.json(result);
    } catch (err) {
      handleAdvancedError(res, err, 'Autocomplete lookup failed.');
    }
  });

  app.post('/api/tools/people-also-ask', async (req: Request, res: Response) => {
    const rl = checkRateLimit(`paa:${getClientIp(req)}`, 30, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.` });
      return;
    }
    try {
      const result = await runPeopleAlsoAskFinder(
        sanitizePlainText(req.body?.seed, 120),
        sanitizePlainText(req.body?.lang, 10) || 'en',
        sanitizePlainText(req.body?.country, 4) || 'us'
      );
      res.json(result);
    } catch (err) {
      handleAdvancedError(res, err, 'People Also Ask lookup failed.');
    }
  });

  app.post('/api/tools/keyword-research', async (req: Request, res: Response) => {
    const rl = checkRateLimit(`kwres:${getClientIp(req)}`, 30, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.` });
      return;
    }
    try {
      const result = await runKeywordResearch(
        sanitizePlainText(req.body?.seed, 120),
        sanitizePlainText(req.body?.lang, 10) || 'en',
        sanitizePlainText(req.body?.country, 4) || 'us'
      );
      res.json(result);
    } catch (err) {
      handleAdvancedError(res, err, 'Keyword research failed.');
    }
  });

  app.post('/api/tools/keyword-volume', async (req: Request, res: Response) => {
    const rl = checkRateLimit(`kwvol:${getClientIp(req)}`, 30, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.` });
      return;
    }
    try {
      const keywords = Array.isArray(req.body?.keywords)
        ? req.body.keywords.slice(0, 12).map((k: unknown) => sanitizePlainText(k, 100)).filter(Boolean)
        : [];
      const result = await runKeywordVolumeSignals(
        keywords,
        sanitizePlainText(req.body?.lang, 10) || 'en',
        sanitizePlainText(req.body?.country, 4) || 'us'
      );
      res.json(result);
    } catch (err) {
      handleAdvancedError(res, err, 'Keyword demand signal check failed.');
    }
  });

  app.post('/api/tools/dns-lookup', async (req: Request, res: Response) => {
    const rl = checkRateLimit(`dns:${getClientIp(req)}`, 50, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.` });
      return;
    }
    try {
      const result = await runDnsLookup(sanitizePlainText(req.body?.domain, 253));
      res.json(result);
    } catch (err) {
      handleAdvancedError(res, err, 'DNS lookup failed.');
    }
  });

  app.post('/api/tools/domain-age', async (req: Request, res: Response) => {
    const rl = checkRateLimit(`rdap:${getClientIp(req)}`, 35, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.` });
      return;
    }
    try {
      const result = await runDomainAgeCheck(sanitizePlainText(req.body?.domain, 253));
      res.json(result);
    } catch (err) {
      handleAdvancedError(res, err, 'Domain age check failed.');
    }
  });

  app.post('/api/tools/ai-meta', async (req: Request, res: Response) => {
    const rl = checkRateLimit(`aimeta:${getClientIp(req)}`, 40, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.` });
      return;
    }
    try {
      const mode = req.body?.mode === 'description' ? 'description' : 'title';
      const tone =
        req.body?.tone === 'professional' || req.body?.tone === 'friendly' || req.body?.tone === 'technical'
          ? req.body.tone
          : 'direct';
      const result = await runAiMetaGenerate({
        mode,
        topic: sanitizePlainText(req.body?.topic, 200),
        primaryKeyword: sanitizePlainText(req.body?.primaryKeyword, 120),
        brandName: sanitizePlainText(req.body?.brandName, 80),
        audience: sanitizePlainText(req.body?.audience, 100),
        tone,
        url: typeof req.body?.url === 'string' ? req.body.url.trim() : '',
      });
      res.json(result);
    } catch (err) {
      handleAdvancedError(res, err, 'Meta generation failed.');
    }
  });

  // Dashboard / Authenticated User Resources
  app.get('/api/dashboard/overview', requireAuth, (req: AuthedRequest, res: Response) => {
    const userId = req.user!.id;
    const projects = listUserProjects(db, userId);
    const audits = listUserAudits(db, userId);
    const planSpec = getPlanSpec(req.user!.plan);
    res.json({
      user: req.user,
      planSpec,
      quota: { used: projects.length, limit: planSpec.maxProjects },
      projects,
      audits,
    });
  });

  app.post('/api/dashboard/plan', requireAuth, (req: AuthedRequest, res: Response) => {
    const requestedPlan = req.body?.plan;
    if (requestedPlan !== 'free' && requestedPlan !== 'pro' && requestedPlan !== 'unlimited') {
      res.status(400).json({ error: 'Invalid plan selected. Choose free, pro, or unlimited.' });
      return;
    }

    try {
      const updatedUser = updateUserPlan(db, req.user!.id, requestedPlan);
      const planSpec = getPlanSpec(updatedUser.plan);
      const used = getUserProjectCount(db, updatedUser.id);
      res.json({
        user: updatedUser,
        planSpec,
        quota: { used, limit: planSpec.maxProjects },
      });
    } catch (err) {
      if (err instanceof PlanQuotaError) {
        res.status(400).json({
          error: err.message,
          code: err.code,
          limit: err.limit,
          used: err.used,
        });
        return;
      }
      res.status(500).json({ error: 'Unable to update workspace plan.' });
    }
  });

  app.post('/api/dashboard/projects', requireAuth, (req: AuthedRequest, res: Response) => {
    const name = sanitizePlainText(req.body?.name, 80);
    const websiteRaw = sanitizePlainText(req.body?.website, 500);
    if (name.length < 2) {
      res.status(400).json({ error: 'Project name is required.' });
      return;
    }
    try {
      const parsed = validatePublicUrlSyntax(websiteRaw);
      const project = createUserProject(db, req.user!.id, parsed.origin, name);
      const planSpec = getPlanSpec(req.user!.plan);
      const used = getUserProjectCount(db, req.user!.id);
      res.status(201).json({
        project,
        quota: { used, limit: planSpec.maxProjects },
      });
    } catch (err) {
      if (err instanceof PlanQuotaError) {
        res.status(403).json({
          error: err.message,
          code: err.code,
          currentPlan: err.currentPlan,
          limit: err.limit,
          used: err.used,
        });
        return;
      }
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid project website URL.' });
    }
  });

  app.delete('/api/dashboard/projects/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid project ID.' });
      return;
    }
    const deleted = deleteUserProject(db, id, req.user!.id);
    if (!deleted) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/dashboard/audits/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const id = String(req.params.id);
    const audit = getUserAuditById(db, id, req.user!.id);
    if (!audit) {
      res.status(404).json({ error: 'Audit report not found.' });
      return;
    }
    res.json({ audit });
  });

  app.delete('/api/dashboard/audits/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const id = String(req.params.id);
    const deleted = deleteUserAudit(db, id, req.user!.id);
    if (!deleted) {
      res.status(404).json({ error: 'Audit report not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/dashboard/site-audits', requireAuth, (req: AuthedRequest, res: Response) => {
    res.json({ siteAudits: listUserSiteAudits(db, req.user!.id) });
  });

  app.post('/api/dashboard/site-audits', requireAuth, (req: AuthedRequest, res: Response) => {
    const payload = req.body?.siteAudit as SiteAuditResult | undefined;
    if (!payload || typeof payload.id !== 'string' || typeof payload.domain !== 'string' || !payload.scoreBreakdown) {
      res.status(400).json({ error: 'Valid siteAudit payload is required.' });
      return;
    }
    saveSiteAuditRecord(db, req.user!.id, payload);
    res.status(201).json({ ok: true, id: payload.id });
  });

  app.get('/api/dashboard/site-audits/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const found = getUserSiteAuditById(db, String(req.params.id), req.user!.id);
    if (!found) {
      res.status(404).json({ error: 'Site audit not found.' });
      return;
    }
    res.json({ siteAudit: found });
  });

  app.delete('/api/dashboard/site-audits/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const deleted = deleteUserSiteAudit(db, String(req.params.id), req.user!.id);
    if (!deleted) {
      res.status(404).json({ error: 'Site audit not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/dashboard/export', requireAuth, (req: AuthedRequest, res: Response) => {
    const bundle = exportUserData(db, req.user!.id);
    if (!bundle) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="naviseo-account-export.json"');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(JSON.stringify(bundle, null, 2));
  });

  app.delete('/api/dashboard/account', requireAuth, (req: AuthedRequest, res: Response) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirm = typeof req.body?.confirm === 'string' ? req.body.confirm.trim() : '';
    if (confirm !== 'DELETE') {
      res.status(400).json({ error: 'Please type DELETE to confirm permanent account deletion.' });
      return;
    }
    const verified = authenticateUser(db, req.user!.email, password);
    if (!verified || verified.id !== req.user!.id) {
      res.status(401).json({ error: 'Password verification failed. Account was not deleted.' });
      return;
    }
    deleteUserAccount(db, req.user!.id);
    res.json({ ok: true });
  });

  // Lead Enquiry & Contact Form
  app.post('/api/leads', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`leads:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: `Too many submissions. Please retry in ${rl.retryAfterSeconds}s.` });
      return;
    }

    // Simple honeypot spam check
    if (req.body?.companyFax && String(req.body.companyFax).trim().length > 0) {
      res.status(200).json({ ok: true });
      return;
    }

    const name = sanitizePlainText(req.body?.name, 100);
    const email = sanitizePlainText(req.body?.email, 254);
    const website = sanitizePlainText(req.body?.website, 500);
    const service = sanitizePlainText(req.body?.service, 100) || 'General Enquiry';
    const message = sanitizePlainText(req.body?.message, 2500);
    const consent = Boolean(req.body?.consent);
    const locale = SUPPORTED_LOCALES.includes(String(req.body?.locale)) ? String(req.body.locale) : 'en';

    if (name.length < 2) {
      res.status(400).json({ error: 'Please provide your name.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (message.length < 10) {
      res.status(400).json({ error: 'Please enter a brief message describing your website or goals.' });
      return;
    }
    if (!consent) {
      res.status(400).json({ error: 'Please accept the privacy consent checkbox before submitting.' });
      return;
    }

    const leadId = saveLeadEnquiry(db, { name, email, website, service, message, consent, locale });
    res.status(201).json({ ok: true, referenceId: leadId });
  });

  // Newsletter signup
  app.post('/api/newsletter', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`newsletter:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: 'Too many requests.' });
      return;
    }
    const email = sanitizePlainText(req.body?.email, 254);
    const locale = SUPPORTED_LOCALES.includes(String(req.body?.locale)) ? String(req.body.locale) : 'en';
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const inserted = saveNewsletterSubscriber(db, email, locale);
    res.status(201).json({ ok: true, alreadySubscribed: !inserted });
  });

  // Platform Technical SEO: robots.txt, llms.txt, llms-full.txt & sitemap.xml
  app.get('/robots.txt', (req: Request, res: Response) => {
    const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(buildRobotsTxt(origin));
  });

  app.get('/llms.txt', (_req: Request, res: Response) => {
    const filePath = path.resolve(__dirname, 'public', 'llms.txt');
    if (fs.existsSync(filePath)) {
      res.type('text/plain; charset=utf-8').send(fs.readFileSync(filePath, 'utf-8'));
      return;
    }
    res.status(404).type('text/plain').send('llms.txt not found');
  });

  app.get('/llms-full.txt', (_req: Request, res: Response) => {
    const filePath = path.resolve(__dirname, 'public', 'llms-full.txt');
    if (fs.existsSync(filePath)) {
      res.type('text/plain; charset=utf-8').send(fs.readFileSync(filePath, 'utf-8'));
      return;
    }
    res.status(404).type('text/plain').send('llms-full.txt not found');
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const origin = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    res.type('application/xml').send(buildSitemapXml(origin));
  });

  // Vite integration in dev vs static dist in production
  const resolveOrigin = (req: Request) =>
    (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');

  const isHtmlPagePath = (reqPath: string) => {
    if (
      reqPath.startsWith('/api/') ||
      reqPath.startsWith('/assets/') ||
      reqPath.startsWith('/src/') ||
      reqPath.startsWith('/node_modules/') ||
      reqPath.startsWith('/@') ||
      reqPath.startsWith('/__')
    ) {
      return false;
    }
    return !/\.[a-z0-9]{1,8}$/i.test(reqPath);
  };

  const normalizeHtmlRedirects = (req: Request, res: Response, next: NextFunction) => {
    if ((req.method === 'GET' || req.method === 'HEAD') && isHtmlPagePath(req.path)) {
      if (req.path === '/en' || req.path === '/en/') {
        const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
        res.redirect(301, `/${qs}`);
        return;
      }
      const normalizedPath = req.path.length > 1 && req.path.endsWith('/') ? req.path.replace(/\/+$/, '') : req.path;
      const legacyUtmMatch = normalizedPath.match(/^\/(en|fr)\/blog\/(how-to-build-clean-utm-tracking-urls-without-breaking-canonical-tags|how-to-standardize-lowercase-utm-parameters-without-hurting-seo)$/);
      if (legacyUtmMatch) {
        const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
        res.redirect(301, `/en/blog/utm-url-builder-complete-ga4-and-seo-guide${qs}`);
        return;
      }
      if (req.path.length > 1 && req.path.endsWith('/')) {
        const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
        res.redirect(301, `${req.path.replace(/\/+$/, '')}${qs}`);
        return;
      }
    }
    next();
  };

  app.use(normalizeHtmlRedirects);

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });

    app.get('*', async (req: Request, res: Response, next: NextFunction) => {
      if (!isHtmlPagePath(req.path)) {
        next();
        return;
      }
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(templatePath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        const seo = resolveRouteSeoResult(transformed, req.path, resolveOrigin(req));
        res.status(seo.status).setHeader('Content-Type', 'text/html; charset=utf-8');
        if (!seo.indexable) {
          const metaRobots = seo.html.match(/<meta\s+name="robots"\s+content="([^"]+)"/i)?.[1];
          res.setHeader('X-Robots-Tag', metaRobots || (seo.status === 404 ? 'noindex, nofollow' : 'noindex, follow'));
        }
        res.send(seo.html);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const distTemplate = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
    app.use(express.static(distDir, { index: false, redirect: false }));
    app.get('*', (req: Request, res: Response) => {
      if (!isHtmlPagePath(req.path)) {
        res.status(404).type('text/plain').send('Not Found');
        return;
      }
      const seo = resolveRouteSeoResult(distTemplate, req.path, resolveOrigin(req));
      res.status(seo.status).setHeader('Content-Type', 'text/html; charset=utf-8');
      if (!seo.indexable) {
        const metaRobots = seo.html.match(/<meta\s+name="robots"\s+content="([^"]+)"/i)?.[1];
        res.setHeader('X-Robots-Tag', metaRobots || (seo.status === 404 ? 'noindex, nofollow' : 'noindex, follow'));
      }
      res.send(seo.html);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`naviseo.org running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
