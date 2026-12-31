import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Breadcrumbs, buildBreadcrumbJsonLd } from '../components/layout/Breadcrumbs.tsx';
import { useI18n, usePageSeoMeta } from '../i18n/I18nContext.tsx';

export function PricingPage() {
  const { locale, t, localePath } = useI18n();
  const origin = typeof window !== 'undefined' ? window.location.origin.replace(/\/$/, '') : 'https://naviseo.org';

  const pricingJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          name: `${t.pricingUi.title} | naviseo.org`,
          description: t.pricingUi.subtitle,
          url: `${origin}/${locale}/pricing`,
        },
        buildBreadcrumbJsonLd(origin, [
          { name: t.nav.home, path: `/${locale}` },
          { name: t.nav.pricing, path: `/${locale}/pricing` },
        ]),
      ],
    }),
    [locale, origin, t.nav.home, t.nav.pricing, t.pricingUi.subtitle, t.pricingUi.title]
  );

  usePageSeoMeta({
    title: `${t.pricingUi.title} – €0 (10 Sites), €9.99/mo (100 Sites) & €29/mo Unlimited | naviseo.org`,
    description: t.pricingUi.subtitle,
    jsonLd: pricingJsonLd,
  });

  const plans = [
    {
      id: 'free',
      name: t.pricingUi.freeName,
      audience: t.pricingUi.freeAudience,
      price: '€0',
      cadence: t.pricingUi.freeCadence,
      limitLabel: 'Up to 10 saved websites',
      features: t.pricingUi.featuresFree,
      cta: t.pricingUi.freeCta,
      to: localePath('/dashboard?plan=free'),
      highlighted: false,
    },
    {
      id: 'pro',
      name: t.pricingUi.proName,
      audience: t.pricingUi.proAudience,
      price: '€9.99',
      cadence: t.pricingUi.proCadence,
      limitLabel: 'Up to 100 saved websites',
      features: t.pricingUi.featuresPro,
      cta: t.pricingUi.proCta,
      to: localePath('/dashboard?plan=pro'),
      highlighted: true,
    },
    {
      id: 'unlimited',
      name: t.pricingUi.unlimitedName,
      audience: t.pricingUi.unlimitedAudience,
      price: '€29',
      cadence: t.pricingUi.unlimitedCadence,
      limitLabel: 'Unlimited saved websites',
      features: t.pricingUi.featuresUnlimited,
      cta: t.pricingUi.unlimitedCta,
      to: localePath('/dashboard?plan=unlimited'),
      highlighted: false,
    },
  ];

  return (
    <div className="bg-[#F5EFE1] dark:bg-[#0B1120] min-h-screen py-14 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div>
          <Breadcrumbs items={[{ label: t.nav.home, to: localePath('/') }, { label: t.nav.pricing }]} />
          <div className="max-w-3xl">
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-slate-100 font-display tracking-tight [text-wrap:balance]">
              {t.pricingUi.title}
            </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
            {t.pricingUi.subtitle}
          </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-2xl p-7 flex flex-col justify-between transition-shadow ${
                plan.highlighted
                  ? 'bg-slate-950 text-white border border-slate-800 shadow-md'
                  : 'bg-[#FCF8EE] dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-[#DFD3B8] dark:border-slate-800'
              }`}
            >
              <div>
                <p className={`text-xs font-semibold ${plan.highlighted ? 'text-slate-300' : 'text-[#1D4ED8] dark:text-blue-400'}`}>
                  {plan.audience}
                </p>
                <h2 className={`mt-2 text-xl font-bold font-display ${plan.highlighted ? 'text-white' : 'text-slate-900 dark:text-slate-100'}`}>
                  {plan.name}
                </h2>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className={`text-3xl font-extrabold tabular-nums font-display ${plan.highlighted ? 'text-white' : 'text-slate-900 dark:text-slate-100'}`}>
                    {plan.price}
                  </span>
                  <span className={`text-xs font-medium ${plan.highlighted ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>
                    {plan.cadence}
                  </span>
                </div>
                <p
                  className={`mt-2 text-xs font-semibold tabular-nums border-b pb-3 ${
                    plan.highlighted ? 'text-blue-100 border-[#4B3121]' : 'text-slate-800 dark:text-slate-200 border-[#DFD3B8] dark:border-slate-800'
                  }`}
                >
                  {plan.limitLabel}
                </p>
                <ul className={`mt-5 space-y-3 text-sm ${plan.highlighted ? 'text-slate-200' : 'text-slate-800 dark:text-slate-200'}`}>
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className={`w-4 h-4 mt-0.5 shrink-0 ${plan.highlighted ? 'text-emerald-400' : 'text-emerald-700'}`}
                      />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                to={plan.to}
                className={`mt-8 block text-center py-3 px-4 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                  plan.highlighted
                    ? 'bg-[#FCF8EE] hover:bg-[#E5D9BD] text-slate-900'
                    : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white'
                }`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>

        {/* Plan Comparison Table */}
        <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DFD3B8] dark:border-slate-800">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">Workspace Limits &amp; Plan Comparison</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm tabular-nums">
              <thead className="bg-[#E8DEC5] dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="px-6 py-3.5">Capability</th>
                  <th className="px-6 py-3.5">Free (€0)</th>
                  <th className="px-6 py-3.5">Pro (€9.99/mo)</th>
                  <th className="px-6 py-3.5">Unlimited (€29/mo)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE0C9] dark:divide-slate-800 text-slate-900 dark:text-slate-100">
                <tr>
                  <td className="px-6 py-3.5 font-medium">Saved Website Projects</td>
                  <td className="px-6 py-3.5 font-semibold">Up to 10 websites</td>
                  <td className="px-6 py-3.5 font-semibold">Up to 100 websites</td>
                  <td className="px-6 py-3.5 font-semibold text-emerald-800">Unlimited websites</td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 font-medium">Live Single-Page SEO Audits</td>
                  <td className="px-6 py-3.5">Included</td>
                  <td className="px-6 py-3.5">Included</td>
                  <td className="px-6 py-3.5">Included</td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 font-medium">Full SEO Checker + 44 Dedicated Tools (45 Total)</td>
                  <td className="px-6 py-3.5">Included</td>
                  <td className="px-6 py-3.5">Included</td>
                  <td className="px-6 py-3.5">Included</td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 font-medium">Persistent Audit History &amp; PDF Archive</td>
                  <td className="px-6 py-3.5">Included (10 sites)</td>
                  <td className="px-6 py-3.5">Included (100 sites)</td>
                  <td className="px-6 py-3.5">Included (Unlimited)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Human-Reviewed Audits Banner */}
        <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">{t.pricingUi.auditAudience}</p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">
              {t.pricingUi.auditName} · <span className="text-[#1D4ED8] dark:text-blue-400 tabular-nums">From €99</span>
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {t.pricingUi.featuresAudit.join(' · ')}
            </p>
          </div>
          <Link
            to={localePath('/services')}
            className="px-5 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 text-center"
          >
            {t.pricingUi.auditCta}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function LeadEnquiryForm({ defaultService = 'Technical SEO Audit (€199)' }: { defaultService?: string }) {
  const { locale, t } = useI18n();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [service, setService] = useState(defaultService);
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [companyFax, setCompanyFax] = useState(''); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [referenceId, setReferenceId] = useState<number | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, website, service, message, consent, locale, companyFax }),
      });
      const raw = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(raw);
      } catch {
        throw new Error(`Enquiry service returned HTTP ${res.status}. Please try again or email contact@naviseo.org.`);
      }
      if (!res.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Could not submit enquiry.');
      setReferenceId(typeof data.referenceId === 'number' ? data.referenceId : 1);
      setName('');
      setEmail('');
      setWebsite('');
      setMessage('');
      setConsent(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission error.');
    } finally {
      setSubmitting(false);
    }
  };

  if (referenceId !== null) {
    return (
      <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 space-y-2">
        <h3 className="text-lg font-bold font-display">Enquiry Received</h3>
        <p className="text-sm">
          Thank you. Your request (Reference #{referenceId}) has been recorded on naviseo.org. Naveed Afzal reviews enquiries manually and responds by email with scope confirmation and quotation details.
        </p>
        <button
          type="button"
          onClick={() => setReferenceId(null)}
          className="mt-2 px-4 py-2 rounded-lg bg-[#FCF8EE] border border-emerald-400 text-xs font-semibold text-emerald-900 cursor-pointer"
        >
          Send Another Enquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input
        type="text"
        name="companyFax"
        value={companyFax}
        onChange={(e) => setCompanyFax(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Full Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Claire Laurent"
            className="w-full px-3.5 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Work Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="claire@company.com"
            className="w-full px-3.5 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Website URL</label>
          <input
            type="url"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="https://yourwebsite.com"
            className="w-full px-3.5 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Service Package</label>
          <select
            value={service}
            onChange={(e) => setService(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          >
            <option value="Pro Plan — 100 Websites (€9.99/mo)">Pro Plan — 100 Websites (€9.99/mo)</option>
            <option value="Unlimited Plan (€29/mo)">Unlimited Plan (€29/mo)</option>
            <option value="Basic SEO Website Review (€99)">Basic SEO Website Review (€99)</option>
            <option value="Technical SEO Audit (€199)">Technical SEO Audit (€199)</option>
            <option value="SEO Optimization Package (€299+)">SEO Optimization Package (€299+)</option>
            <option value="Monthly SEO Consulting (Custom)">Monthly SEO Consulting (Custom)</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Project Context &amp; Goals</label>
        <textarea
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us about your platform (WordPress, Next.js, Shopify, custom), key pages, or upcoming migration..."
          className="w-full px-3.5 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
        />
      </div>

      <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
        <input
          type="checkbox"
          required
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5"
        />
        <span>I consent to naviseo.org storing my enquiry details solely to respond with a consultation quotation.</span>
      </label>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="px-6 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer transition-colors"
      >
        {submitting ? '...' : t.servicesPage.submitEnquiry}
      </button>
    </form>
  );
}

export function ServicesPage() {
  const { locale, t, localePath } = useI18n();
  const [selectedService, setSelectedService] = useState('Technical SEO Audit (€199)');
  const origin = typeof window !== 'undefined' ? window.location.origin.replace(/\/$/, '') : 'https://naviseo.org';

  const servicesJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Service',
          name: 'Technical SEO Audit & Consulting Services – naviseo.org',
          provider: {
            '@type': 'Person',
            name: 'Naveed Afzal',
            url: `${origin}/${locale}/about`,
          },
          areaServed: 'Worldwide',
          description: t.servicesPage.subtitle,
        },
        buildBreadcrumbJsonLd(origin, [
          { name: t.nav.home, path: `/${locale}` },
          { name: t.nav.services, path: `/${locale}/services` },
        ]),
      ],
    }),
    [locale, origin, t.nav.home, t.nav.services, t.servicesPage.subtitle]
  );

  usePageSeoMeta({
    title: 'Professional SEO Services & Technical Audits | naviseo.org',
    description: t.servicesPage.subtitle,
    jsonLd: servicesJsonLd,
  });

  const packages = [
    {
      name: 'Basic SEO Website Review',
      price: '€99',
      summary: 'Focused human-reviewed diagnostic for blogs, portfolios, and small business websites.',
      deliverables: [
        'Manual review of homepage and up to 10 key templates',
        'Title, meta description, and heading outline recommendations',
        'Indexability, canonical, and robots.txt verification',
        'Written PDF action summary with priority fixes',
      ],
    },
    {
      name: 'Technical SEO Audit',
      price: '€199',
      summary: 'Deep technical inspection for growing content sites, WordPress builds, and SaaS platforms.',
      deliverables: [
        'Comprehensive template, status code, and redirect chain audit',
        'XML sitemap, canonicalization, and structured data specification',
        'Image optimization, alt coverage, and internal linking review',
        'Developer-ready ticket list and 30-minute walkthrough',
      ],
    },
    {
      name: 'SEO Optimization Package',
      price: '€299+',
      summary: 'Audit plus hands-on implementation of metadata, schema markup, and technical fixes.',
      deliverables: [
        'Everything in Technical SEO Audit',
        'Direct template updates for metadata, canonicals, and JSON-LD',
        'Robots.txt and XML sitemap cleanup & validation',
        'Post-deployment verification audit report',
      ],
    },
    {
      name: 'Monthly SEO Consulting',
      price: 'Custom quotation',
      summary: 'Ongoing technical advisory for e-commerce catalogs, multilingual websites, and migrations.',
      deliverables: [
        'Pre-release staging reviews for template & URL changes',
        'Content structure briefs and internal linking plans',
        'Migration redirect mapping and post-launch monitoring',
        'Direct invoicing with flexible monthly scope',
      ],
    },
  ];

  return (
    <div className="bg-[#F5EFE1] dark:bg-[#0B1120] min-h-screen py-14 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        <div>
          <Breadcrumbs items={[{ label: t.nav.home, to: localePath('/') }, { label: t.nav.services }]} />
          <div className="max-w-3xl">
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-slate-100 font-display tracking-tight [text-wrap:balance]">
              {t.servicesPage.headline}
            </h1>
            <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed">{t.servicesPage.subtitle}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {packages.map((pkg) => (
            <div key={pkg.name} className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">{pkg.name}</h2>
                  <span className="text-lg font-extrabold text-[#1D4ED8] dark:text-blue-400 tabular-nums shrink-0">{pkg.price}</span>
                </div>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{pkg.summary}</p>
                <ul className="mt-5 space-y-2.5 text-sm text-slate-800 dark:text-slate-200">
                  {pkg.deliverables.map((d) => (
                    <li key={d} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <a
                href="#enquiry-form"
                onClick={() => setSelectedService(`${pkg.name} (${pkg.price === 'Custom quotation' ? 'Custom' : pkg.price})`)}
                className="mt-7 block text-center py-3 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-colors"
              >
                Request {pkg.name}
              </a>
            </div>
          ))}
        </div>

        <div id="enquiry-form" className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-display">{t.servicesPage.enquiryTitle}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.servicesPage.directNotes}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Note: naviseo.org provides honest, verifiable technical SEO improvements and never promises guaranteed Google search rankings.
            </p>
          </div>
          <div className="lg:col-span-7">
            <LeadEnquiryForm key={selectedService} defaultService={selectedService} />
          </div>
        </div>
      </div>
    </div>
  );
}
