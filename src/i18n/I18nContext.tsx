import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  SUPPORTED_LOCALES,
  getLocaleMeta,
  getTranslations,
  isSupportedLocale,
  type LocaleCode,
  type LocaleMeta,
  type TranslationStrings,
} from './locales.ts';
import { trackAnalyticsEvent } from '../lib/analytics/tracker.ts';

interface I18nContextValue {
  locale: LocaleCode;
  localeMeta: LocaleMeta;
  t: TranslationStrings;
  switchLocale: (nextLocale: LocaleCode) => void;
  localePath: (subPath: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();

  const segments = location.pathname.split('/').filter(Boolean);
  const firstSeg = segments[0];
  const locale: LocaleCode = isSupportedLocale(firstSeg) ? firstSeg : 'en';
  const localeMeta = getLocaleMeta(locale);
  const t = useMemo(() => getTranslations(locale), [locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = localeMeta.dir;
  }, [locale, localeMeta.dir]);

  useEffect(() => {
    trackAnalyticsEvent('page_view');
  }, [location.pathname]);

  const switchLocale = (nextLocale: LocaleCode) => {
    try {
      window.localStorage.setItem('naviseo_preferred_locale', nextLocale);
    } catch {
      // ignore storage quota errors
    }
    const rest = isSupportedLocale(firstSeg) ? segments.slice(1) : segments;
    const nextPath = `/${nextLocale}${rest.length > 0 ? '/' + rest.join('/') : ''}${location.search}`;
    navigate(nextPath);
  };

  const localePath = (subPath: string) => {
    const clean = subPath.startsWith('/') ? subPath : `/${subPath}`;
    return clean === '/' ? `/${locale}` : `/${locale}${clean}`;
  };

  return (
    <I18nContext.Provider value={{ locale, localeMeta, t, switchLocale, localePath }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}

export function usePageSeoMeta({
  title,
  description,
  noindex = false,
  jsonLd,
}: {
  title: string;
  description: string;
  noindex?: boolean;
  jsonLd?: Record<string, unknown>;
}) {
  const { locale } = useI18n();
  const location = useLocation();

  useEffect(() => {
    const fullTitle = title.includes('naviseo.org') ? title : `${title} | naviseo.org`;
    document.title = fullTitle;

    const setMeta = (selector: string, attr: string, value: string, createAttrs?: Record<string, string>) => {
      let el = document.head.querySelector(selector) as HTMLMetaElement | null;
      if (!el && createAttrs) {
        el = document.createElement('meta');
        for (const [k, v] of Object.entries(createAttrs)) {
          el.setAttribute(k, v);
        }
        document.head.appendChild(el);
      }
      if (el) el.setAttribute(attr, value);
    };

    setMeta('meta[name="description"]', 'content', description, { name: 'description' });
    setMeta('meta[property="og:title"]', 'content', fullTitle, { property: 'og:title' });
    setMeta('meta[property="og:description"]', 'content', description, { property: 'og:description' });
    setMeta('meta[name="twitter:title"]', 'content', fullTitle, { name: 'twitter:title' });
    setMeta('meta[name="twitter:description"]', 'content', description, { name: 'twitter:description' });

    // Explicit robots directive (index, follow for public pages vs noindex, nofollow for private/404 pages)
    let robotsEl = document.head.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!robotsEl) {
      robotsEl = document.createElement('meta');
      robotsEl.setAttribute('name', 'robots');
      document.head.appendChild(robotsEl);
    }
    robotsEl.setAttribute('content', noindex ? 'noindex, nofollow' : 'index, follow');

    // Canonical & Open Graph URL (normalize trailing slash on non-root paths)
    const origin = window.location.origin.replace(/\/$/, '');
    const normalizedPathname =
      location.pathname === '/' ? '/' : location.pathname.replace(/\/+$/, '');
    const canonicalUrl = `${origin}${normalizedPathname}`;
    setMeta('meta[property="og:url"]', 'content', canonicalUrl, { property: 'og:url' });
    setMeta(
      'meta[property="og:image"]',
      'content',
      `${origin}/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png`,
      { property: 'og:image' }
    );
    let canonicalLink = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (noindex) {
      if (canonicalLink) canonicalLink.remove();
    } else {
      if (!canonicalLink) {
        canonicalLink = document.createElement('link');
        canonicalLink.setAttribute('rel', 'canonical');
        document.head.appendChild(canonicalLink);
      }
      canonicalLink.setAttribute('href', canonicalUrl);
    }

    // Reciprocal hreflang alternate links (suppressed on noindex/404 routes)
    document.head.querySelectorAll('link[rel="alternate"][data-seo-inspector="true"]').forEach((n) => n.remove());
    if (!noindex) {
      const segs = normalizedPathname.split('/').filter(Boolean);
      const subPath = isSupportedLocale(segs[0]) ? segs.slice(1).join('/') : segs.join('/');
      const isBilingualOnly =
        subPath === 'blog' ||
        subPath.startsWith('blog/') ||
        subPath.startsWith('tools/') ||
        subPath === 'privacy' ||
        subPath === 'terms' ||
        subPath === 'cookies' ||
        subPath === 'disclaimer';

      if (subPath === 'privacy' || subPath === 'terms' || subPath === 'cookies' || subPath === 'disclaimer') {
        const enLink = document.createElement('link');
        enLink.setAttribute('rel', 'alternate');
        enLink.setAttribute('hreflang', 'en');
        enLink.setAttribute('data-seo-inspector', 'true');
        enLink.setAttribute('href', `${origin}/en/${subPath}`);
        document.head.appendChild(enLink);
      } else {
        const targetLocales = isBilingualOnly
          ? SUPPORTED_LOCALES.filter((l) => l.code === 'en' || l.code === 'fr')
          : SUPPORTED_LOCALES;
        for (const loc of targetLocales) {
          const link = document.createElement('link');
          link.setAttribute('rel', 'alternate');
          link.setAttribute('hreflang', loc.code);
          link.setAttribute('data-seo-inspector', 'true');
          link.setAttribute('href', `${origin}/${loc.code}${subPath ? '/' + subPath : ''}`);
          document.head.appendChild(link);
        }
        const xDef = document.createElement('link');
        xDef.setAttribute('rel', 'alternate');
        xDef.setAttribute('hreflang', 'x-default');
        xDef.setAttribute('data-seo-inspector', 'true');
        xDef.setAttribute('href', `${origin}/en${subPath ? '/' + subPath : ''}`);
        document.head.appendChild(xDef);
      }
    }

    // Optional JSON-LD structured data
    const existingLd = document.head.querySelector('script[data-seo-inspector-ld="true"]');
    if (existingLd) existingLd.remove();
    if (jsonLd && !noindex) {
      const script = document.createElement('script');
      script.setAttribute('type', 'application/ld+json');
      script.setAttribute('data-seo-inspector-ld', 'true');
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
  }, [title, description, noindex, locale, location.pathname, jsonLd]);
}
