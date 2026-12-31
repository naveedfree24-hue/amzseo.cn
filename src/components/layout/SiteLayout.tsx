import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, Globe, Mail, Menu, Search, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext.tsx';
import { SUPPORTED_LOCALES, TOOL_CATEGORY_ORDER, translateToolCategory, type LocaleCode, type ToolCategory } from '../../i18n/locales.ts';
import { useAppContext } from '../../context/AppContext.tsx';
import { CountryFlag } from './CountryFlag.tsx';
import { ThemeToggleButton } from '../ui/TechTerm.tsx';
import { SEO_TOOLS_CATALOG } from '../../content/toolsCatalog.ts';
import { BLOG_ARTICLES, BLOG_CATEGORIES } from '../../content/blogData.ts';

const TOOL_CATEGORY_DESCRIPTIONS: Record<ToolCategory, string> = {
  'Keyword Research': 'Suggestions, demand signals, clustering & PAA',
  'On-Page SEO': 'Metadata, headings, schema & snippet checks',
  'Technical SEO': 'Speed, Core Web Vitals, DNS, crawl & sitemaps',
  'Backlink & Authority': 'Live link verification, domain age & links',
  'AI SEO & GEO': 'Meta generators, LLMs.txt & citation readiness',
  'Content & Writing': 'Outlines, word counts, readability & clusters',
};

export function SiteLayout({ children }: { children: React.ReactNode }) {
  const { locale, localeMeta, t, switchLocale, localePath } = useI18n();
  const { user } = useAppContext();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [mobileBlogOpen, setMobileBlogOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<'tools' | 'blog' | null>(null);
  const [toolQuickQuery, setToolQuickQuery] = useState('');
  const langMenuRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const location = useLocation();

  useEffect(() => {
    setActiveDropdown(null);
    setMobileOpen(false);
    setLangMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!langMenuOpen && !activeDropdown) return;
    const onPointerDown = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActiveDropdown(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLangMenuOpen(false);
        setActiveDropdown(null);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [langMenuOpen, activeDropdown]);

  const filteredToolsByCat = useMemo(() => {
    const q = toolQuickQuery.trim().toLowerCase();
    return TOOL_CATEGORY_ORDER.map((category) => ({
      category,
      items: SEO_TOOLS_CATALOG.filter(
        (tool) =>
          (tool.category === category || Boolean(tool.secondaryCategories?.includes(category))) &&
          (!q || tool.name.toLowerCase().includes(q) || tool.id.includes(q))
      ),
    })).filter((g) => g.items.length > 0);
  }, [toolQuickQuery]);

  const latestGuides = useMemo(() => BLOG_ARTICLES.slice(0, 5), []);

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <div className="min-h-screen flex flex-col bg-[#F5EFE1] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]">
      {/* Slim Sticky Top Navigation Bar (3 clean zones, real crawlable links) */}
      <header className="sticky top-0 z-40 bg-[#F5EFE1]/95 dark:bg-[#0F172A]/95 backdrop-blur-sm border-b border-[#DFD3B8] dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand Logo */}
          <Link
            to={localePath('/')}
            aria-label="naviseo.org"
            className="inline-flex items-center shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <img
              src="/assets/optimized/logo-naviseo.webp"
              alt="naviseo.org"
              width={320}
              height={116}
              decoding="async"
              fetchPriority="high"
              className="h-9 w-auto rounded-md object-contain bg-[#FCF8EE] px-1 py-0.5"
            />
          </Link>

          {/* Zone 2: 5 concise single-line text links */}
          <nav ref={navRef} aria-label="Primary Navigation" className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300 relative">
            <Link
              to={localePath('/audit')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                isActive(localePath('/audit'))
                  ? 'text-[#0F172A] dark:text-white border-[#1D4ED8]'
                  : 'border-transparent hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              Audit
            </Link>

            <div className="relative">
              <div className="inline-flex items-center">
                <Link
                  to={localePath('/tools')}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    isActive(localePath('/tools'))
                      ? 'text-[#0F172A] dark:text-white border-[#1D4ED8]'
                      : 'border-transparent hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  {t.nav.tools}
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveDropdown((v) => (v === 'tools' ? null : 'tools'))}
                  aria-expanded={activeDropdown === 'tools'}
                  aria-haspopup="menu"
                  aria-label="Open tools menu"
                  className="ms-1 p-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${activeDropdown === 'tools' ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
              </div>

              {activeDropdown === 'tools' && (
                <div
                  role="menu"
                  className="fixed left-1/2 -translate-x-1/2 top-16 w-[980px] max-w-[94vw] max-h-[78vh] overflow-y-auto bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-2xl shadow-2xl p-5 z-50"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-4 border-b border-[#DFD3B8] dark:border-slate-800">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        All {SEO_TOOLS_CATALOG.length + 1} Free SEO Tools
                      </span>
                      <Link
                        to={localePath('/checker')}
                        onClick={() => setActiveDropdown(null)}
                        className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                      >
                        <span>Page Checker &amp; Editor</span>
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </Link>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                        <input
                          type="text"
                          value={toolQuickQuery}
                          onChange={(e) => setToolQuickQuery(e.target.value)}
                          placeholder="Search 45 tools..."
                          aria-label="Filter SEO tools"
                          className="pl-8 pr-3 py-1.5 w-52 rounded-lg bg-[#EFE6D2] dark:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                        />
                      </div>
                      <Link
                        to={localePath('/tools')}
                        onClick={() => setActiveDropdown(null)}
                        className="text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-[#1D4ED8] whitespace-nowrap"
                      >
                        View index →
                      </Link>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredToolsByCat.map(({ category, items }) => (
                      <div key={category} className="space-y-1.5">
                        <Link
                          to={localePath(`/tools?category=${encodeURIComponent(category)}`)}
                          onClick={() => setActiveDropdown(null)}
                          className="block text-xs font-bold text-slate-900 dark:text-white hover:text-[#1D4ED8] dark:hover:text-blue-400"
                        >
                          {translateToolCategory(category, t)} ({items.length})
                        </Link>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">{TOOL_CATEGORY_DESCRIPTIONS[category]}</p>
                        <ul className="space-y-0.5 pt-1">
                          {items.slice(0, 7).map((tool) => (
                            <li key={`${category}-${tool.id}`}>
                              <Link
                                to={localePath(`/tools/${tool.id}`)}
                                onClick={() => setActiveDropdown(null)}
                                className="block py-1 text-xs text-slate-600 dark:text-slate-300 hover:text-[#1D4ED8] dark:hover:text-blue-400 truncate"
                              >
                                {tool.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <div className="inline-flex items-center">
                <Link
                  to={localePath('/blog')}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    isActive(localePath('/blog'))
                      ? 'text-[#0F172A] dark:text-white border-[#1D4ED8]'
                      : 'border-transparent hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  Guides
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveDropdown((v) => (v === 'blog' ? null : 'blog'))}
                  aria-expanded={activeDropdown === 'blog'}
                  aria-haspopup="menu"
                  aria-label="Open guides menu"
                  className="ms-1 p-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${activeDropdown === 'blog' ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
              </div>

              {activeDropdown === 'blog' && (
                <div
                  role="menu"
                  className="absolute left-1/2 -translate-x-1/2 top-10 w-[560px] max-w-[92vw] bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-2xl shadow-2xl p-5 z-50"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white mb-2">Categories ({BLOG_CATEGORIES.length})</p>
                      <ul className="space-y-1">
                        {BLOG_CATEGORIES.map((cat) => (
                          <li key={cat.slug}>
                            <Link
                              to={localePath(`/blog/category/${cat.slug}`)}
                              onClick={() => setActiveDropdown(null)}
                              className="block py-1 text-xs text-slate-600 dark:text-slate-300 hover:text-[#1D4ED8] dark:hover:text-blue-400"
                            >
                              {locale === 'fr' ? cat.frName : cat.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white mb-2">Latest Guides ({BLOG_ARTICLES.length})</p>
                      <ul className="space-y-2">
                        {latestGuides.map((post) => (
                          <li key={post.slug}>
                            <Link
                              to={localePath(`/blog/${post.slug}`)}
                              onClick={() => setActiveDropdown(null)}
                              className="block p-2 rounded-lg bg-[#EFE6D2] dark:bg-slate-800/70 hover:bg-[#E5D9BD] dark:hover:bg-slate-800 transition-colors"
                            >
                              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug">
                                {post.title}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                                {post.updatedAt} · {post.readingTimeMinutes} min read
                              </p>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Link
              to={localePath('/pricing')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                isActive(localePath('/pricing'))
                  ? 'text-[#0F172A] dark:text-white border-[#1D4ED8]'
                  : 'border-transparent hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              {t.nav.pricing}
            </Link>

            <Link
              to={localePath('/dashboard')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                isActive(localePath('/dashboard'))
                  ? 'text-[#0F172A] dark:text-white border-[#1D4ED8]'
                  : 'border-transparent hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              {user ? user.name.split(' ')[0] : 'Log in'}
            </Link>
          </nav>

          {/* Zone 3: Primary CTA + compact theme & language triggers */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <div ref={langMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setLangMenuOpen((v) => !v)}
                aria-expanded={langMenuOpen}
                aria-haspopup="listbox"
                aria-label={`${t.footer.language}: ${localeMeta.nativeName}`}
                className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-[#DFD3B8] dark:border-slate-700 bg-[#FCF8EE] dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#EFE6D2] dark:hover:bg-slate-800 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                <span className="uppercase">{locale}</span>
              </button>

              {langMenuOpen && (
                <div
                  role="listbox"
                  aria-label={t.footer.language}
                  className="absolute end-0 mt-2 w-[500px] max-w-[92vw] max-h-[70vh] overflow-y-auto bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-2xl shadow-xl p-3 z-50"
                >
                  <p className="px-2 pb-2 mb-2 border-b border-[#DFD3B8] dark:border-slate-800 text-xs font-semibold text-slate-900 dark:text-white">
                    {t.footer.language} ({SUPPORTED_LOCALES.length})
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                    {SUPPORTED_LOCALES.map((loc) => {
                      const selected = loc.code === locale;
                      return (
                        <button
                          key={loc.code}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            switchLocale(loc.code);
                            setLangMenuOpen(false);
                          }}
                          className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-start text-xs cursor-pointer transition-colors ${
                            selected
                              ? 'bg-[#1D4ED8] text-white font-semibold'
                              : 'hover:bg-[#E5D9BD] dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <CountryFlag countryCode={loc.countryCode} className="w-4 h-3" />
                            <span className="truncate">{loc.nativeName}</span>
                          </span>
                          {selected && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <ThemeToggleButton />

            <Link
              to={localePath('/audit')}
              className="px-4 h-10 inline-flex items-center justify-center text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Check my website — free
            </Link>
          </div>

          {/* Mobile Controls (360px friendly, 44px min touch target) */}
          <div className="flex lg:hidden items-center gap-2 shrink-0">
            <ThemeToggleButton />
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
              className="p-2.5 rounded-lg border border-[#DFD3B8] dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-[#E5D9BD] dark:hover:bg-slate-800 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[#DFD3B8] dark:border-slate-800 bg-[#FCF8EE] dark:bg-[#0F172A] px-4 py-4 space-y-2 max-h-[82vh] overflow-y-auto">
            <Link
              to={localePath('/audit')}
              onClick={() => setMobileOpen(false)}
              className="block w-full text-center px-4 py-3 rounded-xl text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] mb-2"
            >
              Check my website — free
            </Link>
            <Link to={localePath('/')} onClick={() => setMobileOpen(false)} className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-[#E5D9BD] dark:hover:bg-slate-800">
              {t.nav.home}
            </Link>
            <Link to={localePath('/checker')} onClick={() => setMobileOpen(false)} className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-[#E5D9BD] dark:hover:bg-slate-800">
              Page Checker &amp; Editor
            </Link>

            <div className="rounded-lg border border-[#DFD3B8] dark:border-slate-800 overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2.5 bg-[#EFE6D2] dark:bg-slate-900">
                <Link to={localePath('/tools')} onClick={() => setMobileOpen(false)} className="text-sm font-semibold text-slate-900 dark:text-white">
                  {t.nav.tools} ({SEO_TOOLS_CATALOG.length + 1})
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileToolsOpen((v) => !v)}
                  aria-expanded={mobileToolsOpen}
                  aria-label="Expand SEO tools"
                  className="p-2 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <ChevronDown className={`w-4 h-4 transition-transform ${mobileToolsOpen ? 'rotate-180' : ''}`} />
                </button>
              </div>
              {mobileToolsOpen && (
                <div className="p-2.5 max-h-60 overflow-y-auto space-y-2 border-t border-[#DFD3B8] dark:border-slate-800">
                  {TOOL_CATEGORY_ORDER.map((cat) => {
                    const catTools = SEO_TOOLS_CATALOG.filter(
                      (tool) => tool.category === cat || Boolean(tool.secondaryCategories?.includes(cat))
                    );
                    return (
                      <div key={cat}>
                        <Link
                          to={localePath(`/tools?category=${encodeURIComponent(cat)}`)}
                          onClick={() => setMobileOpen(false)}
                          className="block text-xs font-bold text-[#1D4ED8] dark:text-blue-400 px-1 mb-1"
                        >
                          {translateToolCategory(cat, t)} ({catTools.length})
                        </Link>
                        {catTools.map((tool) => (
                          <Link
                            key={`${cat}-${tool.id}`}
                            to={localePath(`/tools/${tool.id}`)}
                            onClick={() => setMobileOpen(false)}
                            className="block px-2 py-1.5 rounded text-xs text-slate-700 dark:text-slate-300 hover:bg-[#E5D9BD] dark:hover:bg-slate-800"
                          >
                            {tool.name}
                          </Link>
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-[#DFD3B8] dark:border-slate-800 overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2.5 bg-[#EFE6D2] dark:bg-slate-900">
                <Link to={localePath('/blog')} onClick={() => setMobileOpen(false)} className="text-sm font-semibold text-slate-900 dark:text-white">
                  Guides ({BLOG_ARTICLES.length})
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileBlogOpen((v) => !v)}
                  aria-expanded={mobileBlogOpen}
                  aria-label="Expand guides"
                  className="p-2 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <ChevronDown className={`w-4 h-4 transition-transform ${mobileBlogOpen ? 'rotate-180' : ''}`} />
                </button>
              </div>
              {mobileBlogOpen && (
                <div className="p-2.5 space-y-1 border-t border-[#DFD3B8] dark:border-slate-800">
                  {BLOG_CATEGORIES.map((cat) => (
                    <Link
                      key={cat.slug}
                      to={localePath(`/blog/category/${cat.slug}`)}
                      onClick={() => setMobileOpen(false)}
                      className="block px-2 py-1.5 rounded text-xs text-slate-700 dark:text-slate-300 hover:bg-[#E5D9BD] dark:hover:bg-slate-800"
                    >
                      {locale === 'fr' ? cat.frName : cat.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link to={localePath('/pricing')} onClick={() => setMobileOpen(false)} className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-[#E5D9BD] dark:hover:bg-slate-800">
              {t.nav.pricing}
            </Link>
            <Link to={localePath('/dashboard')} onClick={() => setMobileOpen(false)} className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-[#E5D9BD] dark:hover:bg-slate-800">
              {user ? `Dashboard (${user.name.split(' ')[0]})` : 'Log in / Dashboard'}
            </Link>
            <div className="pt-2 border-t border-[#DFD3B8] dark:border-slate-800">
              <label htmlFor="mobile-lang-select" className="block px-1 pb-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t.footer.language} ({SUPPORTED_LOCALES.length})
              </label>
              <select
                id="mobile-lang-select"
                value={locale}
                onChange={(e) => {
                  switchLocale(e.target.value as LocaleCode);
                  setMobileOpen(false);
                }}
                className="w-full px-3 py-2.5 rounded-lg text-sm bg-[#EFE6D2] dark:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700 text-slate-900 dark:text-slate-100"
              >
                {SUPPORTED_LOCALES.map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    {loc.flag} {loc.nativeName} ({loc.countryCode})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Organized Deep Slate Footer */}
      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
            <div className="lg:col-span-2 space-y-4">
              <Link to={localePath('/')} aria-label="naviseo.org" className="inline-block rounded-lg bg-[#FCF8EE] px-2 py-1">
                <img
                  src="/assets/optimized/logo-naviseo.webp"
                  alt="naviseo.org"
                  width={320}
                  height={116}
                  loading="lazy"
                  decoding="async"
                  className="h-9 w-auto object-contain"
                />
              </Link>
              <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
                Built by <strong className="text-white">Naveed Afzal</strong>, full-stack developer &amp; technical SEO. Honest live checks with zero invented metrics.
              </p>
              <a
                href="mailto:contact@naviseo.org"
                className="inline-flex items-center gap-2 text-xs text-slate-300 hover:text-white transition-colors"
              >
                <Mail className="w-4 h-4 text-blue-400" aria-hidden="true" />
                <span>contact@naviseo.org</span>
              </a>
              <div className="pt-1">
                <label htmlFor="footer-lang-select" className="block text-xs font-medium text-slate-400 mb-1.5">
                  {t.footer.language} ({SUPPORTED_LOCALES.length})
                </label>
                <select
                  id="footer-lang-select"
                  value={locale}
                  onChange={(e) => switchLocale(e.target.value as LocaleCode)}
                  className="w-full max-w-[240px] text-xs bg-slate-900 text-slate-100 border border-slate-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {SUPPORTED_LOCALES.map((loc) => (
                    <option key={loc.code} value={loc.code}>
                      {loc.flag} {loc.nativeName} — {loc.name} ({loc.countryCode})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white mb-3">Tools by category</h3>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link to={localePath('/audit')} className="hover:text-white transition-colors">Full Site Audit</Link></li>
                <li><Link to={localePath('/checker')} className="hover:text-white transition-colors">Page Checker &amp; Editor</Link></li>
                {TOOL_CATEGORY_ORDER.slice(0, 5).map((cat) => (
                  <li key={cat}>
                    <Link to={localePath(`/tools?category=${encodeURIComponent(cat)}`)} className="hover:text-white transition-colors">
                      {translateToolCategory(cat, t)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white mb-3">Guides &amp; Resources</h3>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link to={localePath('/blog')} className="hover:text-white transition-colors">All {BLOG_ARTICLES.length} Guides</Link></li>
                <li><Link to={localePath('/tools')} className="hover:text-white transition-colors">All {SEO_TOOLS_CATALOG.length + 1} Tools</Link></li>
                <li><Link to={localePath('/data-sources')} className="hover:text-white transition-colors">Data Sources</Link></li>
                <li><Link to={localePath('/bot')} className="hover:text-white transition-colors">NaviseoBot Info</Link></li>
                <li>
                  <a href="https://2qrcode.com" target="_blank" rel="noopener" className="hover:text-white transition-colors">
                    2QRCode (Sister Site)
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white mb-3">Company &amp; Legal</h3>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link to={localePath('/about')} className="hover:text-white transition-colors">{t.nav.about}</Link></li>
                <li><Link to={localePath('/pricing')} className="hover:text-white transition-colors">{t.nav.pricing}</Link></li>
                <li><Link to={localePath('/services')} className="hover:text-white transition-colors">{t.nav.services}</Link></li>
                <li><Link to={localePath('/contact')} className="hover:text-white transition-colors">{t.nav.contact}</Link></li>
                <li><Link to={localePath('/faq')} className="hover:text-white transition-colors">{t.nav.faq}</Link></li>
                <li><Link to={localePath('/dashboard')} className="hover:text-white transition-colors">Dashboard</Link></li>
                <li><Link to={localePath('/privacy')} className="hover:text-white transition-colors">{t.footer.privacy}</Link></li>
                <li><Link to={localePath('/terms')} className="hover:text-white transition-colors">{t.footer.terms}</Link></li>
                <li><Link to={localePath('/cookies')} className="hover:text-white transition-colors">{t.footer.cookies}</Link></li>
                <li><Link to={localePath('/disclaimer')} className="hover:text-white transition-colors">{t.footer.disclaimer}</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
            <p>© {new Date().getFullYear()} {t.footer.rights}</p>
            <div className="flex flex-wrap items-center gap-5">
              <a href="/sitemap.xml" className="hover:text-white transition-colors">XML Sitemap</a>
              <a href="/robots.txt" className="hover:text-white transition-colors">robots.txt</a>
              <a href="/llms.txt" className="hover:text-white transition-colors">llms.txt</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
