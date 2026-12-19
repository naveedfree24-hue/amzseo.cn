import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Check, ChevronDown, Menu, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext.tsx';
import { SUPPORTED_LOCALES, type LocaleCode } from '../../i18n/locales.ts';
import { useAppContext } from '../../context/AppContext.tsx';
import { CountryFlag } from './CountryFlag.tsx';

export function SiteLayout({ children }: { children: React.ReactNode }) {
  const { locale, localeMeta, t, switchLocale, localePath } = useI18n();
  const { user } = useAppContext();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    if (!langMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [langMenuOpen]);

  const navItems = [
    { label: t.nav.checker, path: localePath('/checker') },
    { label: t.nav.tools, path: localePath('/tools') },
    { label: t.nav.blog, path: localePath('/blog') },
    { label: t.nav.pricing, path: localePath('/pricing') },
    { label: t.nav.about, path: localePath('/about') },
  ];

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF5EC] text-[#2A180D]">
      {/* Sticky Top Navigation Bar following strict 3-zone contract */}
      <header className="sticky top-0 z-40 bg-[#FFFDF8]/95 backdrop-blur-sm border-b-2 border-[#6B442A]">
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

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-6 text-sm font-semibold text-[#5C3D2E]">
            {navItems.map((item) => (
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
            ))}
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
                  className="absolute end-0 mt-2 w-[520px] max-w-[92vw] max-h-[72vh] overflow-y-auto bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl shadow-xl p-3 z-50"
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
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#3D2516] hover:bg-[#F3EAD9]"
              >
                {item.label}
              </Link>
            ))}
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
      <footer className="bg-[#26160C] text-[#E7D8BE] border-t-4 border-[#6B442A]">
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
