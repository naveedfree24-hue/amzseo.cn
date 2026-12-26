import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Globe,
  Wrench,
} from 'lucide-react';
import { Breadcrumbs, buildBreadcrumbJsonLd } from '../components/layout/Breadcrumbs.tsx';
import { useI18n, usePageSeoMeta } from '../i18n/I18nContext.tsx';
import { SUPPORTED_LOCALES } from '../i18n/locales.ts';
import { MEDIA_ASSETS } from '../lib/mediaAssets.ts';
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
            jobTitle: t.about.heroRole,
            worksFor: { '@type': 'Organization', name: 'naviseo.org', url: `${origin}/` },
            knowsLanguage: ['French', 'English', 'Italian', 'Urdu', 'Punjabi', 'Turkish'],
          },
        },
        buildBreadcrumbJsonLd(origin, [
          { name: t.nav.home, path: `/${locale}` },
          { name: t.nav.about, path: `/${locale}/about` },
        ]),
      ],
    }),
    [locale, origin, t.about.heroRole, t.nav.about, t.nav.home]
  );

  usePageSeoMeta({
    title: 'About Naveed Afzal — 15 Years Computer Skills & Languages | naviseo.org',
    description:
      'About Naveed Afzal, creator of naviseo.org: 15 years of computer and web skills across 6 spoken languages (French, English, Italian, Urdu, Punjabi, Turkish).',
    jsonLd: aboutJsonLd,
  });

  const computerSkills = [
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
    { name: 'French', level: 'Fluent' },
    { name: 'English', level: 'Fluent' },
    { name: 'Italian', level: 'Fluent' },
    { name: 'Urdu', level: 'Native' },
    { name: 'Punjabi', level: 'Native' },
    { name: 'Turkish', level: 'Conversational' },
  ];

  return (
    <div className="bg-[#FAF5EC] min-h-screen">
      {/* Focused Profile Hero */}
      <section className="py-12 sm:py-16 border-b-2 border-[#6B442A] bg-[#FFFDF8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: t.nav.home, to: localePath('/') }, { label: t.nav.about }]} />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-[#92400E]">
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

              <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#6B442A] space-y-1 max-w-md">
                <div className="flex items-center gap-2 text-xs font-bold text-[#6B442A] uppercase tracking-wider">
                  <Briefcase className="w-4 h-4" />
                  <span>{t.about.experienceHeading}</span>
                </div>
                <p className="text-sm font-bold text-[#2A1A10]">{t.about.experienceDetail}</p>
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

            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border-2 border-[#6B442A] bg-[#F3EAD9] shadow-md">
                <img
                  src="/assets/aistudio/Portrait_professionnel_au_bureau_parisien_2e8850fa.png"
                  alt="Naveed Afzal — naviseo.org"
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

      {/* Computer Skills (15 Years) & Languages Spoken */}
      <section className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 sm:p-8 space-y-5 shadow-sm">
              <h2 className="text-xl sm:text-2xl font-bold text-[#2A1A10] font-display">{t.about.skillsHeading}</h2>
              <p className="text-sm text-[#5C4332]">
                15 years of practical computer and web experience covering programming, websites, analytics, and search optimization.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {computerSkills.map((skill) => (
                  <div
                    key={skill}
                    className="px-3.5 py-2.5 rounded-xl bg-[#FAF5EC] border border-[#CBB89D] text-xs font-semibold text-[#2A1A10]"
                  >
                    {skill}
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#FFFDF8] border-2 border-[#6B442A] rounded-2xl p-6 sm:p-8 space-y-5 shadow-sm">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-[#6B442A]" />
                <h2 className="text-xl sm:text-2xl font-bold text-[#2A1A10] font-display">{t.about.languagesHeading}</h2>
              </div>
              <p className="text-sm text-[#5C4332]">
                Communication and support available across six spoken languages.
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

          <div className="p-6 sm:p-8 rounded-2xl bg-[#3D2516] border-2 border-[#6B442A] text-[#FAF5EC] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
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
