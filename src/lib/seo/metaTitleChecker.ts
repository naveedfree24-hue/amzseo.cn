import { SERP_LIMITS, measureSerpPixelWidthDetailed, truncateToSerpPixels } from './pixelWidth.ts';

export type MetaVerdictTone = 'missing' | 'short' | 'good' | 'long';

export interface MetaFieldAnalysis {
  text: string;
  chars: number;
  desktopPx: number;
  mobilePx: number;
  desktopLimitPx: number;
  mobileLimitPx: number;
  desktopTruncated: boolean;
  mobileTruncated: boolean;
  desktopDisplayText: string;
  mobileDisplayText: string;
  desktopCutText: string;
  mobileCutText: string;
  method: 'canvas' | 'glyph_table';
  verdict: string;
  tone: MetaVerdictTone;
}

export interface KeywordVisibility {
  keyword: string;
  inTitle: boolean;
  inDescription: boolean;
  visibleOnDesktopTitle: boolean;
  visibleOnMobileTitle: boolean;
  message: string;
}

export interface BulkMetaRow {
  url: string;
  title: string;
  description: string;
}

export interface BulkMetaResult extends BulkMetaRow {
  titleChars: number;
  titleDesktopPx: number;
  descriptionChars: number;
  descriptionDesktopPx: number;
  issues: string[];
}

export const MAX_BULK_META_ROWS = 50;

function normalizeSpace(value: string): string {
  return (value || '').replace(/\s+/g, ' ').trim();
}

function cutText(text: string, cutIndex: number, truncated: boolean): string {
  if (!truncated) return '';
  return normalizeSpace(text).slice(cutIndex).trim();
}

export function analyzeMetaTitle(title: string): MetaFieldAnalysis {
  const text = normalizeSpace(title);
  const desktop = truncateToSerpPixels(text, SERP_LIMITS.desktopTitlePx, 20);
  const mobile = truncateToSerpPixels(text, SERP_LIMITS.mobileTitlePx, 18);

  let verdict = 'Good length';
  let tone: MetaVerdictTone = 'good';
  if (!text) {
    verdict = 'Missing';
    tone = 'missing';
  } else if (desktop.truncated) {
    verdict = 'Too long — will be cut';
    tone = 'long';
  } else if (mobile.truncated) {
    verdict = 'Fits desktop, tight on mobile';
    tone = 'long';
  } else if (text.length < 30) {
    verdict = 'Too short — add context';
    tone = 'short';
  }

  return {
    text,
    chars: text.length,
    desktopPx: desktop.px,
    mobilePx: mobile.px,
    desktopLimitPx: SERP_LIMITS.desktopTitlePx,
    mobileLimitPx: SERP_LIMITS.mobileTitlePx,
    desktopTruncated: desktop.truncated,
    mobileTruncated: mobile.truncated,
    desktopDisplayText: desktop.displayText,
    mobileDisplayText: mobile.displayText,
    desktopCutText: cutText(text, desktop.cutIndex, desktop.truncated),
    mobileCutText: cutText(text, mobile.cutIndex, mobile.truncated),
    method: desktop.method,
    verdict,
    tone,
  };
}

export function analyzeMetaDescription(description: string): MetaFieldAnalysis {
  const text = normalizeSpace(description);
  const desktop = truncateToSerpPixels(text, SERP_LIMITS.desktopDescriptionPx, 14);
  const mobile = truncateToSerpPixels(text, SERP_LIMITS.mobileDescriptionPx, 13);

  let verdict = 'Good length';
  let tone: MetaVerdictTone = 'good';
  if (!text) {
    verdict = 'Missing';
    tone = 'missing';
  } else if (desktop.truncated) {
    verdict = 'Too long — will be cut';
    tone = 'long';
  } else if (mobile.truncated) {
    verdict = 'Fits desktop, tight on mobile';
    tone = 'long';
  } else if (text.length < 70) {
    verdict = 'Too short — add benefit';
    tone = 'short';
  }

  return {
    text,
    chars: text.length,
    desktopPx: desktop.px,
    mobilePx: mobile.px,
    desktopLimitPx: SERP_LIMITS.desktopDescriptionPx,
    mobileLimitPx: SERP_LIMITS.mobileDescriptionPx,
    desktopTruncated: desktop.truncated,
    mobileTruncated: mobile.truncated,
    desktopDisplayText: desktop.displayText,
    mobileDisplayText: mobile.displayText,
    desktopCutText: cutText(text, desktop.cutIndex, desktop.truncated),
    mobileCutText: cutText(text, mobile.cutIndex, mobile.truncated),
    method: desktop.method,
    verdict,
    tone,
  };
}

export function analyzeKeywordVisibility(
  keywordInput: string,
  title: MetaFieldAnalysis,
  description: MetaFieldAnalysis
): KeywordVisibility | null {
  const keyword = normalizeSpace(keywordInput);
  if (!keyword) return null;

  const needle = keyword.toLocaleLowerCase();
  const inTitle = title.text.toLocaleLowerCase().includes(needle);
  const inDescription = description.text.toLocaleLowerCase().includes(needle);
  const visibleOnDesktopTitle = title.desktopDisplayText.toLocaleLowerCase().includes(needle);
  const visibleOnMobileTitle = title.mobileDisplayText.toLocaleLowerCase().includes(needle);

  let message = 'Keyword is not in the title or description.';
  if (inTitle && visibleOnDesktopTitle && visibleOnMobileTitle) {
    message = 'Keyword is visible in the title on desktop and mobile.';
  } else if (inTitle && visibleOnDesktopTitle) {
    message = 'Keyword is visible on desktop, but may be cut on mobile. Move it earlier.';
  } else if (inTitle) {
    message = 'Keyword is in the title, but it sits after the likely truncation point. Move it earlier.';
  } else if (inDescription) {
    message = 'Keyword is only in the description. Add it naturally to the title if it is the main topic.';
  }

  return {
    keyword,
    inTitle,
    inDescription,
    visibleOnDesktopTitle,
    visibleOnMobileTitle,
    message,
  };
}

export function parseBulkMetaRows(input: string): BulkMetaRow[] {
  return (input || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, MAX_BULK_META_ROWS)
    .map((line) => {
      const parts = line.split('|').map((part) => part.trim());
      if (parts.length >= 3) {
        return { url: parts[0], title: parts[1], description: parts.slice(2).join(' | ') };
      }
      if (parts.length === 2) {
        return { url: parts[0], title: parts[1], description: '' };
      }
      return { url: '', title: parts[0] || '', description: '' };
    });
}

export function analyzeBulkMetaRows(rows: BulkMetaRow[]): BulkMetaResult[] {
  const titleCounts = new Map<string, number>();
  const descriptionCounts = new Map<string, number>();

  for (const row of rows) {
    const titleKey = normalizeSpace(row.title).toLocaleLowerCase();
    const descriptionKey = normalizeSpace(row.description).toLocaleLowerCase();
    if (titleKey) titleCounts.set(titleKey, (titleCounts.get(titleKey) || 0) + 1);
    if (descriptionKey) descriptionCounts.set(descriptionKey, (descriptionCounts.get(descriptionKey) || 0) + 1);
  }

  return rows.map((row) => {
    const title = analyzeMetaTitle(row.title);
    const description = analyzeMetaDescription(row.description);
    const issues: string[] = [];

    if (!row.url) issues.push('Missing URL');
    if (!title.text) issues.push('Missing title');
    else if (title.desktopTruncated) issues.push('Title too long');
    else if (title.mobileTruncated) issues.push('Title tight on mobile');
    else if (title.chars < 30) issues.push('Title short');

    if (!description.text) issues.push('Missing description');
    else if (description.desktopTruncated) issues.push('Description too long');
    else if (description.chars < 70) issues.push('Description short');

    if (title.text && (titleCounts.get(title.text.toLocaleLowerCase()) || 0) > 1) {
      issues.push('Duplicate title');
    }
    if (description.text && (descriptionCounts.get(description.text.toLocaleLowerCase()) || 0) > 1) {
      issues.push('Duplicate description');
    }

    return {
      ...row,
      titleChars: title.chars,
      titleDesktopPx: title.desktopPx,
      descriptionChars: description.chars,
      descriptionDesktopPx: description.desktopPx,
      issues,
    };
  });
}

function csvCell(value: string | number): string {
  const text = String(value ?? '');
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function bulkMetaResultsToCsv(results: BulkMetaResult[]): string {
  const header = [
    'url',
    'title',
    'title_chars',
    'title_desktop_px',
    'description',
    'description_chars',
    'description_desktop_px',
    'issues',
  ];
  const lines = results.map((row) =>
    [
      row.url,
      row.title,
      row.titleChars,
      row.titleDesktopPx,
      row.description,
      row.descriptionChars,
      row.descriptionDesktopPx,
      row.issues.join('; '),
    ]
      .map(csvCell)
      .join(',')
  );
  return [header.join(','), ...lines].join('\n');
}

export function measureTitleDesktopPx(title: string): number {
  return measureSerpPixelWidthDetailed(title, 20).px;
}
