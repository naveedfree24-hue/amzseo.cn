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
import {
  GEO_DETECTED_SESSION_KEY,
  PREFERRED_LOCALE_STORAGE_KEY,
  isSearchCrawlerUserAgent,
  resolveLocaleFromBrowserLanguages,
} from './geoLocale.ts';

interface I18nContextValue {
  locale: LocaleCode;
  localeMeta: LocaleMeta;
  t: TranslationStrings;
  switchLocale: (nextLocale: LocaleCode) => void;
  localePath: (subPath: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function readSavedPreferredLocale(): LocaleCode | null {
  try {
    const saved = window.localStorage.getItem(PREFERRED_LOCALE_STORAGE_KEY);
    return isSupportedLocale(saved ?? undefined) ? (saved as LocaleCode) : null;
  } catch {
    return null;
  }
}

function readSessionGeoLocale(): LocaleCode | null {
  try {
    const saved = window.sessionStorage.getItem(GEO_DETECTED_SESSION_KEY);
    return isSupportedLocale(saved ?? undefined) ? (saved as LocaleCode) : null;
  } catch {
    return null;
  }
}

function writeSessionGeoLocale(locale: LocaleCode) {
  try {
    window.sessionStorage.setItem(GEO_DETECTED_SESSION_KEY, locale);
  } catch {
    // ignore storage errors
  }
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();

  const segments = location.pathname.split('/').filter(Boolean);
  const firstSeg = segments[0];
  const hasExplicitLocalePrefix = isSupportedLocale(firstSeg);
  const locale: LocaleCode = hasExplicitLocalePrefix ? firstSeg : 'en';
  const localeMeta = getLocaleMeta(locale);
  const t = useMemo(() => getTranslations(locale), [locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = localeMeta.dir;
  }, [locale, localeMeta.dir]);

  useEffect(() => {
    trackAnalyticsEvent('page_view');
  }, [location.pathname]);

  // Auto-apply saved manual language preference or detect visitor country/browser language
  // when arriving at the bare root '/' path. Search crawlers are never redirected so
  // canonical English indexing stays untouched.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isRootLanding = location.pathname === '/' || location.pathname === '';
    if (!isRootLanding) return;
    if (isSearchCrawlerUserAgent(window.navigator?.userAgent)) return;

    const savedManual = readSavedPreferredLocale();
    if (savedManual) {
      if (savedManual !== 'en') {
        navigate(`/${savedManual}${location.search}${location.hash}`, { replace: true });
      }
      return;
    }

    const cachedGeo = readSessionGeoLocale();
    if (cachedGeo) {
      if (cachedGeo !== 'en') {
        navigate(`/${cachedGeo}${location.search}${location.hash}`, { replace: true });
      }
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 2500);
    let cancelled = false;

    const applyDetected = (detected: LocaleCode) => {
      if (cancelled) return;
      // Re-check in case the user manually chose a language while the request was in flight
      const manualNow = readSavedPreferredLocale();
      if (manualNow) return;
      writeSessionGeoLocale(detected);
      if (detected !== 'en') {
        navigate(`/${detected}${location.search}${location.hash}`, { replace: true });
      }
    };

    const detectFallback = () => {
      const browserLangs =
        Array.isArray(window.navigator?.languages) && window.navigator.languages.length > 0
          ? window.navigator.languages
          : window.navigator?.language
            ? [window.navigator.language]
            : [];
      return resolveLocaleFromBrowserLanguages(browserLangs) ?? 'en';
    };

    fetch('/api/geo-locale', {
      method: 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as {
          locale?: string;
          source?: 'country' | 'accept-language' | 'default';
        };
        if (data?.source === 'country' && isSupportedLocale(data.locale)) {
          applyDetected(data.locale);
          return;
        }
        if (data?.source === 'accept-language' && isSupportedLocale(data.locale)) {
          applyDetected(data.locale);
          return;
        }
        applyDetected(detectFallback());
      })
      .catch(() => {
        if (!cancelled) {
          applyDetected(detectFallback());
        }
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [location.pathname, location.search, location.hash, navigate]);

  const switchLocale = (nextLocale: LocaleCode) => {
    try {
      window.localStorage.setItem(PREFERRED_LOCALE_STORAGE_KEY, nextLocale);
      window.sessionStorage.setItem(GEO_DETECTED_SESSION_KEY, nextLocale);
    } catch {
      // ignore storage quota errors
    }
    const rest = hasExplicitLocalePrefix ? segments.slice(1) : segments;
    const nextPath =
      nextLocale === 'en' && rest.length === 0
        ? `/${location.search}`
        : `/${nextLocale}${rest.length > 0 ? '/' + rest.join('/') : ''}${location.search}`;
    navigate(nextPath);
  };

  const localePath = (subPath: string) => {
    const clean = subPath.startsWith('/') ? subPath : `/${subPath}`;
    if (clean === '/' && locale === 'en') return '/';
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
    const isFallbackLocale = locale !== 'en';
    const effectiveNoindex = noindex || isFallbackLocale;
    const robotsContent = noindex
      ? 'noindex, nofollow'
      : isFallbackLocale
        ? 'noindex, follow'
        : 'index, follow';

    const fullTitle = title.includes('naviseo.org') || /\|\s*Naviseo\b/i.test(title) ? title : `${title} | naviseo.org`;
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

    // Explicit robots directive (index, follow for canonical English pages; noindex, follow for fallback locales; noindex, nofollow for private/404)
    let robotsEl = document.head.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!robotsEl) {
      robotsEl = document.createElement('meta');
      robotsEl.setAttribute('name', 'robots');
      document.head.appendChild(robotsEl);
    }
    robotsEl.setAttribute('content', robotsContent);

    // Canonical & Open Graph URL (normalize trailing slash on non-root paths)
    const origin = window.location.origin.replace(/\/$/, '');
    const normalizedPathname =
      location.pathname === '/' || location.pathname === '/en' || location.pathname === '/en/'
        ? '/'
        : location.pathname.replace(/\/+$/, '');
    const canonicalUrl = `${origin}${normalizedPathname}`;
    setMeta('meta[property="og:url"]', 'content', canonicalUrl, { property: 'og:url' });
    setMeta(
      'meta[property="og:image"]',
      'content',
      `${origin}/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png`,
      { property: 'og:image' }
    );
    let canonicalLink = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (effectiveNoindex) {
      if (canonicalLink) canonicalLink.remove();
    } else {
      if (!canonicalLink) {
        canonicalLink = document.createElement('link');
        canonicalLink.setAttribute('rel', 'canonical');
        document.head.appendChild(canonicalLink);
      }
      canonicalLink.setAttribute('href', canonicalUrl);
    }

    // Reciprocal hreflang alternate links (clean canonical English self + x-default only)
    document.head.querySelectorAll('link[rel="alternate"][data-seo-inspector="true"]').forEach((n) => n.remove());
    if (!effectiveNoindex) {
      for (const hreflang of ['en', 'x-default']) {
        const link = document.createElement('link');
        link.setAttribute('rel', 'alternate');
        link.setAttribute('hreflang', hreflang);
        link.setAttribute('data-seo-inspector', 'true');
        link.setAttribute('href', canonicalUrl);
        document.head.appendChild(link);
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
