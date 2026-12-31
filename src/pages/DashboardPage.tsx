import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BarChart3, Download, FolderPlus, LogOut, Plus, RefreshCw, RotateCcw, ShieldAlert, Trash2 } from 'lucide-react';
import { LocalWorkspacePanel } from '../components/workspace/LocalWorkspacePanel.tsx';
import { useAppContext } from '../context/AppContext.tsx';
import { useI18n, usePageSeoMeta } from '../i18n/I18nContext.tsx';
import { getLocalFunnelMetrics, resetLocalFunnelMetrics, trackAnalyticsEvent, type FunnelMetricsSnapshot } from '../lib/analytics/tracker.ts';
import { generateAuditPdfBytes } from '../lib/reports/pdfGenerator.ts';
import type { AuditResult, SavedProject, StoredAuditSummary, WorkspacePlan, WorkspaceQuota } from '../types/seo.ts';

interface StoredSiteAuditItem {
  id: string;
  domain: string;
  rootUrl: string;
  overallScore: number;
  grade: string;
  pagesCrawled: number;
  createdAt: string;
}

const PLAN_OPTIONS: Array<{
  id: WorkspacePlan;
  label: string;
  priceLabel: string;
  limitLabel: string;
  limit: number | null;
}> = [
  { id: 'free', label: 'Free Plan', priceLabel: '€0 / forever', limitLabel: '10 websites', limit: 10 },
  { id: 'pro', label: 'Pro Plan', priceLabel: '€9.99 / month', limitLabel: '100 websites', limit: 100 },
  { id: 'unlimited', label: 'Unlimited Plan', priceLabel: '€29 / month', limitLabel: 'Unlimited websites', limit: null },
];

function SavedAuditTrendChart({ audits }: { audits: StoredAuditSummary[] }) {
  const ordered = [...audits]
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .slice(-12);

  if (ordered.length < 2) {
    return (
      <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
        Run at least two audits to plot your real SEO score trend over time.
      </div>
    );
  }

  const width = 620;
  const height = 170;
  const padX = 36;
  const padY = 22;

  const coords = ordered.map((pt, idx) => {
    const x = padX + (idx / Math.max(1, ordered.length - 1)) * (width - padX * 2);
    const clamped = Math.max(0, Math.min(100, pt.score));
    const y = padY + ((100 - clamped) / 100) * (height - padY * 2);
    return { ...pt, x, y };
  });

  const linePath = coords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Saved SEO audit score trend across ${ordered.length} runs`}
      className="w-full h-auto"
    >
      {[0, 50, 100].map((tick) => {
        const y = padY + ((100 - tick) / 100) * (height - padY * 2);
        return (
          <g key={tick}>
            <line x1={padX} x2={width - padX} y1={y} y2={y} stroke="#CBD5E1" strokeWidth="1" strokeDasharray="3 4" />
            <text x={padX - 8} y={y + 4} textAnchor="end" fill="#64748B" fontSize="11" fontFamily="JetBrains Mono, monospace">
              {tick}
            </text>
          </g>
        );
      })}
      <path d={areaPath} fill="#1D4ED8" fillOpacity="0.08" />
      <path d={linePath} fill="none" stroke="#1D4ED8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {coords.map((pt) => (
        <g key={pt.id}>
          <circle cx={pt.x} cy={pt.y} r="4" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2" />
          <text x={pt.x} y={pt.y - 9} textAnchor="middle" fill="#0F172A" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            {pt.score}
          </text>
        </g>
      ))}
    </svg>
  );
}

type DashboardTab = 'overview' | 'websites' | 'audits' | 'billing' | 'settings';

export function DashboardPage() {
  const { t, localePath } = useI18n();
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const {
    authToken,
    user,
    setAuthSession,
    logout,
    anonymousHistory,
    deleteAnonymousAudit,
    setActiveAudit,
  } = useAppContext();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedPlanParam = searchParams.get('plan');
  const requestedPlan: WorkspacePlan | null =
    requestedPlanParam === 'free' || requestedPlanParam === 'pro' || requestedPlanParam === 'unlimited'
      ? requestedPlanParam
      : null;

  // Never index private user dashboard
  usePageSeoMeta({
    title: 'User Dashboard | naviseo.org',
    description: 'Manage saved website projects, audit history, PDF reports, and subscription settings on naviseo.org.',
    noindex: true,
  });

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [audits, setAudits] = useState<StoredAuditSummary[]>([]);
  const [cloudSiteAudits, setCloudSiteAudits] = useState<StoredSiteAuditItem[]>([]);
  const [quota, setQuota] = useState<WorkspaceQuota>({ used: 0, limit: 10 });
  const [projectName, setProjectName] = useState('');
  const [projectUrl, setProjectUrl] = useState('');
  const [dashError, setDashError] = useState<string | null>(null);
  const [planBusy, setPlanBusy] = useState(false);
  const [planNotice, setPlanNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [exportBusy, setExportBusy] = useState(false);
  const [settingsNotice, setSettingsNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [funnelMetrics, setFunnelMetrics] = useState<FunnelMetricsSnapshot>(() => getLocalFunnelMetrics());

  useEffect(() => {
    setFunnelMetrics(getLocalFunnelMetrics());
  }, [audits.length, anonymousHistory.length, user]);

  const loadDashboard = useCallback(async () => {
    if (!authToken) return;
    try {
      const res = await fetch('/api/dashboard/overview', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setProjects(data.projects || []);
      setAudits(data.audits || []);
      if (data.quota) {
        setQuota(data.quota as WorkspaceQuota);
      } else {
        const activePlan = PLAN_OPTIONS.find((p) => p.id === (data.user?.plan || 'free')) ?? PLAN_OPTIONS[0];
        setQuota({ used: (data.projects || []).length, limit: activePlan.limit });
      }
      if (data.user && authToken && (!user || user.plan !== data.user.plan)) {
        setAuthSession(authToken, data.user);
      }
      const siteAuditRes = await fetch('/api/dashboard/site-audits', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (siteAuditRes.ok) {
        const siteData = await siteAuditRes.json();
        setCloudSiteAudits(Array.isArray(siteData.siteAudits) ? siteData.siteAudits : []);
      }
    } catch {
      // ignore
    }
  }, [authToken, setAuthSession, user]);

  useEffect(() => {
    loadDashboard();
  }, [authToken]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body = authMode === 'login' ? { email, password } : { name, email, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const raw = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(raw);
      } catch {
        throw new Error(`Authentication service returned HTTP ${res.status}. Anonymous checker and all 45 SEO tools (Checker + 44 tools) remain available without signing in.`);
      }
      if (!res.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Authentication failed.');
      if (authMode === 'register') {
        trackAnalyticsEvent('signup');
        setFunnelMetrics(getLocalFunnelMetrics());
      }
      setAuthSession(data.token as string, data.user as never);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setDashError(null);
    try {
      const res = await fetch('/api/dashboard/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ name: projectName, website: projectUrl }),
      });
      const raw = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(raw);
      } catch {
        throw new Error(`Project service returned HTTP ${res.status}.`);
      }
      if (!res.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Could not add project.');
      setProjectName('');
      setProjectUrl('');
      if (data.quota) {
        setQuota(data.quota as WorkspaceQuota);
      }
      loadDashboard();
    } catch (err) {
      setDashError(err instanceof Error ? err.message : 'Error creating project.');
    }
  };

  const handlePlanChange = async (nextPlan: WorkspacePlan) => {
    if (!authToken || !user || user.plan === nextPlan) return;
    setPlanBusy(true);
    setPlanNotice(null);
    setDashError(null);
    try {
      const res = await fetch('/api/dashboard/plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ plan: nextPlan }),
      });
      const raw = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(raw);
      } catch {
        throw new Error(`Plan service returned HTTP ${res.status}.`);
      }
      if (!res.ok) {
        throw new Error(typeof data.error === 'string' ? data.error : 'Unable to switch plan.');
      }
      if (data.user) {
        setAuthSession(authToken, data.user as never);
      }
      if (data.quota) {
        setQuota(data.quota as WorkspaceQuota);
      }
      if (requestedPlan) {
        setSearchParams({}, { replace: true });
      }
      const chosen = PLAN_OPTIONS.find((p) => p.id === nextPlan) ?? PLAN_OPTIONS[0];
      setPlanNotice({
        type: 'success',
        text: `Active workspace plan updated to ${chosen.label} (${chosen.priceLabel} · ${chosen.limitLabel}).`,
      });
    } catch (err) {
      setPlanNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update workspace plan.',
      });
    } finally {
      setPlanBusy(false);
    }
  };

  const handleDeleteProject = async (id: number) => {
    if (!authToken) return;
    await fetch(`/api/dashboard/projects/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    loadDashboard();
  };

  const handleOpenSavedAudit = async (auditId: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/dashboard/audits/${auditId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      setActiveAudit(data.audit as AuditResult);
      navigate(localePath('/audit'));
    }
  };

  const handleDownloadSavedPdf = async (auditId: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/dashboard/audits/${auditId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!res.ok) return;
    const data = await res.json();
    const audit = data.audit as AuditResult;
    const bytes = await generateAuditPdfBytes(audit);
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `naviseo-org-${auditId.slice(0, 8)}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDeleteSavedAudit = async (auditId: string) => {
    if (!authToken) return;
    await fetch(`/api/dashboard/audits/${auditId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    loadDashboard();
  };

  const handleDeleteCloudSiteAudit = async (id: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/dashboard/site-audits/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      setCloudSiteAudits((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const handleExportAccountData = async () => {
    if (!authToken) return;
    setExportBusy(true);
    setSettingsNotice(null);
    try {
      const res = await fetch('/api/dashboard/export', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(typeof errData.error === 'string' ? errData.error : `Export failed (HTTP ${res.status}).`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'naviseo-account-export.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setSettingsNotice({
        type: 'success',
        text: 'Account data exported to naviseo-account-export.json.',
      });
    } catch (err) {
      setSettingsNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to export account data.',
      });
    } finally {
      setExportBusy(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setSettingsNotice(null);
    if (deleteConfirmText.trim() !== 'DELETE') {
      setSettingsNotice({
        type: 'error',
        text: 'Please type DELETE in uppercase to confirm permanent account deletion.',
      });
      return;
    }
    setDeleteBusy(true);
    try {
      const res = await fetch('/api/dashboard/account', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          password: deletePassword,
          confirm: deleteConfirmText.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data.error === 'string' ? data.error : `Account deletion failed (HTTP ${res.status}).`);
      }
      setDeletePassword('');
      setDeleteConfirmText('');
      setCloudSiteAudits([]);
      setProjects([]);
      setAudits([]);
      await logout();
      setAuthSession(null, null);
    } catch (err) {
      setSettingsNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete account.',
      });
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="bg-[#F5EFE1] dark:bg-[#0B1120] min-h-screen py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 font-display">{t.dashboardUi.title}</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {t.dashboardUi.subtitle}
            </p>
          </div>
          {user && (
            <button
              type="button"
              onClick={() => logout()}
              className="px-4 py-2 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:bg-[#E5D9BD] dark:hover:bg-slate-800 inline-flex items-center gap-2 self-start cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.dashboardUi.signOut}</span>
            </button>
          )}
        </div>

        {/* Immediate Browser Workspace (Works on Cloudflare Workers without signing in) */}
        <LocalWorkspacePanel />

        {/* Account Section or Auth Gate */}
        <div className="pt-2 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-blue-400">
            Cloud Account · Cross-Device Sync (Node / SQLite Server)
          </p>
          {!user && (
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Optional email-and-password workspace when running on the Node/SQLite runtime. On the public Cloudflare edge deployment, use the Browser Workspace above for instant local storage.
            </p>
          )}
        </div>
        {!user ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 sm:p-8">
              <div className="flex items-center gap-1 p-1 bg-[#E8DEC5] dark:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700 rounded-lg mb-6 w-fit">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    authMode === 'login' ? 'bg-[#1D4ED8] text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t.dashboardUi.signIn}
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    authMode === 'register' ? 'bg-[#1D4ED8] text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t.dashboardUi.createAccount}
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authMode === 'register' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-lg"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Password (min 8 chars)</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-lg"
                  />
                </div>

                {authError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">{authError}</div>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold cursor-pointer transition-colors"
                >
                  {authBusy ? '...' : authMode === 'login' ? t.dashboardUi.signIn : t.dashboardUi.createAccount}
                </button>
              </form>
            </div>

            {/* Temporary Anonymous Browser History */}
            <div className="lg:col-span-7 bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">{t.dashboardUi.anonHistoryTitle}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.dashboardUi.anonHistoryDesc}</p>
                </div>
                <Link to={localePath('/checker')} className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold">
                  {t.dashboardUi.newAudit}
                </Link>
              </div>

              {anonymousHistory.length === 0 ? (
                <p className="text-sm text-slate-600 dark:text-slate-300 py-6">
                  {t.dashboardUi.emptyHistory}
                </p>
              ) : (
                <div className="divide-y divide-[#EAE0C9] dark:divide-slate-800">
                  {anonymousHistory.map((item) => (
                    <div key={item.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{item.finalUrl}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{new Date(item.auditedAt).toLocaleString()}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">{item.overallScore}/100</span>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveAudit(item.audit);
                            navigate(localePath('/audit'));
                          }}
                          className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAnonymousAudit(item.id)}
                          aria-label="Delete anonymous audit"
                          className="text-slate-500 dark:text-slate-400 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Clean SaaS Workspace Underline Tabs */}
            <div role="tablist" aria-label="Workspace Sections" className="flex flex-wrap items-center gap-1 border-b border-[#DFD3B8] dark:border-slate-800">
              {(
                [
                  { id: 'overview', label: 'Overview' },
                  { id: 'websites', label: `My Websites (${projects.length})` },
                  { id: 'audits', label: `Audit History (${audits.length + cloudSiteAudits.length})` },
                  { id: 'billing', label: 'Plan & Quota' },
                  { id: 'settings', label: 'Settings & Data' },
                ] as Array<{ id: DashboardTab; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-3 text-sm font-semibold border-b-2 -mb-px transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                    activeTab === tab.id
                      ? 'border-[#1D4ED8] text-slate-900 dark:text-slate-100'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Profile & Plan Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6">
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.dashboardUi.accountHolder}</p>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100 font-display">{user.name}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300">{user.email}</p>
              </div>
              <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 tabular-nums">
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.dashboardUi.workspaceTier}</p>
                {(() => {
                  const activePlan = PLAN_OPTIONS.find((p) => p.id === user.plan) ?? PLAN_OPTIONS[0];
                  const usedCount = quota.used || projects.length;
                  const pct = activePlan.limit ? Math.min(100, Math.round((usedCount / activePlan.limit) * 100)) : 100;
                  return (
                    <>
                      <p className="mt-1 text-lg font-bold text-[#1D4ED8] dark:text-blue-400 font-display">
                        {activePlan.label} ({activePlan.priceLabel})
                      </p>
                      <p className="mt-1 text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {activePlan.limit === null
                          ? `${usedCount} websites saved · Unlimited capacity`
                          : `${usedCount} / ${activePlan.limit} websites used`}
                      </p>
                      {activePlan.limit !== null && (
                        <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${pct >= 90 ? 'bg-red-600' : 'bg-[#1D4ED8]'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
              <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 tabular-nums">
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.dashboardUi.savedRecords}</p>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100 font-display">
                  {projects.length} websites · {audits.length + cloudSiteAudits.length} audits
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {audits.length > 0
                    ? `Average page score: ${Math.round(audits.reduce((sum, a) => sum + a.score, 0) / audits.length)}/100`
                    : cloudSiteAudits.length > 0
                      ? `${cloudSiteAudits.length} multi-page crawl(s) saved`
                      : 'Run your first audit to track scores'}
                </p>
              </div>
            </div>

            {activeTab === 'overview' && (
              <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DFD3B8] dark:border-slate-800 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">Saved Audit Score Trend</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Historical scores from your saved audits (up to last 12 runs).</p>
                  </div>
                  <Link
                    to={localePath('/checker')}
                    className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold"
                  >
                    {t.dashboardUi.newAudit}
                  </Link>
                </div>
                <SavedAuditTrendChart audits={audits} />
              </div>
            )}

            {/* Workspace Plan Selector */}
            {(activeTab === 'billing' || activeTab === 'overview') && (
            <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">Workspace Website Plan</h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Switch between 10 websites free (€0), 100 websites (€9.99/mo), and Unlimited websites (€29/mo).
                  </p>
                </div>
                {requestedPlan && requestedPlan !== user.plan && (
                  <button
                    type="button"
                    disabled={planBusy}
                    onClick={() => handlePlanChange(requestedPlan)}
                    className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Activate Selected {PLAN_OPTIONS.find((p) => p.id === requestedPlan)?.label}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {PLAN_OPTIONS.map((option) => {
                  const isActive = user.plan === option.id;
                  return (
                    <div
                      key={option.id}
                      className={`rounded-xl p-4 border flex flex-col justify-between gap-3 ${
                        isActive ? 'border-2 border-[#1D4ED8] bg-[#F5EFE1] dark:bg-[#0B1120]' : 'border-[#DFD3B8] dark:border-slate-700 bg-[#FCF8EE]'
                      }`}
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-100 font-display">{option.label}</span>
                          <span className="text-sm font-extrabold text-[#1D4ED8] dark:text-blue-400 tabular-nums">{option.priceLabel}</span>
                        </div>
                        <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">{option.limitLabel}</p>
                      </div>
                      <button
                        type="button"
                        disabled={isActive || planBusy}
                        onClick={() => handlePlanChange(option.id)}
                        className={`w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                          isActive
                            ? 'bg-[#1D4ED8] text-white cursor-default'
                            : 'bg-[#E8DEC5] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-[#D0C0A0] dark:border-slate-700 text-slate-900 dark:text-slate-100 cursor-pointer'
                        }`}
                      >
                        {isActive ? 'Current Plan' : planBusy ? 'Updating...' : `Switch to ${option.label}`}
                      </button>
                    </div>
                  );
                })}
              </div>

              {planNotice && (
                <div
                  className={`p-3 rounded-lg text-xs border ${
                    planNotice.type === 'success'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {planNotice.text}
                </div>
              )}
            </div>
            )}

            {activeTab !== 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Saved Projects */}
              <div className={`${activeTab === 'audits' || activeTab === 'billing' ? 'hidden' : activeTab === 'websites' ? 'lg:col-span-12' : 'lg:col-span-5'} bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 space-y-5`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FolderPlus className="w-5 h-5 text-[#1D4ED8] dark:text-blue-400" />
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">{t.dashboardUi.savedProjectsTitle}</h2>
                  </div>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                    {quota.limit === null ? `${projects.length} / Unlimited` : `${projects.length} / ${quota.limit}`}
                  </span>
                </div>
                <form onSubmit={handleAddProject} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="Project name (e.g. Main Store)"
                    className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-lg"
                  />
                  <input
                    type="url"
                    required
                    value={projectUrl}
                    onChange={(e) => setProjectUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-lg"
                  />
                  {dashError && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 space-y-2">
                      <p>{dashError}</p>
                      {user.plan !== 'unlimited' && (
                        <div className="flex flex-wrap gap-2">
                          {user.plan === 'free' && (
                            <button
                              type="button"
                              disabled={planBusy}
                              onClick={() => handlePlanChange('pro')}
                              className="px-2.5 py-1 rounded bg-[#1D4ED8] text-white font-semibold cursor-pointer"
                            >
                              Upgrade to Pro (100 websites · €9.99/mo)
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={planBusy}
                            onClick={() => handlePlanChange('unlimited')}
                            className="px-2.5 py-1 rounded bg-[#1D4ED8] text-white font-semibold cursor-pointer"
                          >
                            Upgrade to Unlimited (€29/mo)
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t.dashboardUi.saveProjectBtn}</span>
                  </button>
                </form>

                <div className="divide-y divide-[#EAE0C9] dark:divide-slate-800">
                  {projects.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-3">No projects saved yet.</p>
                  ) : (
                    projects.map((p) => (
                      <div key={p.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">{p.name}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{p.website}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteProject(p.id)}
                          aria-label="Delete project"
                          className="text-slate-500 dark:text-slate-400 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Persistent Audit History */}
              <div className={`${activeTab === 'websites' || activeTab === 'billing' ? 'hidden' : activeTab === 'audits' ? 'lg:col-span-12' : 'lg:col-span-7'} space-y-6`}>
                <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">{t.dashboardUi.savedHistoryTitle}</h2>
                    <Link to={localePath('/checker')} className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold">
                      {t.dashboardUi.newAudit}
                    </Link>
                  </div>

                  {audits.length === 0 ? (
                    <p className="text-sm text-slate-600 dark:text-slate-300 py-6">
                      {t.dashboardUi.emptyHistory}
                    </p>
                  ) : (
                    <div className="divide-y divide-[#EAE0C9] dark:divide-slate-800">
                      {audits.map((a) => (
                        <div key={a.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">{a.finalUrl}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{new Date(a.createdAt).toLocaleString()}</p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">{a.score}/100</span>
                            <button
                              type="button"
                              onClick={() => handleOpenSavedAudit(a.id)}
                              className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline cursor-pointer"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadSavedPdf(a.id)}
                              aria-label="Download PDF report"
                              className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSavedAudit(a.id)}
                              aria-label="Delete saved audit"
                              className="text-slate-500 dark:text-slate-400 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Saved Multi-Page Site Audits */}
                <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">Saved Multi-Page Site Audits</h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Full crawls saved to your cloud account.</p>
                    </div>
                    <Link to={localePath('/audit')} className="px-3.5 py-2 rounded-lg bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#D0C0A0] dark:border-slate-700 hover:bg-[#E5D9BD] dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-semibold">
                      New site audit
                    </Link>
                  </div>

                  {cloudSiteAudits.length === 0 ? (
                    <p className="text-xs text-slate-600 dark:text-slate-300 py-4">
                      No multi-page site audits saved to your cloud account yet. Run a crawl from the home page or Site Audit page while signed in.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#EAE0C9] dark:divide-slate-800">
                      {cloudSiteAudits.map((sa) => (
                        <div key={sa.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <p className="font-mono font-semibold text-slate-900 dark:text-slate-100 truncate">{sa.domain}</p>
                            <p className="text-slate-500 dark:text-slate-400 tabular-nums">
                              {new Date(sa.createdAt).toLocaleString()} · {sa.pagesCrawled} pages
                            </p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                              {sa.overallScore}/100 ({sa.grade})
                            </span>
                            <Link
                              to={`${localePath('/audit')}?url=${encodeURIComponent(sa.rootUrl)}`}
                              className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline"
                            >
                              <RefreshCw className="w-3 h-3" aria-hidden="true" />
                              Re-audit
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleDeleteCloudSiteAudit(sa.id)}
                              aria-label={`Delete site audit for ${sa.domain}`}
                              className="text-slate-500 dark:text-slate-400 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
            )}

            {/* Settings & Data (GDPR Export + Account Deletion) */}
            {activeTab === 'settings' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">Export Account Data (GDPR)</h2>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      Download a complete JSON archive of your account profile, saved websites, single-page audits, multi-page site audits, and subscription history. Password hashes and session tokens are never included.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={exportBusy}
                    onClick={handleExportAccountData}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>{exportBusy ? 'Preparing export...' : 'Export account data (JSON)'}</span>
                  </button>
                </div>

                <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-red-200 rounded-2xl p-6 space-y-4">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">Delete Account Permanently</h2>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        Removes your profile, active sessions, saved websites, subscription history, and all saved single-page and multi-page audits from the server. This action cannot be undone.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleDeleteAccount} className="space-y-3">
                    <div>
                      <label htmlFor="delete-account-password" className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                        Current password
                      </label>
                      <input
                        id="delete-account-password"
                        type="password"
                        required
                        value={deletePassword}
                        onChange={(e) => setDeletePassword(e.target.value)}
                        autoComplete="current-password"
                        className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="delete-account-confirm" className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                        Type <span className="font-mono font-bold text-red-700">DELETE</span> to confirm
                      </label>
                      <input
                        id="delete-account-confirm"
                        type="text"
                        required
                        value={deleteConfirmText}
                        onChange={(e) => setDeleteConfirmText(e.target.value)}
                        placeholder="DELETE"
                        className="w-full px-3.5 py-2 text-sm font-mono bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-lg"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={deleteBusy || deleteConfirmText.trim() !== 'DELETE'}
                      className="w-full py-2.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {deleteBusy ? 'Deleting account...' : 'Permanently delete my account'}
                    </button>
                  </form>
                </div>

                {settingsNotice && (
                  <div
                    className={`lg:col-span-2 p-3 rounded-lg text-xs border ${
                      settingsNotice.type === 'success'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-red-50 border-red-200 text-red-800'
                    }`}
                  >
                    {settingsNotice.text}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Privacy-Safe Local Audit Funnel Metrics (Zero PII / Zero Raw URLs Stored) */}
        <section className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DFD3B8] dark:border-slate-800 pb-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-blue-400">
                <BarChart3 className="w-4 h-4" aria-hidden="true" />
                <span>Browser-Local Funnel Counters · Zero PII</span>
              </div>
              <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100 font-display">
                Local Audit Funnel &amp; Usage Events
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                Counts anonymous interaction events locally inside your browser (no target URLs or personal data saved). Configure GA4 &amp; Google Search Console externally for domain-wide traffic reports.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                resetLocalFunnelMetrics();
                setFunnelMetrics(getLocalFunnelMetrics());
              }}
              className="px-3.5 py-2 rounded-lg bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 hover:border-[#C7B48E] dark:hover:border-slate-600 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 self-start cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Counters</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
            {[
              { label: 'Page Views', value: funnelMetrics.counts.page_view },
              { label: 'Analyze Clicks', value: funnelMetrics.counts.analyze_click },
              { label: 'Audits Completed', value: funnelMetrics.counts.audit_completed },
              { label: 'PDF Downloads', value: funnelMetrics.counts.report_download },
              { label: 'Reports Shared', value: funnelMetrics.counts.report_shared },
              { label: 'Returning Audits', value: funnelMetrics.counts.return_audit },
              { label: 'Workspace Signups', value: funnelMetrics.counts.signup },
              { label: 'Audits Started', value: funnelMetrics.counts.audit_started },
            ].map((stat) => (
              <div key={stat.label} className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-100 font-display">{stat.value}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
