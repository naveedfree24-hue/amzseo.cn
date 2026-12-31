import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Download, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext.tsx';
import {
  clearAllLocalWorkspaceData,
  computeLocalDomainDelta,
  deleteLocalSiteAudit,
  deleteLocalWebsite,
  exportLocalWorkspaceBundle,
  FREE_LOCAL_WEBSITE_LIMIT,
  listLocalSavedWebsites,
  listLocalSiteAudits,
  saveLocalWebsite,
  type LocalSavedWebsite,
  type LocalSiteAuditEntry,
} from '../../lib/workspace/localWorkspace.ts';

function SiteScoreTrendChart({ entries }: { entries: LocalSiteAuditEntry[] }) {
  const ordered = [...entries]
    .sort((a, b) => new Date(a.finishedAt).getTime() - new Date(b.finishedAt).getTime())
    .slice(-12);

  if (ordered.length < 2) {
    return (
      <p className="py-6 text-center text-xs text-[#7D6352]">
        Run at least 2 multi-page site audits for a domain to view its real score trend.
      </p>
    );
  }

  const width = 620;
  const height = 160;
  const padX = 36;
  const padY = 22;

  const coords = ordered.map((pt, idx) => {
    const x = padX + (idx / Math.max(1, ordered.length - 1)) * (width - padX * 2);
    const clamped = Math.max(0, Math.min(100, pt.overallScore));
    const y = padY + ((100 - clamped) / 100) * (height - padY * 2);
    return { ...pt, x, y };
  });

  const linePath = coords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Site audit score trend across ${ordered.length} runs`}
      className="w-full h-auto"
    >
      {[0, 50, 100].map((tick) => {
        const y = padY + ((100 - tick) / 100) * (height - padY * 2);
        return (
          <g key={tick}>
            <line x1={padX} x2={width - padX} y1={y} y2={y} stroke="#E5DAC8" strokeWidth="1" strokeDasharray="3 4" />
            <text x={padX - 8} y={y + 4} textAnchor="end" fill="#7D6352" fontSize="11" fontFamily="JetBrains Mono, monospace">
              {tick}
            </text>
          </g>
        );
      })}
      <path d={areaPath} fill="#92400E" fillOpacity="0.08" />
      <path d={linePath} fill="none" stroke="#3D2516" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {coords.map((pt) => (
        <g key={pt.id}>
          <circle cx={pt.x} cy={pt.y} r="4" fill="#FFFDF8" stroke="#3D2516" strokeWidth="2" />
          <text x={pt.x} y={pt.y - 9} textAnchor="middle" fill="#2A1A10" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            {pt.overallScore}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function LocalWorkspacePanel() {
  const { localePath } = useI18n();
  const [websites, setWebsites] = useState<LocalSavedWebsite[]>(() => listLocalSavedWebsites());
  const [audits, setAudits] = useState<LocalSiteAuditEntry[]>(() => listLocalSiteAudits());
  const [selectedDomain, setSelectedDomain] = useState<string>('all');
  const [siteName, setSiteName] = useState('');
  const [siteUrl, setSiteUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const refresh = () => {
    setWebsites(listLocalSavedWebsites());
    setAudits(listLocalSiteAudits());
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = saveLocalWebsite(siteName, siteUrl);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSiteName('');
    setSiteUrl('');
    refresh();
  };

  const handleExport = () => {
    const bundle = exportLocalWorkspaceBundle();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'naviseo-workspace-export.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClearAll = () => {
    clearAllLocalWorkspaceData();
    setConfirmClear(false);
    setSelectedDomain('all');
    refresh();
  };

  const domainsInHistory = useMemo(
    () => Array.from(new Set(audits.map((a) => a.domain))).sort(),
    [audits]
  );

  const filteredAudits = useMemo(
    () => (selectedDomain === 'all' ? audits : audits.filter((a) => a.domain === selectedDomain)),
    [audits, selectedDomain]
  );

  const activeDelta = useMemo(() => {
    if (selectedDomain === 'all') return null;
    return computeLocalDomainDelta(audits, selectedDomain);
  }, [audits, selectedDomain]);

  return (
    <section className="bg-[#FFFDF8] border border-[#CBB89D] rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EADEC9] pb-4">
        <div>
          <p className="text-xs font-semibold text-[#92400E]">Browser Workspace · Works Free Without Signing In</p>
          <h2 className="mt-1 text-xl font-bold text-[#2A1A10] font-display">
            Saved Websites &amp; Site Audit History ({websites.length}/{FREE_LOCAL_WEBSITE_LIMIT})
          </h2>
          <p className="text-xs text-[#5C4332] mt-1">
            Saved locally in this browser for instant privacy and zero setup. Cross-device cloud sync is available via the Node/SQLite account below.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBB89D] bg-[#FAF5EC] hover:bg-[#F3EAD9] text-xs font-semibold text-[#2A1A10] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export JSON
          </button>
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Delete local data
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleClearAll}
                className="px-3 py-2 rounded-lg bg-red-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Confirm wipe
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2.5 py-2 rounded-lg border border-[#CBB89D] text-xs font-medium text-[#5C4332] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Saved Websites List */}
        <div className="lg:col-span-5 space-y-4">
          <h3 className="text-sm font-bold text-[#2A1A10]">Saved websites (Free limit: {FREE_LOCAL_WEBSITE_LIMIT})</h3>
          <form onSubmit={handleAdd} className="space-y-2.5">
            <input
              type="text"
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              placeholder="Label (optional, e.g. My Blog)"
              aria-label="Website label"
              className="w-full px-3 py-2 text-xs bg-[#FAF5EC] border border-[#CBB89D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6B442A]"
            />
            <div className="flex gap-2">
              <input
                type="text"
                inputMode="url"
                required
                value={siteUrl}
                onChange={(e) => setSiteUrl(e.target.value)}
                placeholder="https://example.com"
                aria-label="Website URL to save"
                className="flex-1 px-3 py-2 text-xs bg-[#FAF5EC] border border-[#CBB89D] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6B442A]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#3D2516] hover:bg-[#53321E] text-[#FFFDF8] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Save
              </button>
            </div>
            {error && <p className="text-xs text-red-700">{error}</p>}
          </form>

          {websites.length === 0 ? (
            <p className="text-xs text-[#7D6352] py-2">
              No saved websites yet. Add your domain above to track re-audits and score changes.
            </p>
          ) : (
            <div className="divide-y divide-[#EADEC9] border border-[#E7D8BE] rounded-xl bg-[#FAF5EC]">
              {websites.map((w) => {
                const delta = computeLocalDomainDelta(audits, w.domain);
                return (
                  <div key={w.id} className="p-3 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#2A1A10] truncate">{w.name}</p>
                      <p className="font-mono text-[#7D6352] truncate">
                        {w.domain}
                        {delta ? ` · ${delta.latest.overallScore}/100` : ''}
                        {delta?.scoreDelta !== null && delta?.scoreDelta !== undefined
                          ? ` (${delta.scoreDelta > 0 ? `+${delta.scoreDelta}` : delta.scoreDelta})`
                          : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        to={`${localePath('/audit')}?url=${encodeURIComponent(w.url)}`}
                        className="inline-flex items-center gap-1 text-[#6B442A] hover:underline font-semibold"
                      >
                        <RefreshCw className="w-3 h-3" aria-hidden="true" />
                        Audit
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          deleteLocalWebsite(w.id);
                          refresh();
                        }}
                        aria-label={`Remove ${w.domain}`}
                        className="text-[#7D6352] hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Trend Chart & History */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#2A1A10]">Score trend &amp; audit history</h3>
            {domainsInHistory.length > 0 && (
              <select
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value)}
                aria-label="Filter history by domain"
                className="px-2.5 py-1.5 text-xs bg-[#FAF5EC] border border-[#CBB89D] rounded-lg"
              >
                <option value="all">All domains ({audits.length})</option>
                {domainsInHistory.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#E7D8BE]">
            <SiteScoreTrendChart entries={filteredAudits} />
            {activeDelta && activeDelta.scoreDelta !== null && (
              <p className="mt-2 pt-2 border-t border-[#EADEC9] text-xs text-[#3D2516] text-center tabular-nums">
                Latest vs previous:{' '}
                <strong className={activeDelta.scoreDelta >= 0 ? 'text-emerald-700' : 'text-red-700'}>
                  {activeDelta.scoreDelta > 0 ? `+${activeDelta.scoreDelta}` : activeDelta.scoreDelta} pts
                </strong>{' '}
                · {activeDelta.fixedCodes.length} fixed · {activeDelta.newCodes.length} new issues
              </p>
            )}
          </div>

          {filteredAudits.length === 0 ? (
            <div className="text-xs text-[#7D6352] flex flex-wrap items-center gap-2">
              <span>No multi-page site audits recorded yet.</span>
              <Link to={localePath('/audit')} className="inline-flex items-center gap-1 font-semibold text-[#6B442A] hover:underline">
                Run your first site audit <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#EADEC9] border border-[#E7D8BE] rounded-xl max-h-60 overflow-y-auto">
              {filteredAudits.map((a) => (
                <div key={a.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-mono font-semibold text-[#2A1A10] truncate">{a.domain}</p>
                    <p className="text-[#7D6352] tabular-nums">
                      {new Date(a.finishedAt).toLocaleString()} · {a.pagesCrawled} pages · {a.criticalCount} critical
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono font-bold tabular-nums text-[#2A1A10]">
                      {a.overallScore}/100 ({a.grade})
                    </span>
                    <Link
                      to={`${localePath('/audit')}?url=${encodeURIComponent(a.rootUrl)}`}
                      className="text-[#6B442A] font-semibold hover:underline"
                    >
                      Re-audit
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        deleteLocalSiteAudit(a.id);
                        refresh();
                      }}
                      aria-label={`Delete audit ${a.domain}`}
                      className="text-[#7D6352] hover:text-red-700 cursor-pointer"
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
    </section>
  );
}
