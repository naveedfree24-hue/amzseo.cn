import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, FolderPlus, LogOut, Plus, Trash2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext.tsx';
import { useI18n, usePageSeoMeta } from '../i18n/I18nContext.tsx';
import { generateAuditPdfBytes } from '../lib/reports/pdfGenerator.ts';
import type { AuditResult, SavedProject, StoredAuditSummary } from '../types/seo.ts';

export function DashboardPage() {
  const { t, localePath } = useI18n();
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
  const [projectName, setProjectName] = useState('');
  const [projectUrl, setProjectUrl] = useState('');
  const [dashError, setDashError] = useState<string | null>(null);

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
    } catch {
      // ignore
    }
  }, [authToken]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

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
        throw new Error(`Authentication service returned HTTP ${res.status}. Anonymous checker and all 31 SEO tools remain available without signing in.`);
      }
      if (!res.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Authentication failed.');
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
      loadDashboard();
    } catch (err) {
      setDashError(err instanceof Error ? err.message : 'Error creating project.');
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

  return (
    <div className="bg-[#FAF5EC] min-h-screen py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#2A1A10] font-display">{t.dashboardUi.title}</h1>
            <p className="mt-1 text-sm text-[#5C4332]">
              {t.dashboardUi.subtitle}
            </p>
          </div>
          {user && (
            <button
              type="button"
              onClick={() => logout()}
              className="px-4 py-2 rounded-lg bg-[#FFFDF8] border border-[#6B442A] text-xs font-semibold text-[#2A1A10] hover:bg-[#F3EAD9] inline-flex items-center gap-2 self-start cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.dashboardUi.signOut}</span>
            </button>
          )}
        </div>

        {/* Account Section or Auth Gate */}
        {!user ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 sm:p-8 shadow-sm">
              <div className="flex items-center gap-1 p-1 bg-[#F3EAD9] border border-[#CBB89D] rounded-lg mb-6 w-fit">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    authMode === 'login' ? 'bg-[#3D2516] text-[#FAF5EC]' : 'text-[#5C4332]'
                  }`}
                >
                  {t.dashboardUi.signIn}
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    authMode === 'register' ? 'bg-[#3D2516] text-[#FAF5EC]' : 'text-[#5C4332]'
                  }`}
                >
                  {t.dashboardUi.createAccount}
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authMode === 'register' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#3D2516] mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBB89D] rounded-lg"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-[#3D2516] mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBB89D] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3D2516] mb-1">Password (min 8 chars)</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBB89D] rounded-lg"
                  />
                </div>

                {authError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">{authError}</div>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-2.5 rounded-lg bg-[#3D2516] hover:bg-[#6B442A] text-[#FAF5EC] text-sm font-semibold cursor-pointer transition-colors"
                >
                  {authBusy ? '...' : authMode === 'login' ? t.dashboardUi.signIn : t.dashboardUi.createAccount}
                </button>
              </form>
            </div>

            {/* Temporary Anonymous Browser History */}
            <div className="lg:col-span-7 bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 sm:p-8 shadow-sm">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-lg font-bold text-[#2A1A10] font-display">{t.dashboardUi.anonHistoryTitle}</h2>
                  <p className="text-xs text-[#7D6352]">{t.dashboardUi.anonHistoryDesc}</p>
                </div>
                <Link to={localePath('/checker')} className="px-3.5 py-2 rounded-lg bg-[#3D2516] hover:bg-[#6B442A] text-[#FAF5EC] text-xs font-semibold">
                  {t.dashboardUi.newAudit}
                </Link>
              </div>

              {anonymousHistory.length === 0 ? (
                <p className="text-sm text-[#5C4332] py-6">
                  {t.dashboardUi.emptyHistory}
                </p>
              ) : (
                <div className="divide-y divide-[#EADEC9]">
                  {anonymousHistory.map((item) => (
                    <div key={item.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium text-[#2A1A10] truncate">{item.finalUrl}</p>
                        <p className="text-xs text-[#7D6352] tabular-nums">{new Date(item.auditedAt).toLocaleString()}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-bold tabular-nums text-[#2A1A10]">{item.overallScore}/100</span>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveAudit(item.audit);
                            navigate(localePath('/audit'));
                          }}
                          className="text-xs font-semibold text-[#6B442A] hover:underline cursor-pointer"
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAnonymousAudit(item.id)}
                          aria-label="Delete anonymous audit"
                          className="text-[#7D6352] hover:text-red-700 cursor-pointer"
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
            {/* Profile & Plan Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-[#FFFDF8] border border-[#6B442A] rounded-2xl p-6">
                <p className="text-xs text-[#7D6352]">{t.dashboardUi.accountHolder}</p>
                <p className="mt-1 text-lg font-bold text-[#2A1A10] font-display">{user.name}</p>
                <p className="text-xs text-[#5C4332]">{user.email}</p>
              </div>
              <div className="bg-[#FFFDF8] border border-[#6B442A] rounded-2xl p-6">
                <p className="text-xs text-[#7D6352]">{t.dashboardUi.workspaceTier}</p>
                <p className="mt-1 text-lg font-bold text-[#92400E] font-display capitalize">
                  {user.plan === 'free' ? 'Free Tier (€0) · Pro €9.99/mo' : `${user.plan} Workspace (€9.99/mo)`}
                </p>
                <Link to={localePath('/pricing')} className="text-xs text-[#6B442A] hover:text-[#3D2516] underline">
                  {t.nav.pricing} (€0 / €9.99)
                </Link>
              </div>
              <div className="bg-[#FFFDF8] border border-[#6B442A] rounded-2xl p-6 tabular-nums">
                <p className="text-xs text-[#7D6352]">{t.dashboardUi.savedRecords}</p>
                <p className="mt-1 text-lg font-bold text-[#2A1A10] font-display">
                  {projects.length} projects · {audits.length} audits
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Saved Projects */}
              <div className="lg:col-span-5 bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 space-y-5">
                <div className="flex items-center gap-2">
                  <FolderPlus className="w-5 h-5 text-[#92400E]" />
                  <h2 className="text-lg font-bold text-[#2A1A10] font-display">{t.dashboardUi.savedProjectsTitle}</h2>
                </div>
                <form onSubmit={handleAddProject} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="Project name (e.g. Main Store)"
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#CBB89D] rounded-lg"
                  />
                  <input
                    type="url"
                    required
                    value={projectUrl}
                    onChange={(e) => setProjectUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#CBB89D] rounded-lg"
                  />
                  {dashError && <p className="text-xs text-red-700">{dashError}</p>}
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg bg-[#3D2516] hover:bg-[#6B442A] text-[#FAF5EC] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t.dashboardUi.saveProjectBtn}</span>
                  </button>
                </form>

                <div className="divide-y divide-[#EADEC9]">
                  {projects.length === 0 ? (
                    <p className="text-xs text-[#7D6352] py-3">No projects saved yet.</p>
                  ) : (
                    projects.map((p) => (
                      <div key={p.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                        <div className="min-w-0">
                          <p className="font-semibold text-[#2A1A10] truncate">{p.name}</p>
                          <p className="text-xs text-[#7D6352] truncate">{p.website}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteProject(p.id)}
                          aria-label="Delete project"
                          className="text-[#7D6352] hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Persistent Audit History */}
              <div className="lg:col-span-7 bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-lg font-bold text-[#2A1A10] font-display">{t.dashboardUi.savedHistoryTitle}</h2>
                  <Link to={localePath('/checker')} className="px-3.5 py-2 rounded-lg bg-[#3D2516] hover:bg-[#6B442A] text-[#FAF5EC] text-xs font-semibold">
                    {t.dashboardUi.newAudit}
                  </Link>
                </div>

                {audits.length === 0 ? (
                  <p className="text-sm text-[#5C4332] py-6">
                    {t.dashboardUi.emptyHistory}
                  </p>
                ) : (
                  <div className="divide-y divide-[#EADEC9]">
                    {audits.map((a) => (
                      <div key={a.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                        <div className="min-w-0">
                          <p className="font-semibold text-[#2A1A10] truncate">{a.finalUrl}</p>
                          <p className="text-xs text-[#7D6352] tabular-nums">{new Date(a.createdAt).toLocaleString()}</p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-bold tabular-nums text-[#2A1A10]">{a.score}/100</span>
                          <button
                            type="button"
                            onClick={() => handleOpenSavedAudit(a.id)}
                            className="text-xs font-semibold text-[#6B442A] hover:underline cursor-pointer"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadSavedPdf(a.id)}
                            aria-label="Download PDF report"
                            className="text-[#5C4332] hover:text-[#2A1A10] cursor-pointer"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSavedAudit(a.id)}
                            aria-label="Delete saved audit"
                            className="text-[#7D6352] hover:text-red-700 cursor-pointer"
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
          </div>
        )}
      </div>
    </div>
  );
}
