import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, Menu, Search, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext.tsx';
import { SUPPORTED_LOCALES, TOOL_CATEGORY_ORDER, translateToolCategory, type LocaleCode, type ToolCategory } from '../../i18n/locales.ts';
import { useAppContext } from '../../context/AppContext.tsx';
import { CountryFlag } from './CountryFlag.tsx';
import { SEO_TOOLS_CATALOG } from '../../content/toolsCatalog.ts';
import { BLOG_ARTICLES, BLOG_CATEGORIES } from '../../content/blogData.ts';

const TOOL_CATEGORY_DESCRIPTIONS: Record<ToolCategory, string> = {
  'Keyword Research': 'Generators, volume signals, clustering & PAA',
  'On-Page SEO': 'Metadata, headings, schema & snippet checks',
  'Technical SEO': 'Speed, Core Web Vitals, DNS, crawl & sitemaps',
  'Backlink & Authority': 'Backlinks, referring domains, age & links',
  'AI SEO & GEO': 'AI metadata, LLMs.txt & citation readiness',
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

  // Close menus on route change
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

  const navItems = [
    { label: t.nav.checker, path: localePath('/checker'), key: 'checker' as const },
    { label: t.nav.tools, path: localePath('/tools'), key: 'tools' as const },
    { label: t.nav.blog, path: localePath('/blog'), key: 'blog' as const },
    { label: t.nav.pricing, path: localePath('/pricing'), key: 'pricing' as const },
    { label: t.nav.about, path: localePath('/about'), key: 'about' as const },
  ];

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF5EC] text-[#2A180D]">
      {/* Sticky Top Navigation Bar following strict 3-zone contract */}
      <header className="sticky top-0 z-40 bg-[#FFFDF8]/95 backdrop-blur-sm border-b border-[#DFD2BE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Logo */}
          <Link
            to={localePath('/')}
            aria-label="naviseo.org"
            className="inline-flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B442A] rounded-lg"
          >
            <img
              src="/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png"
              alt="naviseo.org"
              width={600}
              height={220}
              className="h-10 w-auto rounded-lg border border-[#6B442A]/30 object-contain"
            />
          </Link>

          {/* Zone 2: 5 concise single-line text navigation links with interactive Tools & Blog dropdowns */}
          <nav ref={navRef} aria-label="Primary Navigation" className="hidden lg:flex items-center gap-6 text-sm font-semibold text-[#5C3D2E] relative">
            {navItems.map((item) => {
              if (item.key === 'tools') {
                const open = activeDropdown === 'tools';
                return (
                  <div key={item.path} className="relative">
                    <button
                      type="button"
                      onClick={() => setActiveDropdown((v) => (v === 'tools' ? null : 'tools'))}
                      aria-expanded={open}
                      aria-haspopup="menu"
                      className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B442A] ${
                        isActive(item.path) || open
                          ? 'text-[#3D2516] border-[#6B442A]'
                          : 'border-transparent hover:text-[#2A180D] hover:border-[#CBB89D]'
                      }`}
                    >
                      <span>{item.label}</span>
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
                    </button>

                    {open && (
                      <div
                        role="menu"
                        className="fixed left-1/2 -translate-x-1/2 top-16 w-[980px] max-w-[94vw] max-h-[78vh] overflow-y-auto bg-[#FFFDF8] border border-[#CBB89D] rounded-2xl shadow-2xl p-5 z-50"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-4 border-b border-[#EADEC9]">
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#3D2516]">
                              All {SEO_TOOLS_CATALOG.length} Free SEO Tools
                            </span>
                            <Link
                              to={localePath('/checker')}
                              onClick={() => setActiveDropdown(null)}
                              className="text-xs font-semibold text-[#92400E] hover:underline inline-flex items-center gap-1"
                            >
                              <span>Flagship SEO Checker</span>
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="relative">
                              <Search className="w-3.5 h-3.5 text-[#7D6352] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="text"
                                value={toolQuickQuery}
                                onChange={(e) => setToolQuickQuery(e.target.value)}
                                placeholder="Quick filter tools..."
                                aria-label="Filter SEO tools"
                                className="pl-8 pr-3 py-1.5 w-52 rounded-lg bg-[#FAF5EC] border border-[#CBB89D] text-xs font-normal text-[#2A180D] focus:outline-none focus:ring-2 focus:ring-[#92400E]/40"
                              />
                            </div>
                            <Link
                              to={localePath('/tools')}
                              onClick={() => setActiveDropdown(null)}
                              className="px-3 py-1.5 rounded-lg bg-[#3D2516] text-[#FFFDF8] text-xs font-semibold hover:bg-[#53321E] whitespace-nowrap"
                            >
                              View Directory
                            </Link>
                          </div>
                        </div>

                        {filteredToolsByCat.length === 0 ? (
                          <p className="text-xs text-[#7D6352] py-4 text-center">No tools matched "{toolQuickQuery}".</p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
                            {filteredToolsByCat.map((group) => (
                              <div key={group.category} className="min-w-0">
                                <div className="mb-2 pb-1.5 border-b border-[#EFE4D2]">
                                  <Link
                                    to={localePath(`/tools?category=${encodeURIComponent(group.category)}`)}
                                    onClick={() => setActiveDropdown(null)}
                                    className="text-[11px] font-bold uppercase tracking-wider text-[#92400E] hover:text-[#3D2516] inline-flex items-center gap-1"
                                  >
                                    <span>{translateToolCategory(group.category, t)}</span>
                                    <span className="font-normal text-[#7D6352]">({group.items.length})</span>
                                  </Link>
                                  <p className="text-[10px] text-[#7D6352] mt-0.5 leading-snug">
                                    {TOOL_CATEGORY_DESCRIPTIONS[group.category]}
                                  </p>
                                </div>
                                <ul className="space-y-0.5">
                                  {group.items.map((tool) => (
                                    <li key={`${group.category}-${tool.id}`}>
                                      <Link
                                        to={localePath(`/tools/${tool.id}`)}
                                        onClick={() => setActiveDropdown(null)}
                                        className="flex items-center justify-between gap-2 px-2 py-1 rounded-md text-xs font-medium text-[#2A180D] hover:bg-[#F3EAD9] hover:text-[#92400E] transition-colors"
                                      >
                                        <span className="truncate">{tool.name}</span>
                                        {tool.category !== group.category && (
                                          <span className="text-[9px] font-normal text-[#7D6352] shrink-0">also</span>
                                        )}
                                      </Link>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              }

              if (item.key === 'blog') {
                const open = activeDropdown === 'blog';
                return (
                  <div key={item.path} className="relative">
                    <button
                      type="button"
                      onClick={() => setActiveDropdown((v) => (v === 'blog' ? null : 'blog'))}
                      aria-expanded={open}
                      aria-haspopup="menu"
                      className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B442A] ${
                        isActive(item.path) || open
                          ? 'text-[#3D2516] border-[#6B442A]'
                          : 'border-transparent hover:text-[#2A180D] hover:border-[#CBB89D]'
                      }`}
                    >
                      <span>{item.label}</span>
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
                    </button>

                    {open && (
                      <div
                        role="menu"
                        className="absolute left-1/2 -translate-x-1/2 mt-3 w-[680px] max-w-[92vw] bg-[#FFFDF8] border border-[#CBB89D] rounded-2xl shadow-2xl p-5 z-50"
                      >
                        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#EADEC9]">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#3D2516]">
                            SEO Knowledge Hub ({BLOG_ARTICLES.length} Guides)
                          </span>
                          <Link
                            to={localePath('/blog')}
                            onClick={() => setActiveDropdown(null)}
                            className="px-3 py-1.5 rounded-lg bg-[#3D2516] text-[#FFFDF8] text-xs font-semibold hover:bg-[#53321E] whitespace-nowrap"
                          >
                            All {BLOG_ARTICLES.length} Guides
                          </Link>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#92400E] mb-2">
                              Categories ({BLOG_CATEGORIES.length})
                            </p>
                            <ul className="grid grid-cols-1 gap-1">
                              {BLOG_CATEGORIES.map((cat) => (
                                <li key={cat.slug}>
                                  <Link
                                    to={localePath(`/blog/category/${cat.slug}`)}
                                    onClick={() => setActiveDropdown(null)}
                                    className="block px-2 py-1 rounded-md text-xs font-medium text-[#2A180D] hover:bg-[#F3EAD9] hover:text-[#92400E] transition-colors"
                                  >
                                    {locale === 'fr' ? cat.frName : cat.name}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#92400E] mb-2">
                              Latest Published Guides
                            </p>
                            <ul className="space-y-2">
                              {latestGuides.map((post) => (
                                <li key={post.slug}>
                                  <Link
                                    to={localePath(`/blog/${post.slug}`)}
                                    onClick={() => setActiveDropdown(null)}
                                    className="block p-2 rounded-lg bg-[#FAF5EC] hover:bg-[#F3EAD9] border border-[#E7D8BE] transition-colors"
                                  >
                                    <p className="text-xs font-semibold text-[#2A180D] line-clamp-2 leading-snug">
                                      {post.title}
                                    </p>
                                    <p className="text-[10px] text-[#7D6352] mt-1">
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
                );
              }

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B442A] ${
                    isActive(item.path)
                      ? 'text-[#3D2516] border-[#6B442A]'
                      : 'border-transparent hover:text-[#2A180D] hover:border-[#CBB89D]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Country-Flag 24-Language Switcher & Single Primary Action */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <div ref={langMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setLangMenuOpen((v) => !v)}
                aria-expanded={langMenuOpen}
                aria-haspopup="listbox"
                aria-label={`${t.footer.language}: ${localeMeta.nativeName}`}
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#3D2516] bg-[#FAF5EC] hover:bg-[#F3EAD9] border border-[#6B442A]/60 rounded-lg px-3 py-2 cursor-pointer transition-colors whitespace-nowrap"
              >
                <CountryFlag countryCode={localeMeta.countryCode} className="w-5 h-3.5" />
                <span>{localeMeta.nativeName}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#6B442A]" aria-hidden="true" />
              </button>

              {langMenuOpen && (
                <div
                  role="listbox"
                  aria-label={t.footer.language}
                  className="absolute end-0 mt-2 w-[520px] max-w-[92vw] max-h-[72vh] overflow-y-auto bg-[#FFFDF8] border border-[#CBB89D] rounded-2xl shadow-xl p-3 z-50"
                >
                  <div className="flex items-center justify-between px-2 pb-2 mb-2 border-b border-[#EADEC9]">
                    <span className="text-xs font-bold text-[#3D2516] uppercase tracking-wider">
                      {t.footer.language} ({SUPPORTED_LOCALES.length})
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#7D6352]">
                      <CountryFlag countryCode={localeMeta.countryCode} className="w-4 h-3" />
                      <span>{localeMeta.nativeName}</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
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
                          className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-start text-xs transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#3D2516] text-[#FFFDF8] font-semibold'
                              : 'hover:bg-[#F3EAD9] text-[#2A180D]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <CountryFlag countryCode={loc.countryCode} className="w-5 h-3.5" />
                            <span className="truncate">
                              <span className="block truncate leading-tight">{loc.nativeName}</span>
                              <span className={`block text-[10px] truncate ${selected ? 'text-[#EADEC9]' : 'text-[#7D6352]'}`}>
                                {loc.name}
                              </span>
                            </span>
                          </span>
                          {selected && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <Link
              to={localePath('/dashboard')}
              className="px-4 py-2 text-xs font-semibold text-[#FFFDF8] bg-[#3D2516] rounded-lg hover:bg-[#53321E] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B442A]"
            >
              {user ? user.name.split(' ')[0] : t.nav.dashboard}
            </Link>
          </div>

          {/* Mobile / Tablet Menu Button */}
          <div className="flex lg:hidden items-center gap-2 shrink-0">
            <select
              value={locale}
              onChange={(e) => switchLocale(e.target.value as LocaleCode)}
              aria-label={t.footer.language}
              className="text-xs font-semibold text-[#3D2516] bg-[#FAF5EC] border border-[#6B442A]/50 rounded-lg px-2 py-2 min-h-[40px]"
            >
              {SUPPORTED_LOCALES.map((loc) => (
                <option key={loc.code} value={loc.code}>
                  {loc.flag} {loc.nativeName} ({loc.countryCode})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
              className="p-2.5 rounded-lg border border-[#6B442A]/50 text-[#3D2516] hover:bg-[#F3EAD9] min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[#CBB89D] bg-[#FFFDF8] px-4 py-4 space-y-2 max-h-[80vh] overflow-y-auto">
            <Link
              to={localePath('/')}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#3D2516] hover:bg-[#F3EAD9]"
            >
              {t.nav.home}
            </Link>
            {navItems.map((item) => {
              if (item.key === 'tools') {
                return (
                  <div key={item.path} className="rounded-lg border border-[#EADEC9] overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2.5 bg-[#FAF5EC]">
                      <Link
                        to={item.path}
                        onClick={() => setMobileOpen(false)}
                        className="text-sm font-semibold text-[#3D2516]"
                      >
                        {item.label} ({SEO_TOOLS_CATALOG.length})
                      </Link>
                      <button
                        type="button"
                        onClick={() => setMobileToolsOpen((v) => !v)}
                        aria-expanded={mobileToolsOpen}
                        aria-label="Expand SEO tools"
                        className="p-1 text-[#6B442A] cursor-pointer"
                      >
                        <ChevronDown className={`w-4 h-4 transition-transform ${mobileToolsOpen ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                    {mobileToolsOpen && (
                      <div className="p-2.5 max-h-60 overflow-y-auto bg-[#FFFDF8] space-y-2 border-t border-[#EADEC9]">
                        {TOOL_CATEGORY_ORDER.map((cat) => {
                          const catTools = SEO_TOOLS_CATALOG.filter(
                            (tool) => tool.category === cat || Boolean(tool.secondaryCategories?.includes(cat))
                          );
                          return (
                            <div key={cat}>
                              <Link
                                to={localePath(`/tools?category=${encodeURIComponent(cat)}`)}
                                onClick={() => setMobileOpen(false)}
                                className="block text-[10px] font-bold uppercase tracking-wider text-[#92400E] px-1 mb-1 hover:underline"
                              >
                                {translateToolCategory(cat, t)} ({catTools.length})
                              </Link>
                              <div className="grid grid-cols-1 gap-0.5">
                                {catTools.map((tool) => (
                                  <Link
                                    key={`${cat}-${tool.id}`}
                                    to={localePath(`/tools/${tool.id}`)}
                                    onClick={() => setMobileOpen(false)}
                                    className="px-2 py-1.5 rounded text-xs text-[#2A180D] hover:bg-[#F3EAD9]"
                                  >
                                    {tool.name}
                                  </Link>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }
              if (item.key === 'blog') {
                return (
                  <div key={item.path} className="rounded-lg border border-[#EADEC9] overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2.5 bg-[#FAF5EC]">
                      <Link
                        to={item.path}
                        onClick={() => setMobileOpen(false)}
                        className="text-sm font-semibold text-[#3D2516]"
                      >
                        {item.label} ({BLOG_ARTICLES.length})
                      </Link>
                      <button
                        type="button"
                        onClick={() => setMobileBlogOpen((v) => !v)}
                        aria-expanded={mobileBlogOpen}
                        aria-label="Expand blog categories"
                        className="p-1 text-[#6B442A] cursor-pointer"
                      >
                        <ChevronDown className={`w-4 h-4 transition-transform ${mobileBlogOpen ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                    {mobileBlogOpen && (
                      <div className="p-2.5 bg-[#FFFDF8] space-y-1 border-t border-[#EADEC9]">
                        {BLOG_CATEGORIES.map((cat) => (
                          <Link
                            key={cat.slug}
                            to={localePath(`/blog/category/${cat.slug}`)}
                            onClick={() => setMobileOpen(false)}
                            className="block px-2 py-1.5 rounded text-xs text-[#2A180D] hover:bg-[#F3EAD9]"
                          >
                            {locale === 'fr' ? cat.frName : cat.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#3D2516] hover:bg-[#F3EAD9]"
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              to={localePath('/services')}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#3D2516] hover:bg-[#F3EAD9]"
            >
              {t.nav.services}
            </Link>
            <Link
              to={localePath('/contact')}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#3D2516] hover:bg-[#F3EAD9]"
            >
              {t.nav.contact}
            </Link>
            <div className="pt-2 border-t border-[#E7D8BE]">
              <p className="px-2 pb-2 text-xs font-bold uppercase tracking-wider text-[#7D6352]">
                {t.footer.language} ({SUPPORTED_LOCALES.length})
              </p>
              <div className="grid grid-cols-2 gap-1.5 pb-3">
                {SUPPORTED_LOCALES.map((loc) => (
                  <button
                    key={loc.code}
                    type="button"
                    onClick={() => {
                      switchLocale(loc.code);
                      setMobileOpen(false);
                    }}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-start cursor-pointer ${
                      loc.code === locale ? 'bg-[#3D2516] text-[#FFFDF8] font-semibold' : 'bg-[#FAF5EC] text-[#2A180D]'
                    }`}
                  >
                    <CountryFlag countryCode={loc.countryCode} className="w-4 h-3" />
                    <span className="truncate">{loc.nativeName}</span>
                  </button>
                ))}
              </div>
              <Link
                to={localePath('/dashboard')}
                onClick={() => setMobileOpen(false)}
                className="block w-full text-center px-4 py-3 rounded-lg text-sm font-semibold text-[#FFFDF8] bg-[#3D2516] hover:bg-[#53321E]"
              >
                {t.nav.dashboard}
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Chocolate Espresso Footer */}
      <footer className="bg-[#26160C] text-[#E7D8BE] border-t border-[#3D2516]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
            <div>
              <Link
                to={localePath('/')}
                aria-label="naviseo.org"
                className="inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6C7B2] rounded-lg"
              >
                <img
                  src="/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png"
                  alt="naviseo.org"
                  width={600}
                  height={220}
                  className="h-11 w-auto rounded-lg border border-[#6B442A]/70 object-contain"
                />
              </Link>
              <p className="mt-3 text-sm text-[#D6C7B2] leading-relaxed max-w-xs">
                {t.tagline}
              </p>
              <div className="mt-5">
                <label htmlFor="footer-lang-select" className="block text-xs font-medium text-[#CBB89D] mb-1.5">
                  {t.footer.language} ({SUPPORTED_LOCALES.length})
                </label>
                <select
                  id="footer-lang-select"
                  value={locale}
                  onChange={(e) => switchLocale(e.target.value as LocaleCode)}
                  className="w-full max-w-[240px] text-xs bg-[#3D2516] text-[#FFFDF8] border border-[#6B442A] rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#D6C7B2]"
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
              <h3 className="text-sm font-semibold text-[#FFFDF8] mb-3">{t.footer.platform}</h3>
              <ul className="space-y-2.5 text-sm text-[#D6C7B2]">
                <li><Link to={localePath('/')} className="hover:text-white transition-colors">{t.nav.home}</Link></li>
                <li><Link to={localePath('/checker')} className="hover:text-white transition-colors">{t.nav.checker}</Link></li>
                <li><Link to={localePath('/tools')} className="hover:text-white transition-colors">{t.nav.tools}</Link></li>
                <li><Link to={localePath('/pricing')} className="hover:text-white transition-colors">{t.nav.pricing}</Link></li>
                <li><Link to={localePath('/services')} className="hover:text-white transition-colors">{t.nav.services}</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#FFFDF8] mb-3">{t.footer.resources}</h3>
              <ul className="space-y-2.5 text-sm text-[#D6C7B2]">
                <li><Link to={localePath('/blog')} className="hover:text-white transition-colors">{t.nav.blog}</Link></li>
                <li><Link to={localePath('/about')} className="hover:text-white transition-colors">{t.nav.about}</Link></li>
                <li><Link to={localePath('/contact')} className="hover:text-white transition-colors">{t.nav.contact}</Link></li>
                <li><Link to={localePath('/faq')} className="hover:text-white transition-colors">{t.nav.faq}</Link></li>
                <li><Link to={localePath('/dashboard')} className="hover:text-white transition-colors">{t.nav.dashboard}</Link></li>
                <li>
                  <a
                    href="https://2qrcode.com"
                    target="_blank"
                    rel="noopener"
                    className="hover:text-white transition-colors"
                  >
                    2QRCode (QR Code Generator)
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#FFFDF8] mb-3">{t.footer.legal}</h3>
              <ul className="space-y-2.5 text-sm text-[#D6C7B2]">
                <li><Link to={localePath('/privacy')} className="hover:text-white transition-colors">{t.footer.privacy}</Link></li>
                <li><Link to={localePath('/terms')} className="hover:text-white transition-colors">{t.footer.terms}</Link></li>
                <li><Link to={localePath('/cookies')} className="hover:text-white transition-colors">{t.footer.cookies}</Link></li>
                <li><Link to={localePath('/disclaimer')} className="hover:text-white transition-colors">{t.footer.disclaimer}</Link></li>
                <li><Link to={localePath('/data-sources')} className="hover:text-white transition-colors">Data Sources</Link></li>
                <li><Link to={localePath('/bot')} className="hover:text-white transition-colors">NaviseoBot</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-[#3D2516] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#CBB89D]">
            <p>© {new Date().getFullYear()} {t.footer.rights}</p>
            <div className="flex items-center gap-5">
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
