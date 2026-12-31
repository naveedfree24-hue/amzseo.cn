import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

const THEME_STORAGE_KEY = 'naviseo_theme';

export function useThemeMode() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  return {
    theme,
    toggleTheme: () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark')),
  };
}

export function ThemeToggleButton() {
  const { theme, toggleTheme } = useThemeMode();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#DFD3B8] dark:border-slate-700 bg-[#FCF8EE] dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-[#EFE6D2] dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
    >
      {isDark ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
    </button>
  );
}

const TERM_DEFINITIONS: Record<string, string> = {
  canonical: 'The preferred URL version Google should treat as the original page.',
  'canonical tag': 'The preferred URL version Google should treat as the original page.',
  hreflang: 'An HTML tag telling search engines which language or country version of a page to show.',
  'json-ld': 'Structured data code that helps search engines understand page facts like articles, FAQs, or products.',
  schema: 'Structured data code that helps search engines understand page facts like articles, FAQs, or products.',
  'robots.txt': 'A plain text file telling search crawlers which parts of your site they may visit.',
  sitemap: 'An XML list of your important pages so search engines can find them faster.',
  noindex: 'A directive asking search engines not to show a page in search results.',
  'alt text': 'A short written description of an image for screen readers and search engines.',
  cls: 'Cumulative Layout Shift — measures how much elements jump around while a page loads.',
  lcp: 'Largest Contentful Paint — measures how quickly the main visible content finishes loading.',
  inp: 'Interaction to Next Paint — measures how quickly a page responds after a click or tap.',
  ttfb: 'Time to First Byte — measures how fast your server starts sending a response.',
  redirect: 'Automatically sending visitors and search engines from one URL to another.',
  '301': 'A permanent redirect telling search engines the page moved to a new URL.',
  'meta description': 'The short summary text search engines often show under your page title.',
  'title tag': 'The main clickable headline for your page in search engine results.',
};

export function TechTerm({
  term,
  definition,
  children,
}: {
  term: string;
  definition?: string;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const resolved = definition ?? TERM_DEFINITIONS[term.toLowerCase()] ?? term;

  return (
    <span className="relative inline-block">
      <button
        type="button"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((v) => !v)}
        className="underline decoration-dotted decoration-slate-400 dark:decoration-slate-500 underline-offset-4 hover:text-[#1D4ED8] dark:hover:text-blue-400 cursor-help text-inherit font-inherit"
      >
        {children ?? term}
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-60 rounded-lg bg-slate-900 dark:bg-slate-800 text-slate-50 text-xs leading-relaxed p-2.5 shadow-lg border border-slate-700 z-50 pointer-events-none text-left font-normal"
        >
          {resolved}
        </span>
      )}
    </span>
  );
}
