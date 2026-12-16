import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Globe,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { Breadcrumbs, buildBreadcrumbJsonLd } from '../components/layout/Breadcrumbs.tsx';
import { useI18n, usePageSeoMeta } from '../i18n/I18nContext.tsx';
import { SUPPORTED_LOCALES } from '../i18n/locales.ts';
import { MEDIA_ASSETS } from '../lib/mediaAssets.ts';
import { BLOG_ARTICLES } from '../content/blogData.ts';
import { SEO_TOOLS_CATALOG } from '../content/toolsCatalog.ts';
import { LeadEnquiryForm } from './ServicesAndPricingPages.tsx';

export function AboutPage() {
  const { locale, t, localePath } = useI18n();
  const origin = typeof window !== 'undefined' ? window.location.origin.replace(/\/$/, '') : 'https://naviseo.org';

  const aboutJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'ProfilePage',
          mainEntity: {
            '@type': 'Person',
            name: 'Naveed Afzal',
            jobTitle: 'Full Stack Developer, Technical SEO Specialist & Freelance Consultant',
            worksFor: { '@type': 'Organization', name: 'naviseo.org', url: `${origin}/` },
            alumniOf: 'Wah Degree College, Pakistan',
            address: {
              '@type': 'PostalAddress',
              addressLocality: 'Issy-les-Moulineaux, Paris',
              addressCountry: 'FR',
            },
            knowsLanguage: ['French', 'English', 'Italian', 'Urdu', 'Punjabi', 'Turkish'],
          },
        },
        buildBreadcrumbJsonLd(origin, [
          { name: t.nav.home, path: `/${locale}` },
          { name: t.nav.about, path: `/${locale}/about` },
        ]),
      ],
    }),
    [locale, origin, t.nav.about, t.nav.home]
  );

  usePageSeoMeta({
    title: 'Naveed Afzal — Full Stack Developer & Technical SEO Portfolio | naviseo.org',
    description:
      'Explore the Paris executive portfolio of Naveed Afzal (naviseo.org, 2QRCode, FixPDF): 10+ years in Full Stack Web Development, IBM & Codra experience, and Technical SEO consulting.',
    jsonLd: aboutJsonLd,
  });

  const technicalSkills = [
    'JavaScript (JS)',
    'Python',
    'CSS / HTML',
    'React / Next.js',
    'WordPress',
    'SEO & Digital Marketing',
    'Analytics & Data',
    'Project Management',
    'UI/UX Design',
  ];

  const spokenLanguages = [
    { name: 'French', level: 'Fluent · Paris' },
    { name: 'English', level: 'Fluent' },
    { name: 'Italian', level: 'Fluent' },
    { name: 'Urdu', level: 'Native' },
    { name: 'Punjabi', level: 'Native' },
    { name: 'Turkish', level: 'Conversational' },
  ];

  const flagshipPlatforms = [
    {
      name: 'naviseo.org',
      tagline: `Multilingual Technical SEO Audit & ${SEO_TOOLS_CATALOG.length + 1}-Tool Diagnostic Suite`,
      url: localePath('/tools'),
      external: false,
      label: t.hero.exploreTools,
      summary:
        `Full-stack SSRF-hardened web inspection platform (SEO Checker + ${SEO_TOOLS_CATALOG.length} dedicated SEO tools) running on native HTML parsing, Schema validation, and pdf-lib export without paid external APIs.`,
    },
    {
      name: '2QRCode',
      tagline: 'Create & Customize QR Codes Easily',
      url: 'https://2qrcode.com',
      external: true,
      label: 'https://2qrcode.com',
      summary:
        'Dedicated QR creation and customization web platform built for fast SVG/PNG generation, marketing campaigns, and print-ready vector output.',
    },
    {
      name: 'FixPDF',
      tagline: 'Edit, Merge & Convert PDF Files Online',
      url: 'https://fixpdf.org/make',
      external: true,
      label: 'https://fixpdf.org/make',
      summary:
        'Privacy-first browser-local PDF suite running 108 client-side document and image workflows with WebAssembly and HTML5 Canvas—zero server uploads.',
    },
  ];

  const caseStudies = [
    {
      title: 'B2B Industrial Parts Catalog — Canonical & Faceted URL Architecture',
      category: 'E-commerce Technical SEO',
      image: MEDIA_ASSETS.portfolioEcommerceAudit,
      summary:
        'Audited 14,000+ filter-generated product catalog URLs suffering from duplicate titles and conflicting canonicals. Consolidated parameter rules and implemented clean Product JSON-LD.',
      deliverables: ['Self-referencing canonical templates', 'XML sitemap segmentation', 'Product & BreadcrumbList JSON-LD'],
    },
    {
      title: 'Multilingual SaaS Documentation Hub — Hreflang & Heading Hierarchy',
      category: 'International SEO',
      image: MEDIA_ASSETS.blogTechnicalSeo,
      summary:
        'Designed reciprocal hreflang mapping across regional language subdirectories, resolved skipped H1–H3 outlines, and added automated pre-deploy link verification.',
      deliverables: ['Reciprocal hreflang matrix', 'Semantic H1–H3 outline audit', 'Automated 404 link guard'],
    },
    {
      title: 'Regional Healthcare Clinic Network — LocalBusiness Schema & Accessibility',
      category: 'Local SEO & On-Page',
      image: MEDIA_ASSETS.blogOnpageSeo,
      summary:
        'Restructured location pages with crawlable HTML contact details, explicit image width/height dimensions, and descriptive alt attributes across 180+ media assets.',
      deliverables: ['LocalBusiness JSON-LD', 'Image alt & CLS dimension fixes', 'Clean location URL slugs'],
    },
    {
      title: 'Editorial Publishing Platform — Domain Migration & 301 Redirect Mapping',
      category: 'Site Migration',
      image: MEDIA_ASSETS.blogWebPerformance,
      summary:
        'Prepared a full URL inventory and single-hop 301 redirect table ahead of a domain consolidation, eliminating multi-hop redirect chains and stale robots.txt exclusions.',
      deliverables: ['1:1 301 redirect verification', 'robots.txt & sitemap.xml overhaul', 'Post-launch status audit'],
    },
  ];

  return (
    <div className="bg-[#FAF5EC] min-h-screen">
      {/* Executive Profile Hero */}
      <section className="py-12 sm:py-16 border-b-2 border-[#6B442A] bg-[#FFFDF8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: t.nav.home, to: localePath('/') }, { label: t.nav.about }]} />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-[#92400E]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {t.about.locationLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>naviseo.org</span>
              <span aria-hidden="true">·</span>
              <span>{t.about.experienceHeading}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#2A1A10] font-display tracking-tight [text-wrap:balance]">
              {t.about.heroHeadline}
            </h1>

            <p className="text-lg font-medium text-[#6B442A]">
              {t.about.heroRole}
            </p>

            <p className="text-sm sm:text-base text-[#5C4332] leading-relaxed">
              {t.about.heroBio}
            </p>

            {/* Key Credentials Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#6B442A] space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-[#6B442A] uppercase tracking-wider">
                  <Briefcase className="w-4 h-4" />
                  <span>{t.about.experienceHeading}</span>
                </div>
                <p className="text-sm font-bold text-[#2A1A10]">{t.about.heroRole}</p>
                <p className="text-xs text-[#5C4332]">{t.about.experienceDetail}</p>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#6B442A] space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-[#6B442A] uppercase tracking-wider">
                  <GraduationCap className="w-4 h-4" />
                  <span>{t.about.educationHeading}</span>
                </div>
                <p className="text-sm font-bold text-[#2A1A10]">{t.about.educationDetail}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to={localePath('/tools')}
                className="px-5 py-2.5 rounded-lg bg-[#3D2516] hover:bg-[#6B442A] text-[#FAF5EC] text-xs font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>{t.hero.exploreTools}</span>
              </Link>
              <Link
                to={localePath('/contact')}
                className="px-5 py-2.5 rounded-lg bg-[#FFFDF8] border border-[#6B442A] hover:bg-[#F3EAD9] text-[#3D2516] text-xs font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <span>{t.about.hireCta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Attached Paris Executive Portrait */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border-2 border-[#6B442A] bg-[#F3EAD9] shadow-md">
              <img
                src="/assets/aistudio/Portrait_professionnel_au_bureau_parisien_2e8850fa.png"
                alt="Naveed Afzal — Full Stack Developer & Technical SEO Specialist in Issy-les-Moulineaux, Paris"
                width={1200}
                height={680}
                onError={(e) => {
                  e.currentTarget.src = MEDIA_ASSETS.authorLeadEngineer;
                }}
                className="w-full h-auto object-cover"
              />
            </div>
          </div>
          </div>
        </div>
      </section>

      {/* Technical Skills & Multilingual Capabilities */}
      <section className="py-12 sm:py-16 border-b border-[#CBB89D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 bg-[#FFFDF8] border border-[#6B442A] rounded-2xl p-6 sm:p-8 space-y-5">
            <h2 className="text-xl sm:text-2xl font-bold text-[#2A1A10] font-display">{t.about.skillsHeading}</h2>
            <p className="text-sm text-[#5C4332]">
              Full-lifecycle engineering uniting frontend React/Next.js interfaces, Python/Node server tooling, WordPress governance, analytics instrumentation, and technical SEO architecture.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {technicalSkills.map((skill) => (
                <div
                  key={skill}
                  className="px-3.5 py-2.5 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] text-xs font-semibold text-[#2A1A10]"
                >
                  {skill}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#FFFDF8] border border-[#6B442A] rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#6B442A]" />
              <h2 className="text-xl sm:text-2xl font-bold text-[#2A1A10] font-display">{t.about.languagesHeading}</h2>
            </div>
            <p className="text-sm text-[#5C4332]">
              Cross-border SEO consulting, international hreflang architecture, and technical delivery across six languages.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {spokenLanguages.map((lang) => (
                <div key={lang.name} className="p-3 rounded-xl bg-[#FAF5EC] border border-[#CBB89D]">
                  <p className="text-sm font-bold text-[#2A1A10]">{lang.name}</p>
                  <p className="text-xs text-[#7D6352]">{lang.level}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Flagship Platforms Built by Naveed Afzal */}
      <section className="py-12 sm:py-16 border-b border-[#CBB89D] bg-[#F3EAD9]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#2A1A10] font-display">{t.about.platformsHeading}</h2>
            <p className="mt-2 text-sm sm:text-base text-[#5C4332]">
              Production web platforms designed, engineered, and maintained to solve everyday technical SEO, document, and digital marketing workflows.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {flagshipPlatforms.map((platform) => (
              <div
                key={platform.name}
                className="bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 flex flex-col justify-between shadow-sm"
              >
                <div>
                  {!platform.external && (
                    <img
                      src="/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png"
                      alt="naviseo.org"
                      width={600}
                      height={220}
                      className="h-9 w-auto rounded-lg border border-[#6B442A]/30 object-contain mb-3"
                    />
                  )}
                  <h3 className="text-xl font-bold text-[#2A1A10] font-display">{platform.name}</h3>
                  <p className="mt-1 text-xs font-semibold text-[#92400E]">{platform.tagline}</p>
                  <p className="mt-3 text-sm text-[#5C4332] leading-relaxed">{platform.summary}</p>
                </div>
                <div className="mt-6 pt-4 border-t border-[#EADEC9]">
                  {platform.external ? (
                    <a
                      href={platform.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-4 rounded-xl bg-[#3D2516] hover:bg-[#6B442A] text-[#FAF5EC] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <span>{platform.label}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <Link
                      to={platform.url}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#3D2516] hover:bg-[#6B442A] text-[#FAF5EC] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <span>{platform.label}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Engineering Principles */}
      <section className="py-12 sm:py-16 border-b border-[#CBB89D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#6B442A]" />
            <h2 className="text-2xl font-bold text-[#2A1A10] font-display">{t.about.missionTitle}</h2>
          </div>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                title: '01. Verifiable Evidence Only',
                desc: 'We never fabricate ranking scores, traffic estimates, or broken link counts. Unreachable endpoints are clearly labeled Unverified.',
              },
              {
                title: '02. Open Web Standards',
                desc: 'Everything runs on native HTML parsing, Schema.org validation, and pdf-lib export—zero paid third-party SEO API keys required.',
              },
              {
                title: '03. Security & Browser Privacy',
                desc: 'Local tools compute purely in browser memory, while live URL inspection pins DNS and blocks private IP ranges on every request.',
              },
            ].map((p) => (
              <div key={p.title} className="p-6 rounded-2xl border border-[#6B442A] bg-[#FFFDF8]">
                <h3 className="text-base font-bold text-[#2A1A10] font-display">{p.title}</h3>
                <p className="mt-2 text-sm text-[#5C4332] leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Audit Methodology, Limitations & Editorial Governance */}
      <section className="py-12 sm:py-16 border-b border-[#CBB89D] bg-[#FFFDF8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="max-w-3xl">
            <h2 className="text-2xl font-bold text-[#2A1A10] font-display">
              Audit Methodology, Limitations &amp; Data Handling
            </h2>
            <p className="mt-2 text-sm text-[#5C4332] leading-relaxed">
              Every diagnostic and editorial guide on naviseo.org follows transparent, reproducible web standards:
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-xs text-[#3D2516] leading-relaxed">
            <div className="p-5 rounded-xl bg-[#FAF5EC] border border-[#CBB89D]">
              <h3 className="font-bold text-[#2A1A10] mb-1.5">1. Deterministic Scoring</h3>
              <p>Audits score live URLs across 5 weighted categories (Technical 20%, On-Page 25%, Indexability 20%, Images &amp; Links 20%, Structured Data &amp; Social 15%).</p>
            </div>
            <div className="p-5 rounded-xl bg-[#FAF5EC] border border-[#CBB89D]">
              <h3 className="font-bold text-[#2A1A10] mb-1.5">2. Honest Unverified States</h3>
              <p>If an external host blocks automated fetches or times out, naviseo.org records Unverified and excludes it from penalties rather than guessing.</p>
            </div>
            <div className="p-5 rounded-xl bg-[#FAF5EC] border border-[#CBB89D]">
              <h3 className="font-bold text-[#2A1A10] mb-1.5">3. HTML vs. JS-SPA Scope</h3>
              <p>Live URL tools evaluate initial HTTP server HTML—revealing whether crawlers immediately see titles, H1s, canonicals, and schema prior to JS hydration.</p>
            </div>
            <div className="p-5 rounded-xl bg-[#FAF5EC] border border-[#CBB89D]">
              <h3 className="font-bold text-[#2A1A10] mb-1.5">4. Editorial Cadence &amp; Privacy</h3>
              <p>All {BLOG_ARTICLES.length} technical guides are written and reviewed by Naveed Afzal against Google Search Central documentation, with raw target HTML never stored on disk.</p>
            </div>
          </div>
        </div>
      </section>

      {/* LAST SECTION OF ABOUT US: TECHNICAL PORTFOLIO CASE STUDIES */}
      <section id="portfolio" className="py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#2A1A10] font-display tracking-tight">
                {t.about.portfolioTitle}
              </h2>
              <p className="mt-2 text-base text-[#5C4332]">
                {t.about.portfolioSubtitle}
              </p>
            </div>
            <Link
              to={localePath('/services')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6B442A] hover:text-[#3D2516] whitespace-nowrap shrink-0"
            >
              <span>{t.sections.servicesBannerCta}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {caseStudies.map((proj) => (
              <article key={proj.title} className="bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl overflow-hidden flex flex-col shadow-sm">
                <div className="aspect-[16/10] bg-[#F3EAD9] border-b border-[#CBB89D] overflow-hidden">
                  <img
                    src={proj.image}
                    alt={proj.title}
                    width={800}
                    height={500}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[#92400E]">{proj.category}</p>
                    <h3 className="mt-1.5 text-lg font-bold text-[#2A1A10] font-display">{proj.title}</h3>
                    <p className="mt-2 text-sm text-[#5C4332] leading-relaxed">{proj.summary}</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-[#EADEC9]">
                    <p className="text-xs font-semibold text-[#2A1A10] mb-2">Key Deliverables</p>
                    <ul className="space-y-1.5 text-xs text-[#3D2516]">
                      {proj.deliverables.map((d) => (
                        <li key={d} className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-12 p-6 sm:p-8 rounded-2xl bg-[#3D2516] border-2 border-[#6B442A] text-[#FAF5EC] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <h3 className="text-xl font-bold font-display">{t.about.ctaTitle}</h3>
              <p className="mt-1 text-sm text-[#EADEC9]">
                {t.about.ctaSubtitle}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link to={localePath('/checker')} className="px-4 py-2.5 rounded-lg bg-[#92400E] hover:bg-[#B45309] text-xs font-semibold text-white">
                {t.hero.runAudit}
              </Link>
              <Link to={localePath('/contact')} className="px-4 py-2.5 rounded-lg border border-[#CBB89D] hover:bg-[#6B442A] text-xs font-semibold text-[#FAF5EC] inline-flex items-center gap-1.5">
                <span>{t.nav.contact}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export function ContactPage() {
  const { locale, t, localePath } = useI18n();
  const origin = typeof window !== 'undefined' ? window.location.origin.replace(/\/$/, '') : 'https://naviseo.org';

  const contactJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'ContactPage',
          name: `${t.contactUi.title} | naviseo.org`,
          description: t.contactUi.subtitle,
          url: `${origin}/${locale}/contact`,
        },
        buildBreadcrumbJsonLd(origin, [
          { name: t.nav.home, path: `/${locale}` },
          { name: t.nav.contact, path: `/${locale}/contact` },
        ]),
      ],
    }),
    [locale, origin, t.contactUi.subtitle, t.contactUi.title, t.nav.contact, t.nav.home]
  );

  usePageSeoMeta({
    title: `${t.contactUi.title} – naviseo.org`,
    description: t.contactUi.subtitle,
    jsonLd: contactJsonLd,
  });

  return (
    <div className="bg-[#FAF5EC] min-h-screen py-14 sm:py-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div>
          <Breadcrumbs items={[{ label: t.nav.home, to: localePath('/') }, { label: t.nav.contact }]} />
          <h1 className="text-3xl sm:text-4xl font-bold text-[#2A1A10] font-display tracking-tight">{t.contactUi.title}</h1>
          <p className="mt-3 text-base text-[#5C4332]">
            {t.contactUi.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 space-y-3 text-sm">
              <h2 className="font-bold text-[#2A1A10] font-display">{t.contactUi.channelsTitle}</h2>
              <p className="text-[#5C4332]">
                <strong className="text-[#2A1A10] block">{t.contactUi.consultantLabel}</strong>
                Naveed Afzal · Issy-les-Moulineaux, Paris
              </p>
              <p className="text-[#5C4332]">
                <strong className="text-[#2A1A10] block">{t.contactUi.supportLabel}</strong>
                contact@naviseo.org
              </p>
              <p className="text-[#5C4332]">
                <strong className="text-[#2A1A10] block">{t.contactUi.responseLabel}</strong>
                {t.contactUi.responseValue}
              </p>
            </div>
          </div>
          <div className="lg:col-span-8 bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 sm:p-8">
            <LeadEnquiryForm defaultService="Technical SEO Audit (€199)" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function FaqPage() {
  const { locale, t, localePath } = useI18n();
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const origin = typeof window !== 'undefined' ? window.location.origin.replace(/\/$/, '') : 'https://naviseo.org';

  const faqs = useMemo(
    () => [
      ...t.homeFaqs,
      {
        q: 'Which languages are supported on naviseo.org?',
        a: `naviseo.org supports ${SUPPORTED_LOCALES.length} languages with country flags and instant switching, including full right-to-left (RTL) layout rendering for Arabic and Urdu.`,
      },
    ],
    [t.homeFaqs]
  );

  const faqJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'FAQPage',
          mainEntity: faqs.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: { '@type': 'Answer', text: item.a },
          })),
        },
        buildBreadcrumbJsonLd(origin, [
          { name: t.nav.home, path: `/${locale}` },
          { name: t.nav.faq, path: `/${locale}/faq` },
        ]),
      ],
    }),
    [faqs, locale, origin, t.nav.faq, t.nav.home]
  );

  usePageSeoMeta({
    title: `${t.sections.faqTitle} | naviseo.org`,
    description: 'Answers to common questions about naviseo.org technical SEO audits, scoring calculations, dedicated tool URLs, broken links, and privacy.',
    jsonLd: faqJsonLd,
  });

  return (
    <div className="bg-[#FAF5EC] min-h-screen py-14 sm:py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: t.nav.home, to: localePath('/') }, { label: t.nav.faq }]} />
        <div className="bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 sm:p-10">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#2A1A10] font-display tracking-tight">{t.sections.faqTitle}</h1>
          <p className="mt-3 text-base text-[#5C4332]">
            {t.hero.subheadline}
          </p>

          <div className="mt-10 divide-y divide-[#CBB89D] border-t border-b border-[#CBB89D]">
            {faqs.map((item, idx) => {
              const open = openIdx === idx;
              return (
                <div key={idx} className="py-5">
                  <button
                    type="button"
                    onClick={() => setOpenIdx(open ? null : idx)}
                    aria-expanded={open}
                    className="w-full flex items-center justify-between gap-4 text-start cursor-pointer"
                  >
                    <span className="text-base font-semibold text-[#2A1A10]">{item.q}</span>
                    {open ? (
                      <ChevronUp className="w-5 h-5 text-[#6B442A] shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-[#6B442A] shrink-0" />
                    )}
                  </button>
                  {open && <p className="mt-3 text-sm text-[#5C4332] leading-relaxed">{item.a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
