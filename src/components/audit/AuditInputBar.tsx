import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2, RefreshCw, Search, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext.tsx';
import { useAppContext } from '../../context/AppContext.tsx';
import { trackAnalyticsEvent } from '../../lib/analytics/tracker.ts';
import type { AuditResult } from '../../types/seo.ts';

export function AuditInputBar({
  initialUrl = '',
  onAuditComplete,
  compact = false,
  buttonLabel = 'Check now — free',
  placeholder = 'yourwebsite.com',
  showQuickExamples = true,
  inverted = false,
}: {
  initialUrl?: string;
  onAuditComplete?: (audit: AuditResult) => void;
  compact?: boolean;
  buttonLabel?: string;
  placeholder?: string;
  showQuickExamples?: boolean;
  inverted?: boolean;
}) {
  const { t, localePath } = useI18n();
  const { authToken, anonymousHistory, saveAnonymousAudit } = useAppContext();
  const navigate = useNavigate();

  const [url, setUrl] = useState(initialUrl);
  const [loading, setLoading] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [error, setError] = useState<string | null>(null);

  const runAudit = async (e?: React.FormEvent, overrideUrl?: string) => {
    if (e) e.preventDefault();
    const target = (overrideUrl ?? url).trim();
    if (!target) {
      setError('Please enter a public website URL such as https://example.com');
      return;
    }
    if (overrideUrl) {
      setUrl(overrideUrl);
    }

    trackAnalyticsEvent('analyze_click');
    if (anonymousHistory.length > 0) {
      trackAnalyticsEvent('return_audit');
    }
    trackAnalyticsEvent('audit_started');

    setError(null);
    setLoading(true);
    setProgressLabel(t.hero.runningAudit);

    const progressTimer1 = window.setTimeout(() => {
      setProgressLabel('Fetching HTML, headers, and robots.txt...');
    }, 900);
    const progressTimer2 = window.setTimeout(() => {
      setProgressLabel('Checking titles, headings, images, links, and schema...');
    }, 2200);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }

      const res = await fetch('/api/audits', {
        method: 'POST',
        headers,
        body: JSON.stringify({ url: target }),
      });

      const rawText = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        if (res.status === 404 || res.status === 405) {
          throw new Error(
            `Live audit backend (/api/audits) is not active on this host (HTTP ${res.status}).`
          );
        }
        throw new Error(
          res.ok
            ? 'Received unexpected non-JSON response from audit service.'
            : `Audit request failed (HTTP ${res.status}). Please retry.`
        );
      }
      if (!res.ok) {
        throw new Error(
          typeof data.error === 'string' && data.error
            ? data.error
            : `Could not complete website audit (HTTP ${res.status}).`
        );
      }

      const audit = data.audit as AuditResult;
      trackAnalyticsEvent('audit_completed');
      saveAnonymousAudit(audit);
      if (onAuditComplete) {
        onAuditComplete(audit);
      } else {
        navigate(localePath('/audit'));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error while inspecting URL.');
    } finally {
      window.clearTimeout(progressTimer1);
      window.clearTimeout(progressTimer2);
      setLoading(false);
      setProgressLabel('');
    }
  };

  const quickExamples = [
    { label: 'example.com', value: 'https://example.com' },
    { label: '2qrcode.com', value: 'https://2qrcode.com' },
    { label: 'wikipedia.org', value: 'https://www.wikipedia.org' },
  ];

  return (
    <div className="w-full">
      <form
        onSubmit={(e) => runAudit(e)}
        className={`flex flex-col sm:flex-row items-stretch gap-2.5 ${
          compact
            ? ''
            : 'bg-[#FCF8EE] dark:bg-slate-900 p-2 rounded-2xl border border-[#D0C0A0] dark:border-slate-700 shadow-sm'
        }`}
      >
        <div className="relative flex-1 flex items-center">
          <Search className="w-5 h-5 text-slate-400 absolute start-3.5 pointer-events-none" aria-hidden="true" />
          <input
            type="text"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={placeholder}
            aria-label="Website URL to check"
            disabled={loading}
            className="w-full ps-11 pe-9 py-3 text-base text-slate-900 dark:text-slate-100 bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 sm:border-transparent rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] placeholder:text-slate-400 dark:placeholder:text-slate-500 min-h-[48px]"
          />
          {url && !loading && (
            <button
              type="button"
              onClick={() => setUrl('')}
              aria-label="Clear URL"
              className="absolute end-3 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={loading}
          className={`px-6 py-3 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 min-h-[48px] cursor-pointer disabled:opacity-60 ${
            inverted
              ? 'bg-slate-950 hover:bg-slate-800 text-white'
              : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white'
          }`}
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Checking...</span>
            </>
          ) : (
            <>
              <span>{buttonLabel}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      {showQuickExamples && (
        <div className={`mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs ${inverted ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
          <span>Try an example:</span>
          {quickExamples.map((ex) => (
            <button
              key={ex.value}
              type="button"
              disabled={loading}
              onClick={() => runAudit(undefined, ex.value)}
              className={`font-mono underline underline-offset-4 cursor-pointer disabled:opacity-50 ${
                inverted ? 'text-white hover:text-blue-100' : 'text-slate-700 dark:text-slate-300 hover:text-[#1D4ED8] dark:hover:text-blue-400'
              }`}
            >
              {ex.label}
            </button>
          ))}
        </div>
      )}

      {loading && progressLabel && (
        <div className={`mt-3 flex items-center gap-2.5 text-sm ${inverted ? 'text-white' : 'text-slate-600 dark:text-slate-300'}`} role="status" aria-live="polite">
          <div className="h-1.5 flex-1 max-w-xs bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div className="h-full bg-[#1D4ED8] w-2/3 rounded-full" />
          </div>
          <span>{progressLabel}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-3 p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-800 dark:text-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => runAudit()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 font-medium text-xs hover:bg-red-100 dark:hover:bg-red-900/40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.audit.retry}</span>
          </button>
        </div>
      )}
    </div>
  );
}
