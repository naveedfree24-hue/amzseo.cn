import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Code2,
  FileSearch,
  FileText,
  Gauge,
  Globe,
  Link2,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Wrench,
} from 'lucide-react';
import { useI18n, usePageSeoMeta } from '../i18n/I18nContext.tsx';
import { AuditInputBar } from '../components/audit/AuditInputBar.tsx';
import { SiteAuditWorkspace } from '../components/audit/SiteAuditWorkspace.tsx';
import { ScoreRing } from '../components/audit/ScoreRing.tsx';
import { TechTerm } from '../components/ui/TechTerm.tsx';
import { SEO_TOOLS_CATALOG } from '../content/toolsCatalog.ts';
import { BLOG_ARTICLES } from '../content/blogData.ts';
import { resolveMediaUrl } from '../lib/mediaAssets.ts';

const TOP_8_TOOL_IDS = [
  'meta-title-checker',
  'meta-description-checker',
  'serp-snippet-preview',
  'broken-link-checker',
  'page-speed-checker',
  'core-web-vitals-checker',
  'robots-txt-viewer',
  'schema-validator',
];

const TOP_TOOL_BENEFITS: Record<string, string> = {
  'meta-title-checker': 'Measure real pixel width and avoid Google truncation.',
  'meta-description-checker': 'Check snippet length for desktop and mobile search.',
  'serp-snippet-preview': 'Preview how your page looks in Google results.',
  'broken-link-checker': 'Find confirmed 404/5xx links hurting visitors.',
  'page-speed-checker': 'Test load speed and pinpoint slow page assets.',
  'core-web-vitals-checker': 'Inspect LCP, CLS, and INP performance metrics.',
  'robots-txt-viewer': 'Verify crawler rules and sitemap declarations.',
  'schema-validator': 'Validate JSON-LD structured data syntax live.',
};

const EXAMPLE_ISSUES = [
  {
    severity: 'Critical' as const,
    severityClasses: 'text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-900',
    title: 'HTTP does not redirect to HTTPS',
    why: 'Visitors and Google may see duplicate unsecured URLs.',
    fix: 'Enable Always Use HTTPS (301 redirect) in your host or CDN.',
    toolId: 'redirect-checker',
    toolLabel: 'Check redirects',
  },
  {
    severity: 'Warning' as const,
    severityClasses: 'text-amber-800 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-900',
    title: 'Title tag exceeds 600 Arial px on 4 pages',
    why: 'Important words may get cut off in Google search snippets.',
    fix: 'Measure real Arial pixel width, keep key terms first, and check mobile truncation.',
    toolId: 'meta-title-checker',
    toolLabel: 'Meta Title Checker',
  },
  {
    severity: 'Warning' as const,
    severityClasses: 'text-amber-800 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-900',
    title: '3 images missing alt text',
    why: 'Screen readers and image search cannot describe these images.',
    fix: 'Add short, factual alt descriptions to informative images.',
    toolId: 'image-alt-checker',
    toolLabel: 'Image Alt Checker',
  },
];

const HOME_FAQS_CONCISE = [
  {
    q: 'Is Naviseo really free without creating an account?',
    a: 'Yes. You can run live single-page checks, multi-page site audits, and use all 44 additional SEO tools immediately with no sign-up or credit card required. Create a free account only if you want to save projects and track history.',
  },
  {
    q: 'Are the SEO scores and data real?',
    a: 'Every score is computed live from your website HTML, HTTP headers, robots.txt, and XML sitemap using a transparent weighted formula. We never invent domain authority, traffic estimates, backlink counts, or search volumes.',
  },
  {
    q: 'How many pages does the free site audit crawl?',
    a: 'The free full site audit checks up to 100 pages on Node hosting (and stays fast and capped on the Cloudflare edge runtime) while respecting your robots.txt rules and flagging unverified 403/timeout links honestly.',
  },
  {
    q: 'Can I download a PDF report to share with clients?',
    a: 'Yes. Both single-page audits and multi-page site audits generate downloadable PDF reports directly from the results screen, along with CSV exports for your pages table.',
  },
  {
    q: 'What is the difference between the Free, Pro, and Unlimited plans?',
    a: 'Free (€0 forever) lets you track up to 10 websites and use every tool. Pro (€9.99/month) expands capacity to 100 websites. Unlimited (€29/month) removes the website cap for agencies and multi-site owners. Cancel anytime.',
  },
  {
    q: 'How do you handle technical terms if I am new to SEO?',
    a: 'Every report explains issues in plain English first, shows why the issue matters in one line, lists clear fix steps, and includes dotted-underline tooltips for technical terms like canonical tags or JSON-LD.',
  },
];

function ExampleDashboardCard({ compact = false }: { compact?: boolean }) {
  const { localePath } = useI18n();
  return (
    <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#EAE0C9] dark:border-slate-800">
        <div>
          <p className="text-sm font-bold text-slate-900 dark:text-white font-display">Audit dashboard</p>
          <p className="text-xs text-slate-600 dark:text-slate-400 font-mono">example-business.com · 12 pages</p>
        </div>
        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-[#E8DEC5] dark:bg-slate-800 px-2.5 py-1 rounded-md whitespace-nowrap">
          Example report
        </span>
      </div>

      <div className="flex items-center gap-5">
        <ScoreRing score={84} size={compact ? 104 : 116} strokeWidth={9} />
        <div className="space-y-1.5 min-w-0">
          <p className="text-base font-bold text-slate-900 dark:text-white font-display">Good foundation</p>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Fix 3 highlighted issues below to protect HTTPS consolidation, snippets, and accessibility.
          </p>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            Example data · Real scores calculated live
          </p>
        </div>
      </div>

      <div className="divide-y divide-[#EAE0C9] dark:divide-slate-800">
        {EXAMPLE_ISSUES.map((issue) => (
          <div key={issue.title} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${issue.severityClasses}`}>
                  {issue.severity}
                </span>
                <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">{issue.title}</p>
              </div>
              {!compact && (
                <p className="text-xs text-slate-600 dark:text-slate-400">{issue.fix}</p>
              )}
            </div>
            <Link
              to={localePath(`/tools/${issue.toolId}`)}
              className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 inline-flex items-center gap-1"
            >
              <span>Fix it</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HomePage() {
  const { locale, t, localePath } = useI18n();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroMode, setHeroMode] = useState<'site' | 'single'>('site');

  const origin = typeof window !== 'undefined' ? window.location.origin.replace(/\/$/, '') : 'https://naviseo.org';
  const homeJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': `${origin}/#organization`,
          name: 'naviseo.org',
          url: `${origin}/`,
          logo: `${origin}/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png`,
          founder: {
            '@type': 'Person',
            name: 'Naveed Afzal',
            url: `${origin}/${locale}/about`,
          },
        },
        {
          '@type': 'WebSite',
          '@id': `${origin}/#website`,
          name: 'naviseo.org',
          url: `${origin}/`,
          inLanguage: locale,
          publisher: { '@id': `${origin}/#organization` },
        },
        {
          '@type': 'SoftwareApplication',
          name: 'naviseo.org SEO Audit Platform',
          applicationCategory: 'SEOApplication',
          operatingSystem: 'Web',
          url: `${origin}/${locale}/checker`,
          description: t.hero.subheadline,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
        },
        {
          '@type': 'FAQPage',
          mainEntity: HOME_FAQS_CONCISE.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: { '@type': 'Answer', text: item.a },
          })),
        },
      ],
    }),
    [locale, origin, t.hero.subheadline]
  );

  usePageSeoMeta({
    title: 'Free SEO Checker & 44 SEO Tools | Naviseo',
    description: t.hero.subheadline,
    jsonLd: homeJsonLd,
  });

  const top8Tools = useMemo(
    () =>
      TOP_8_TOOL_IDS.map((id) => SEO_TOOLS_CATALOG.find((tool) => tool.id === id)).filter(
        (tool): tool is NonNullable<typeof tool> => Boolean(tool)
      ),
    []
  );

  const checkCategories = [
    {
      icon: ShieldCheck,
      title: 'Technical SEO',
      desc: 'HTTPS, redirects, status codes, robots.txt, and sitemaps.',
      to: localePath('/tools?category=' + encodeURIComponent('Technical SEO')),
    },
    {
      icon: Tag,
      title: 'Meta tags & snippets',
      desc: 'Title pixel width, meta descriptions, and canonical URLs.',
      to: localePath('/tools?category=' + encodeURIComponent('On-Page SEO')),
    },
    {
      icon: FileText,
      title: 'Content structure',
      desc: 'H1–H6 hierarchy, thin pages, readability, and alt text.',
      to: localePath('/tools?category=' + encodeURIComponent('Content & Writing')),
    },
    {
      icon: Link2,
      title: 'Links & crawl depth',
      desc: 'Internal links, broken 404s, orphan pages, and verification.',
      to: localePath('/tools?category=' + encodeURIComponent('Backlink & Authority')),
    },
    {
      icon: Gauge,
      title: 'Speed & Core Web Vitals',
      desc: 'Page weight, LCP, CLS, INP, and response timing.',
      to: localePath('/tools/page-speed-checker'),
    },
    {
      icon: Code2,
      title: 'Structured data',
      desc: 'JSON-LD validity, schema types, Open Graph, and Twitter cards.',
      to: localePath('/tools/schema-validator'),
    },
  ];

  const featuredGuides = BLOG_ARTICLES.slice(0, 6);
  const totalToolsCount = SEO_TOOLS_CATALOG.length + 1;

  return (
    <div className="bg-[#F5EFE1] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]">
      {/* B. Hero Section (Above the fold, clean whitespace, one dominant search box) */}
      <section className="bg-gradient-to-b from-[#F5EFE1] to-[#EDE2C9] dark:from-[#0F172A] dark:to-[#0B1120] border-b border-[#DFD3B8] dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="text-sm font-semibold text-[#1D4ED8] dark:text-blue-400">
                Free SEO checker — no sign-up needed
              </p>

              <h1 className="text-[32px] sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.08] text-slate-900 dark:text-white font-display">
                Find and fix your website&apos;s SEO problems
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-[600px]">
                Enter your website. Get a clear score, the exact problems, and step-by-step fixes — based on real evidence, not guesses.
              </p>

              {/* Mode switch (clean segmented control below subtitle) */}
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E8DEC5] dark:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setHeroMode('site')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    heroMode === 'site'
                      ? 'bg-[#FCF8EE] dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Full site audit (multi-page)
                </button>
                <button
                  type="button"
                  onClick={() => setHeroMode('single')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    heroMode === 'single'
                      ? 'bg-[#FCF8EE] dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Single page check
                </button>
              </div>

              {heroMode === 'single' ? (
                <AuditInputBar buttonLabel="Check now — free" placeholder="yourwebsite.com" />
              ) : (
                <div className="space-y-3">
                  <form
                    action={localePath('/audit')}
                    method="get"
                    className="flex flex-col sm:flex-row items-stretch gap-2.5 bg-[#FCF8EE] dark:bg-slate-900 p-2 rounded-2xl border border-[#D0C0A0] dark:border-slate-700 shadow-sm"
                  >
                    <div className="relative flex-1 flex items-center">
                      <Search className="w-5 h-5 text-slate-400 absolute start-3.5 pointer-events-none" aria-hidden="true" />
                      <input
                        type="text"
                        name="url"
                        inputMode="url"
                        required
                        placeholder="yourwebsite.com"
                        aria-label="Website domain to audit"
                        className="w-full ps-11 pe-4 py-3 text-base text-slate-900 dark:text-slate-100 bg-transparent rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] placeholder:text-slate-500 dark:placeholder:text-slate-400 min-h-[48px]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-6 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 min-h-[48px] cursor-pointer"
                    >
                      <span>Check now — free</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </form>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                    <span>
                      Try an example:{' '}
                      <Link
                        to={`${localePath('/audit')}?url=${encodeURIComponent('https://example.com')}`}
                        className="font-mono text-slate-700 dark:text-slate-300 underline underline-offset-4 hover:text-[#1D4ED8] dark:hover:text-blue-400"
                      >
                        example.com
                      </Link>
                    </span>
                    <span aria-hidden="true">·</span>
                    <Link
                      to={`${localePath('/audit')}?url=${encodeURIComponent('https://2qrcode.com')}`}
                      className="font-mono text-slate-700 dark:text-slate-300 underline underline-offset-4 hover:text-[#1D4ED8] dark:hover:text-blue-400"
                    >
                      2qrcode.com
                    </Link>
                  </div>
                </div>
              )}

              {/* 3 short trust points */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  No sign-up
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  Real live data
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  PDF report included
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <ExampleDashboardCard compact />
            </div>
          </div>
        </div>
      </section>

      {/* Live Multi-Page Site Audit Runner (inline workspace anchor) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <SiteAuditWorkspace />
      </section>

      {/* C. How it works (3 steps) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-t border-[#DFD3B8] dark:border-slate-800">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-display tracking-tight">
            How it works
          </h2>
          <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
            Understand what blocks your search visibility in three straightforward steps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              icon: Globe,
              title: 'Enter your website',
              desc: 'Paste your domain or page URL. No account or credit card required.',
            },
            {
              step: '02',
              icon: FileSearch,
              title: 'We check 100+ SEO points live',
              desc: 'Inspect real HTML, headers, robots.txt, sitemaps, titles, and links.',
            },
            {
              step: '03',
              icon: Wrench,
              title: 'Fix issues with clear steps',
              desc: 'Follow prioritized plain-language fixes and jump right into the matching tool.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <Icon className="w-5 h-5 text-[#1D4ED8] dark:text-blue-400" aria-hidden="true" />
                  <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">{item.step}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white font-display">{item.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* D. What we check (6 category cards, not 45 tools) */}
      <section className="bg-[#EFE6D2]/65 dark:bg-[#0F172A] border-y border-[#DFD3B8] dark:border-slate-800 py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-display tracking-tight">
              What we check on your site
            </h2>
            <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
              Six clear areas covering crawlability, <TechTerm term="canonical" />, snippets, content, speed, and <TechTerm term="json-ld">structured data</TechTerm>.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {checkCategories.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.title}
                  to={cat.to}
                  className="group bg-[#F5EFE1] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 hover:border-[#1D4ED8] dark:hover:border-blue-500 rounded-2xl p-6 transition-colors space-y-2.5"
                >
                  <Icon className="w-5 h-5 text-[#1D4ED8] dark:text-blue-400" aria-hidden="true" />
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 font-display">
                    {cat.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{cat.desc}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* E. Top 8 tools strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-display tracking-tight">
              Start with our most-used tools
            </h2>
            <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
              Focused checks for quick fixes — every tool runs free without an account.
            </p>
          </div>
          <Link
            to={localePath('/tools')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
          >
            <span>See all {totalToolsCount} free tools</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {top8Tools.map((tool) => (
            <Link
              key={tool.id}
              to={localePath(`/tools/${tool.id}`)}
              className="group bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 hover:border-[#1D4ED8] dark:hover:border-blue-500 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="space-y-2">
                <Tag className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400" aria-hidden="true" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 font-display leading-snug">
                  {tool.name}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {TOP_TOOL_BENEFITS[tool.id] ?? tool.summary}
                </p>
              </div>
              <span className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 inline-flex items-center gap-1">
                <span>Use free</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link
            to={localePath('/tools')}
            className="inline-flex items-center justify-center gap-2 px-6 h-12 rounded-xl border border-[#D0C0A0] dark:border-slate-700 bg-[#FCF8EE] dark:bg-slate-900 hover:bg-[#EFE6D2] dark:hover:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-white transition-colors"
          >
            <span>See all {totalToolsCount} free tools</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* F. Why Naviseo / Honest Data & Real Maker */}
      <section className="bg-[#EFE6D2]/65 dark:bg-[#0F172A] border-y border-[#DFD3B8] dark:border-slate-800 py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-display tracking-tight">
              Honest SEO data, zero black boxes
            </h2>
            <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
              Built for small business owners, bloggers, and developers who want facts instead of guessed vanity scores.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white font-display">Real evidence</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Every check inspects live HTML, response headers, <TechTerm term="robots.txt" />, and XML sitemaps at the moment you run it.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white font-display">No fake scores</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Scores show their exact weighted formula. We never invent traffic estimates, domain ratings, backlink totals, or search volumes.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white font-display">No paid APIs needed</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Core audits and tools stay free forever using open web standards, live fetches, and transparent browser measurements.
              </p>
            </div>
          </div>

          {/* Real Maker Trust Card */}
          <div className="pt-8 border-t border-[#DFD3B8] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <img
                src="/assets/optimized/naveed-portrait.webp"
                alt="Naveed Afzal, creator of Naviseo"
                width={72}
                height={72}
                loading="lazy"
                decoding="async"
                className="w-16 h-16 rounded-full object-cover border border-[#DFD3B8] dark:border-slate-700 shrink-0"
              />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white font-display">
                  Built by Naveed Afzal
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  Full-stack developer &amp; technical SEO. Creator of naviseo.org and{' '}
                  <a href="https://2qrcode.com" target="_blank" rel="noopener" className="text-[#1D4ED8] dark:text-blue-400 underline underline-offset-2 hover:text-[#1E40AF]">
                    2QRCode.com
                  </a>.
                </p>
              </div>
            </div>
            <Link
              to={localePath('/data-sources')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              <span>Read how we measure data</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* G. Example Report Preview */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-display tracking-tight">
              Clear reports anyone can act on
            </h2>
            <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
              See the score, why each issue matters, and jump straight to the fix.
            </p>
          </div>
          <Link
            to={localePath('/audit')}
            className="inline-flex items-center justify-center gap-2 px-5 h-11 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            <span>Run your free audit</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
        <ExampleDashboardCard />
      </section>

      {/* H. Pricing (Visible right on homepage) */}
      <section className="bg-[#EFE6D2]/65 dark:bg-[#0F172A] border-y border-[#DFD3B8] dark:border-slate-800 py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-display tracking-tight">
              Simple, transparent pricing
            </h2>
            <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
              Every diagnostic tool is free forever. Upgrade only when you track more websites.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {[
              {
                id: 'free',
                name: 'Free',
                price: '€0',
                cadence: 'forever',
                audience: 'For personal sites & testing',
                features: [
                  'All 45 SEO tools included',
                  'Full site audit & PDF export',
                  'Save up to 10 websites',
                  'No sign-up required to start',
                ],
                cta: 'Start free',
                to: localePath('/audit'),
                highlighted: false,
              },
              {
                id: 'pro',
                name: 'Pro',
                price: '€9.99',
                cadence: '/ month',
                audience: 'For freelancers & growing teams',
                features: [
                  'Everything in Free',
                  'Track up to 100 websites',
                  'Saved audit history & trend charts',
                  'Cancel anytime, no lock-in',
                ],
                cta: 'Choose Pro',
                to: localePath('/dashboard?plan=pro'),
                highlighted: true,
              },
              {
                id: 'unlimited',
                name: 'Unlimited',
                price: '€29',
                cadence: '/ month',
                audience: 'For agencies & portfolios',
                features: [
                  'Everything in Pro',
                  'Unlimited saved websites',
                  'Client-ready PDF reports',
                  'Cancel anytime, no lock-in',
                ],
                cta: 'Choose Unlimited',
                to: localePath('/dashboard?plan=unlimited'),
                highlighted: false,
              },
            ].map((plan) => (
              <div
                key={plan.id}
                className={`rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6 border ${
                  plan.highlighted
                    ? 'bg-[#FCF8EE] dark:bg-slate-900 border-2 border-[#1D4ED8] shadow-md'
                    : 'bg-[#F5EFE1] dark:bg-slate-900/60 border-[#DFD3B8] dark:border-slate-800'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white font-display">{plan.name}</h3>
                    {plan.highlighted && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        Most popular
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-1.5 tabular-nums">
                    <span className="text-4xl font-bold text-slate-900 dark:text-white font-display">{plan.price}</span>
                    <span className="text-sm text-slate-500 dark:text-slate-400">{plan.cadence}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{plan.audience}</p>
                  <ul className="space-y-2.5 pt-2 text-sm text-slate-700 dark:text-slate-300">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={plan.to}
                  className={`w-full h-12 rounded-xl inline-flex items-center justify-center text-sm font-semibold transition-colors ${
                    plan.highlighted
                      ? 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white'
                      : 'border border-[#D0C0A0] dark:border-slate-700 bg-[#FCF8EE] dark:bg-slate-900 hover:bg-[#EFE6D2] dark:hover:bg-slate-800 text-slate-900 dark:text-white'
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-slate-600 dark:text-slate-400">
            No hidden fees · Cancel anytime · Full pricing details on our{' '}
            <Link to={localePath('/pricing')} className="underline hover:text-slate-900 dark:hover:text-white">
              Pricing page
            </Link>
            .
          </p>
        </div>
      </section>

      {/* I. Guides Teaser (6 cards) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-display tracking-tight">
              Practical SEO guides
            </h2>
            <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
              Plain-language playbooks paired directly with the tools that solve each issue.
            </p>
          </div>
          <Link
            to={localePath('/blog')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
          >
            <span>Browse {BLOG_ARTICLES.length} guides</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredGuides.map((post) => (
            <Link
              key={post.slug}
              to={localePath(`/blog/${post.slug}`)}
              className="group bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 hover:border-[#1D4ED8] dark:hover:border-blue-500 rounded-2xl overflow-hidden flex flex-col transition-colors"
            >
              <div className="aspect-[16/9] bg-[#E8DEC5] dark:bg-slate-800 overflow-hidden">
                <img
                  src={resolveMediaUrl(post.coverImage, post.slug)}
                  alt={post.title}
                  width={640}
                  height={360}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                    {post.updatedAt} · {post.readingTimeMinutes} min read
                  </p>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 font-display line-clamp-2 leading-snug">
                    {locale === 'fr' ? post.frTitle : post.title}
                  </h3>
                </div>
                <span className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 inline-flex items-center gap-1">
                  <span>Read guide</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* J. FAQ (6 questions max, accordion, schema kept) */}
      <section className="bg-[#EFE6D2]/65 dark:bg-[#0F172A] border-t border-[#DFD3B8] dark:border-slate-800 py-14 sm:py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-display tracking-tight text-center mb-10">
            Frequently asked questions
          </h2>
          <div className="divide-y divide-[#DFD3B8] dark:divide-slate-800 border-y border-[#DFD3B8] dark:border-slate-800">
            {HOME_FAQS_CONCISE.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-base font-semibold text-slate-900 dark:text-white">{item.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-[680px]">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* K. Final CTA Band */}
      <section className="bg-[#1D4ED8] text-white py-14 sm:py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <h2 className="text-2xl sm:text-4xl font-bold font-display tracking-tight">
            Ready to check your website?
          </h2>
          <p className="text-base text-blue-100">
            Free. No sign-up. Clear results in about 10 seconds.
          </p>
          <div className="max-w-2xl mx-auto text-left">
            <AuditInputBar
              buttonLabel="Check now — free"
              placeholder="yourwebsite.com"
              showQuickExamples={false}
              inverted
            />
          </div>
        </div>
      </section>
    </div>
  );
}
