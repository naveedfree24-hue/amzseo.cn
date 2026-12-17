import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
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
} from 'lucide-react';
import { useI18n, usePageSeoMeta } from '../i18n/I18nContext.tsx';
import { translateToolCategory } from '../i18n/locales.ts';
import { AuditInputBar } from '../components/audit/AuditInputBar.tsx';
import { AuditReportView } from '../components/audit/AuditReportView.tsx';
import { ScoreRing } from '../components/audit/ScoreRing.tsx';
import { SEO_TOOLS_CATALOG } from '../content/toolsCatalog.ts';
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

export function HomePage() {
  const { locale, t, localePath } = useI18n();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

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
    title: 'Free SEO Checker & 31 SEO Tools | Naviseo',
    description: t.hero.subheadline,
    jsonLd: homeJsonLd,
  });

  const featuredPosts = BLOG_ARTICLES.slice(0, 3);
  const highlightedTools = SEO_TOOLS_CATALOG.slice(0, 12);

  return (
    <div className="bg-[#FAF5EC]">
      {/* SECTION 2 & 3: HERO & FUNCTIONAL AUDIT LAUNCHER */}
      <section className="relative bg-[#FFFDF8] border-b-2 border-[#6B442A] overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <div className="mb-4">
                <img
                  src="/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png"
                  alt="naviseo.org"
                  width={600}
                  height={220}
                  loading="eager"
                  fetchPriority="high"
                  className="h-12 sm:h-14 w-auto rounded-xl border border-[#6B442A]/35 shadow-sm object-contain"
                />
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#92400E] mb-3">
                {t.hero.badge}
              </p>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-[#2A1A10] font-display tracking-tight leading-[1.12] [text-wrap:balance]">
                {t.hero.headline}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#5C4332] leading-relaxed max-w-2xl">
                {t.hero.subheadline}
              </p>

              <div className="mt-8">
                <AuditInputBar />
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#5C4332]">
                <span>{t.hero.trust1}</span>
                <span aria-hidden="true">·</span>
                <span>{t.hero.trust2}</span>
                <span aria-hidden="true">·</span>
                <span>{t.hero.trust3}</span>
                <span aria-hidden="true">·</span>
                <span>{t.hero.trust4}</span>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link
                  to={localePath('/tools')}
                  className="px-4 py-2.5 rounded-lg bg-[#F3EAD9] border border-[#6B442A] hover:bg-[#E7D8BE] inline-flex items-center gap-2 text-xs font-bold text-[#2A1A10] transition-colors"
                >
                  <span>{t.hero.exploreTools}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to={localePath('/about')}
                  className="text-xs font-semibold text-[#6B442A] hover:text-[#2A1A10] underline decoration-[#CBB89D]"
                >
                  {t.hero.meetArchitect}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="h-full rounded-2xl border-2 border-[#6B442A] bg-[#FAF5EC] p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-5">
                <div className="flex items-center justify-between gap-3 border-b border-[#EADEC9] pb-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#92400E]">
                      {t.sections.sampleLabel}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-[#2A1A10] font-mono">example-business.com</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-[#FFFDF8] border border-[#CBB89D] text-[11px] font-mono font-semibold text-[#3D2516]">
                    HTTP 200 · 185ms
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-5">
                  <div className="shrink-0 bg-[#FFFDF8] border border-[#EADEC9] rounded-xl p-3">
                    <ScoreRing score={sampleAudit.overallScore} size={112} strokeWidth={9} />
                  </div>
                  <div className="w-full space-y-2.5">
                    {sampleAudit.categories.map((cat) => {
                      const score = cat.score ?? 0;
                      return (
                        <div key={cat.id} className="space-y-1">
                          <div className="flex items-center justify-between text-xs tabular-nums">
                            <span className="font-semibold text-[#2A1A10] truncate">{cat.name}</span>
                            <span className="font-mono font-bold text-[#6B442A]">
                              {cat.score !== null ? `${cat.score}%` : 'N/A'} ({cat.weightPercentage}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#EADEC9] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                score >= 80 ? 'bg-emerald-600' : score >= 55 ? 'bg-amber-500' : 'bg-red-600'
                              }`}
                              style={{ width: `${score}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#EADEC9] text-xs">
                  <div className="flex items-center gap-2 bg-[#FFFDF8] border border-[#EADEC9] rounded-lg px-3 py-2 text-[#2A1A10]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                    <span className="truncate font-medium">HTTPS &amp; Self-Canonical OK</span>
                  </div>
                  <div className="flex items-center gap-2 bg-[#FFFDF8] border border-[#EADEC9] rounded-lg px-3 py-2 text-[#2A1A10]">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                    <span className="truncate font-medium">3 Images Missing Alt Text</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HIGHLIGHTED SEO TOOLS DIRECTORY (EACH WITH ITS OWN REAL URL) */}
      <section className="py-16 sm:py-20 bg-[#F3EAD9]/70 border-b-2 border-[#6B442A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#92400E]">
                {t.sections.highlightedBadge}
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[#2A1A10] font-display tracking-tight">
                {t.sections.toolsTitle}
              </h2>
              <p className="mt-2 text-base text-[#5C4332]">
                {t.sections.toolsSubtitle}
              </p>
            </div>
            <Link
              to={localePath('/tools')}
              className="px-4 py-2.5 rounded-lg bg-[#3D2516] hover:bg-[#6B442A] text-[#FAF5EC] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <span>{t.sections.viewAllTools}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {highlightedTools.map((tool) => (
              <Link
                key={tool.id}
                to={localePath(`/tools/${tool.id}`)}
                className="group p-5 rounded-xl border-2 border-[#6B442A] bg-[#FFFDF8] hover:bg-[#FAF5EC] transition-colors flex flex-col justify-between shadow-sm"
              >
                <div>
                  <p className="text-xs font-semibold text-[#92400E]">{translateToolCategory(tool.category, t)}</p>
                  <h3 className="mt-1.5 text-base font-bold text-[#2A1A10] group-hover:text-[#6B442A] font-display">
                    {tool.name}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#5C4332] leading-relaxed">{tool.summary}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#6B442A] group-hover:text-[#3D2516]">
                  {t.sections.openTool} <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: 10 CORE SEO CAPABILITIES */}
      <section className="py-16 sm:py-20 bg-[#FAF5EC] border-b border-[#CBB89D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#2A1A10] font-display tracking-tight [text-wrap:balance]">
              {t.sections.featuresTitle}
            </h2>
            <p className="mt-3 text-base text-[#5C4332]">{t.sections.featuresSubtitle}</p>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {t.homeFeatures.map((feat, idx) => {
              const Icon = FEATURE_ICONS[idx % FEATURE_ICONS.length];
              return (
                <div
                  key={feat.title}
                  className="bg-[#FFFDF8] border border-[#6B442A] rounded-xl p-5 flex flex-col justify-between"
                >
                  <div>
                    <Icon className="w-5 h-5 text-[#92400E]" aria-hidden="true" />
                    <h3 className="mt-3.5 text-sm font-bold text-[#2A1A10] font-display">{feat.title}</h3>
                    <p className="mt-1.5 text-xs text-[#5C4332] leading-relaxed">{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 5: HOW IT WORKS (5 STEPS) */}
      <section className="py-16 sm:py-20 bg-[#FFFDF8] border-b border-[#CBB89D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#2A1A10] font-display tracking-tight">
            {t.sections.howItWorksTitle}
          </h2>
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {t.homeSteps.map((step, idx) => (
              <div key={step.title} className="border-t-2 border-[#6B442A] pt-4">
                <span className="text-xs font-mono font-semibold text-[#92400E] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <h3 className="mt-2 text-base font-bold text-[#2A1A10] font-display">{step.title}</h3>
                <p className="mt-1.5 text-sm text-[#5C4332] leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: ILLUSTRATIVE SAMPLE AUDIT REPORT */}
      <section className="py-16 sm:py-20 bg-[#FAF5EC] border-b border-[#CBB89D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#2A1A10] font-display tracking-tight">
                {t.sections.sampleTitle}
              </h2>
              <p className="mt-2 text-sm text-[#5C4332]">
                {t.sections.sampleSubtitle}
              </p>
            </div>
            <Link
              to={localePath('/checker')}
              className="px-4 py-2.5 rounded-lg bg-[#3D2516] hover:bg-[#6B442A] text-[#FAF5EC] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              {t.hero.runAudit}
            </Link>
          </div>
          <AuditReportView audit={sampleAudit} isSample />
        </div>
      </section>

      {/* SECTION 8: LATEST BLOG ARTICLES */}
      <section className="py-16 sm:py-20 bg-[#FFFDF8] border-b border-[#CBB89D]">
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
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6B442A] hover:text-[#3D2516] whitespace-nowrap shrink-0"
            >
              <span>{t.sections.viewAllArticles} ({BLOG_ARTICLES.length})</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredPosts.map((post) => {
              const displayTitle = locale === 'fr' ? post.frTitle : post.title;
              const displayDesc = locale === 'fr' ? post.frMetaDescription : post.metaDescription;
              return (
                <article key={post.slug} className="bg-[#FAF5EC] border-2 border-[#6B442A] rounded-2xl overflow-hidden flex flex-col">
                  <div className="aspect-[16/9] bg-[#F3EAD9] border-b border-[#CBB89D] overflow-hidden">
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
                      <p className="text-xs text-[#7D6352]">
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
                      className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B442A] hover:text-[#3D2516]"
                    >
                      <span>{t.sections.readMore}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 9: PROFESSIONAL SEO SERVICES CTA */}
      <section className="py-16 sm:py-20 bg-[#3D2516] border-b-2 border-[#6B442A] text-[#FAF5EC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold font-display tracking-tight [text-wrap:balance]">
              {t.sections.servicesBannerTitle}
            </h2>
            <p className="mt-3 text-base text-[#EADEC9] leading-relaxed">
              {t.sections.servicesBannerText}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Link
              to={localePath('/services')}
              className="px-6 py-3.5 rounded-lg bg-[#92400E] hover:bg-[#B45309] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {t.sections.servicesBannerCta}
            </Link>
            <Link
              to={localePath('/pricing')}
              className="px-6 py-3.5 rounded-lg border border-[#CBB89D] hover:bg-[#6B442A] text-[#FAF5EC] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.pricing} (€0 · €9.99 · €29)
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 10: FAQ */}
      <section className="py-16 sm:py-20 bg-[#FAF5EC]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 sm:p-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#2A1A10] font-display tracking-tight">
              {t.sections.faqTitle}
            </h2>
            <div className="mt-8 divide-y divide-[#CBB89D] border-t border-b border-[#CBB89D]">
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
                        <ChevronUp className="w-5 h-5 text-[#6B442A] shrink-0" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-[#6B442A] shrink-0" />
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
