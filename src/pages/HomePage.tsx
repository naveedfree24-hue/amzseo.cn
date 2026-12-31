import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  FileSearch,
  Globe,
  Heading1,
  Image,
  Link2,
  ListChecks,
  Share2,
  ShieldCheck,
  Tag,
  Users,
} from 'lucide-react';
import { useI18n, usePageSeoMeta } from '../i18n/I18nContext.tsx';
import { translateToolCategory } from '../i18n/locales.ts';
import { AuditInputBar } from '../components/audit/AuditInputBar.tsx';
import { SiteAuditWorkspace } from '../components/audit/SiteAuditWorkspace.tsx';
import { AuditReportView } from '../components/audit/AuditReportView.tsx';
import { ScoreRing } from '../components/audit/ScoreRing.tsx';
import { SEO_TOOLS_CATALOG, type SeoToolDef } from '../content/toolsCatalog.ts';
import { BLOG_ARTICLES } from '../content/blogData.ts';
import { calculateSeoScores } from '../lib/scoring/engine.ts';
import { resolveMediaUrl } from '../lib/mediaAssets.ts';
import type { AuditIssueItem, AuditResult } from '../types/seo.ts';

function buildIllustrativeSampleAudit(): AuditResult {
  const sampleIssues: AuditIssueItem[] = [
    {
      issueCode: 'SAMPLE_HTTPS',
      category: 'technical',
      severity: 'pass',
      status: 'pass',
      weight: 25,
      title: 'Served securely over HTTPS',
      description: 'Illustrative example: HTTPS encryption active on canonical host.',
      evidence: 'https://example-business.com',
      whyItMatters: 'Protects visitor traffic and meets modern browser security baselines.',
      howToFix: 'No action needed.',
    },
    {
      issueCode: 'SAMPLE_TITLE',
      category: 'onpage',
      severity: 'warning',
      status: 'partial',
      weight: 25,
      title: 'Title tag exceeds 60 characters',
      description: 'Illustrative example: 68 characters may truncate on mobile snippets.',
      evidence: '"Cloud Workflow Software for Small Operations Teams | Example Business"',
      whyItMatters: 'Concise titles ensure the main proposition stays visible in search results.',
      howToFix:
        'Keep the title descriptive, unique, and front-loaded with important words early. Trimming toward ~50–60 characters is editorial guidance for display width, not a fixed Google ranking rule.',
    },
    {
      issueCode: 'SAMPLE_DESC',
      category: 'onpage',
      severity: 'pass',
      status: 'pass',
      weight: 20,
      title: 'Meta description length is within 120–160 characters',
      description: 'Illustrative example: 144 characters detected.',
      evidence: '"Organize client onboarding, track deliverables, and automate weekly status reporting in one clean workspace."',
      whyItMatters: 'Helps visitors understand page relevance before clicking.',
      howToFix: 'No action needed.',
    },
    {
      issueCode: 'SAMPLE_CANONICAL',
      category: 'indexability',
      severity: 'pass',
      status: 'pass',
      weight: 25,
      title: 'Self-referencing canonical URL detected',
      description: 'Illustrative example: single valid canonical link element found.',
      evidence: 'https://example-business.com/',
      whyItMatters: 'Consolidates query-parameter variants into one preferred URL.',
      howToFix: 'No action needed.',
    },
    {
      issueCode: 'SAMPLE_IMG_ALT',
      category: 'images_links',
      severity: 'critical',
      status: 'fail',
      weight: 50,
      title: '3 images missing descriptive alt attributes',
      description: 'Illustrative example: product screenshots lack alt attributes.',
      evidence: '3 of 9 images missing alt text',
      whyItMatters: 'Alt text improves screen-reader accessibility and image indexing.',
      howToFix: 'Add concise alt descriptions to every informative image.',
    },
    {
      issueCode: 'SAMPLE_SCHEMA',
      category: 'structured_social',
      severity: 'pass',
      status: 'pass',
      weight: 50,
      title: 'Valid JSON-LD Organization schema detected',
      description: 'Illustrative example: valid Organization & WebSite JSON-LD found.',
      evidence: 'Organization, WebSite',
      whyItMatters: 'Clarifies brand entities for search crawlers.',
      howToFix: 'No action needed.',
    },
  ];
  const scored = calculateSeoScores(sampleIssues);

  return {
    id: 'illustrative-sample-report',
    targetUrl: 'https://example-business.com',
    finalUrl: 'https://example-business.com/',
    auditedAt: '2026-12-12T10:00:00.000Z',
    overallScore: scored.overallScore,
    scoringFormulaExplanation: scored.scoringFormulaExplanation,
    categories: scored.categories,
    issues: sampleIssues,
    summary: {
      passedCount: 4,
      partialCount: 1,
      failedCount: 1,
      unverifiedCount: 0,
      criticalCount: 1,
      warningCount: 1,
      infoCount: 0,
    },
    metrics: {
      requestedUrl: 'https://example-business.com',
      finalUrl: 'https://example-business.com/',
      httpStatus: 200,
      isHttps: true,
      responseTimeMs: 185,
      contentType: 'text/html; charset=utf-8',
      pageSizeBytes: 42800,
      htmlLang: 'en',
      viewport: 'width=device-width, initial-scale=1.0',
      robotsMeta: 'index, follow',
      xRobotsTag: null,
      robotsTxtAccessible: true,
      robotsTxtUrl: 'https://example-business.com/robots.txt',
      robotsTxtSitemaps: ['https://example-business.com/sitemap.xml'],
      redirects: [],
      title: 'Cloud Workflow Software for Small Operations Teams | Example Business',
      titleLength: 68,
      metaDescription: 'Organize client onboarding, track deliverables, and automate weekly status reporting in one clean workspace.',
      metaDescriptionLength: 108,
      canonicals: ['https://example-business.com/'],
      headings: [
        { level: 'H1', text: 'Workflow Software Built for Operations Teams' },
        { level: 'H2', text: 'Core Capabilities' },
        { level: 'H2', text: 'Pricing & Deployment' },
      ],
      h1Count: 1,
      h2Count: 2,
      h3Count: 0,
      headingHierarchyIssues: [],
      totalImages: 9,
      missingAltCount: 3,
      emptyAltCount: 1,
      missingDimensionsCount: 2,
      imagesSample: [
        { src: '/assets/dashboard-preview.png', alt: null, hasAltAttribute: false, isEmptyAlt: false, hasDimensions: true, width: '1200', height: '760' },
      ],
      internalLinksCount: 18,
      externalLinksCount: 4,
      malformedLinksCount: 0,
      verifiedOkLinksCount: 10,
      confirmedBrokenLinksCount: 0,
      unverifiedLinksCount: 12,
      linksSample: [
        { url: 'https://example-business.com/pricing', anchorText: 'Pricing', type: 'internal', rel: '', verificationStatus: 'verified_ok', httpStatus: 200 },
      ],
      structuredDataBlocks: [{ index: 1, validJson: true, types: ['Organization', 'WebSite'], rawPreview: '{"@context":"https://schema.org","@type":"Organization"}' }],
      openGraph: {
        title: 'Example Business – Workflow Software',
        description: 'Organize client onboarding and deliverables.',
        image: 'https://example-business.com/og-cover.jpg',
        url: 'https://example-business.com/',
        type: 'website',
      },
      twitterCard: 'summary_large_image',
      wordCount: 740,
      textToHtmlRatio: 18.4,
    },
    disclaimer: 'Illustrative sample report showing report layout and weighted scoring mechanics.',
  };
}

const FEATURE_ICONS = [
  ShieldCheck,
  FileSearch,
  Tag,
  Heading1,
  Image,
  Link2,
  Globe,
  ListChecks,
  Code2,
  Share2,
];

type ToolGroupKey = 'all' | SeoToolDef['category'];

const TOOL_GROUPS: Array<{ key: SeoToolDef['category']; label: string; desc: string }> = [
  { key: 'Keyword Research', label: 'Keyword Research', desc: 'Keyword generator, search volume signals, clustering, autocomplete & PAA' },
  { key: 'On-Page SEO', label: 'On-Page SEO', desc: 'Metadata, headings, schema, SERP previews, image alt & density checks' },
  { key: 'Technical SEO', label: 'Technical SEO', desc: 'Page speed, Core Web Vitals, DNS, crawlability, redirects & sitemaps' },
  { key: 'Backlink & Authority', label: 'Backlink & Authority', desc: 'Backlink checker, referring domains, domain age & link extraction' },
  { key: 'AI SEO & GEO', label: 'AI SEO & GEO', desc: 'AI metadata generators, LLMs.txt builder, FAQ schema & citation signals' },
  { key: 'Content & Writing', label: 'Content & Writing', desc: 'Article outlines, word counts, readability & keyword clustering' },
];

const ILLUSTRATIVE_HISTORY = [
  { date: 'Nov 03', score: 62, critical: 4, resolved: 0 },
  { date: 'Nov 17', score: 71, critical: 2, resolved: 2 },
  { date: 'Dec 01', score: 78, critical: 1, resolved: 4 },
  { date: 'Dec 08', score: 84, critical: 1, resolved: 6 },
  { date: 'Dec 15', score: 91, critical: 0, resolved: 8 },
  { date: 'Dec 21', score: 94, critical: 0, resolved: 9 },
];

function IllustrativeMonitoringChart() {
  const width = 560;
  const height = 190;
  const padX = 36;
  const padY = 24;
  const minScore = 50;
  const maxScore = 100;

  const coords = ILLUSTRATIVE_HISTORY.map((pt, idx) => {
    const x = padX + (idx / (ILLUSTRATIVE_HISTORY.length - 1)) * (width - padX * 2);
    const y = padY + ((maxScore - pt.score) / (maxScore - minScore)) * (height - padY * 2);
    return { ...pt, x, y };
  });

  const linePath = coords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Illustrative sample SEO health score progression from 62 to 94 across six audit runs"
      className="w-full h-auto"
    >
      {[50, 75, 100].map((tick) => {
        const y = padY + ((maxScore - tick) / (maxScore - minScore)) * (height - padY * 2);
        return (
          <g key={tick}>
            <line x1={padX} x2={width - padX} y1={y} y2={y} stroke="#E5DAC8" strokeWidth="1" strokeDasharray="3 4" />
            <text x={padX - 8} y={y + 4} textAnchor="end" fill="#7D6352" fontSize="11" fontFamily="JetBrains Mono, monospace">
              {tick}
            </text>
          </g>
        );
      })}
      <path d={areaPath} fill="#92400E" fillOpacity="0.08" />
      <path d={linePath} fill="none" stroke="#3D2516" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {coords.map((pt) => (
        <g key={pt.date}>
          <circle cx={pt.x} cy={pt.y} r="4.5" fill="#FFFDF8" stroke="#3D2516" strokeWidth="2.5" />
          <text x={pt.x} y={pt.y - 10} textAnchor="middle" fill="#2A1A10" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            {pt.score}
          </text>
          <text x={pt.x} y={height - 4} textAnchor="middle" fill="#7D6352" fontSize="10.5" fontFamily="DM Sans, sans-serif">
            {pt.date}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function HomePage() {
  const { locale, t, localePath } = useI18n();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeToolGroup, setActiveToolGroup] = useState<ToolGroupKey>('Keyword Research');
  const [heroAuditMode, setHeroAuditMode] = useState<'site' | 'single'>('site');

  const sampleAudit = useMemo(() => buildIllustrativeSampleAudit(), []);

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
          mainEntity: t.homeFaqs.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: { '@type': 'Answer', text: item.a },
          })),
        },
      ],
    }),
    [locale, origin, t.hero.subheadline, t.homeFaqs]
  );

  usePageSeoMeta({
    title: 'Free SEO Checker & 44 SEO Tools | Naviseo',
    description: t.hero.subheadline,
    jsonLd: homeJsonLd,
  });

  const featuredPosts = BLOG_ARTICLES.slice(0, 3);
  const filteredTools = useMemo(() => {
    if (activeToolGroup === 'all') return SEO_TOOLS_CATALOG;
    return SEO_TOOLS_CATALOG.filter(
      (tool) => tool.category === activeToolGroup || Boolean(tool.secondaryCategories?.includes(activeToolGroup))
    );
  }, [activeToolGroup]);

  const activeGroupMeta = TOOL_GROUPS.find((g) => g.key === activeToolGroup);

  const audienceProfiles = [
    {
      icon: Building2,
      title: 'Small Business Owners',
      summary: 'Spot technical barriers keeping your service pages or online store hidden, without hiring a full-time analyst.',
      points: [
        'Plain-English explanations for every failed or partial check',
        'No registration required for your first live single-page audit',
        'Save up to 10 websites free and download client-ready PDF reports',
      ],
    },
    {
      icon: Briefcase,
      title: 'Freelance SEOs & Developers',
      summary: 'Validate titles, canonicals, redirects, robots.txt, and structured data across launches and migrations in seconds.',
      points: [
        '44 dedicated diagnostic tools plus the unified live checker',
        'SSRF-hardened server fetches paired with private offline analyzers',
        'Pro workspace supports up to 100 websites for €9.99/month',
      ],
    },
    {
      icon: Users,
      title: 'Small & Growing Agencies',
      summary: 'Organize multi-client technical checks, preserve audit history, and deliver clear prioritized fix lists clients trust.',
      points: [
        'Consistent weighted scoring formula with transparent evidence',
        'Unlimited saved websites plan at €29/month with zero seat surprises',
        'Optional human-reviewed technical audits starting from €99',
      ],
    },
  ];

  const pricingTiers = [
    {
      name: t.pricingUi.freeName,
      price: '€0',
      cadence: t.pricingUi.freeCadence,
      limit: 'Up to 10 saved websites',
      summary: 'Ideal for site owners and solo projects getting started with technical SEO.',
      items: ['Live single-page SEO checker', 'All 44 dedicated SEO tools', 'PDF audit report exports', 'Persistent history for 10 sites'],
      to: localePath('/dashboard?plan=free'),
      cta: 'Start Free',
      featured: false,
    },
    {
      name: t.pricingUi.proName,
      price: '€9.99',
      cadence: t.pricingUi.proCadence,
      limit: 'Up to 100 saved websites',
      summary: 'Built for freelancers, web developers, and multi-site operators.',
      items: ['Everything included in Free', 'Save & track up to 100 websites', 'Full persistent audit archive', 'Priority email support'],
      to: localePath('/dashboard?plan=pro'),
      cta: 'Choose Pro',
      featured: true,
    },
    {
      name: t.pricingUi.unlimitedName,
      price: '€29',
      cadence: t.pricingUi.unlimitedCadence,
      limit: 'Unlimited saved websites',
      summary: 'Designed for agencies and portfolios managing high website volumes.',
      items: ['Everything included in Pro', 'Unlimited saved website projects', 'Unlimited saved PDF report history', 'Custom consulting discounts'],
      to: localePath('/dashboard?plan=unlimited'),
      cta: 'Choose Unlimited',
      featured: false,
    },
  ];

  return (
    <div className="bg-[#FAF5EC]">
      {/* 1. CLEAN SPLIT HERO */}
      <section className="bg-[#FFFDF8] border-b border-[#DFD2BE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#92400E] tracking-wide mb-3">
                {t.hero.badge} · Free Audits &amp; Workspaces
              </p>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-[#2A1A10] font-display tracking-tight leading-[1.1] [text-wrap:balance]">
                {t.hero.headline}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#5C4332] leading-relaxed max-w-2xl">
                {t.hero.subheadline}
              </p>

              <div className="mt-7 flex items-center gap-1 p-1 bg-[#F3EAD9] rounded-lg w-fit">
                <button
                  type="button"
                  onClick={() => setHeroAuditMode('site')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    heroAuditMode === 'site'
                      ? 'bg-[#FFFDF8] text-[#2A1A10] shadow-xs'
                      : 'text-[#5C4332] hover:text-[#2A1A10]'
                  }`}
                >
                  Full Site Audit (multi-page)
                </button>
                <button
                  type="button"
                  onClick={() => setHeroAuditMode('single')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    heroAuditMode === 'single'
                      ? 'bg-[#FFFDF8] text-[#2A1A10] shadow-xs'
                      : 'text-[#5C4332] hover:text-[#2A1A10]'
                  }`}
                >
                  Page Checker (single URL)
                </button>
              </div>

              {heroAuditMode === 'single' ? (
                <div className="mt-3">
                  <AuditInputBar />
                </div>
              ) : (
                <div className="mt-3 text-xs text-[#5C4332]">
                  Paste your domain below to stream a live multi-page crawl, see your top 5 fixes first, and export CSV or PDF.
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#6B5140]">
                <span>{t.hero.trust1}</span>
                <span aria-hidden="true" className="text-[#CBB89D]">·</span>
                <span>{t.hero.trust2}</span>
                <span aria-hidden="true" className="text-[#CBB89D]">·</span>
                <span>{t.hero.trust3}</span>
                <span aria-hidden="true" className="text-[#CBB89D]">·</span>
                <Link to={localePath('/data-sources')} className="hover:text-[#2A1A10] underline underline-offset-2">
                  Real data only
                </Link>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-5">
                <Link
                  to={localePath('/tools')}
                  className="px-4 py-2.5 rounded-lg bg-[#FAF5EC] border border-[#CBB89D] hover:border-[#6B442A] hover:bg-[#F3EAD9] inline-flex items-center gap-2 text-xs font-semibold text-[#2A1A10] transition-colors"
                >
                  <span>{t.hero.exploreTools}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <Link
                  to={localePath('/checker')}
                  className="text-xs font-semibold text-[#6B442A] hover:text-[#2A1A10] underline underline-offset-4 decoration-[#CBB89D] transition-colors"
                >
                  Live Title &amp; Meta Editor
                </Link>
                <Link
                  to={localePath('/pricing')}
                  className="text-xs font-medium text-[#7D6352] hover:text-[#2A1A10] transition-colors"
                >
                  Plans (€0 · €9.99 · €29)
                </Link>
                <Link
                  to={localePath('/about')}
                  className="text-xs font-medium text-[#7D6352] hover:text-[#2A1A10] transition-colors"
                >
                  {t.hero.meetArchitect}
                </Link>
              </div>
            </div>

            {/* Single-elevation Diagnostic Preview (no nested box-in-box clutter) */}
            <div className="lg:col-span-5">
              <div className="h-full rounded-2xl border border-[#DFD2BE] bg-[#FAF5EC] p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="flex items-start justify-between gap-4 border-b border-[#E5DAC8] pb-4">
                  <div>
                    <p className="text-xs font-medium text-[#92400E]">
                      {t.sections.sampleLabel}
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#2A1A10] font-mono">example-business.com</p>
                  </div>
                  <span className="text-[11px] font-mono font-medium text-[#5C4332] tabular-nums whitespace-nowrap">
                    HTTP 200 · 185 ms
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <div className="shrink-0">
                    <ScoreRing score={sampleAudit.overallScore} size={114} strokeWidth={9} />
                  </div>
                  <div className="w-full space-y-3">
                    {sampleAudit.categories.map((cat) => {
                      const score = cat.score ?? 0;
                      return (
                        <div key={cat.id} className="space-y-1">
                          <div className="flex items-center justify-between text-xs tabular-nums">
                            <span className="font-medium text-[#2A1A10] truncate">{cat.name}</span>
                            <span className="font-mono font-semibold text-[#5C4332]">
                              {cat.score !== null ? `${cat.score}%` : 'N/A'}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#E5DAC8] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                score >= 80 ? 'bg-emerald-600' : score >= 55 ? 'bg-amber-600' : 'bg-red-600'
                              }`}
                              style={{ width: `${score}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E5DAC8] space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-[#2A1A10] font-medium truncate">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                      HTTPS &amp; self-canonical verified
                    </span>
                    <span className="font-mono text-emerald-800 shrink-0">Passed</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-[#2A1A10] font-medium truncate">
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                      3 images missing alt text
                    </span>
                    <span className="font-mono text-amber-800 shrink-0">Priority</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {heroAuditMode === 'site' && (
            <div className="mt-10 pt-8 border-t border-[#EADEC9]">
              <SiteAuditWorkspace />
            </div>
          )}
        </div>
      </section>

      {/* 2. OUTCOME-LED WORKFLOW (HOW NAVISEO WORKS) */}
      <section className="py-16 sm:py-20 bg-[#FAF5EC] border-b border-[#DFD2BE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#92400E] mb-2">
              Find problems · Fix what matters · Monitor your progress
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#2A1A10] font-display tracking-tight [text-wrap:balance]">
              {t.sections.howItWorksTitle}
            </h2>
          </div>
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
            {t.homeSteps.map((step, idx) => (
              <div key={step.title} className="border-t border-[#CBB89D] pt-4">
                <span className="text-xs font-mono font-semibold text-[#92400E] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <h3 className="mt-2.5 text-base font-bold text-[#2A1A10] font-display leading-snug">{step.title}</h3>
                <p className="mt-2 text-sm text-[#5C4332] leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE GROUPED SEO TOOLS DIRECTORY (ALL 44 REAL TOOLS) */}
      <section className="py-16 sm:py-24 bg-[#FFFDF8] border-b border-[#DFD2BE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#92400E] mb-2">
                {t.sections.highlightedBadge} · {SEO_TOOLS_CATALOG.length} Dedicated Tools
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#2A1A10] font-display tracking-tight [text-wrap:balance]">
                {t.sections.toolsTitle}
              </h2>
              <p className="mt-2.5 text-base text-[#5C4332]">
                {t.sections.toolsSubtitle}
              </p>
            </div>
            <Link
              to={localePath('/tools')}
              className="px-4 py-2.5 rounded-lg bg-[#3D2516] hover:bg-[#53321E] text-[#FAF5EC] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors self-start lg:self-auto"
            >
              <span>{t.sections.viewAllTools}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {/* Clean Category Underline Tabs */}
          <div role="tablist" aria-label="SEO Tool Categories" className="mt-8 flex flex-wrap items-center gap-1 border-b border-[#DFD2BE]">
            {TOOL_GROUPS.map((group) => {
              const count = SEO_TOOLS_CATALOG.filter(
                (item) => item.category === group.key || Boolean(item.secondaryCategories?.includes(group.key))
              ).length;
              const isSelected = activeToolGroup === group.key;
              return (
                <button
                  key={group.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveToolGroup(group.key)}
                  className={`px-4 py-3 text-sm font-semibold border-b-2 -mb-px transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                    isSelected
                      ? 'border-[#3D2516] text-[#2A1A10]'
                      : 'border-transparent text-[#6B5140] hover:text-[#2A1A10] hover:border-[#CBB89D]'
                  }`}
                >
                  {group.label} <span className="text-xs font-normal text-[#8C705C] ms-1">({count})</span>
                </button>
              );
            })}
            <button
              type="button"
              role="tab"
              aria-selected={activeToolGroup === 'all'}
              onClick={() => setActiveToolGroup('all')}
              className={`px-4 py-3 text-sm font-semibold border-b-2 -mb-px transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                activeToolGroup === 'all'
                  ? 'border-[#3D2516] text-[#2A1A10]'
                  : 'border-transparent text-[#6B5140] hover:text-[#2A1A10] hover:border-[#CBB89D]'
              }`}
            >
              View All <span className="text-xs font-normal text-[#8C705C] ms-1">({SEO_TOOLS_CATALOG.length})</span>
            </button>
          </div>

          {activeGroupMeta && (
            <p className="mt-4 text-sm text-[#6B5140]">{activeGroupMeta.desc}</p>
          )}

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredTools.map((tool) => (
              <Link
                key={tool.id}
                to={localePath(`/tools/${tool.id}`)}
                className="group p-5 rounded-xl border border-[#DFD2BE] hover:border-[#6B442A] bg-[#FAF5EC]/60 hover:bg-[#FAF5EC] transition-colors flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs font-medium text-[#92400E]">
                    {translateToolCategory(tool.category, t)} · {tool.usesServerFetch ? 'Live Fetch' : 'Offline Local'}
                  </p>
                  <h3 className="mt-1.5 text-base font-bold text-[#2A1A10] group-hover:text-[#6B442A] font-display leading-snug">
                    {tool.name}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#5C4332] leading-relaxed">{tool.summary}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#6B442A] group-hover:text-[#2A1A10]">
                  {t.sections.openTool} <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. CORE INSPECTION CAPABILITIES (CLEAN HAIRLINE GRID) */}
      <section className="py-16 sm:py-20 bg-[#FAF5EC] border-b border-[#DFD2BE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#2A1A10] font-display tracking-tight [text-wrap:balance]">
              {t.sections.featuresTitle}
            </h2>
            <p className="mt-3 text-base text-[#5C4332]">{t.sections.featuresSubtitle}</p>
          </div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-x-8 gap-y-10">
            {t.homeFeatures.map((feat, idx) => {
              const Icon = FEATURE_ICONS[idx % FEATURE_ICONS.length];
              return (
                <div key={feat.title} className="border-t border-[#E0D3BF] pt-5">
                  <Icon className="w-5 h-5 text-[#92400E]" aria-hidden="true" />
                  <h3 className="mt-3 text-sm font-bold text-[#2A1A10] font-display">{feat.title}</h3>
                  <p className="mt-1.5 text-xs text-[#5C4332] leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. ILLUSTRATIVE MONITORING TREND + SAMPLE AUDIT REPORT */}
      <section className="py-16 sm:py-24 bg-[#FFFDF8] border-b border-[#DFD2BE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold text-[#92400E]">
                Illustrative Preview · Sample Monitoring Workflow
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#2A1A10] font-display tracking-tight [text-wrap:balance]">
                Track every fix and verify score progress over time
              </h2>
              <p className="text-sm sm:text-base text-[#5C4332] leading-relaxed">
                Create a free account to save websites, store past audit snapshots, review resolved vs. open issues, and download clean PDF reports whenever you deploy updates.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link
                  to={localePath('/dashboard')}
                  className="px-4 py-2.5 rounded-lg bg-[#3D2516] hover:bg-[#53321E] text-[#FAF5EC] text-xs font-semibold transition-colors"
                >
                  Open Free Workspace
                </Link>
                <span className="text-xs text-[#7D6352]">
                  Sample numbers shown for illustration only
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-[#DFD2BE] bg-[#FAF5EC] p-6 sm:p-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DAC8] pb-3">
                <div>
                  <p className="text-sm font-bold text-[#2A1A10] font-display">Audit Health History</p>
                  <p className="text-xs text-[#7D6352] font-mono">example-business.com · Illustrative Preview</p>
                </div>
                <div className="flex items-center gap-5 text-xs tabular-nums">
                  <div>
                    <span className="text-[#7D6352]">Latest </span>
                    <span className="font-bold text-[#2A1A10]">94/100</span>
                  </div>
                  <div>
                    <span className="text-[#7D6352]">Delta </span>
                    <span className="font-bold text-emerald-800">+32 pts</span>
                  </div>
                  <div>
                    <span className="text-[#7D6352]">Resolved </span>
                    <span className="font-bold text-[#2A1A10]">9</span>
                  </div>
                </div>
              </div>
              <IllustrativeMonitoringChart />
            </div>
          </div>

          <div className="pt-6 border-t border-[#E5DAC8]">
            <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-[#2A1A10] font-display tracking-tight">
                  {t.sections.sampleTitle}
                </h3>
                <p className="mt-1.5 text-sm text-[#5C4332]">
                  {t.sections.sampleSubtitle}
                </p>
              </div>
              <Link
                to={localePath('/checker')}
                className="px-4 py-2.5 rounded-lg bg-[#3D2516] hover:bg-[#53321E] text-[#FAF5EC] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                {t.hero.runAudit}
              </Link>
            </div>
            <AuditReportView audit={sampleAudit} isSample />
          </div>
        </div>
      </section>

      {/* 6. BUILT FOR SMALL BUSINESSES, FREELANCERS & AGENCIES */}
      <section className="py-16 sm:py-20 bg-[#FAF5EC] border-b border-[#DFD2BE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#2A1A10] font-display tracking-tight [text-wrap:balance]">
              Built for teams who ship and maintain real websites
            </h2>
            <p className="mt-2.5 text-base text-[#5C4332]">
              Practical technical SEO diagnostics without bloated enterprise contracts or confusing jargon.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-10">
            {audienceProfiles.map((profile) => {
              const Icon = profile.icon;
              return (
                <div key={profile.title} className="border-t border-[#CBB89D] pt-6 flex flex-col justify-between">
                  <div>
                    <Icon className="w-5 h-5 text-[#92400E]" aria-hidden="true" />
                    <h3 className="mt-3 text-lg font-bold text-[#2A1A10] font-display">{profile.title}</h3>
                    <p className="mt-2 text-sm text-[#5C4332] leading-relaxed">{profile.summary}</p>
                    <ul className="mt-5 space-y-2 text-xs text-[#3D2516]">
                      {profile.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 mt-0.5 shrink-0" aria-hidden="true" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. TRANSPARENT PRICING PREVIEW (REAL WORKING PLANS) */}
      <section className="py-16 sm:py-24 bg-[#FFFDF8] border-b border-[#DFD2BE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#92400E] mb-2">Simple Workspace Plans</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#2A1A10] font-display tracking-tight [text-wrap:balance]">
                {t.pricingUi.title}
              </h2>
              <p className="mt-2 text-base text-[#5C4332]">{t.pricingUi.subtitle}</p>
            </div>
            <Link
              to={localePath('/pricing')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6B442A] hover:text-[#2A1A10] whitespace-nowrap shrink-0"
            >
              <span>Full comparison</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {pricingTiers.map((tier) => (
              <div
                key={tier.name}
                className={`rounded-2xl p-7 flex flex-col justify-between transition-shadow ${
                  tier.featured
                    ? 'bg-[#26160C] text-[#FAF5EC] border border-[#26160C] shadow-md'
                    : 'bg-[#FAF5EC] text-[#2A1A10] border border-[#DFD2BE]'
                }`}
              >
                <div>
                  <h3 className={`text-lg font-bold font-display ${tier.featured ? 'text-[#FFFDF8]' : 'text-[#2A1A10]'}`}>
                    {tier.name}
                  </h3>
                  <p className={`mt-1 text-xs ${tier.featured ? 'text-[#D6C7B2]' : 'text-[#6B5140]'}`}>
                    {tier.summary}
                  </p>
                  <div className="mt-5 flex items-baseline gap-2 tabular-nums">
                    <span className={`text-3xl font-extrabold font-display ${tier.featured ? 'text-[#FFFDF8]' : 'text-[#2A1A10]'}`}>
                      {tier.price}
                    </span>
                    <span className={`text-xs ${tier.featured ? 'text-[#CBB89D]' : 'text-[#7D6352]'}`}>
                      {tier.cadence}
                    </span>
                  </div>
                  <p
                    className={`mt-2 pb-4 border-b text-xs font-semibold tabular-nums ${
                      tier.featured ? 'text-[#F3EAD9] border-[#4B3121]' : 'text-[#92400E] border-[#E5DAC8]'
                    }`}
                  >
                    {tier.limit}
                  </p>
                  <ul className="mt-5 space-y-2.5 text-sm">
                    {tier.items.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <CheckCircle2
                          className={`w-4 h-4 mt-0.5 shrink-0 ${tier.featured ? 'text-emerald-400' : 'text-emerald-700'}`}
                          aria-hidden="true"
                        />
                        <span className={tier.featured ? 'text-[#EADEC9]' : 'text-[#3D2516]'}>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to={tier.to}
                  className={`mt-8 block text-center py-3 px-4 rounded-lg text-sm font-semibold transition-colors ${
                    tier.featured
                      ? 'bg-[#FFFDF8] hover:bg-[#F3EAD9] text-[#26160C]'
                      : 'bg-[#3D2516] hover:bg-[#53321E] text-[#FAF5EC]'
                  }`}
                >
                  {tier.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. LATEST TECHNICAL SEO GUIDES */}
      <section className="py-16 sm:py-20 bg-[#FAF5EC] border-b border-[#DFD2BE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#2A1A10] font-display tracking-tight">
                {t.sections.blogTitle}
              </h2>
              <p className="mt-2 text-base text-[#5C4332]">
                {t.sections.blogSubtitle}
              </p>
            </div>
            <Link
              to={localePath('/blog')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6B442A] hover:text-[#2A1A10] whitespace-nowrap shrink-0 tabular-nums"
            >
              <span>{t.sections.viewAllArticles} ({BLOG_ARTICLES.length})</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredPosts.map((post) => {
              const displayTitle = locale === 'fr' ? post.frTitle : post.title;
              const displayDesc = locale === 'fr' ? post.frMetaDescription : post.metaDescription;
              return (
                <article
                  key={post.slug}
                  className="bg-[#FFFDF8] border border-[#DFD2BE] hover:border-[#6B442A] rounded-2xl overflow-hidden flex flex-col transition-colors"
                >
                  <div className="aspect-[16/9] bg-[#F3EAD9] border-b border-[#E5DAC8] overflow-hidden">
                    <img
                      src={resolveMediaUrl(post.coverImage, post.slug)}
                      alt={displayTitle}
                      width={800}
                      height={450}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs text-[#7D6352] tabular-nums">
                        {post.categorySlug.replace(/-/g, ' ')} · {post.updatedAt} · {post.readingTimeMinutes} min
                      </p>
                      <h3 className="mt-2 text-lg font-bold text-[#2A1A10] font-display leading-snug">
                        <Link to={localePath(`/blog/${post.slug}`)} className="hover:text-[#6B442A] transition-colors">
                          {displayTitle}
                        </Link>
                      </h3>
                      <p className="mt-2 text-sm text-[#5C4332] leading-relaxed line-clamp-2">{displayDesc}</p>
                    </div>
                    <Link
                      to={localePath(`/blog/${post.slug}`)}
                      className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B442A] hover:text-[#2A1A10]"
                    >
                      <span>{t.sections.readMore}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. DARK ESPRESSO SERVICES & FINAL CTA BAND */}
      <section className="py-16 sm:py-20 bg-[#26160C] text-[#FAF5EC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold font-display tracking-tight [text-wrap:balance]">
              {t.sections.servicesBannerTitle}
            </h2>
            <p className="mt-3 text-base text-[#D6C7B2] leading-relaxed">
              {t.sections.servicesBannerText}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Link
              to={localePath('/checker')}
              className="px-6 py-3.5 rounded-lg bg-[#FFFDF8] hover:bg-[#F3EAD9] text-[#26160C] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {t.hero.runAudit}
            </Link>
            <Link
              to={localePath('/services')}
              className="px-6 py-3.5 rounded-lg border border-[#7A5942] hover:border-[#D6C7B2] text-[#FAF5EC] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {t.sections.servicesBannerCta}
            </Link>
          </div>
        </div>
      </section>

      {/* 10. FAQ ACCORDION */}
      <section className="py-16 sm:py-20 bg-[#FAF5EC]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#FFFDF8] border border-[#DFD2BE] rounded-2xl p-6 sm:p-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#2A1A10] font-display tracking-tight">
              {t.sections.faqTitle}
            </h2>
            <div className="mt-8 divide-y divide-[#E5DAC8] border-t border-b border-[#E5DAC8]">
              {t.homeFaqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx} className="py-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 text-start py-1 cursor-pointer"
                    >
                      <span className="text-base font-semibold text-[#2A1A10]">{item.q}</span>
                      {isOpen ? (
                        <ChevronUp className="w-5 h-5 text-[#6B442A] shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-[#6B442A] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                    {isOpen && <p className="mt-3 text-sm text-[#5C4332] leading-relaxed">{item.a}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
