import { useMemo, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, Download, Info, RotateCcw, Search } from 'lucide-react';

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'by', 'can', 'could',
  'did', 'do', 'does', 'for', 'from', 'had', 'has', 'have', 'he', 'her', 'here', 'his',
  'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'just', 'may', 'more', 'most',
  'my', 'no', 'not', 'of', 'on', 'or', 'our', 'out', 'over', 'she', 'should', 'so',
  'some', 'such', 'than', 'that', 'the', 'their', 'them', 'then', 'there', 'these',
  'they', 'this', 'those', 'through', 'to', 'too', 'under', 'up', 'use', 'very',
  'was', 'we', 'were', 'what', 'when', 'where', 'which', 'while', 'who', 'why',
  'will', 'with', 'would', 'you', 'your',
]);

const DEFAULT_SAMPLE_TEXT = `A complete technical SEO audit checks crawlability, canonical tags, XML sitemaps, and on-page keyword density before search engines evaluate your pages. When writing technical guides, keep your primary keyword natural across your title tag, single H1 heading, and opening paragraph rather than repeating exact phrases unnaturally.

Modern search engines analyze context, semantic synonyms, and n-gram keyword density together. Tracking 1-word, 2-word, and 3-word phrases in real time helps writers spot unintentional repetition early while preserving readable, helpful prose for visitors.`;

const ECOMMERCE_SAMPLE_TEXT = `Organic Merino Wool Crewneck Sweater crafted from breathable extra-fine merino wool for year-round comfort. Whether layered under a tailored coat for commuting or worn alone indoors, this merino wool sweater regulates temperature naturally without itching or bulk.

Machine washable on gentle cold cycles, each merino wool sweater resists odors and keeps its shape wash after wash. Available in oatmeal champagne, espresso brown, and charcoal slate across relaxed modern fits.`;

interface NgramEntry {
  phrase: string;
  count: number;
  densityPct: number;
}

interface TargetKeywordStat {
  keyword: string;
  occurrences: number;
  wordSpan: number;
  densityPct: number;
  status: 'missing' | 'low' | 'optimal' | 'elevated' | 'stuffing';
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function downloadCsvFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export interface KeywordDensityWorkspaceProps {
  mode?: 'calculator' | 'checker';
}

export function KeywordDensityWorkspace({ mode = 'checker' }: KeywordDensityWorkspaceProps) {
  const isCalculator = mode === 'calculator';
  const [text, setText] = useState(isCalculator ? ECOMMERCE_SAMPLE_TEXT : DEFAULT_SAMPLE_TEXT);
  const [targetKeywordsInput, setTargetKeywordsInput] = useState(
    isCalculator ? 'merino wool, sweater' : 'keyword density, technical seo, merino wool'
  );
  const [excludeStopWords, setExcludeStopWords] = useState(true);
  const [minWordLength, setMinWordLength] = useState<2 | 3 | 4>(isCalculator ? 3 : 2);
  const [minFrequency, setMinFrequency] = useState<1 | 2 | 3>(1);
  const [activeNgramTab, setActiveNgramTab] = useState<1 | 2 | 3>(isCalculator ? 2 : 1);
  const [termFilter, setTermFilter] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);

  const analysis = useMemo(() => {
    const trimmed = text.trim();
    const rawTokens = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
    const normalizedAllWords = rawTokens
      .map((w) => w.toLowerCase().replace(/^[^a-z0-9\u00C0-\u024F]+|[^a-z0-9\u00C0-\u024F-]+$/gi, ''))
      .filter((w) => w.length > 0);

    const totalWords = normalizedAllWords.length;
    const uniqueWordSet = new Set(normalizedAllWords);
    const lexicalDiversityPct = totalWords > 0 ? Math.round((uniqueWordSet.size / totalWords) * 100) : 0;
    const sentences = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length : 0;
    const paragraphs = trimmed ? trimmed.split(/\n+/).filter((p) => p.trim().length > 0).length : 0;
    const readingMins = totalWords === 0 ? 0 : Math.max(1, Math.ceil(totalWords / 200));

    // Tokens for 1-word table (respects stop words + min length)
    const filteredSingleTokens = normalizedAllWords.filter((w) => {
      if (w.length < minWordLength) return false;
      if (excludeStopWords && STOP_WORDS.has(w)) return false;
      return true;
    });

    // For 2-word and 3-word phrases, preserve sequence of meaningful adjacent words
    // If excludeStopWords is on, avoid phrases starting or ending with stop words
    const buildNgrams = (n: 1 | 2 | 3): NgramEntry[] => {
      const counts = new Map<string, number>();
      if (n === 1) {
        for (const token of filteredSingleTokens) {
          counts.set(token, (counts.get(token) ?? 0) + 1);
        }
      } else {
        for (let i = 0; i <= normalizedAllWords.length - n; i++) {
          const slice = normalizedAllWords.slice(i, i + n);
          if (slice.some((w) => w.length < 2)) continue;
          if (excludeStopWords && (STOP_WORDS.has(slice[0]) || STOP_WORDS.has(slice[slice.length - 1]))) {
            continue;
          }
          if (slice.every((w) => STOP_WORDS.has(w))) continue;
          const phrase = slice.join(' ');
          counts.set(phrase, (counts.get(phrase) ?? 0) + 1);
        }
      }

      const denom = Math.max(1, totalWords);
      return Array.from(counts.entries())
        .filter(([, count]) => count >= minFrequency)
        .sort((a, b) => (b[1] !== a[1] ? b[1] - a[1] : a[0].localeCompare(b[0])))
        .map(([phrase, count]) => ({
          phrase,
          count,
          densityPct: Number((((count * n) / denom) * 100).toFixed(2)),
        }));
    };

    const oneWord = buildNgrams(1);
    const twoWord = buildNgrams(2);
    const threeWord = buildNgrams(3);

    // Target keywords evaluation
    const targetPhrases = targetKeywordsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    const normalizedCorpus = normalizedAllWords.join(' ');
    const targetStats: TargetKeywordStat[] = targetPhrases.map((rawKw) => {
      const cleanKwTokens = rawKw
        .toLowerCase()
        .split(/\s+/)
        .map((w) => w.replace(/^[^a-z0-9\u00C0-\u024F]+|[^a-z0-9\u00C0-\u024F-]+$/gi, ''))
        .filter(Boolean);
      const cleanPhrase = cleanKwTokens.join(' ');
      const wordSpan = Math.max(1, cleanKwTokens.length);
      let occurrences = 0;
      if (cleanPhrase && normalizedCorpus) {
        const regex = new RegExp(`(?:^|\\s)${escapeRegExp(cleanPhrase)}(?=\\s|$)`, 'g');
        const matches = normalizedCorpus.match(regex);
        occurrences = matches ? matches.length : 0;
      }
      const densityPct =
        totalWords > 0 ? Number((((occurrences * wordSpan) / totalWords) * 100).toFixed(2)) : 0;

      let status: TargetKeywordStat['status'] = 'missing';
      if (occurrences === 0) status = 'missing';
      else if (densityPct < 0.5) status = 'low';
      else if (densityPct <= 2.5) status = 'optimal';
      else if (densityPct <= 3.5) status = 'elevated';
      else status = 'stuffing';

      return {
        keyword: rawKw,
        occurrences,
        wordSpan,
        densityPct,
        status,
      };
    });

    return {
      totalWords,
      uniqueWords: uniqueWordSet.size,
      lexicalDiversityPct,
      charCount: text.length,
      charNoSpaces: text.replace(/\s+/g, '').length,
      sentences,
      paragraphs,
      readingMins,
      oneWord,
      twoWord,
      threeWord,
      targetStats,
    };
  }, [text, targetKeywordsInput, excludeStopWords, minWordLength, minFrequency]);

  const activeRows = useMemo(() => {
    const source =
      activeNgramTab === 1
        ? analysis.oneWord
        : activeNgramTab === 2
          ? analysis.twoWord
          : analysis.threeWord;
    const q = termFilter.trim().toLowerCase();
    const filtered = q ? source.filter((item) => item.phrase.includes(q)) : source;
    return filtered.slice(0, 40);
  }, [analysis, activeNgramTab, termFilter]);

  const highestDensity = activeRows.length > 0 ? Math.max(...activeRows.map((r) => r.densityPct), 0.1) : 1;

  const csvReport = useMemo(() => {
    const header = 'N-Gram Type,Keyword / Phrase,Occurrences,Density (%)';
    const formatRows = (label: string, items: NgramEntry[]) =>
      items.slice(0, 30).map((r) => `"${label}","${r.phrase.replace(/"/g, '""')}",${r.count},${r.densityPct}`);
    return [
      header,
      ...formatRows('1-Word', analysis.oneWord),
      ...formatRows('2-Word', analysis.twoWord),
      ...formatRows('3-Word', analysis.threeWord),
    ].join('\n');
  }, [analysis]);

  const handleCopySummary = async () => {
    const topSingle = analysis.oneWord
      .slice(0, 5)
      .map((r) => `${r.phrase}: ${r.count} (${r.densityPct}%)`)
      .join('\n');
    const topTwo = analysis.twoWord
      .slice(0, 5)
      .map((r) => `${r.phrase}: ${r.count} (${r.densityPct}%)`)
      .join('\n');
    const summary = [
      `Keyword Density Report — naviseo.org`,
      `Words: ${analysis.totalWords} | Unique: ${analysis.uniqueWords} (${analysis.lexicalDiversityPct}%) | Read Time: ${analysis.readingMins} min`,
      '',
      'Top 1-Word Terms:',
      topSingle || '(None)',
      '',
      'Top 2-Word Phrases:',
      topTwo || '(None)',
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-6">
      {/* Input Text Controls & Editor */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <label htmlFor="kdc-text-input" className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {isCalculator
              ? 'Paste Draft Copy for Quick 1- & 2-Word Density Calculation'
              : 'Paste or Type Text for Full 1/2/3-Word N-Gram & Target Tracking'}
          </label>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setText(DEFAULT_SAMPLE_TEXT)}
              className="px-2.5 py-1 rounded-md bg-[#E8DEC5] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200 font-medium cursor-pointer"
            >
              SEO Article Sample
            </button>
            <button
              type="button"
              onClick={() => setText(ECOMMERCE_SAMPLE_TEXT)}
              className="px-2.5 py-1 rounded-md bg-[#E8DEC5] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200 font-medium cursor-pointer"
            >
              Product Copy Sample
            </button>
            <button
              type="button"
              onClick={() => setText('')}
              className="px-2.5 py-1 rounded-md bg-[#FCF8EE] dark:bg-slate-900 hover:bg-[#E5D9BD] dark:hover:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700 text-[#1D4ED8] dark:text-blue-400 font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        <textarea
          id="kdc-text-input"
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your blog draft, landing page copy, or product description here — word frequency and phrase density update live on every keystroke..."
          className="w-full px-4 py-3 text-sm text-slate-900 dark:text-slate-100 bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] leading-relaxed"
        />
      </div>

      {/* Live Document Statistics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 tabular-nums">
        {[
          { label: 'Total Words', val: analysis.totalWords },
          { label: 'Unique Words', val: `${analysis.uniqueWords} (${analysis.lexicalDiversityPct}%)` },
          { label: 'Characters', val: analysis.charCount },
          { label: 'No Spaces', val: analysis.charNoSpaces },
          { label: 'Sentences', val: analysis.sentences },
          { label: 'Read Time', val: `${analysis.readingMins} min` },
        ].map((stat) => (
          <div key={stat.label} className="p-3.5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
            <p className="text-[11px] font-medium text-[#1D4ED8] dark:text-blue-400">{stat.label}</p>
            <p className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100 font-display">{stat.val}</p>
          </div>
        ))}
      </div>

      {/* Target Keyword Monitor */}
      <div className="p-5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#D0C0A0] dark:border-slate-700 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex-1">
            <label htmlFor="kdc-target-input" className="block text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-blue-400 mb-1.5">
              Target Keywords / Phrases (Comma-Separated)
            </label>
            <input
              id="kdc-target-input"
              type="text"
              value={targetKeywordsInput}
              onChange={(e) => setTargetKeywordsInput(e.target.value)}
              placeholder="e.g. technical seo audit, canonical tag, sitemap"
              className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>
          <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400 max-w-xs">
            Density = (occurrences × words in phrase ÷ total words) × 100. Recommended natural zone: 0.5% – 2.5%.
          </p>
        </div>

        {analysis.targetStats.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {analysis.targetStats.map((item) => {
              const badgeStyles =
                item.status === 'optimal'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : item.status === 'stuffing'
                    ? 'bg-red-50 border-red-300 text-red-900'
                    : item.status === 'elevated' || item.status === 'low'
                      ? 'bg-amber-50 border-amber-300 text-amber-950'
                      : 'bg-[#FCF8EE] dark:bg-slate-900 border-[#DFD3B8] dark:border-slate-700 text-slate-600 dark:text-slate-300';
              const statusText =
                item.status === 'optimal'
                  ? 'Natural Balance'
                  : item.status === 'stuffing'
                    ? 'Stuffing Risk (>3.5%)'
                    : item.status === 'elevated'
                      ? 'Elevated (2.5–3.5%)'
                      : item.status === 'low'
                        ? 'Low (<0.5%)'
                        : 'Not Found (0)';
              return (
                <div key={item.keyword} className={`p-3.5 rounded-xl border ${badgeStyles} flex flex-col justify-between`}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold break-words">{item.keyword}</span>
                    <span className="text-xs font-mono font-bold tabular-nums shrink-0">{item.densityPct}%</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] tabular-nums">
                    <span>{item.occurrences} match(es)</span>
                    <span className="font-semibold">{statusText}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Filters, N-Gram Tabs & Export Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-2">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#E8DEC5] dark:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700 rounded-xl w-fit">
          {([
            { n: 1 as const, label: `1-Word (${analysis.oneWord.length})` },
            { n: 2 as const, label: `2-Word Phrases (${analysis.twoWord.length})` },
            { n: 3 as const, label: `3-Word Phrases (${analysis.threeWord.length})` },
          ]).map((tab) => (
            <button
              key={tab.n}
              type="button"
              onClick={() => setActiveNgramTab(tab.n)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeNgramTab === tab.n
                  ? 'bg-[#1D4ED8] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-1.5 text-slate-800 dark:text-slate-200 font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={excludeStopWords}
              onChange={(e) => setExcludeStopWords(e.target.checked)}
            />
            <span>Exclude stop words</span>
          </label>

          <select
            aria-label="Minimum word length"
            value={minWordLength}
            onChange={(e) => setMinWordLength(Number(e.target.value) as 2 | 3 | 4)}
            className="px-2.5 py-1.5 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 text-slate-900 dark:text-slate-100 font-medium"
          >
            <option value={2}>2+ chars</option>
            <option value={3}>3+ chars</option>
            <option value={4}>4+ chars</option>
          </select>

          <select
            aria-label="Minimum frequency"
            value={minFrequency}
            onChange={(e) => setMinFrequency(Number(e.target.value) as 1 | 2 | 3)}
            className="px-2.5 py-1.5 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 text-slate-900 dark:text-slate-100 font-medium"
          >
            <option value={1}>All repeats (1+)</option>
            <option value={2}>Repeated only (2+)</option>
            <option value={3}>Frequent (3+)</option>
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-blue-400 absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={termFilter}
              onChange={(e) => setTermFilter(e.target.value)}
              placeholder="Filter terms..."
              aria-label="Filter extracted keywords"
              className="ps-8 pe-3 py-1.5 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 text-slate-900 dark:text-slate-100 w-36 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>
        </div>
      </div>

      {/* Real-Time Frequency Results Table */}
      <div className="border border-[#DFD3B8] dark:border-slate-800 rounded-xl overflow-hidden bg-[#FCF8EE] dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#1D4ED8] text-white">
              <tr>
                <th className="py-3 px-4 font-semibold w-12">#</th>
                <th className="py-3 px-4 font-semibold">Keyword / Phrase</th>
                <th className="py-3 px-4 font-semibold text-right w-24">Count</th>
                <th className="py-3 px-4 font-semibold text-right w-24">Density</th>
                <th className="py-3 px-4 font-semibold w-44 hidden sm:table-cell">Relative Weight</th>
                <th className="py-3 px-4 font-semibold text-right w-32">Signal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DFD3B8] dark:divide-slate-800 tabular-nums">
              {activeRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-4 text-center text-[#1D4ED8] dark:text-blue-400">
                    {analysis.totalWords === 0
                      ? 'Paste or type text above to see real-time keyword density results.'
                      : 'No keywords matched your current length or frequency filters.'}
                  </td>
                </tr>
              ) : (
                activeRows.map((row, idx) => {
                  const barPct = Math.min(100, Math.max(4, Math.round((row.densityPct / highestDensity) * 100)));
                  const isHigh = row.densityPct > 3.5;
                  const isElevated = row.densityPct > 2.5 && row.densityPct <= 3.5;
                  return (
                    <tr key={row.phrase} className="hover:bg-[#EFE6D2] dark:hover:bg-slate-800/60">
                      <td className="py-2.5 px-4 font-mono text-slate-500 dark:text-slate-400">{idx + 1}</td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-slate-100">{row.phrase}</td>
                      <td className="py-2.5 px-4 text-right font-mono text-slate-800 dark:text-slate-200">{row.count}</td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-[#1D4ED8] dark:text-blue-400">{row.densityPct}%</td>
                      <td className="py-2.5 px-4 hidden sm:table-cell">
                        <div className="h-2 bg-[#E8DEC5] dark:bg-slate-800 rounded-full overflow-hidden border border-[#DFD3B8] dark:border-slate-700/60">
                          <div
                            className={`h-full rounded-full ${isHigh ? 'bg-red-600' : isElevated ? 'bg-amber-600' : 'bg-[#1D4ED8]'}`}
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        {isHigh ? (
                          <span className="inline-flex items-center gap-1 text-red-700 font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5" /> High
                          </span>
                        ) : isElevated ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                            <Info className="w-3.5 h-3.5" /> Frequent
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Natural
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Export Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleCopySummary}
          disabled={analysis.totalWords === 0}
          className="px-4 py-2 rounded-lg bg-[#E8DEC5] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copiedSummary ? 'Copied Summary' : 'Copy Summary'}</span>
        </button>

        <button
          type="button"
          onClick={() => downloadCsvFile('keyword-density-report.csv', csvReport)}
          disabled={analysis.totalWords === 0}
          className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download CSV Report</span>
        </button>
      </div>
    </div>
  );
}
