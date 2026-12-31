import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Monitor, Smartphone } from 'lucide-react';
import { SERP_LIMITS, truncateToSerpPixels } from '../../lib/seo/pixelWidth.ts';

interface PageCheckerEditorProps {
  initialUrl?: string;
  initialTitle?: string;
  initialDescription?: string;
  initialOgImage?: string | null;
}

export function PageCheckerEditor({
  initialUrl = 'https://naviseo.org/',
  initialTitle = '',
  initialDescription = '',
  initialOgImage = null,
}: PageCheckerEditorProps) {
  const [url, setUrl] = useState(initialUrl);
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [ogImage, setOgImage] = useState(initialOgImage || '');
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [socialTab, setSocialTab] = useState<'google' | 'facebook' | 'x' | 'linkedin'>('google');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setUrl(initialUrl);
    if (initialTitle) setTitle(initialTitle);
    if (initialDescription) setDescription(initialDescription);
    if (initialOgImage !== undefined) setOgImage(initialOgImage || '');
  }, [initialUrl, initialTitle, initialDescription, initialOgImage]);

  const metrics = useMemo(() => {
    const dtTitle = truncateToSerpPixels(title, SERP_LIMITS.desktopTitlePx, 20);
    const mbTitle = truncateToSerpPixels(title, SERP_LIMITS.mobileTitlePx, 18);
    const dtDesc = truncateToSerpPixels(description, SERP_LIMITS.desktopDescriptionPx, 14);
    const mbDesc = truncateToSerpPixels(description, SERP_LIMITS.mobileDescriptionPx, 13);
    return { dtTitle, mbTitle, dtDesc, mbDesc };
  }, [title, description]);

  const activeTitle = device === 'desktop' ? metrics.dtTitle : metrics.mbTitle;
  const activeDesc = device === 'desktop' ? metrics.dtDesc : metrics.mbDesc;
  const titleLimit = device === 'desktop' ? SERP_LIMITS.desktopTitlePx : SERP_LIMITS.mobileTitlePx;
  const descLimit = device === 'desktop' ? SERP_LIMITS.desktopDescriptionPx : SERP_LIMITS.mobileDescriptionPx;

  let displayHost = 'example.com';
  let displayBreadcrumb = 'example.com';
  try {
    const u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    displayHost = u.hostname.replace(/^www\./, '');
    const parts = u.pathname.split('/').filter(Boolean);
    displayBreadcrumb = parts.length > 0 ? `${displayHost} › ${parts.slice(0, 3).join(' › ')}` : displayHost;
  } catch {
    // keep default
  }

  const escapeAttr = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const htmlSnippet = [
    `<title>${escapeAttr(title || 'Your Page Title')}</title>`,
    `<meta name="description" content="${escapeAttr(description || 'Your meta description')}" />`,
    `<meta property="og:title" content="${escapeAttr(title || 'Your Page Title')}" />`,
    `<meta property="og:description" content="${escapeAttr(description || 'Your meta description')}" />`,
    ogImage ? `<meta property="og:image" content="${escapeAttr(ogImage)}" />` : null,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ]
    .filter(Boolean)
    .join('\n');

  const copyTags = async () => {
    try {
      await navigator.clipboard.writeText(htmlSnippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked
    }
  };

  return (
    <section className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-display">
            Live SERP &amp; Social Snippet Editor
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Pixel widths measured {activeTitle.method === 'canvas' ? 'live with Canvas Arial font metrics' : 'with Arial glyph width ratios'}.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#E8DEC5] dark:bg-slate-800 rounded-lg self-start border border-[#DFD3B8] dark:border-slate-700">
          <button
            type="button"
            onClick={() => setDevice('desktop')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              device === 'desktop'
                ? 'bg-[#FCF8EE] dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
            Desktop
          </button>
          <button
            type="button"
            onClick={() => setDevice('mobile')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              device === 'mobile'
                ? 'bg-[#FCF8EE] dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
            Mobile
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Inputs */}
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="editor-title" className="font-semibold text-slate-900 dark:text-slate-100">
                Title tag
              </label>
              <span
                className={`font-mono tabular-nums font-semibold ${
                  activeTitle.truncated
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {title.length} chars · {activeTitle.px} / {titleLimit}px · {activeTitle.truncated ? 'Truncates' : 'Good length'}
              </span>
            </div>
            <input
              id="editor-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Write a clear, descriptive page title..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#EFE6D2] dark:bg-slate-800 border border-[#D0C0A0] dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
            <div className="mt-2 h-2 w-full bg-[#E8DEC5] dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${activeTitle.truncated ? 'bg-amber-500' : 'bg-emerald-600'}`}
                style={{ width: `${Math.min(100, (activeTitle.px / titleLimit) * 100)}%` }}
              />
            </div>
            {activeTitle.truncated && (
              <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                Truncates on {device} around character {activeTitle.cutIndex}. Put important words earlier.
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="editor-desc" className="font-semibold text-slate-900 dark:text-slate-100">
                Meta description
              </label>
              <span
                className={`font-mono tabular-nums font-semibold ${
                  activeDesc.truncated
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {description.length} chars · {activeDesc.px} / {descLimit}px · {activeDesc.truncated ? 'Truncates' : 'Good length'}
              </span>
            </div>
            <textarea
              id="editor-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summarize what the visitor gets from this page in 120–155 characters..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#EFE6D2] dark:bg-slate-800 border border-[#D0C0A0] dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
            <div className="mt-2 h-2 w-full bg-[#E8DEC5] dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${activeDesc.truncated ? 'bg-amber-500' : 'bg-emerald-600'}`}
                style={{ width: `${Math.min(100, (activeDesc.px / descLimit) * 100)}%` }}
              />
            </div>
          </div>

          <div>
            <label htmlFor="editor-og-img" className="block text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
              Social preview image URL (optional)
            </label>
            <input
              id="editor-og-img"
              type="url"
              value={ogImage}
              onChange={(e) => setOgImage(e.target.value)}
              placeholder="https://naviseo.org/assets/cover.jpg"
              className="w-full px-3.5 py-2 text-xs font-mono bg-[#EFE6D2] dark:bg-slate-800 border border-[#D0C0A0] dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <div className="pt-2">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">Copy-ready HTML tags</span>
              <button
                type="button"
                onClick={copyTags}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D0C0A0] dark:border-slate-700 bg-[#FCF8EE] dark:bg-slate-800 hover:bg-[#EFE6D2] dark:hover:bg-slate-700 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy HTML meta tags'}
              </button>
            </div>
            <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-100 text-[11px] font-mono overflow-x-auto leading-relaxed">
              {htmlSnippet}
            </pre>
          </div>
        </div>

        {/* Previews */}
        <div className="space-y-4">
          <div className="flex items-center gap-1 p-1 bg-[#E8DEC5] dark:bg-slate-800 rounded-lg w-fit border border-[#DFD3B8] dark:border-slate-700">
            {(
              [
                ['google', 'Google'],
                ['facebook', 'Facebook'],
                ['x', 'X'],
                ['linkedin', 'LinkedIn'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setSocialTab(k)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  socialTab === k
                    ? 'bg-[#FCF8EE] dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {socialTab === 'google' && (
            <div className="space-y-4">
              {/* Desktop Google preview */}
              <div className="bg-[#FCF8EE] border border-[#DFD3B8] rounded-xl p-5 space-y-1 relative overflow-hidden">
                <div className="flex items-center justify-between text-[11px] text-slate-500 mb-2">
                  <span className="font-semibold text-slate-700">Desktop preview</span>
                  <span className="font-mono tabular-nums">max {SERP_LIMITS.desktopTitlePx}px</span>
                </div>
                <div className="text-xs text-slate-600 truncate">{displayBreadcrumb}</div>
                <div
                  className="text-[#1a0dab] font-normal leading-snug break-words"
                  style={{ fontFamily: 'Arial, sans-serif', fontSize: '20px' }}
                >
                  {metrics.dtTitle.displayText || 'Your page title preview appears here'}
                </div>
                <div
                  className="text-[#4d5156] leading-relaxed break-words"
                  style={{ fontFamily: 'Arial, sans-serif', fontSize: '14px' }}
                >
                  {metrics.dtDesc.displayText ||
                    'Write a helpful meta description so visitors understand what they will find before clicking.'}
                </div>
              </div>

              {/* Mobile Google preview */}
              <div className="bg-[#FCF8EE] border border-[#DFD3B8] rounded-xl p-4 space-y-1 max-w-[380px] relative overflow-hidden">
                <div className="flex items-center justify-between text-[11px] text-slate-500 mb-2">
                  <span className="font-semibold text-slate-700">Mobile preview</span>
                  <span className="font-mono tabular-nums">max {SERP_LIMITS.mobileTitlePx}px</span>
                </div>
                <div className="text-xs text-slate-600 truncate">{displayBreadcrumb}</div>
                <div
                  className="text-[#1a0dab] font-normal leading-snug break-words"
                  style={{ fontFamily: 'Arial, sans-serif', fontSize: '18px' }}
                >
                  {metrics.mbTitle.displayText || 'Your mobile title preview appears here'}
                </div>
                <div
                  className="text-[#4d5156] leading-relaxed break-words"
                  style={{ fontFamily: 'Arial, sans-serif', fontSize: '13px' }}
                >
                  {metrics.mbDesc.displayText ||
                    'Keep key phrases early for smaller mobile search snippets.'}
                </div>
              </div>
            </div>
          )}

          {socialTab !== 'google' && (
            <div className="bg-[#FCF8EE] border border-[#DFD3B8] rounded-xl overflow-hidden max-w-[520px]">
              <div className="aspect-[1.91/1] bg-[#E8DEC5] flex items-center justify-center text-xs text-slate-500 relative overflow-hidden">
                {ogImage ? (
                  <img
                    src={ogImage}
                    alt="Social card preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <span>Add an og:image URL (recommended 1200×630)</span>
                )}
              </div>
              <div className="p-4 space-y-1">
                <div className="text-[11px] uppercase tracking-wide text-slate-500">{displayHost}</div>
                <div className="text-base font-bold text-slate-900 leading-snug line-clamp-2">
                  {title || 'Your social share headline'}
                </div>
                {socialTab !== 'x' && (
                  <div className="text-xs text-slate-600 line-clamp-2">
                    {description || 'Your Open Graph description appears here when shared.'}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
