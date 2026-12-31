/**
 * Accurate Google SERP Arial pixel-width measurement.
 * - In browsers, uses real HTML5 Canvas 2D `measureText` with Arial font metrics.
 * - On servers / Cloudflare Workers (no DOM), uses per-glyph Arial width ratios
 *   scaled to exact pixel font size (20px desktop title, 18px mobile title,
 *   14px desktop snippet, 13px mobile snippet).
 */

export const SERP_LIMITS = {
  desktopTitlePx: 600,
  mobileTitlePx: 540,
  desktopDescriptionPx: 920,
  mobileDescriptionPx: 680,
} as const;

// Measured Arial glyph advance widths normalized at 20px font-size (px units).
const ARIAL_WIDTHS_AT_20PX: Record<string, number> = {
  ' ': 5.56, '!': 5.56, '"': 7.1, '#': 11.12, '$': 11.12, '%': 17.78, '&': 13.34, "'": 3.82,
  '(': 6.66, ')': 6.66, '*': 7.78, '+': 11.68, ',': 5.56, '-': 6.66, '.': 5.56, '/': 5.56,
  '0': 11.12, '1': 11.12, '2': 11.12, '3': 11.12, '4': 11.12, '5': 11.12, '6': 11.12, '7': 11.12, '8': 11.12, '9': 11.12,
  ':': 5.56, ';': 5.56, '<': 11.68, '=': 11.68, '>': 11.68, '?': 11.12, '@': 20.3,
  A: 13.34, B: 13.34, C: 14.44, D: 14.44, E: 13.34, F: 12.22, G: 15.56, H: 14.44, I: 5.56,
  J: 10.0, K: 13.34, L: 11.12, M: 16.66, N: 14.44, O: 15.56, P: 13.34, Q: 15.56, R: 14.44,
  S: 13.34, T: 12.22, U: 14.44, V: 13.34, W: 18.88, X: 13.34, Y: 13.34, Z: 12.22,
  '[': 5.56, '\\': 5.56, ']': 5.56, '^': 9.38, _: 11.12, '`': 6.66,
  a: 11.12, b: 11.12, c: 10.0, d: 11.12, e: 11.12, f: 5.56, g: 11.12, h: 11.12, i: 4.44,
  j: 4.44, k: 10.0, l: 4.44, m: 16.66, n: 11.12, o: 11.12, p: 11.12, q: 11.12, r: 6.66,
  s: 10.0, t: 5.56, u: 11.12, v: 10.0, w: 14.44, x: 10.0, y: 10.0, z: 10.0,
  '{': 6.68, '|': 5.2, '}': 6.68, '~': 11.68, '–': 11.12, '—': 20.0, '•': 7.0, '…': 20.0,
  '’': 4.44, '‘': 4.44, '“': 6.66, '”': 6.66, '€': 11.12, '£': 11.12, '©': 14.74, '®': 14.74,
};

let cachedCanvasCtx: CanvasRenderingContext2D | null | undefined;

function getBrowserCanvasContext(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (cachedCanvasCtx !== undefined) return cachedCanvasCtx;
  try {
    const canvas = document.createElement('canvas');
    cachedCanvasCtx = canvas.getContext('2d');
    return cachedCanvasCtx;
  } catch {
    cachedCanvasCtx = null;
    return null;
  }
}

export interface PixelWidthResult {
  px: number;
  method: 'canvas' | 'glyph_table';
}

export function measureSerpPixelWidthDetailed(text: string, fontSizePx = 20): PixelWidthResult {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean) {
    return { px: 0, method: getBrowserCanvasContext() ? 'canvas' : 'glyph_table' };
  }

  const ctx = getBrowserCanvasContext();
  if (ctx) {
    ctx.font = `400 ${fontSizePx}px Arial, sans-serif`;
    return { px: Math.round(ctx.measureText(clean).width), method: 'canvas' };
  }

  const scale = fontSizePx / 20;
  let total = 0;
  for (const ch of clean) {
    if (ARIAL_WIDTHS_AT_20PX[ch] !== undefined) {
      total += ARIAL_WIDTHS_AT_20PX[ch];
    } else if (/[\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/.test(ch)) {
      total += 20; // Wide CJK glyph
    } else {
      const code = ch.codePointAt(0) ?? 0;
      if (code >= 0x00c0 && code <= 0x024f) {
        total += 11.2; // Accented Latin glyph
      } else {
        total += 11.1; // Average Arial fallback
      }
    }
  }
  return { px: Math.round(total * scale), method: 'glyph_table' };
}

export function measureSerpPixelWidth(text: string, fontSizePx = 20): number {
  return measureSerpPixelWidthDetailed(text, fontSizePx).px;
}

export function truncateToSerpPixels(
  text: string,
  maxPx: number,
  fontSizePx = 20
): { truncated: boolean; displayText: string; cutIndex: number; px: number; method: 'canvas' | 'glyph_table' } {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  const full = measureSerpPixelWidthDetailed(clean, fontSizePx);
  if (full.px <= maxPx) {
    return { truncated: false, displayText: clean, cutIndex: clean.length, px: full.px, method: full.method };
  }

  const ellipsisPx = measureSerpPixelWidth('…', fontSizePx);
  const budget = Math.max(0, maxPx - ellipsisPx);

  let lo = 0;
  let hi = clean.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measureSerpPixelWidth(clean.slice(0, mid), fontSizePx) <= budget) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }

  // Prefer word boundary near the cut when available
  let cutIndex = lo;
  const lastSpace = clean.lastIndexOf(' ', lo);
  if (lastSpace > lo * 0.72) {
    cutIndex = lastSpace;
  }

  const displayText = `${clean.slice(0, cutIndex).trimEnd()}…`;
  return { truncated: true, displayText, cutIndex, px: full.px, method: full.method };
}
