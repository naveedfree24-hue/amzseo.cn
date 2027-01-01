import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeBulkMetaRows,
  analyzeKeywordVisibility,
  analyzeMetaDescription,
  analyzeMetaTitle,
  bulkMetaResultsToCsv,
  parseBulkMetaRows,
} from '../src/lib/seo/metaTitleChecker.ts';

test('meta title analysis uses Arial pixel width, not character count alone', () => {
  const narrow = analyzeMetaTitle('iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii');
  const wide = analyzeMetaTitle('WWWW Winter Wedding Wonders, Warm Venues & Welcome Ideas');

  assert.ok(narrow.chars > wide.chars);
  assert.ok(wide.desktopPx > narrow.desktopPx);
  assert.equal(wide.desktopTruncated, true);
  assert.equal(wide.tone, 'long');
  assert.ok(wide.desktopCutText.length > 0);
});

test('meta description and keyword visibility expose truncation risk', () => {
  const title = analyzeMetaTitle(
    'Complete Technical SEO Audit Guide and Checklist for Small Business Websites in 2026'
  );
  const description = analyzeMetaDescription('Short description.');
  const keyword = analyzeKeywordVisibility('small business websites', title, description);

  assert.equal(description.tone, 'short');
  assert.ok(keyword);
  assert.equal(keyword.inTitle, true);
  assert.equal(keyword.visibleOnDesktopTitle, false);
  assert.match(keyword.message, /Move it earlier/);
});

test('bulk meta checker parses rows, flags duplicates/missing fields, and exports CSV', () => {
  const rows = parseBulkMetaRows(
    [
      'https://example.com/ | Example Home Page Title for Search Results | A clear homepage description that explains the offer, audience, and next step for visitors.',
      'https://example.com/about | Example Home Page Title for Search Results | Meet the team, story, values, and experience behind the company and its customer work.',
      'https://example.com/contact | Contact |',
    ].join('\n')
  );
  const results = analyzeBulkMetaRows(rows);
  const csv = bulkMetaResultsToCsv(results);

  assert.equal(results.length, 3);
  assert.ok(results[0].issues.includes('Duplicate title'));
  assert.ok(results[1].issues.includes('Duplicate title'));
  assert.ok(results[2].issues.includes('Missing description'));
  assert.match(csv, /^url,title,title_chars,title_desktop_px,description/);
  assert.match(csv, /Duplicate title/);
});

test('AI meta title suggestions use real Arial pixel width, not chars x 8.6', async () => {
  const { runAiMetaGenerate } = await import('../src/lib/seo/advancedTools.ts');
  const result = await runAiMetaGenerate({
    mode: 'title',
    topic: 'technical seo audit',
    primaryKeyword: 'technical seo audit',
    brandName: 'naviseo.org',
  });
  assert.ok(result.suggestions.length >= 3);
  for (const suggestion of result.suggestions as Array<{ chars: number; px: number; estPx: number }>) {
    assert.equal(typeof suggestion.px, 'number');
    assert.equal(suggestion.estPx, suggestion.px);
    assert.notEqual(suggestion.px, Math.round(suggestion.chars * 8.6));
  }
});
