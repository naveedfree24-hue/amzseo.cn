import { isSupportedLocale, type LocaleCode } from './types.ts';

export const PREFERRED_LOCALE_STORAGE_KEY = 'naviseo_preferred_locale';
export const GEO_DETECTED_SESSION_KEY = 'naviseo_geo_detected_locale';

/**
 * ISO 3166-1 alpha-2 country code → default supported naviseo.org locale.
 * Covers all 24 supported languages so visitors see their country's primary
 * language automatically until they manually pick another language.
 */
export const COUNTRY_TO_LOCALE: Record<string, LocaleCode> = {
  // German
  DE: 'de',
  AT: 'de',
  CH: 'de',
  LI: 'de',

  // French
  FR: 'fr',
  MC: 'fr',
  LU: 'fr',
  CI: 'fr',
  SN: 'fr',
  CM: 'fr',
  CD: 'fr',
  CG: 'fr',
  MG: 'fr',
  BF: 'fr',
  ML: 'fr',
  NE: 'fr',
  TG: 'fr',
  BJ: 'fr',
  GA: 'fr',
  GN: 'fr',
  HT: 'fr',
  RE: 'fr',
  GP: 'fr',
  MQ: 'fr',
  GF: 'fr',

  // Spanish
  ES: 'es',
  MX: 'es',
  AR: 'es',
  CO: 'es',
  CL: 'es',
  PE: 'es',
  VE: 'es',
  EC: 'es',
  GT: 'es',
  CU: 'es',
  BO: 'es',
  DO: 'es',
  HN: 'es',
  PY: 'es',
  SV: 'es',
  NI: 'es',
  CR: 'es',
  PA: 'es',
  UY: 'es',
  PR: 'es',
  GQ: 'es',

  // Italian
  IT: 'it',
  SM: 'it',
  VA: 'it',

  // Portuguese
  PT: 'pt',
  BR: 'pt',
  AO: 'pt',
  MZ: 'pt',
  CV: 'pt',
  GW: 'pt',
  ST: 'pt',
  TL: 'pt',

  // Dutch
  NL: 'nl',
  BE: 'nl',
  SR: 'nl',
  AW: 'nl',
  CW: 'nl',

  // Turkish
  TR: 'tr',
  CY: 'tr',

  // Arabic
  SA: 'ar',
  AE: 'ar',
  EG: 'ar',
  MA: 'ar',
  DZ: 'ar',
  TN: 'ar',
  JO: 'ar',
  KW: 'ar',
  QA: 'ar',
  OM: 'ar',
  BH: 'ar',
  IQ: 'ar',
  LB: 'ar',
  SY: 'ar',
  YE: 'ar',
  LY: 'ar',
  SD: 'ar',
  PS: 'ar',
  MR: 'ar',

  // Urdu / Hindi / Bengali
  PK: 'ur',
  IN: 'hi',
  BD: 'bn',

  // East Asian
  CN: 'zh',
  TW: 'zh',
  HK: 'zh',
  MO: 'zh',
  SG: 'zh',
  JP: 'ja',
  KR: 'ko',

  // Central & Eastern Europe
  PL: 'pl',
  RU: 'ru',
  BY: 'ru',
  KZ: 'ru',
  KG: 'ru',
  TJ: 'ru',
  UA: 'uk',

  // Southeast Asia
  ID: 'id',
  VN: 'vi',
  TH: 'th',

  // Nordic & Southern Europe
  SE: 'sv',
  GR: 'el',

  // English
  GB: 'en',
  US: 'en',
  CA: 'en',
  AU: 'en',
  NZ: 'en',
  IE: 'en',
  ZA: 'en',
  NG: 'en',
  KE: 'en',
  GH: 'en',
  PH: 'en',
  JM: 'en',
  TT: 'en',
  MT: 'en',
};

const COUNTRY_HEADER_NAMES = [
  'cf-ipcountry',
  'x-nf-country',
  'x-vercel-ip-country',
  'x-appengine-country',
  'x-country-code',
  'x-geo-country',
] as const;

const INVALID_COUNTRY_CODES = new Set(['XX', 'T1', 'ZZ', 'UNK', 'UNKNOWN']);

const SEARCH_CRAWLER_PATTERN =
  /googlebot|bingbot|slurp|duckduckbot|baiduspider|yandex(?:bot)?|applebot|gptbot|oai-searchbot|chatgpt-user|claudebot|anthropic-ai|perplexitybot|bytespider|semrushbot|ahrefsbot|mj12bot|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|slackbot|discordbot|crawler|spider|headlesschrome|lighthouse/i;

export function isSearchCrawlerUserAgent(userAgent?: string | null): boolean {
  if (!userAgent) return false;
  return SEARCH_CRAWLER_PATTERN.test(userAgent);
}

export function normalizeCountryCode(raw?: string | null): string | null {
  if (!raw) return null;
  const code = raw.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code) || INVALID_COUNTRY_CODES.has(code)) {
    return null;
  }
  return code;
}

export function parseNetlifyGeoCountry(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { country?: { code?: string } };
    return normalizeCountryCode(parsed?.country?.code);
  } catch {
    return null;
  }
}

export function resolveLocaleFromCountry(countryCode?: string | null): LocaleCode | null {
  const normalized = normalizeCountryCode(countryCode);
  if (!normalized) return null;
  const mapped = COUNTRY_TO_LOCALE[normalized];
  return mapped && isSupportedLocale(mapped) ? mapped : null;
}

function matchLanguageTag(tag: string): LocaleCode | null {
  const clean = tag.trim().toLowerCase().replace(/_/g, '-');
  if (!clean || clean === '*') return null;
  if (isSupportedLocale(clean)) return clean;

  const primary = clean.split('-')[0];
  if (primary === 'in') return 'id';
  if (isSupportedLocale(primary)) return primary;
  return null;
}

export function resolveLocaleFromBrowserLanguages(languages?: readonly string[] | null): LocaleCode | null {
  if (!languages || languages.length === 0) return null;
  for (const tag of languages) {
    const matched = matchLanguageTag(tag);
    if (matched) return matched;
  }
  return null;
}

export function resolveLocaleFromAcceptLanguage(header?: string | null): LocaleCode | null {
  if (!header || !header.trim()) return null;

  const entries = header
    .split(',')
    .map((part, index) => {
      const segments = part.split(';').map((s) => s.trim());
      const tag = segments[0] || '';
      let q = 1;
      for (const seg of segments.slice(1)) {
        const m = /^q=([0-9.]+)$/i.exec(seg);
        if (m) {
          const parsed = Number(m[1]);
          if (Number.isFinite(parsed)) {
            q = Math.max(0, Math.min(1, parsed));
          }
        }
      }
      return { tag, q, index };
    })
    .filter((entry) => entry.tag.length > 0 && entry.q > 0)
    .sort((a, b) => (b.q !== a.q ? b.q - a.q : a.index - b.index));

  for (const entry of entries) {
    const matched = matchLanguageTag(entry.tag);
    if (matched) return matched;
  }
  return null;
}

export type HeaderReader =
  | { get: (name: string) => string | null }
  | Record<string, string | string[] | undefined>;

function readHeaderValue(headers: HeaderReader, name: string): string | null {
  if (typeof (headers as { get?: unknown }).get === 'function') {
    const value = (headers as { get: (n: string) => string | null }).get(name);
    return value && value.trim() ? value.trim() : null;
  }
  const record = headers as Record<string, string | string[] | undefined>;
  const target = name.toLowerCase();
  for (const [key, val] of Object.entries(record)) {
    if (key.toLowerCase() === target) {
      if (Array.isArray(val)) {
        const first = val.find((v) => typeof v === 'string' && v.trim());
        return first ? first.trim() : null;
      }
      return typeof val === 'string' && val.trim() ? val.trim() : null;
    }
  }
  return null;
}

export interface GeoLocaleResolution {
  locale: LocaleCode;
  countryCode: string | null;
  source: 'country' | 'accept-language' | 'default';
}

export function resolveLocaleFromRequestHeaders(headers: HeaderReader): GeoLocaleResolution {
  let detectedCountry: string | null = null;
  for (const headerName of COUNTRY_HEADER_NAMES) {
    const candidate = normalizeCountryCode(readHeaderValue(headers, headerName));
    if (candidate) {
      detectedCountry = candidate;
      break;
    }
  }
  if (!detectedCountry) {
    detectedCountry = parseNetlifyGeoCountry(readHeaderValue(headers, 'x-nf-geo'));
  }

  if (detectedCountry) {
    const byCountry = resolveLocaleFromCountry(detectedCountry);
    if (byCountry) {
      return { locale: byCountry, countryCode: detectedCountry, source: 'country' };
    }
  }

  const byAcceptLang = resolveLocaleFromAcceptLanguage(readHeaderValue(headers, 'accept-language'));
  if (byAcceptLang) {
    return { locale: byAcceptLang, countryCode: detectedCountry, source: 'accept-language' };
  }

  return { locale: 'en', countryCode: detectedCountry, source: 'default' };
}
