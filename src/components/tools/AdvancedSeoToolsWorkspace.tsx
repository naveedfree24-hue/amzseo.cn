import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Globe,
  Loader2,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';

export const ADVANCED_TOOL_IDS = new Set([
  'page-speed-checker',
  'core-web-vitals-checker',
  'google-autocomplete-keyword-generator',
  'people-also-ask-finder',
  'keyword-cluster-generator',
  'ai-meta-title-generator',
  'ai-meta-description-generator',
  'dns-lookup',
  'domain-age-checker',
  'llms-txt-generator',
  'keyword-research-tool',
  'keyword-search-volume-checker',
]);

function CopyBtn({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          // ignore
        }
      }}
      className="px-3 py-1.5 rounded-lg bg-[#E8DEC5] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
}

function downloadFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function toCsvCell(val: unknown): string {
  const s = String(val ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

async function postJson<T>(endpoint: string, payload: Record<string, unknown>): Promise<T> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = JSON.parse(text);
  } catch {
    if (res.status === 404 || res.status === 405) {
      throw new Error(
        `Live tool backend (${endpoint}) is not active on this host (HTTP ${res.status}). Deploy with Cloudflare Pages Functions, Netlify Functions, or the Node server.`
      );
    }
    throw new Error(`Unexpected response (HTTP ${res.status}). Ensure backend API routes are active.`);
  }
  if (!res.ok) {
    throw new Error(typeof json.error === 'string' && json.error ? json.error : `Request failed (HTTP ${res.status}).`);
  }
  return json as T;
}

function formatMs(ms: number | null | undefined): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return '—';
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)} s`;
  return `${Math.round(ms)} ms`;
}

// ---------------------------------------------------------------------------
// 1 & 2. Page Speed Checker / Core Web Vitals Checker
// ---------------------------------------------------------------------------

interface SpeedResult {
  requestedUrl: string;
  finalUrl: string;
  strategy: 'mobile' | 'desktop';
  httpStatus: number;
  redirects: number;
  ttfbMs: number;
  htmlSizeFormatted: string;
  contentEncoding: string;
  cacheControl: string;
  scriptCount: number;
  externalScripts: number;
  renderBlockingHeadScripts: number;
  stylesheetCount: number;
  imageCount: number;
  imagesWithoutDimensions: number;
  imagesWithoutLazy: number;
  inlineCssBytes: number;
  inlineJsBytes: number;
  hasPreloadOrPreconnect: boolean;
  hasViewport: boolean;
  htmlHealthScore: number;
  psi: {
    available: boolean;
    performanceScore: number | null;
    fcpMs: number | null;
    lcpMs: number | null;
    tbtMs: number | null;
    cls: number | null;
    speedIndexMs: number | null;
    inpMs: number | null;
    fieldCategory: string | null;
    errorNote: string | null;
  };
  recommendations: Array<{ severity: 'high' | 'medium' | 'good'; title: string; detail: string }>;
}

function SpeedAndVitalsWorkspace({ toolId }: { toolId: 'page-speed-checker' | 'core-web-vitals-checker' }) {
  const isCwv = toolId === 'core-web-vitals-checker';
  const [url, setUrl] = useState('https://www.wikipedia.org');
  const [strategy, setStrategy] = useState<'mobile' | 'desktop'>('mobile');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SpeedResult | null>(null);
  const reqSeqRef = useRef(0);

  const runCheck = async (overrideUrl?: string) => {
    const target = (overrideUrl ?? url).trim();
    if (!target) {
      setError('Enter a public website URL to test.');
      return;
    }
    const seq = ++reqSeqRef.current;
    setUrl(target);
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const endpoint = isCwv ? '/api/tools/core-web-vitals' : '/api/tools/page-speed';
      const data = await postJson<SpeedResult>(endpoint, { url: target, strategy });
      if (seq === reqSeqRef.current) setResult(data);
    } catch (err) {
      if (seq === reqSeqRef.current) setError(err instanceof Error ? err.message : 'Check failed.');
    } finally {
      if (seq === reqSeqRef.current) setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && runCheck()}
          placeholder="https://example.com"
          aria-label="Website URL"
          className="flex-1 px-4 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100"
        />
        <select
          value={strategy}
          onChange={(e) => setStrategy(e.target.value as 'mobile' | 'desktop')}
          aria-label="Device strategy"
          className="px-3.5 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100"
        >
          <option value="mobile">Mobile</option>
          <option value="desktop">Desktop</option>
        </select>
        <button
          type="button"
          onClick={() => runCheck()}
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          <span>{loading ? 'Analyzing…' : isCwv ? 'Check Core Web Vitals' : 'Test Page Speed'}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-[#1D4ED8] dark:text-blue-400 font-semibold">Try sample:</span>
        {['https://www.wikipedia.org', 'https://www.w3.org', 'https://2qrcode.com'].map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => runCheck(sample)}
            className="px-2.5 py-1 rounded-lg bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 hover:border-[#C7B48E] dark:hover:border-slate-600 text-slate-800 dark:text-slate-200 font-mono cursor-pointer"
          >
            {sample.replace('https://', '')}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-900 text-sm flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-600 dark:text-slate-300 font-mono truncate">
              Measured live: <strong className="text-slate-900 dark:text-slate-100">{result.finalUrl}</strong>
            </span>
            <CopyBtn
              text={`${isCwv ? 'Core Web Vitals' : 'Page Speed'} Report (${result.finalUrl}, ${result.strategy})\nHTML Health Score: ${result.htmlHealthScore}/100\nTTFB: ${result.ttfbMs} ms\nHTML Size: ${result.htmlSizeFormatted}\nRender-Blocking Head Scripts: ${result.renderBlockingHeadScripts}\nImages Missing Dimensions: ${result.imagesWithoutDimensions}/${result.imageCount}`}
              label="Copy Summary"
            />
          </div>
          {result.psi.errorNote && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs">
              {result.psi.errorNote} All server timing, HTML weight, blocking-script, and image-dimension checks below are live measured values from the page.
            </div>
          )}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
              <p className="text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400 uppercase">
                {result.psi.available ? `Lighthouse Score (${result.strategy})` : 'Live HTML Speed Score'}
              </p>
              <p className="mt-1 text-2xl font-bold font-display text-slate-900 dark:text-slate-100">
                {result.psi.available && result.psi.performanceScore !== null
                  ? `${result.psi.performanceScore}/100`
                  : `${result.htmlHealthScore}/100`}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
              <p className="text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400 uppercase">Server TTFB</p>
              <p className="mt-1 text-2xl font-bold font-display text-slate-900 dark:text-slate-100">{result.ttfbMs} ms</p>
            </div>
            <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
              <p className="text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400 uppercase">HTML Size</p>
              <p className="mt-1 text-2xl font-bold font-display text-slate-900 dark:text-slate-100">{result.htmlSizeFormatted}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
              <p className="text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400 uppercase">Blocking Head JS</p>
              <p className="mt-1 text-2xl font-bold font-display text-slate-900 dark:text-slate-100">{result.renderBlockingHeadScripts}</p>
            </div>
          </div>

          {result.psi.available && (
            <div className="p-5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#D0C0A0] dark:border-slate-700 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Google PageSpeed Insights Metrics ({result.psi.fieldCategory || 'Lab Data'})
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700">
                  <p className="text-[#1D4ED8] dark:text-blue-400">LCP</p>
                  <p className="font-bold text-sm text-slate-900 dark:text-slate-100">{formatMs(result.psi.lcpMs)}</p>
                  <p className="text-[10px] text-slate-600 dark:text-slate-300">Good ≤ 2.5 s</p>
                </div>
                <div className="p-3 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700">
                  <p className="text-[#1D4ED8] dark:text-blue-400">CLS</p>
                  <p className="font-bold text-sm text-slate-900 dark:text-slate-100">{result.psi.cls !== null ? result.psi.cls.toFixed(3) : '—'}</p>
                  <p className="text-[10px] text-slate-600 dark:text-slate-300">Good ≤ 0.1</p>
                </div>
                <div className="p-3 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700">
                  <p className="text-[#1D4ED8] dark:text-blue-400">INP (CrUX)</p>
                  <p className="font-bold text-sm text-slate-900 dark:text-slate-100">{formatMs(result.psi.inpMs)}</p>
                  <p className="text-[10px] text-slate-600 dark:text-slate-300">Good ≤ 200 ms</p>
                </div>
                <div className="p-3 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700">
                  <p className="text-[#1D4ED8] dark:text-blue-400">FCP</p>
                  <p className="font-bold text-sm text-slate-900 dark:text-slate-100">{formatMs(result.psi.fcpMs)}</p>
                  <p className="text-[10px] text-slate-600 dark:text-slate-300">Good ≤ 1.8 s</p>
                </div>
                <div className="p-3 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700">
                  <p className="text-[#1D4ED8] dark:text-blue-400">TBT</p>
                  <p className="font-bold text-sm text-slate-900 dark:text-slate-100">{formatMs(result.psi.tbtMs)}</p>
                  <p className="text-[10px] text-slate-600 dark:text-slate-300">Good ≤ 200 ms</p>
                </div>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border border-[#DFD3B8] dark:border-slate-700 bg-[#FCF8EE] dark:bg-slate-900">
              <thead className="bg-[#E8DEC5] dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-b border-[#DFD3B8] dark:border-slate-700">
                <tr>
                  <th className="py-2 px-3">Signal</th>
                  <th className="py-2 px-3">Measured Value</th>
                  <th className="py-2 px-3">Signal</th>
                  <th className="py-2 px-3">Measured Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE0C9] dark:divide-slate-800">
                <tr>
                  <td className="py-2 px-3 font-semibold">HTTP Status / Redirects</td>
                  <td className="py-2 px-3 font-mono">{result.httpStatus} / {result.redirects} hop(s)</td>
                  <td className="py-2 px-3 font-semibold">Compression</td>
                  <td className="py-2 px-3 font-mono">{result.contentEncoding}</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold">Scripts (External / Total)</td>
                  <td className="py-2 px-3 font-mono">{result.externalScripts} / {result.scriptCount}</td>
                  <td className="py-2 px-3 font-semibold">Stylesheets</td>
                  <td className="py-2 px-3 font-mono">{result.stylesheetCount}</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold">Images Missing Width/Height</td>
                  <td className="py-2 px-3 font-mono">{result.imagesWithoutDimensions} / {result.imageCount}</td>
                  <td className="py-2 px-3 font-semibold">Below-Fold Missing Lazy</td>
                  <td className="py-2 px-3 font-mono">{result.imagesWithoutLazy}</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold">Cache-Control</td>
                  <td className="py-2 px-3 font-mono break-all">{result.cacheControl}</td>
                  <td className="py-2 px-3 font-semibold">Preload / Preconnect</td>
                  <td className="py-2 px-3 font-mono">{result.hasPreloadOrPreconnect ? 'Present' : 'None detected'}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Prioritized Findings</h3>
            {result.recommendations.map((rec, i) => (
              <div
                key={i}
                className={`p-3.5 rounded-xl border text-xs ${
                  rec.severity === 'high'
                    ? 'bg-red-50 border-red-200 text-red-950'
                    : rec.severity === 'medium'
                      ? 'bg-amber-50 border-amber-200 text-amber-950'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                }`}
              >
                <p className="font-bold">{rec.title}</p>
                <p className="mt-0.5 leading-relaxed">{rec.detail}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. Google Autocomplete Generator / 4. People Also Ask / 11. Keyword Research
// ---------------------------------------------------------------------------

function KeywordDiscoveryWorkspace({
  toolId,
}: {
  toolId: 'google-autocomplete-keyword-generator' | 'people-also-ask-finder' | 'keyword-research-tool';
}) {
  const [seed, setSeed] = useState(
    toolId === 'people-also-ask-finder' ? 'technical seo audit' : 'seo checklist'
  );
  const [lang, setLang] = useState('en');
  const [country, setCountry] = useState('us');
  const [mode, setMode] = useState<'basic' | 'alpha' | 'questions'>('alpha');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<Record<string, any> | null>(null);
  const [filterText, setFilterText] = useState('');
  const reqSeqRef = useRef(0);

  const run = async (overrideSeed?: string) => {
    const cleanSeed = (overrideSeed ?? seed).trim();
    if (!cleanSeed) {
      setError('Enter a seed keyword or topic.');
      return;
    }
    const seq = ++reqSeqRef.current;
    if (overrideSeed) setSeed(overrideSeed);
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const endpoint =
        toolId === 'google-autocomplete-keyword-generator'
          ? '/api/tools/autocomplete'
          : toolId === 'people-also-ask-finder'
            ? '/api/tools/people-also-ask'
            : '/api/tools/keyword-research';
      const payload =
        toolId === 'google-autocomplete-keyword-generator'
          ? { seed: cleanSeed, lang, country, mode }
          : { seed: cleanSeed, lang, country };
      const res = await postJson<Record<string, any>>(endpoint, payload);
      if (seq === reqSeqRef.current) setData(res);
    } catch (err) {
      if (seq === reqSeqRef.current) setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      if (seq === reqSeqRef.current) setLoading(false);
    }
  };

  const rows: Array<Record<string, any>> = useMemo(() => {
    if (!data) return [];
    const rawList = (data.suggestions || data.questions || data.keywords || []) as Array<Record<string, any>>;
    if (!filterText.trim()) return rawList;
    const f = filterText.toLowerCase();
    return rawList.filter((r) => String(r.keyword || r.question || '').toLowerCase().includes(f));
  }, [data, filterText]);

  const csvOutput = useMemo(() => {
    if (!rows.length) return '';
    if (toolId === 'people-also-ask-finder') {
      return ['Question,Starter,Intent,Words', ...rows.map((r) => [r.question, r.starter, r.intent, r.wordCount].map(toCsvCell).join(','))].join('\n');
    }
    if (toolId === 'keyword-research-tool') {
      return [
        'Keyword,Bucket,Intent,Words,Length Tier,Competition Proxy',
        ...rows.map((r) => [r.keyword, r.bucket, r.intent, r.wordCount, r.lengthTier, r.competitionProxy].map(toCsvCell).join(',')),
      ].join('\n');
    }
    return ['Keyword,Group,Intent,Words', ...rows.map((r) => [r.keyword, r.group, r.intent, r.wordCount].map(toCsvCell).join(','))].join('\n');
  }, [rows, toolId]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <input
          type="text"
          value={seed}
          onChange={(e) => setSeed(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && run()}
          placeholder="Enter seed keyword..."
          className="sm:col-span-5 px-4 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100"
        />
        <select
          value={lang}
          onChange={(e) => setLang(e.target.value)}
          aria-label="Language"
          className="sm:col-span-2 px-3 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-xl"
        >
          <option value="en">English (en)</option>
          <option value="fr">French (fr)</option>
          <option value="de">German (de)</option>
          <option value="es">Spanish (es)</option>
          <option value="it">Italian (it)</option>
          <option value="pt">Portuguese (pt)</option>
          <option value="nl">Dutch (nl)</option>
          <option value="tr">Turkish (tr)</option>
          <option value="ur">Urdu (ur)</option>
          <option value="ar">Arabic (ar)</option>
        </select>
        <select
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          aria-label="Country"
          className="sm:col-span-2 px-3 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-xl"
        >
          <option value="us">US</option>
          <option value="gb">UK</option>
          <option value="fr">France</option>
          <option value="de">Germany</option>
          <option value="es">Spain</option>
          <option value="it">Italy</option>
          <option value="ca">Canada</option>
          <option value="pk">Pakistan</option>
          <option value="in">India</option>
        </select>
        {toolId === 'google-autocomplete-keyword-generator' ? (
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as 'basic' | 'alpha' | 'questions')}
            aria-label="Expansion mode"
            className="sm:col-span-3 px-3 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-xl"
          >
            <option value="basic">Basic Seed</option>
            <option value="alpha">A–Z Expansion</option>
            <option value="questions">Question Modifiers</option>
          </select>
        ) : (
          <button
            type="button"
            onClick={() => run()}
            disabled={loading}
            className="sm:col-span-3 px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>{loading ? 'Fetching…' : toolId === 'people-also-ask-finder' ? 'Find Questions' : 'Research Keywords'}</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        {toolId === 'google-autocomplete-keyword-generator' && (
          <button
            type="button"
            onClick={() => run()}
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 me-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>{loading ? 'Expanding Autocomplete…' : 'Generate Autocomplete Keywords'}</span>
          </button>
        )}
        <span className="text-[#1D4ED8] dark:text-blue-400 font-semibold">Try sample:</span>
        {(toolId === 'people-also-ask-finder'
          ? ['technical seo audit', 'qr code generator', 'backlink checker']
          : ['seo checklist', 'qr code', 'technical seo']
        ).map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => run(sample)}
            className="px-2.5 py-1 rounded-lg bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 hover:border-[#C7B48E] dark:hover:border-slate-600 text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            {sample}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-900 text-sm">{error}</div>
      )}

      {data && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-slate-100">{rows.length}</strong> unique live results · Source: {data.source}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter results..."
                className="px-3 py-1.5 text-xs bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-lg"
              />
              <CopyBtn text={rows.map((r) => r.keyword || r.question).join('\n')} label="Copy List" />
              <button
                type="button"
                onClick={() => downloadFile(`${toolId}-${seed.replace(/\s+/g, '-').toLowerCase()}.csv`, csvOutput, 'text/csv')}
                className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
            </div>
          </div>

          {data.disclaimer && (
            <div className="p-3 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
              {data.disclaimer}
            </div>
          )}

          <div className="overflow-x-auto max-h-[420px] overflow-y-auto border border-[#DFD3B8] dark:border-slate-700 rounded-xl">
            <table className="w-full text-left text-xs bg-[#FCF8EE] dark:bg-slate-900">
              <thead className="bg-[#E8DEC5] dark:bg-slate-800 text-slate-900 dark:text-slate-100 sticky top-0 border-b border-[#DFD3B8] dark:border-slate-700">
                <tr>
                  <th className="py-2.5 px-3">{toolId === 'people-also-ask-finder' ? 'Question' : 'Keyword'}</th>
                  <th className="py-2.5 px-3">{toolId === 'people-also-ask-finder' ? 'Starter' : 'Group / Bucket'}</th>
                  <th className="py-2.5 px-3">Intent</th>
                  {toolId === 'keyword-research-tool' && <th className="py-2.5 px-3">Tier / Heuristic</th>}
                  <th className="py-2.5 px-3">Words</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE0C9] dark:divide-slate-800">
                {rows.map((r, i) => (
                  <tr key={i} className="hover:bg-[#EFE6D2] dark:hover:bg-slate-800/60">
                    <td className="py-2 px-3 font-medium text-slate-900 dark:text-slate-100">{r.keyword || r.question}</td>
                    <td className="py-2 px-3 text-[#1D4ED8] dark:text-blue-400">{r.starter || r.group || r.bucket}</td>
                    <td className="py-2 px-3 text-slate-800 dark:text-slate-200">{r.intent}</td>
                    {toolId === 'keyword-research-tool' && (
                      <td className="py-2 px-3 text-slate-600 dark:text-slate-300">
                        {r.lengthTier} · {r.competitionProxy}
                      </td>
                    )}
                    <td className="py-2 px-3 font-mono text-slate-600 dark:text-slate-300">{r.wordCount}</td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-600 dark:text-slate-300">
                      No live autocomplete suggestions matched that query. Try a broader seed phrase or change language/country.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {toolId === 'people-also-ask-finder' && data.faqSchemaJson && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Draft FAQPage JSON-LD (edit answers before publishing)</h3>
                <CopyBtn text={data.faqSchemaJson} label="Copy JSON-LD" />
              </div>
              <pre className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 text-[11px] font-mono overflow-x-auto max-h-56">
                {data.faqSchemaJson}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. Keyword Cluster Generator (100% Browser-Local NLP Clustering)
// ---------------------------------------------------------------------------

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'for', 'of', 'to', 'in', 'on', 'at', 'by', 'with', 'from', 'is', 'are', 'be', 'do', 'does', 'can', 'will', 'how', 'what', 'why', 'when', 'where', 'which', 'who', 'your', 'my', 'our', 'best', 'free', 'online',
]);

function stemToken(token: string): string {
  return token
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/(ing|ers|ies|es|s)$/, (m) => (m === 'ies' ? 'y' : ''));
}

function classifyIntentLocal(kw: string): string {
  const l = kw.toLowerCase();
  if (/\b(vs|versus|compare|alternative)\b/.test(l)) return 'Comparison';
  if (/\b(buy|price|pricing|cost|cheap|discount|order)\b/.test(l)) return 'Transactional';
  if (/\b(tool|checker|generator|calculator|best|top|review)\b/.test(l)) return 'Commercial';
  return 'Informational';
}

function KeywordClusterWorkspace() {
  const [input, setInput] = useState(
    [
      'meta title checker',
      'free meta title checker online',
      'meta title length checker',
      'how to fix duplicate title tags',
      'xml sitemap validator',
      'free xml sitemap generator',
      'sitemap xml checker online',
      'canonical url checker',
      'how to fix canonical tag errors',
      'robots txt generator',
      'robots txt syntax checker',
      'core web vitals checker',
      'how to improve core web vitals',
      'page speed test mobile',
      'dns lookup tool',
      'check domain dns records',
    ].join('\n')
  );
  const [minOverlap, setMinOverlap] = useState(0.35);

  const clusters = useMemo(() => {
    const kws = [...new Set(input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean))];
    const tokenized = kws.map((kw) => {
      const tokens = kw
        .toLowerCase()
        .split(/\s+/)
        .map(stemToken)
        .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
      return { kw, set: new Set(tokens.length > 0 ? tokens : kw.toLowerCase().split(/\s+/)) };
    });

    const groups: Array<{ pillar: string; set: Set<string>; items: Array<{ kw: string; intent: string }> }> = [];
    for (const item of tokenized) {
      let bestIdx = -1;
      let bestScore = 0;
      for (let i = 0; i < groups.length; i++) {
        const g = groups[i];
        let shared = 0;
        item.set.forEach((tok) => {
          if (g.set.has(tok)) shared += 1;
        });
        const union = new Set([...item.set, ...g.set]).size;
        const score = union > 0 ? shared / union : 0;
        if (score >= minOverlap && score > bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }
      if (bestIdx >= 0) {
        groups[bestIdx].items.push({ kw: item.kw, intent: classifyIntentLocal(item.kw) });
        if (item.kw.length < groups[bestIdx].pillar.length) {
          groups[bestIdx].pillar = item.kw;
        }
      } else {
        groups.push({
          pillar: item.kw,
          set: new Set(item.set),
          items: [{ kw: item.kw, intent: classifyIntentLocal(item.kw) }],
        });
      }
    }
    return groups.sort((a, b) => b.items.length - a.items.length);
  }, [input, minOverlap]);

  const csvData = useMemo(() => {
    const lines = ['Cluster Pillar,Keyword,Intent,Cluster Size'];
    for (const c of clusters) {
      for (const item of c.items) {
        lines.push([c.pillar, item.kw, item.intent, c.items.length].map(toCsvCell).join(','));
      }
    }
    return lines.join('\n');
  }, [clusters]);

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
          Paste Keywords (one per line — processed 100% locally in your browser)
        </label>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={7}
          className="w-full p-3.5 text-sm font-mono bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
          <span>Similarity Threshold:</span>
          <input
            type="range"
            min="0.2"
            max="0.7"
            step="0.05"
            value={minOverlap}
            onChange={(e) => setMinOverlap(Number(e.target.value))}
          />
          <span className="font-mono text-[#1D4ED8] dark:text-blue-400">{Math.round(minOverlap * 100)}%</span>
        </label>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-600 dark:text-slate-300">
            <strong>{clusters.length}</strong> clusters generated
          </span>
          <CopyBtn text={csvData} label="Copy CSV" />
          <button
            type="button"
            onClick={() => downloadFile('keyword-clusters.csv', csvData, 'text/csv')}
            className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {clusters.map((cluster, idx) => (
          <div key={idx} className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100 capitalize">{cluster.pillar}</p>
              <span className="text-[11px] font-mono font-bold text-[#1D4ED8] dark:text-blue-400 shrink-0">
                {cluster.items.length} kw
              </span>
            </div>
            <ul className="space-y-1 text-xs text-slate-800 dark:text-slate-200">
              {cluster.items.map((item, j) => (
                <li key={j} className="flex items-center justify-between gap-2">
                  <span>{item.kw}</span>
                  <span className="text-[10px] text-[#1D4ED8] dark:text-blue-400 shrink-0">{item.intent}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6 & 7. AI Meta Title Generator / AI Meta Description Generator
// ---------------------------------------------------------------------------

function AiMetaWorkspace({ toolId }: { toolId: 'ai-meta-title-generator' | 'ai-meta-description-generator' }) {
  const mode = toolId === 'ai-meta-description-generator' ? 'description' : 'title';
  const [topic, setTopic] = useState('How to run a complete technical SEO audit');
  const [primaryKeyword, setPrimaryKeyword] = useState('technical seo audit');
  const [brandName, setBrandName] = useState('naviseo.org');
  const [audience, setAudience] = useState('website owners and developers');
  const [tone, setTone] = useState<'direct' | 'professional' | 'friendly' | 'technical'>('direct');
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    engine: string;
    engineLabel: string;
    extractedContext: string | null;
    suggestions: Array<{ angle: string; text: string; chars: number; px?: number; estPx?: number }>;
  } | null>(null);

  const generate = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await postJson<typeof result>('/api/tools/ai-meta', {
        mode,
        topic,
        primaryKeyword,
        brandName,
        audience,
        tone,
        url,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Page Topic *</label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-xl"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Primary Keyword *</label>
          <input
            type="text"
            value={primaryKeyword}
            onChange={(e) => setPrimaryKeyword(e.target.value)}
            className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-xl"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Brand Name (optional)</label>
          <input
            type="text"
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-xl"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Target Audience (optional)</label>
          <input
            type="text"
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-xl"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Tone</label>
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value as 'direct' | 'professional' | 'friendly' | 'technical')}
            className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-xl"
          >
            <option value="direct">Direct & Clear</option>
            <option value="professional">Professional</option>
            <option value="friendly">Friendly</option>
            <option value="technical">Technical</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Optional Live URL (reads H1 & intro)</label>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/post"
            className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-xl"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={generate}
        disabled={loading}
        className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
        <span>{loading ? 'Generating…' : mode === 'title' ? 'Generate Meta Titles' : 'Generate Meta Descriptions'}</span>
      </button>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-900 text-sm">{error}</div>
      )}

      {result && (
        <div className="space-y-3">
          <p className="text-xs text-[#1D4ED8] dark:text-blue-400">
            Engine: <strong className="text-slate-900 dark:text-slate-100">{result.engineLabel}</strong>
            {result.extractedContext ? ' · Live page context loaded.' : ''}
          </p>
          <div className="space-y-3">
            {result.suggestions.map((s, idx) => {
              const htmlSnippet =
                mode === 'title'
                  ? `<title>${s.text.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</title>`
                  : `<meta name="description" content="${s.text.replace(/"/g, '&quot;')}" />`;
              return (
                <div key={idx} className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#1D4ED8] dark:text-blue-400 uppercase">{s.angle}</span>
                    <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                      {s.chars} chars{typeof (s.px ?? s.estPx) === 'number' ? ` · ${s.px ?? s.estPx}/600 Arial px` : ''}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-snug">{s.text}</p>
                  <div className="flex flex-wrap gap-2">
                    <CopyBtn text={s.text} label="Copy Text" />
                    <CopyBtn text={htmlSnippet} label="Copy HTML Tag" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 8. DNS Lookup
// ---------------------------------------------------------------------------

function DnsLookupWorkspace() {
  const [domain, setDomain] = useState('naviseo.org');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Record<string, any> | null>(null);

  const run = async (override?: string) => {
    const target = (override ?? domain).trim();
    if (!target) {
      setError('Enter a domain name (e.g. naviseo.org).');
      return;
    }
    setDomain(target);
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      setResult(await postJson('/api/tools/dns-lookup', { domain: target }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'DNS lookup failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && run()}
          placeholder="example.com"
          className="flex-1 px-4 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-xl font-mono"
        />
        <button
          type="button"
          onClick={() => run()}
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
          <span>{loading ? 'Resolving…' : 'Lookup DNS Records'}</span>
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-[#1D4ED8] dark:text-blue-400 font-semibold">Try sample:</span>
        {['naviseo.org', '2qrcode.com', 'w3.org'].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => run(s)}
            className="px-2.5 py-1 rounded-lg bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 hover:border-[#C7B48E] dark:hover:border-slate-600 font-mono cursor-pointer"
          >
            {s}
          </button>
        ))}
      </div>

      {error && <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-900 text-sm">{error}</div>}

      {result && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span>
              Resolved <strong className="text-slate-900 dark:text-slate-100">{result.domain}</strong> ·{' '}
              <strong>{result.totalRecords}</strong> total record(s)
            </span>
            <CopyBtn text={JSON.stringify(result.records, null, 2)} label="Copy JSON" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(['A', 'AAAA', 'NS', 'CNAME', 'SPF', 'DMARC'] as const).map((type) => {
              const vals: string[] = result.records?.[type] || [];
              return (
                <div key={type} className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 space-y-1.5">
                  <p className="text-xs font-bold text-[#1D4ED8] dark:text-blue-400">{type} Records ({vals.length})</p>
                  {vals.length > 0 ? (
                    <ul className="space-y-1 font-mono text-xs text-slate-900 dark:text-slate-100 break-all">
                      {vals.map((v, i) => (
                        <li key={i}>{v}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-600 dark:text-slate-300">None returned</p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 space-y-2">
            <p className="text-xs font-bold text-[#1D4ED8] dark:text-blue-400">MX Records ({result.records?.MX?.length || 0})</p>
            {(result.records?.MX || []).length > 0 ? (
              <ul className="space-y-1 font-mono text-xs text-slate-900 dark:text-slate-100">
                {result.records.MX.map((m: { priority: number; exchange: string }, i: number) => (
                  <li key={i}>
                    Priority {m.priority} → {m.exchange}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-300">No MX records returned</p>
            )}
          </div>

          <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 space-y-2">
            <p className="text-xs font-bold text-[#1D4ED8] dark:text-blue-400">TXT Records ({result.records?.TXT?.length || 0})</p>
            {(result.records?.TXT || []).length > 0 ? (
              <ul className="space-y-1.5 font-mono text-xs text-slate-900 dark:text-slate-100 break-all">
                {result.records.TXT.map((t: string, i: number) => (
                  <li key={i} className="p-2 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 border border-[#EAE0C9] dark:border-slate-800">
                    {t}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-300">No TXT records returned</p>
            )}
          </div>

          {result.records?.SOA && (
            <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-100 space-y-1">
              <p className="font-sans font-bold text-[#1D4ED8] dark:text-blue-400">SOA Authority</p>
              <p>Primary NS: {result.records.SOA.nsname} · Hostmaster: {result.records.SOA.hostmaster}</p>
              <p>Serial: {result.records.SOA.serial} · Refresh: {result.records.SOA.refresh}s · Retry: {result.records.SOA.retry}s</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 9. Domain Age Checker (Live RDAP)
// ---------------------------------------------------------------------------

function DomainAgeWorkspace() {
  const [domain, setDomain] = useState('w3.org');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Record<string, any> | null>(null);

  const run = async (override?: string) => {
    const target = (override ?? domain).trim();
    if (!target) {
      setError('Enter a domain name.');
      return;
    }
    setDomain(target);
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      setResult(await postJson('/api/tools/domain-age', { domain: target }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Domain age check failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && run()}
          placeholder="example.com"
          className="flex-1 px-4 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-xl font-mono"
        />
        <button
          type="button"
          onClick={() => run()}
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          <span>{loading ? 'Checking RDAP…' : 'Check Domain Age'}</span>
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-[#1D4ED8] dark:text-blue-400 font-semibold">Try sample:</span>
        {['w3.org', 'bbc.co.uk', 'google.fr', 'naviseo.org'].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => run(s)}
            className="px-2.5 py-1 rounded-lg bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 hover:border-[#C7B48E] dark:hover:border-slate-600 font-mono cursor-pointer"
          >
            {s}
          </button>
        ))}
      </div>

      {error && <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-900 text-sm">{error}</div>}

      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
              <p className="text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400 uppercase">
                {result.isArchiveEstimate ? 'Online History (Min.)' : 'Domain Age'}
              </p>
              <p className="mt-1 text-lg font-bold font-display text-slate-900 dark:text-slate-100">
                {result.age ? `${result.age.years}y ${result.age.months}m ${result.age.days}d` : 'Not disclosed'}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
              <p className="text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400 uppercase">
                {result.isArchiveEstimate ? 'First Archive Snapshot' : 'Registered Date'}
              </p>
              <p className="mt-1 text-sm font-mono font-bold text-slate-900 dark:text-slate-100">
                {result.registeredAt
                  ? result.registeredAt.slice(0, 10)
                  : result.archiveFirstSeenAt
                    ? result.archiveFirstSeenAt.slice(0, 10)
                    : '—'}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
              <p className="text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400 uppercase">Expires</p>
              <p className="mt-1 text-sm font-mono font-bold text-slate-900 dark:text-slate-100">
                {result.expiresAt ? result.expiresAt.slice(0, 10) : '—'}
              </p>
              {typeof result.daysUntilExpiry === 'number' && (
                <p className="text-[10px] text-slate-600 dark:text-slate-300">{result.daysUntilExpiry} days left</p>
              )}
            </div>
            <div className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
              <p className="text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400 uppercase">Registrar / Source</p>
              <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100 break-words">
                {result.registrar || result.source || 'Not listed'}
              </p>
            </div>
          </div>

          <p className={`text-xs p-3 rounded-xl border ${result.isArchiveEstimate ? 'bg-amber-50 border-amber-300 text-amber-950' : 'text-slate-600 dark:text-slate-300 bg-[#F5EFE1] dark:bg-[#0B1120] border-[#DFD3B8] dark:border-slate-700'}`}>
            {result.note}
          </p>

          {(result.nameservers?.length > 0 || result.status?.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700">
                <p className="text-xs font-bold text-[#1D4ED8] dark:text-blue-400 mb-1.5">Nameservers</p>
                <ul className="space-y-1 text-xs font-mono text-slate-900 dark:text-slate-100">
                  {(result.nameservers || []).map((ns: string) => (
                    <li key={ns}>{ns}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 rounded-xl bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700">
                <p className="text-xs font-bold text-[#1D4ED8] dark:text-blue-400 mb-1.5">EPP Status Flags</p>
                <ul className="space-y-1 text-xs font-mono text-slate-900 dark:text-slate-100">
                  {(result.status || []).map((st: string) => (
                    <li key={st}>{st}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 10. LLMs.txt Generator (100% Browser-Local + Optional Live Sitemap Import)
// ---------------------------------------------------------------------------

function LlmsTxtWorkspace() {
  const [siteName, setSiteName] = useState('naviseo.org');
  const [summary, setSummary] = useState('Free technical SEO audit platform with live HTML inspection, structured data tools, and practical documentation.');
  const [details, setDetails] = useState('Use canonical English URLs listed below for citations, product descriptions, and tool workflows.');
  const [sitemapUrl, setSitemapUrl] = useState('https://2qrcode.com/sitemap.xml');
  const [importLoading, setImportLoading] = useState(false);
  const [importNote, setImportNote] = useState<string | null>(null);
  const [linksText, setLinksText] = useState(
    [
      'Home | https://example.com/ | Main product overview and quick start',
      'Tools | https://example.com/tools | Free browser and server diagnostic utilities',
      'Blog | https://example.com/blog | Step-by-step tutorials and technical guides',
      'Pricing | https://example.com/pricing | Transparent free and paid plans',
    ].join('\n')
  );

  const importSitemap = async () => {
    setImportLoading(true);
    setImportNote(null);
    try {
      const data = await postJson<{ urls?: string[]; error?: string }>('/api/tools/inspect', {
        mode: 'sitemap',
        url: sitemapUrl,
      });
      const list = Array.isArray(data.urls) ? data.urls.slice(0, 30) : [];
      if (list.length === 0) {
        setImportNote('No URLs found inside that sitemap.');
        return;
      }
      setLinksText(
        list
          .map((u) => {
            try {
              const p = new URL(u).pathname;
              const slug = p.split('/').filter(Boolean).pop() || 'Home';
              const label = slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
              return `${label} | ${u} | Public canonical page`;
            } catch {
              return `Page | ${u} | Public page`;
            }
          })
          .join('\n')
      );
      setImportNote(`Imported ${list.length} URL(s) from ${sitemapUrl}.`);
    } catch (err) {
      setImportNote(err instanceof Error ? err.message : 'Unable to fetch sitemap.');
    } finally {
      setImportLoading(false);
    }
  };

  const generated = useMemo(() => {
    const rows = linksText
      .split(/\r?\n/)
      .map((line) => line.split('|').map((s) => s.trim()))
      .filter((parts) => parts.length >= 2 && /^https?:\/\//i.test(parts[1]));

    const lines = [
      `# ${siteName.trim() || 'Your Website'}`,
      `> ${summary.trim() || 'Concise summary of what this website offers.'}`,
      '',
      details.trim(),
      '',
      '## Key Pages',
      ...rows.map(([title, link, desc]) => `- [${title || link}](${link})${desc ? `: ${desc}` : ''}`),
      '',
    ];
    return lines.join('\n').replace(/\n{3,}/g, '\n\n');
  }, [siteName, summary, details, linksText]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Site / Brand Name</label>
          <input
            type="text"
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-xl"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Import URLs from Sitemap (optional)</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={sitemapUrl}
              onChange={(e) => setSitemapUrl(e.target.value)}
              className="flex-1 px-3 py-2 text-xs font-mono bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-xl"
            />
            <button
              type="button"
              onClick={importSitemap}
              disabled={importLoading}
              className="px-3 py-2 rounded-xl bg-[#E8DEC5] dark:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700 hover:border-[#C7B48E] dark:hover:border-slate-600 text-xs font-semibold cursor-pointer"
            >
              {importLoading ? 'Loading…' : 'Import'}
            </button>
          </div>
          {importNote && <p className="mt-1 text-[11px] text-[#1D4ED8] dark:text-blue-400">{importNote}</p>}
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">One-Line Summary (&gt; blockquote)</label>
          <input
            type="text"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-xl"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Usage Notes</label>
          <input
            type="text"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-xl"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Pages (Title | URL | Short Description)</label>
          <textarea
            value={linksText}
            onChange={(e) => setLinksText(e.target.value)}
            rows={5}
            className="w-full p-3 text-xs font-mono bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-xl"
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Generated /llms.txt Output</p>
          <div className="flex gap-2">
            <CopyBtn text={generated} label="Copy llms.txt" />
            <button
              type="button"
              onClick={() => downloadFile('llms.txt', generated, 'text/plain;charset=utf-8')}
              className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download llms.txt</span>
            </button>
          </div>
        </div>
        <pre className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700 text-xs font-mono overflow-x-auto max-h-72">
          {generated}
        </pre>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 12. Keyword Search Volume Checker (Honest Live Signals + CSV Importer)
// ---------------------------------------------------------------------------

function KeywordVolumeWorkspace() {
  const [kwInput, setKwInput] = useState('technical seo\ncanonical url\nxml sitemap\ndomain age checker');
  const [lang, setLang] = useState('en');
  const [country, setCountry] = useState('us');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<Record<string, any> | null>(null);
  const [csvRows, setCsvRows] = useState<Array<{ keyword: string; metric: string; extra: string }>>([]);

  const run = async () => {
    const keywords = kwInput.split(/\r?\n/).map((k) => k.trim()).filter(Boolean).slice(0, 12);
    if (keywords.length === 0) {
      setError('Enter at least one keyword.');
      return;
    }
    setLoading(true);
    setError(null);
    setData(null);
    try {
      setData(await postJson('/api/tools/keyword-volume', { keywords, lang, country }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check failed.');
    } finally {
      setLoading(false);
    }
  };

  const parseDelimitedLine = (line: string, delim: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delim && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const handleCsvUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '').replace(/^\uFEFF/, '');
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        setCsvRows([]);
        return;
      }
      const header = lines[0];
      const delim = header.includes('\t') ? '\t' : ',';
      const parsed = lines.slice(1, 101).map((line) => {
        const cols = parseDelimitedLine(line, delim);
        return { keyword: cols[0] || '', metric: cols[1] || '—', extra: cols[2] || '' };
      }).filter((r) => r.keyword);
      setCsvRows(parsed);
    };
    reader.readAsText(file);
  };

  const signalsCsv = useMemo(() => {
    if (!data?.results?.length) return '';
    return [
      'Keyword,Demand Signal,Autocomplete Breadth,Exact Rank,Wiki 30-Day Views,Intent',
      ...(data.results as Array<Record<string, any>>).map((row) =>
        [
          row.keyword,
          row.demandSignal,
          row.autocompleteSuggestions,
          row.exactMatchSuggestPosition ?? '',
          row.wikipediaViews30d ?? '',
          row.intent,
        ].map(toCsvCell).join(',')
      ),
    ].join('\n');
  }, [data]);

  return (
    <div className="space-y-5">
      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs leading-relaxed">
        <strong>Honest Data Note:</strong> Exact monthly Google search volumes come only from Google Ads Keyword Planner or licensed paid APIs—we never fabricate fake volume numbers. This tool measures <strong>real live Google Autocomplete demand signals</strong> and <strong>Wikimedia 30-day topic pageviews</strong>, and lets you import your own GSC or Keyword Planner CSV/TSV locally in your browser.
      </div>

      <textarea
        value={kwInput}
        onChange={(e) => setKwInput(e.target.value)}
        rows={4}
        placeholder="Enter up to 12 keywords, one per line..."
        className="w-full p-3.5 text-sm font-mono bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-xl"
      />

      <div className="flex flex-wrap items-center gap-3">
        <select value={lang} onChange={(e) => setLang(e.target.value)} className="px-3 py-2 text-xs bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-xl">
          <option value="en">English (en)</option>
          <option value="fr">French (fr)</option>
          <option value="de">German (de)</option>
          <option value="es">Spanish (es)</option>
          <option value="it">Italian (it)</option>
          <option value="pt">Portuguese (pt)</option>
          <option value="nl">Dutch (nl)</option>
          <option value="tr">Turkish (tr)</option>
          <option value="ur">Urdu (ur)</option>
          <option value="ar">Arabic (ar)</option>
        </select>
        <select value={country} onChange={(e) => setCountry(e.target.value)} className="px-3 py-2 text-xs bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-xl">
          <option value="us">US</option>
          <option value="gb">UK</option>
          <option value="fr">France</option>
          <option value="de">Germany</option>
          <option value="es">Spain</option>
          <option value="it">Italy</option>
          <option value="ca">Canada</option>
          <option value="pk">Pakistan</option>
          <option value="in">India</option>
        </select>
        <button
          type="button"
          onClick={run}
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          <span>{loading ? 'Checking Signals…' : 'Check Live Demand Signals'}</span>
        </button>
        <label className="px-3.5 py-2 rounded-xl bg-[#E8DEC5] dark:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700 hover:border-[#C7B48E] dark:hover:border-slate-600 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer">
          <Upload className="w-3.5 h-3.5" />
          <span>Import GSC / Planner CSV</span>
          <input type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values" className="hidden" onChange={(e) => handleCsvUpload(e.target.files?.[0])} />
        </label>
        {signalsCsv && (
          <button
            type="button"
            onClick={() => downloadFile('keyword-demand-signals.csv', signalsCsv, 'text/csv')}
            className="px-3.5 py-2 rounded-xl bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        )}
      </div>

      {error && <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-900 text-sm">{error}</div>}

      {data && (
        <div className="overflow-x-auto border border-[#DFD3B8] dark:border-slate-700 rounded-xl">
          <table className="w-full text-left text-xs bg-[#FCF8EE] dark:bg-slate-900">
            <thead className="bg-[#E8DEC5] dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-b border-[#DFD3B8] dark:border-slate-700">
              <tr>
                <th className="py-2.5 px-3">Keyword</th>
                <th className="py-2.5 px-3">Demand Signal</th>
                <th className="py-2.5 px-3">Autocomplete Breadth</th>
                <th className="py-2.5 px-3">Exact Rank</th>
                <th className="py-2.5 px-3">Wiki 30-Day Views</th>
                <th className="py-2.5 px-3">Intent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE0C9] dark:divide-slate-800">
              {(data.results || []).map((row: Record<string, any>, i: number) => (
                <tr key={i}>
                  <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-slate-100">{row.keyword}</td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`font-bold ${
                        row.demandSignal === 'Very High Signal'
                          ? 'text-emerald-900'
                          : row.demandSignal === 'High Signal'
                            ? 'text-emerald-700'
                            : row.demandSignal === 'Moderate Signal'
                              ? 'text-amber-800'
                              : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {row.demandSignal}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono">{row.autocompleteSuggestions}</td>
                  <td className="py-2.5 px-3 font-mono">{row.exactMatchSuggestPosition ? `#${row.exactMatchSuggestPosition}` : '—'}</td>
                  <td className="py-2.5 px-3 font-mono">
                    {typeof row.wikipediaViews30d === 'number'
                      ? `${row.wikipediaViews30d.toLocaleString()} (${row.wikipediaArticle})`
                      : '—'}
                  </td>
                  <td className="py-2.5 px-3">{row.intent}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {csvRows.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Imported CSV Preview (browser-local, {csvRows.length} rows)</p>
          <div className="overflow-x-auto max-h-60 border border-[#DFD3B8] dark:border-slate-700 rounded-xl">
            <table className="w-full text-left text-xs bg-[#FCF8EE] dark:bg-slate-900">
              <thead className="bg-[#E8DEC5] dark:bg-slate-800 text-slate-900 dark:text-slate-100">
                <tr>
                  <th className="py-2 px-3">Column 1 (Keyword/Query)</th>
                  <th className="py-2 px-3">Column 2 (Volume/Clicks)</th>
                  <th className="py-2 px-3">Column 3 (Impressions/CPC)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE0C9] dark:divide-slate-800">
                {csvRows.map((r, i) => (
                  <tr key={i}>
                    <td className="py-1.5 px-3 font-medium">{r.keyword}</td>
                    <td className="py-1.5 px-3 font-mono">{r.metric}</td>
                    <td className="py-1.5 px-3 font-mono">{r.extra || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdvancedSeoToolsWorkspace({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'page-speed-checker':
    case 'core-web-vitals-checker':
      return <SpeedAndVitalsWorkspace toolId={toolId} />;
    case 'google-autocomplete-keyword-generator':
    case 'people-also-ask-finder':
    case 'keyword-research-tool':
      return <KeywordDiscoveryWorkspace toolId={toolId} />;
    case 'keyword-cluster-generator':
      return <KeywordClusterWorkspace />;
    case 'ai-meta-title-generator':
    case 'ai-meta-description-generator':
      return <AiMetaWorkspace toolId={toolId} />;
    case 'dns-lookup':
      return <DnsLookupWorkspace />;
    case 'domain-age-checker':
      return <DomainAgeWorkspace />;
    case 'llms-txt-generator':
      return <LlmsTxtWorkspace />;
    case 'keyword-search-volume-checker':
      return <KeywordVolumeWorkspace />;
    default:
      return null;
  }
}
