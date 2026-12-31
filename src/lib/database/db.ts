import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AuditResult,
  PlanSpec,
  SavedProject,
  StoredAuditSummary,
  UserProfile,
  WorkspacePlan,
} from '../../types/seo.ts';
import type { SiteAuditResult } from '../../types/siteAudit.ts';

let dbInstance: DatabaseSync | null = null;

export const WORKSPACE_PLANS: Record<WorkspacePlan, PlanSpec> = {
  free: { id: 'free', label: 'Free Plan', priceEurMonth: 0, maxProjects: 10 },
  pro: { id: 'pro', label: 'Pro Plan', priceEurMonth: 9.99, maxProjects: 100 },
  unlimited: { id: 'unlimited', label: 'Unlimited Plan', priceEurMonth: 29, maxProjects: null },
};

export const LIST_WORKSPACE_PLANS: PlanSpec[] = [
  WORKSPACE_PLANS.free,
  WORKSPACE_PLANS.pro,
  WORKSPACE_PLANS.unlimited,
];

export function normalizePlan(raw: unknown): WorkspacePlan {
  if (raw === 'pro' || raw === 'unlimited' || raw === 'free') {
    return raw;
  }
  return 'free';
}

export function getPlanSpec(plan: unknown): PlanSpec {
  return WORKSPACE_PLANS[normalizePlan(plan)];
}

export class PlanQuotaError extends Error {
  code: 'PLAN_QUOTA_EXCEEDED' | 'DOWNGRADE_QUOTA_CONFLICT';
  currentPlan: WorkspacePlan;
  limit: number | null;
  used: number;

  constructor(
    code: 'PLAN_QUOTA_EXCEEDED' | 'DOWNGRADE_QUOTA_CONFLICT',
    currentPlan: WorkspacePlan,
    limit: number | null,
    used: number,
    message: string
  ) {
    super(message);
    this.name = 'PlanQuotaError';
    this.code = code;
    this.currentPlan = currentPlan;
    this.limit = limit;
    this.used = used;
  }
}

export function getDb(dbFilePath?: string): DatabaseSync {
  if (dbInstance && !dbFilePath) {
    return dbInstance;
  }

  const targetPath = dbFilePath ?? path.resolve(process.cwd(), 'data', 'seo-inspector.db');
  if (targetPath !== ':memory:') {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }

  const db = new DatabaseSync(targetPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      plan TEXT NOT NULL DEFAULT 'free',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      website TEXT NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audits (
      id TEXT PRIMARY KEY,
      user_id INTEGER,
      project_id INTEGER,
      target_url TEXT NOT NULL,
      final_url TEXT NOT NULL,
      score INTEGER NOT NULL,
      status TEXT NOT NULL,
      results_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS audit_issues (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      audit_id TEXT NOT NULL,
      category TEXT NOT NULL,
      severity TEXT NOT NULL,
      issue_code TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      recommendation TEXT NOT NULL,
      FOREIGN KEY (audit_id) REFERENCES audits(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      website TEXT,
      service TEXT NOT NULL,
      message TEXT NOT NULL,
      consent INTEGER NOT NULL,
      locale TEXT NOT NULL DEFAULT 'en',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      plan TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      locale TEXT NOT NULL DEFAULT 'en',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_audits (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      domain TEXT NOT NULL,
      root_url TEXT NOT NULL,
      overall_score INTEGER NOT NULL,
      grade TEXT NOT NULL,
      pages_crawled INTEGER NOT NULL,
      results_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
    CREATE INDEX IF NOT EXISTS idx_audits_user_created ON audits(user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_site_audits_user_domain ON site_audits(user_id, domain, created_at);
    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
  `);

  if (!dbFilePath) {
    dbInstance = db;
  }
  return db;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function createUser(db: DatabaseSync, name: string, email: string, password: string): UserProfile {
  const normalizedEmail = email.trim().toLowerCase();
  const createdAt = new Date().toISOString();
  const passwordHash = hashPassword(password);
  const res = db
    .prepare('INSERT INTO users (name, email, password_hash, plan, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(name.trim(), normalizedEmail, passwordHash, 'free', createdAt);

  const userId = Number(res.lastInsertRowid);
  db.prepare('INSERT INTO subscriptions (user_id, plan, status, created_at) VALUES (?, ?, ?, ?)').run(
    userId,
    'free',
    'active',
    createdAt
  );

  return {
    id: userId,
    name: name.trim(),
    email: normalizedEmail,
    plan: 'free',
    createdAt,
  };
}

export function authenticateUser(db: DatabaseSync, email: string, password: string): UserProfile | null {
  const row = db
    .prepare('SELECT id, name, email, password_hash, plan, created_at FROM users WHERE email = ?')
    .get(email.trim().toLowerCase());
  if (!row) return null;
  if (!verifyPassword(password, String(row.password_hash))) return null;
  return {
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    plan: normalizePlan(row.plan),
    createdAt: String(row.created_at),
  };
}

export function createSession(db: DatabaseSync, userId: number): string {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
    tokenHash,
    userId,
    expires.toISOString(),
    now.toISOString()
  );
  return rawToken;
}

export function getUserBySessionToken(db: DatabaseSync, rawToken: string): UserProfile | null {
  if (!rawToken) return null;
  const tokenHash = hashToken(rawToken);
  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.plan, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash);
  if (!row) return null;
  if (new Date(String(row.expires_at)).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  return {
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    plan: normalizePlan(row.plan),
    createdAt: String(row.created_at),
  };
}

export function deleteSession(db: DatabaseSync, rawToken: string): void {
  if (!rawToken) return;
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(rawToken));
}

export function saveAuditRecord(
  db: DatabaseSync,
  audit: AuditResult,
  userId: number | null = null,
  projectId: number | null = null
): void {
  db.prepare(
    `INSERT INTO audits (id, user_id, project_id, target_url, final_url, score, status, results_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    audit.id,
    userId,
    projectId,
    audit.targetUrl,
    audit.finalUrl,
    audit.overallScore,
    'completed',
    JSON.stringify(audit),
    audit.auditedAt
  );

  const insertIssue = db.prepare(
    `INSERT INTO audit_issues (audit_id, category, severity, issue_code, title, description, recommendation)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  for (const issue of audit.issues) {
    if (issue.status !== 'pass') {
      insertIssue.run(
        audit.id,
        issue.category,
        issue.severity,
        issue.issueCode,
        issue.title,
        issue.description,
        issue.howToFix
      );
    }
  }
}

export function listUserAudits(db: DatabaseSync, userId: number, limit = 50): StoredAuditSummary[] {
  const safeLimit = Math.max(1, Math.min(500, Math.floor(limit)));
  const rows = db
    .prepare(
      `SELECT id, project_id, target_url, final_url, score, status, created_at
       FROM audits
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT ?`
    )
    .all(userId, safeLimit);
  return rows.map((r) => ({
    id: String(r.id),
    projectId: r.project_id === null ? null : Number(r.project_id),
    targetUrl: String(r.target_url),
    finalUrl: String(r.final_url),
    score: Number(r.score),
    status: String(r.status),
    createdAt: String(r.created_at),
  }));
}

export function getUserAuditById(db: DatabaseSync, auditId: string, userId: number): AuditResult | null {
  const row = db
    .prepare('SELECT results_json FROM audits WHERE id = ? AND user_id = ?')
    .get(auditId, userId);
  if (!row) return null;
  return JSON.parse(String(row.results_json)) as AuditResult;
}

export function deleteUserAudit(db: DatabaseSync, auditId: string, userId: number): boolean {
  const res = db.prepare('DELETE FROM audits WHERE id = ? AND user_id = ?').run(auditId, userId);
  return Number(res.changes) > 0;
}

export function listUserProjects(db: DatabaseSync, userId: number): SavedProject[] {
  const rows = db
    .prepare('SELECT id, user_id, website, name, created_at FROM projects WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId);
  return rows.map((r) => ({
    id: Number(r.id),
    userId: Number(r.user_id),
    website: String(r.website),
    name: String(r.name),
    createdAt: String(r.created_at),
  }));
}

export function getUserProjectCount(db: DatabaseSync, userId: number): number {
  const row = db.prepare('SELECT COUNT(*) AS cnt FROM projects WHERE user_id = ?').get(userId);
  return row ? Number(row.cnt) : 0;
}

export function updateUserPlan(db: DatabaseSync, userId: number, nextPlan: WorkspacePlan): UserProfile {
  const targetSpec = WORKSPACE_PLANS[nextPlan];
  const used = getUserProjectCount(db, userId);

  if (targetSpec.maxProjects !== null && used > targetSpec.maxProjects) {
    throw new PlanQuotaError(
      'DOWNGRADE_QUOTA_CONFLICT',
      nextPlan,
      targetSpec.maxProjects,
      used,
      `Cannot switch to ${targetSpec.label} (${targetSpec.maxProjects} websites max) while you have ${used} saved websites. Please remove ${used - targetSpec.maxProjects} website(s) first.`
    );
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE users SET plan = ? WHERE id = ?').run(nextPlan, userId);
  db.prepare('INSERT INTO subscriptions (user_id, plan, status, created_at) VALUES (?, ?, ?, ?)').run(
    userId,
    nextPlan,
    'active',
    now
  );

  const row = db.prepare('SELECT id, name, email, plan, created_at FROM users WHERE id = ?').get(userId);
  if (!row) {
    throw new Error('User account not found.');
  }

  return {
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    plan: normalizePlan(row.plan),
    createdAt: String(row.created_at),
  };
}

export function createUserProject(db: DatabaseSync, userId: number, website: string, name: string): SavedProject {
  const userRow = db.prepare('SELECT plan FROM users WHERE id = ?').get(userId);
  if (!userRow) {
    throw new Error('User account not found.');
  }
  const currentPlan = normalizePlan(userRow.plan);
  const planSpec = getPlanSpec(currentPlan);
  const used = getUserProjectCount(db, userId);

  if (planSpec.maxProjects !== null && used >= planSpec.maxProjects) {
    const upgradeHint =
      currentPlan === 'free'
        ? 'Upgrade to Pro (€9.99/mo for 100 websites) or Unlimited (€29/mo).'
        : 'Upgrade to Unlimited (€29/mo for unlimited websites).';
    throw new PlanQuotaError(
      'PLAN_QUOTA_EXCEEDED',
      currentPlan,
      planSpec.maxProjects,
      used,
      `Website limit reached for ${planSpec.label} (${planSpec.maxProjects} websites max). ${upgradeHint}`
    );
  }

  const createdAt = new Date().toISOString();
  const res = db
    .prepare('INSERT INTO projects (user_id, website, name, created_at) VALUES (?, ?, ?, ?)')
    .run(userId, website, name, createdAt);
  return {
    id: Number(res.lastInsertRowid),
    userId,
    website,
    name,
    createdAt,
  };
}

export function deleteUserProject(db: DatabaseSync, projectId: number, userId: number): boolean {
  const res = db.prepare('DELETE FROM projects WHERE id = ? AND user_id = ?').run(projectId, userId);
  return Number(res.changes) > 0;
}

export function saveLeadEnquiry(
  db: DatabaseSync,
  lead: { name: string; email: string; website: string; service: string; message: string; consent: boolean; locale: string }
): number {
  const res = db
    .prepare(
      `INSERT INTO leads (name, email, website, service, message, consent, locale, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      lead.name,
      lead.email,
      lead.website,
      lead.service,
      lead.message,
      lead.consent ? 1 : 0,
      lead.locale,
      new Date().toISOString()
    );
  return Number(res.lastInsertRowid);
}

export function saveNewsletterSubscriber(db: DatabaseSync, email: string, locale: string): boolean {
  const existing = db.prepare('SELECT id FROM newsletter_subscribers WHERE email = ?').get(email.toLowerCase());
  if (existing) return false;
  db.prepare('INSERT INTO newsletter_subscribers (email, locale, created_at) VALUES (?, ?, ?)').run(
    email.toLowerCase(),
    locale,
    new Date().toISOString()
  );
  return true;
}

export interface StoredSiteAuditSummary {
  id: string;
  domain: string;
  rootUrl: string;
  overallScore: number;
  grade: string;
  pagesCrawled: number;
  createdAt: string;
}

export function saveSiteAuditRecord(db: DatabaseSync, userId: number, audit: SiteAuditResult): void {
  db.prepare(
    `INSERT OR REPLACE INTO site_audits
      (id, user_id, domain, root_url, overall_score, grade, pages_crawled, results_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    audit.id,
    userId,
    audit.domain,
    audit.rootUrl,
    audit.scoreBreakdown.overallScore,
    audit.scoreBreakdown.grade,
    audit.pagesCrawled,
    JSON.stringify(audit),
    audit.finishedAt || new Date().toISOString()
  );
}

export function listUserSiteAudits(db: DatabaseSync, userId: number, limit = 50): StoredSiteAuditSummary[] {
  const rows = db
    .prepare(
      `SELECT id, domain, root_url, overall_score, grade, pages_crawled, created_at
       FROM site_audits WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`
    )
    .all(userId, limit);
  return rows.map((r) => ({
    id: String(r.id),
    domain: String(r.domain),
    rootUrl: String(r.root_url),
    overallScore: Number(r.overall_score),
    grade: String(r.grade),
    pagesCrawled: Number(r.pages_crawled),
    createdAt: String(r.created_at),
  }));
}

export function getUserSiteAuditById(db: DatabaseSync, id: string, userId: number): SiteAuditResult | null {
  const row = db
    .prepare('SELECT results_json FROM site_audits WHERE id = ? AND user_id = ?')
    .get(id, userId);
  if (!row) return null;
  return JSON.parse(String(row.results_json)) as SiteAuditResult;
}

export function deleteUserSiteAudit(db: DatabaseSync, id: string, userId: number): boolean {
  const res = db.prepare('DELETE FROM site_audits WHERE id = ? AND user_id = ?').run(id, userId);
  return Number(res.changes) > 0;
}

export function exportUserData(db: DatabaseSync, userId: number) {
  const userRow = db
    .prepare('SELECT id, name, email, plan, created_at FROM users WHERE id = ?')
    .get(userId);
  if (!userRow) return null;

  const projects = listUserProjects(db, userId);
  const audits = listUserAudits(db, userId, 200);
  const siteAudits = listUserSiteAudits(db, userId, 200);
  const subscriptions = db
    .prepare('SELECT plan, status, created_at FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId)
    .map((r) => ({ plan: String(r.plan), status: String(r.status), createdAt: String(r.created_at) }));

  return {
    exportedAt: new Date().toISOString(),
    source: 'naviseo.org',
    user: {
      id: Number(userRow.id),
      name: String(userRow.name),
      email: String(userRow.email),
      plan: normalizePlan(userRow.plan),
      createdAt: String(userRow.created_at),
    },
    projects,
    audits,
    siteAudits,
    subscriptions,
  };
}

export function deleteUserAccount(db: DatabaseSync, userId: number): boolean {
  db.prepare('DELETE FROM audits WHERE user_id = ?').run(userId);
  const res = db.prepare('DELETE FROM users WHERE id = ?').run(userId);
  return Number(res.changes) > 0;
}

