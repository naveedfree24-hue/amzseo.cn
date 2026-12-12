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
  deleteUserProject,
  getDb,
  getUserAuditById,
  getUserBySessionToken,
  listUserAudits,
  listUserProjects,
  saveAuditRecord,
  saveLeadEnquiry,
  saveNewsletterSubscriber,
} from './src/lib/database/db.ts';
import { runFullSeoAudit } from './src/lib/seo/analyzer.ts';
import { generateAuditPdfBytes } from './src/lib/reports/pdfGenerator.ts';
import { checkRateLimit, isValidEmail, sanitizePlainText } from './src/lib/security/rateLimit.ts';
import { safePublicFetch, validatePublicUrlSyntax } from './src/lib/security/ssrf.ts';
import { SEO_TOOLS_CATALOG } from './src/content/toolsCatalog.ts';
import { BLOG_ARTICLES, BLOG_CATEGORIES } from './src/content/blogData.ts';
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
      service: 'amzseo.cn',
      toolsCount: SEO_TOOLS_CATALOG.length,
      blogGuidesCount: BLOG_ARTICLES.length,
      timestamp: new Date().toISOString(),
    });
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
      res.setHeader('Content-Disposition', `attachment; filename="amzseo-cn-${safeHostname}.pdf"`);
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

    let parsedUrl: URL;
    try {
      parsedUrl = validatePublicUrlSyntax(rawUrl);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid URL.' });
      return;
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
          res.json({
            url: fetched.finalUrl,
            status: fetched.status,
            notFound: true,
            content: '',
            sitemaps: [],
            userAgents: [],
          });
          return;
        }
        const lines = fetched.bodyText.split(/\r?\n/);
        const sitemaps = lines
          .filter((l) => /^sitemap:/i.test(l.trim()))
          .map((l) => l.trim().replace(/^sitemap:\s*/i, ''));
        const userAgents = lines
          .filter((l) => /^user-agent:/i.test(l.trim()))
          .map((l) => l.trim().replace(/^user-agent:\s*/i, ''));

        res.json({
          url: fetched.finalUrl,
          status: fetched.status,
          notFound: false,
          content: fetched.bodyText.slice(0, 60000),
          sitemaps,
          userAgents: Array.from(new Set(userAgents)),
        });
        return;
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
          res.status(422).json({
            error: `No XML sitemap found at ${fetched.finalUrl} (HTTP ${fetched.status}). Try entering an explicit .xml sitemap URL or check robots.txt.`,
          });
          return;
        }
        const $ = cheerio.load(fetched.bodyText, { xmlMode: true });
        const locs: string[] = [];
        $('url > loc, sitemap > loc').each((_, el) => {
          if (locs.length < 150) locs.push($(el).text().trim());
        });
        const totalUrlsParsed = $('url > loc, sitemap > loc').length;
        if (totalUrlsParsed === 0 && fetched.contentType.includes('text/html')) {
          res.status(422).json({
            error: `Expected XML sitemap at ${fetched.finalUrl}, but server returned an HTML page (HTTP ${fetched.status}).`,
          });
          return;
        }
        const isSitemapIndex = $('sitemapindex').length > 0;
        res.json({
          url: fetched.finalUrl,
          status: fetched.status,
          isSitemapIndex,
          totalUrlsParsed,
          urls: locs,
          rawPreview: fetched.bodyText.slice(0, 8000),
        });
        return;
      }

      if (mode === 'redirects') {
        const fetched = await safePublicFetch(parsedUrl.toString(), {
          method: 'GET',
          timeoutMs: 8000,
          maxBytes: 256 * 1024,
          maxRedirects: 8,
        });
        res.json({
          requestedUrl: parsedUrl.toString(),
          finalUrl: fetched.finalUrl,
          finalStatus: fetched.status,
          hops: fetched.redirects,
          responseTimeMs: fetched.responseTimeMs,
        });
        return;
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

          res.json({
            finalUrl: fetched.finalUrl,
            status: fetched.status,
            title,
            description,
            canonical,
            h1s,
            og,
            images,
            jsonLd,
          });
          return;
        }

        // mode === 'broken_links'
        const candidateLinks: Array<{ url: string; anchor: string; internal: boolean }> = [];
        const seen = new Set<string>();
        const originHost = new URL(fetched.finalUrl).hostname;

        $('a[href]').each((_, el) => {
          if (candidateLinks.length >= 15) return;
          const href = $(el).attr('href')?.trim();
          if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.toLowerCase().startsWith('javascript:')) return;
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

        res.json({
          finalUrl: fetched.finalUrl,
          sampledCount: checked.length,
          results: checked,
        });
        return;
      }

      res.status(400).json({ error: 'Unknown inspection mode.' });
    } catch (err) {
      res.status(422).json({ error: err instanceof Error ? err.message : 'Inspection failed.' });
    }
  });

  // Dashboard / Authenticated User Resources
  app.get('/api/dashboard/overview', requireAuth, (req: AuthedRequest, res: Response) => {
    const userId = req.user!.id;
    const projects = listUserProjects(db, userId);
    const audits = listUserAudits(db, userId);
    res.json({ user: req.user, projects, audits });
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
      res.status(201).json({ project });
    } catch (err) {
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
    const lines = [
      'User-agent: *',
      'Allow: /',
      ...SUPPORTED_LOCALES.flatMap((loc) => [
        `Disallow: /${loc}/dashboard`,
        `Disallow: /${loc}/audit`,
      ]),
      'Disallow: /api/',
      `Sitemap: ${origin.replace(/\/$/, '')}/sitemap.xml`,
    ];
    res.type('text/plain').send(lines.join('\n'));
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
    const staticEntries: Array<{ path: string; lastmod: string; freq: string }> = [
      { path: '', lastmod: '2026-12-12', freq: 'weekly' },
      { path: '/checker', lastmod: '2026-12-12', freq: 'weekly' },
      { path: '/tools', lastmod: '2026-12-12', freq: 'weekly' },
      { path: '/pricing', lastmod: '2026-12-12', freq: 'monthly' },
      { path: '/services', lastmod: '2026-12-12', freq: 'monthly' },
      { path: '/blog', lastmod: '2026-12-12', freq: 'weekly' },
      { path: '/about', lastmod: '2026-12-12', freq: 'monthly' },
      { path: '/contact', lastmod: '2026-12-12', freq: 'monthly' },
      { path: '/faq', lastmod: '2026-12-12', freq: 'monthly' },
      { path: '/privacy', lastmod: '2026-12-12', freq: 'yearly' },
      { path: '/terms', lastmod: '2026-12-12', freq: 'yearly' },
      { path: '/cookies', lastmod: '2026-12-12', freq: 'yearly' },
      { path: '/disclaimer', lastmod: '2026-12-12', freq: 'yearly' },
      ...SEO_TOOLS_CATALOG.map((tool) => ({
        path: `/tools/${tool.id}`,
        lastmod: '2026-12-12',
        freq: 'weekly',
      })),
      ...BLOG_CATEGORIES.map((cat) => ({
        path: `/blog/category/${cat.slug}`,
        lastmod: '2026-12-12',
        freq: 'weekly',
      })),
      ...BLOG_ARTICLES.map((article) => ({
        path: `/blog/${article.slug}`,
        lastmod: article.updatedAt,
        freq: 'weekly',
      })),
    ];

    const urlEntries = SUPPORTED_LOCALES.flatMap((loc) =>
      staticEntries.map((entry) => {
        const full = `${origin}/${loc}${entry.path}`;
        return `  <url>\n    <loc>${full}</loc>\n    <lastmod>${entry.lastmod}</lastmod>\n    <changefreq>${entry.freq}</changefreq>\n  </url>`;
      })
    );

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries.join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  // Vite integration in dev vs static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`amzseo.cn running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
