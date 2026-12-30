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
}: {
  initialUrl?: string;
  onAuditComplete?: (audit: AuditResult) => void;
  compact?: boolean;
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
      setProgressLabel('Analyzing metadata, headings, images, links, and schema...');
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
            `Live audit backend (/api/audits) is not active on this host (HTTP ${res.status}). Deploy with Cloudflare Pages Functions (functions/api/[[path]].ts), Netlify Functions (netlify.toml), or the Node server.`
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
    { label: 'fixpdf.org', value: 'https://fixpdf.org' },
    { label: '2qrcode.com', value: 'https://2qrcode.com' },
    { label: 'example.com', value: 'https://example.com' },
    { label: 'wikipedia.org', value: 'https://www.wikipedia.org' },
  ];

  return (
    <div className="w-full">
      <form
        onSubmit={(e) => runAudit(e)}
        className={`flex flex-col sm:flex-row items-stretch gap-3 ${
          compact ? '' : 'bg-[#FFFDF8] p-2 rounded-xl border-2 border-[#6B442A] shadow-sm'
        }`}
      >
        <div className="relative flex-1 flex items-center">
          <Search className="w-5 h-5 text-[#6B442A] absolute start-3.5 pointer-events-none" aria-hidden="true" />
          <input
            type="text"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={t.hero.urlPlaceholder}
            aria-label={t.hero.urlPlaceholder}
            disabled={loading}
            className="w-full ps-11 pe-9 py-3.5 text-base text-[#2A180D] bg-[#FFFDF8] border border-[#CBB89D] sm:border-transparent rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6B442A] placeholder:text-[#9C7A63]"
          />
          {url && !loading && (
            <button
              type="button"
              onClick={() => setUrl('')}
              aria-label="Clear URL"
              className="absolute end-3 text-[#7D6352] hover:text-[#2A180D] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3.5 rounded-lg bg-[#3D2516] hover:bg-[#53321E] disabled:bg-[#9C7A63] text-[#FFFDF8] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 min-h-[48px] cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>{t.hero.runningAudit}</span>
            </>
          ) : (
            <>
              <span>{t.hero.runAudit}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      {/* 1-Click Quick Test URL Buttons */}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#5C3D2E]">
        <span className="font-medium text-[#7D6352]">{t.hero.quickTestLabel}</span>
        {quickExamples.map((ex) => (
          <button
            key={ex.value}
            type="button"
            disabled={loading}
            onClick={() => runAudit(undefined, ex.value)}
            className="px-2.5 py-1 rounded-md bg-[#F3EAD9] hover:bg-[#E7D8BE] border border-[#CBB89D] text-[#3D2516] font-mono text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            {ex.label}
          </button>
        ))}
      </div>

      {loading && progressLabel && (
        <div className="mt-3 flex items-center gap-2.5 text-sm text-[#5C3D2E]" role="status" aria-live="polite">
          <div className="h-1.5 flex-1 max-w-xs bg-[#F3EAD9] rounded-full overflow-hidden border border-[#CBB89D]">
            <div className="h-full bg-[#92400E] w-2/3 animate-pulse rounded-full" />
          </div>
          <span>{progressLabel}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-3 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => runAudit()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-700 font-medium text-xs hover:bg-red-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.audit.retry}</span>
          </button>
        </div>
      )}
    </div>
  );
}
