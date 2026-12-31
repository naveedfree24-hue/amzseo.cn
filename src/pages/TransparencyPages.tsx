import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../components/layout/Breadcrumbs.tsx';
import { useI18n, usePageSeoMeta } from '../i18n/I18nContext.tsx';

export function DataSourcesPage() {
  const { localePath } = useI18n();
  usePageSeoMeta({
    title: 'Data Sources & Honest SEO Policy | Naviseo',
    description:
      'Every data source Naviseo uses—live crawls, Google Search Console, PageSpeed Insights, autocomplete, DNS/RDAP, and user lists—and what we never fabricate.',
  });

  return (
    <div className="bg-[#F5EFE1] dark:bg-[#0B1120] min-h-screen py-12 sm:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div>
          <Breadcrumbs items={[{ label: 'Home', to: localePath('/') }, { label: 'Data Sources & Honesty Policy' }]} />
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-slate-100 font-display tracking-tight mt-2">
            Data Sources &amp; Honesty Policy
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Small businesses deserve SEO numbers they can actually verify. Every metric shown on naviseo.org is labelled
            with its source and timestamp—and when a metric is unavailable, we say so plainly instead of inventing one.
          </p>
        </div>

        <section className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">What we measure for real</h2>
          <div className="divide-y divide-[#EAE0C9] dark:divide-slate-800 text-sm text-slate-600 dark:text-slate-300">
            {[
              {
                source: 'Live HTML crawl (NaviseoBot/1.0)',
                details: 'HTTP status codes, redirect chains, headers, robots.txt, XML sitemaps, titles, meta descriptions, headings, canonicals, alt text, links, JSON-LD, Open Graph, hreflang, and visible word count.',
              },
              {
                source: 'Google PageSpeed Insights & CrUX',
                details: 'Lab performance checks and real-user Core Web Vitals (LCP, CLS, INP, TTFB) whenever Google publishes field data for a URL.',
              },
              {
                source: 'Google Autocomplete suggestions',
                details: 'Real query suggestions grouped by alphabet, questions, and modifiers. Always labelled as suggestions—never presented as monthly search volume.',
              },
              {
                source: 'DNS records & RDAP / WHOIS',
                details: 'Live A, AAAA, MX, TXT, NS, CNAME, and CAA records plus authoritative domain registration dates where registries publish them.',
              },
              {
                source: 'Public citation checks & user-supplied lists',
                details: 'Live HTTP verification of backlink URLs you paste in, plus CSV imports from your own Keyword Planner or Search Console exports.',
              },
              {
                source: 'Google Search Console (Phase 3 opt-in)',
                details: 'Read-only OAuth access to your own clicks, impressions, CTR, and average position—never guessed from third-party panels.',
              },
            ].map((row) => (
              <div key={row.source} className="py-3.5">
                <h3 className="font-bold text-slate-900 dark:text-slate-100">{row.source}</h3>
                <p className="mt-1 leading-relaxed">{row.details}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-2xl p-6 sm:p-8 space-y-3">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">What Naviseo never invents</h2>
          <ul className="list-disc list-inside space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <li>No fabricated domain authority, domain rating, or trust scores.</li>
            <li>No invented competitor traffic or revenue estimates.</li>
            <li>No made-up monthly keyword search volumes.</li>
            <li>No simulated backlink counts or synthetic ranking positions.</li>
            <li>No black-box health score: every score shows its exact pillar weights right in the dashboard.</li>
          </ul>
          <p className="pt-2 text-sm text-slate-600 dark:text-slate-300">
            Questions about our crawler? Read the{' '}
            <Link to={localePath('/bot')} className="font-semibold text-[#1D4ED8] dark:text-blue-400 underline">
              NaviseoBot crawler page
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}

export function BotInfoPage() {
  const { localePath } = useI18n();
  usePageSeoMeta({
    title: 'NaviseoBot/1.0 Crawler Information & Opt-Out | Naviseo',
    description:
      'Technical details for website administrators: NaviseoBot/1.0 user-agent, rate limiting, security caps, and how to allow or block crawling via robots.txt.',
  });

  return (
    <div className="bg-[#F5EFE1] dark:bg-[#0B1120] min-h-screen py-12 sm:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <Breadcrumbs items={[{ label: 'Home', to: localePath('/') }, { label: 'NaviseoBot Crawler' }]} />
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-slate-100 font-display tracking-tight mt-2">
            NaviseoBot/1.0 Crawler Information
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            NaviseoBot only visits public pages when a user explicitly requests an SEO audit or tool inspection on{' '}
            <a href="https://naviseo.org" className="font-semibold text-[#1D4ED8] dark:text-blue-400 underline">
              naviseo.org
            </a>
            . We do not run unsolicited background scraping across the web.
          </p>
        </div>

        <section className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-2xl p-6 sm:p-8 space-y-4 text-sm text-slate-600 dark:text-slate-300">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">User-Agent string</h2>
            <pre className="mt-2 p-3 rounded-lg bg-slate-950 text-white text-xs font-mono overflow-x-auto">
              NaviseoBot/1.0 (+https://naviseo.org/bot)
            </pre>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">Politeness &amp; safety limits</h2>
            <ul className="mt-2 list-disc list-inside space-y-1.5">
              <li>Only HTTP and HTTPS public hostnames are allowed; private, loopback, and metadata IPs are blocked.</li>
              <li>Respects <code className="font-mono text-xs">robots.txt</code> rules for <code className="font-mono text-xs">NaviseoBot</code> and <code className="font-mono text-xs">*</code>, including <code className="font-mono text-xs">Crawl-delay</code> (capped up to 2 seconds).</li>
              <li>Hard response size cap (5 MB), 10-second per-request timeout, and strict redirect validation.</li>
              <li>No raw webpage HTML is permanently stored on Naviseo servers.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">How to opt out via robots.txt</h2>
            <p className="mt-1">Add these two lines to your site&apos;s <code className="font-mono text-xs">/robots.txt</code> file to block NaviseoBot from crawling your pages:</p>
            <pre className="mt-2 p-3 rounded-lg bg-slate-950 text-white text-xs font-mono overflow-x-auto">
{`User-agent: NaviseoBot
Disallow: /`}
            </pre>
          </div>

          <p className="pt-2">
            Need help or want to report abuse? Contact Naveed Afzal via the{' '}
            <Link to={localePath('/contact')} className="font-semibold text-[#1D4ED8] dark:text-blue-400 underline">
              Contact page
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
