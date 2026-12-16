import {
  SUPPORTED_LOCALES,
  isSupportedLocale,
  getLocaleMeta,
  getTranslations,
  type LocaleCode,
} from '../../i18n/locales.ts';
import { SEO_TOOLS_CATALOG } from '../../content/toolsCatalog.ts';
import { getToolGuideDetails } from '../../content/toolDetailsGuide.ts';
import { BLOG_ARTICLES, BLOG_CATEGORIES } from '../../content/blogData.ts';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface RouteSeoResult {
  status: 200 | 404;
  indexable: boolean;
  canonicalUrl: string;
  html: string;
}

interface RouteSeoPayload {
  status: 200 | 404;
  locale: LocaleCode;
  dir: 'ltr' | 'rtl';
  title: string;
  description: string;
  canonicalUrl: string | null;
  subPath: string;
  noindex: boolean;
  hreflangMode: 'all' | 'bilingual' | 'en-only' | 'none';
  jsonLd: Record<string, unknown> | null;
  h1: string;
  lead: string;
  breadcrumbs: Array<{ label: string; href?: string }>;
  sections: Array<{ heading: string; body: string; items?: string[]; links?: Array<{ label: string; href: string }> }>;
}

function buildRouteSeoPayload(pathname: string, origin: string): RouteSeoPayload {
  const cleanOrigin = origin.replace(/\/$/, '');
  const segments = pathname.split('/').filter(Boolean);

  // Root URL `/`
  if (segments.length === 0) {
    const t = getTranslations('en');
    const totalToolCount = SEO_TOOLS_CATALOG.length + 1;
    return {
      status: 200,
      locale: 'en',
      dir: 'ltr',
      title: `naviseo.org – Free SEO Checker & ${totalToolCount} Free Technical SEO Tools`,
      description:
        `Free SEO Checker to find and fix website SEO problems. Inspect live HTML across ${SEO_TOOLS_CATALOG.length} dedicated tools (${totalToolCount} total), read ${BLOG_ARTICLES.length} technical guides by Naveed Afzal, and export PDF reports.`,
      canonicalUrl: `${cleanOrigin}/`,
      subPath: '',
      noindex: false,
      hreflangMode: 'all',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            '@id': `${cleanOrigin}/#organization`,
            name: 'naviseo.org',
            url: `${cleanOrigin}/`,
            logo: `${cleanOrigin}/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png`,
            founder: {
              '@type': 'Person',
              name: 'Naveed Afzal',
              jobTitle: 'Full Stack Developer & Technical SEO Architect',
              url: `${cleanOrigin}/en/about`,
            },
          },
          {
            '@type': 'WebSite',
            '@id': `${cleanOrigin}/#website`,
            name: 'naviseo.org',
            url: `${cleanOrigin}/`,
            inLanguage: 'en',
            publisher: { '@id': `${cleanOrigin}/#organization` },
          },
          {
            '@type': 'SoftwareApplication',
            name: 'naviseo.org SEO Audit Platform',
            applicationCategory: 'SEOApplication',
            operatingSystem: 'Web',
            url: `${cleanOrigin}/en/checker`,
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
      },
      h1: `naviseo.org — Free SEO Checker & ${totalToolCount} Technical SEO Tools`,
      lead: t.hero.subheadline,
      breadcrumbs: [{ label: t.nav.home }],
      sections: [
        {
          heading: t.sections.toolsTitle,
          body: t.sections.toolsSubtitle,
          links: SEO_TOOLS_CATALOG.slice(0, 12).map((item) => ({
            label: item.name,
            href: `/en/tools/${item.id}`,
          })),
        },
        {
          heading: t.sections.featuresTitle,
          body: t.sections.featuresSubtitle,
          items: t.homeFeatures.slice(0, 6).map((f) => `${f.title}: ${f.desc}`),
        },
        {
          heading: t.sections.faqTitle,
          body: 'Transparent technical answers verified directly against server HTML and HTTP headers.',
          items: t.homeFaqs.map((item) => `${item.q} — ${item.a}`),
        },
      ],
    };
  }

  // Require valid supported locale prefix (`/:locale/...`)
  if (!isSupportedLocale(segments[0])) {
    return {
      status: 404,
      locale: 'en',
      dir: 'ltr',
      title: '404 – Page Not Found | naviseo.org',
      description: 'The requested page could not be found on naviseo.org.',
      canonicalUrl: null,
      subPath: '',
      noindex: true,
      hreflangMode: 'none',
      jsonLd: null,
      h1: '404 — Page Not Found',
      lead: 'The URL you requested does not match an active page on naviseo.org.',
      breadcrumbs: [{ label: 'Home', href: '/en' }, { label: '404 Not Found' }],
      sections: [
        {
          heading: 'Where to Go Next',
          body: `Use the links below to launch our free technical SEO checker, browse ${SEO_TOOLS_CATALOG.length} dedicated SEO tools (${SEO_TOOLS_CATALOG.length + 1} total), or read ${BLOG_ARTICLES.length} technical SEO guides.`,
          links: [
            { label: 'Homepage (naviseo.org/en)', href: '/en' },
            { label: 'Free SEO Checker', href: '/en/checker' },
            { label: `${SEO_TOOLS_CATALOG.length} Dedicated SEO Tools`, href: '/en/tools' },
            { label: `${BLOG_ARTICLES.length} Technical SEO Guides`, href: '/en/blog' },
          ],
        },
      ],
    };
  }

  const locale: LocaleCode = segments[0];
  const rest = segments.slice(1);
  const subPath = rest.join('/');
  const localeMeta = getLocaleMeta(locale);
  const t = getTranslations(locale);
  const canonicalUrl = `${cleanOrigin}/${locale}${subPath ? `/${subPath}` : ''}`;

  const breadcrumbLd = (items: Array<{ name: string; path?: string }>) => ({
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      ...(item.path ? { item: `${cleanOrigin}${item.path}` } : {}),
    })),
  });

  // 1. Dedicated SEO Tool page: /:locale/tools/:toolSlug (exact 2 segments)
  if (rest[0] === 'tools' && rest.length === 2) {
    const tool = SEO_TOOLS_CATALOG.find((item) => item.id === rest[1]);
    if (tool) {
      const richGuide = getToolGuideDetails(tool);
      const companions = tool.companionToolIds
        .map((id) => SEO_TOOLS_CATALOG.find((x) => x.id === id))
        .filter((x): x is NonNullable<typeof x> => Boolean(x));
      const guides = tool.relatedBlogSlugs
        .map((s) => BLOG_ARTICLES.find((a) => a.slug === s))
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      return {
        status: 200,
        locale,
        dir: localeMeta.dir,
        title: tool.metaTitle,
        description: tool.metaDescription,
        canonicalUrl,
        subPath,
        noindex: false,
        hreflangMode: 'bilingual',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'SoftwareApplication',
              name: `${tool.name} – naviseo.org`,
              description: tool.metaDescription,
              url: canonicalUrl,
              applicationCategory: 'SEOApplication',
              operatingSystem: 'Web',
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
              author: { '@type': 'Person', name: 'Naveed Afzal', url: `${cleanOrigin}/${locale}/about` },
            },
            breadcrumbLd([
              { name: t.nav.home, path: `/${locale}` },
              { name: t.nav.tools, path: `/${locale}/tools` },
              { name: tool.name, path: `/${locale}/tools/${tool.id}` },
            ]),
            {
              '@type': 'FAQPage',
              mainEntity: richGuide.faqs.map((faq) => ({
                '@type': 'Question',
                name: faq.q,
                acceptedAnswer: { '@type': 'Answer', text: faq.a },
              })),
            },
          ],
        },
        h1: tool.name,
        lead: `${tool.summary} ${tool.executionNote}`,
        breadcrumbs: [
          { label: t.nav.home, href: `/${locale}` },
          { label: t.nav.tools, href: `/${locale}/tools` },
          { label: tool.name },
        ],
        sections: [
          {
            heading: `${t.toolsUi.bestWayToUseTitle}: ${tool.name}`,
            body: tool.metaDescription,
            items: tool.bestWayToUse,
          },
          {
            heading: 'Worked Example & Scope Limitations',
            body: `Example input: ${richGuide.exampleInput} — ${richGuide.exampleOutputExplanation}`,
            items: [
              ...richGuide.commonProblems.map((p) => `Problem: ${p.problem} Fix: ${p.solution}`),
              ...richGuide.limitations.map((l) => `Limitation: ${l}`),
            ],
          },
          {
            heading: t.toolsUi.howItImprovesTitle,
            body: 'Aligned with Google Search Central, W3C HTML specifications, and Schema.org structured data standards.',
            items: tool.howItImprovesSite,
          },
          {
            heading: `${tool.name} — Frequently Asked Questions`,
            body: 'Direct answers covering tool accuracy, limits, and execution scope.',
            items: richGuide.faqs.map((f) => `${f.q}: ${f.a}`),
            links: [
              ...companions.map((c) => ({ label: c.name, href: `/${locale}/tools/${c.id}` })),
              ...guides.map((g) => ({
                label: locale === 'fr' ? g.frTitle : g.title,
                href: `/${locale}/blog/${g.slug}`,
              })),
            ],
          },
        ],
      };
    }
  }

  // 2. Blog Category page: /:locale/blog/category/:slug (exact 3 segments)
  if (rest[0] === 'blog' && rest[1] === 'category' && rest.length === 3) {
    const category = BLOG_CATEGORIES.find((c) => c.slug === rest[2]);
    if (category) {
      const catArticles = BLOG_ARTICLES.filter((a) => a.categorySlug === category.slug);
      const catName = locale === 'fr' ? category.frName : category.name;
      return {
        status: 200,
        locale,
        dir: localeMeta.dir,
        title: `${category.name} Guides | naviseo.org`,
        description: category.description,
        canonicalUrl,
        subPath,
        noindex: false,
        hreflangMode: 'bilingual',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              name: catName,
              description: category.description,
              url: canonicalUrl,
            },
            breadcrumbLd([
              { name: t.nav.home, path: `/${locale}` },
              { name: t.nav.blog, path: `/${locale}/blog` },
              { name: catName, path: `/${locale}/blog/category/${category.slug}` },
            ]),
          ],
        },
        h1: `${catName} — Technical SEO Guides`,
        lead: category.description,
        breadcrumbs: [
          { label: t.nav.home, href: `/${locale}` },
          { label: t.nav.blog, href: `/${locale}/blog` },
          { label: catName },
        ],
        sections: [
          {
            heading: `Published Guides in ${catName} (${catArticles.length})`,
            body: `Browse practical workflows, checklists, and verifiable tool references inside ${catName}.`,
            links: catArticles.map((a) => ({
              label: locale === 'fr' ? a.frTitle : a.title,
              href: `/${locale}/blog/${a.slug}`,
            })),
          },
        ],
      };
    }
  }

  // 3. Blog Article page: /:locale/blog/:slug (exact 2 segments)
  if (rest[0] === 'blog' && rest.length === 2 && rest[1] !== 'category') {
    const article = BLOG_ARTICLES.find((a) => a.slug === rest[1]);
    if (article) {
      const titleText = locale === 'fr' ? article.frTitle : article.title;
      const descText = locale === 'fr' ? article.frMetaDescription : article.metaDescription;
      const rawMetaTitle = locale === 'fr' ? article.frTitle : article.metaTitle || titleText;
      const relatedTools = SEO_TOOLS_CATALOG.filter((tool) => article.relatedToolIds.includes(tool.id));

      return {
        status: 200,
        locale,
        dir: localeMeta.dir,
        title: rawMetaTitle.includes('naviseo.org') ? rawMetaTitle : `${rawMetaTitle} | naviseo.org`,
        description: descText,
        canonicalUrl,
        subPath,
        noindex: false,
        hreflangMode: 'bilingual',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Article',
              headline: titleText,
              description: descText,
              datePublished: article.publishedAt,
              dateModified: article.updatedAt,
              mainEntityOfPage: canonicalUrl,
              author: { '@type': 'Person', name: article.author.name, url: `${cleanOrigin}/${locale}/about` },
              publisher: {
                '@type': 'Organization',
                name: 'naviseo.org',
                logo: {
                  '@type': 'ImageObject',
                  url: `${cleanOrigin}/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png`,
                },
              },
            },
            breadcrumbLd([
              { name: t.nav.home, path: `/${locale}` },
              { name: t.nav.blog, path: `/${locale}/blog` },
              { name: titleText, path: `/${locale}/blog/${article.slug}` },
            ]),
            ...(article.faqs.length > 0
              ? [
                  {
                    '@type': 'FAQPage',
                    mainEntity: article.faqs.map((faq) => ({
                      '@type': 'Question',
                      name: faq.question,
                      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
                    })),
                  },
                ]
              : []),
          ],
        },
        h1: titleText,
        lead: `${descText} Authored by ${article.author.name} · Updated ${article.updatedAt}.`,
        breadcrumbs: [
          { label: t.nav.home, href: `/${locale}` },
          { label: t.nav.blog, href: `/${locale}/blog` },
          { label: titleText },
        ],
        sections: [
          ...article.sections.slice(0, 4).map((sec) => ({
            heading: sec.heading,
            body: sec.directAnswer || sec.paragraphs[0] || '',
            items: sec.checklist,
          })),
          {
            heading: 'Related Tools & FAQs',
            body: article.plusPoint ? `${article.plusPoint.title}: ${article.plusPoint.insight}` : descText,
            items: article.faqs.map((f) => `${f.question} — ${f.answer}`),
            links: relatedTools.map((tool) => ({
              label: tool.name,
              href: `/${locale}/tools/${tool.id}`,
            })),
          },
        ],
      };
    }
  }

  // 4. Exact Top-Level Known Routes (rest.length <= 1)
  if (rest.length === 0) {
    return {
      status: 200,
      locale,
      dir: localeMeta.dir,
      title:
        locale === 'en'
          ? `NAVISEO – Free SEO Checker & ${SEO_TOOLS_CATALOG.length + 1} Free SEO Tools`
          : `${localeMeta.nativeName}: ${t.hero.headline} | naviseo.org`,
      description:
        locale === 'en'
          ? `Free SEO Checker to find and fix website SEO problems. Inspect live HTML, canonicals, structured data, and use ${SEO_TOOLS_CATALOG.length} dedicated tools plus ${BLOG_ARTICLES.length} guides.`
          : t.hero.subheadline,
      canonicalUrl,
      subPath: '',
      noindex: false,
      hreflangMode: 'all',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            '@id': `${cleanOrigin}/#organization`,
            name: 'naviseo.org',
            url: `${cleanOrigin}/`,
            logo: `${cleanOrigin}/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png`,
            founder: { '@type': 'Person', name: 'Naveed Afzal', url: `${cleanOrigin}/${locale}/about` },
          },
          {
            '@type': 'WebSite',
            '@id': `${cleanOrigin}/#website`,
            name: 'naviseo.org',
            url: `${cleanOrigin}/`,
            inLanguage: locale,
            publisher: { '@id': `${cleanOrigin}/#organization` },
          },
          {
            '@type': 'SoftwareApplication',
            name: 'naviseo.org SEO Audit Platform',
            applicationCategory: 'SEOApplication',
            operatingSystem: 'Web',
            url: `${cleanOrigin}/${locale}/checker`,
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
      },
      h1: t.hero.headline,
      lead: t.hero.subheadline,
      breadcrumbs: [{ label: t.nav.home }],
      sections: [
        {
          heading: t.sections.toolsTitle,
          body: t.sections.toolsSubtitle,
          links: SEO_TOOLS_CATALOG.slice(0, 12).map((item) => ({
            label: item.name,
            href: `/${locale}/tools/${item.id}`,
          })),
        },
        {
          heading: t.sections.featuresTitle,
          body: t.sections.featuresSubtitle,
          items: t.homeFeatures.slice(0, 6).map((f) => `${f.title}: ${f.desc}`),
        },
        {
          heading: t.sections.faqTitle,
          body: 'Transparent technical answers verified directly against server HTML and HTTP headers.',
          items: t.homeFaqs.map((item) => `${item.q} — ${item.a}`),
        },
      ],
    };
  }

  if (rest.length === 1) {
    const topRoute = rest[0];

    if (topRoute === 'checker') {
      return {
        status: 200,
        locale,
        dir: localeMeta.dir,
        title: `${t.checkerUi.title} – naviseo.org`,
        description: t.checkerUi.subtitle,
        canonicalUrl,
        subPath,
        noindex: false,
        hreflangMode: 'all',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'SoftwareApplication',
              name: `${t.checkerUi.title} – naviseo.org`,
              applicationCategory: 'SEOApplication',
              operatingSystem: 'Web',
              url: canonicalUrl,
              description: t.checkerUi.subtitle,
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
            },
            breadcrumbLd([
              { name: t.nav.home, path: `/${locale}` },
              { name: t.nav.checker, path: `/${locale}/checker` },
            ]),
          ],
        },
        h1: t.checkerUi.title,
        lead: t.checkerUi.subtitle,
        breadcrumbs: [{ label: t.nav.home, href: `/${locale}` }, { label: t.nav.checker }],
        sections: [
          {
            heading: 'What the Live Technical SEO Audit Checks',
            body: 'Evaluates live HTTP status codes, redirect hops, robots.txt, X-Robots-Tag, canonical tags, title & meta lengths, H1–H6 hierarchy, image alt text & CLS attributes, sampled links, JSON-LD schema, and Open Graph previews.',
            items: [
              'Technical SEO (20%): HTTPS, HTTP 200, response timing, viewport, robots.txt',
              'On-Page SEO (25%): Title length, meta description, H1 count, word depth',
              'Indexability (20%): Meta robots, X-Robots-Tag, self-referencing canonicals, html lang',
              'Images & Links (20%): Alt attributes, width/height dimensions, broken link checks',
              'Structured Data & Social (15%): JSON-LD validation, Open Graph, Twitter Card tags',
            ],
          },
          {
            heading: 'HTML vs. Client-Side JavaScript Limitations & Privacy',
            body: 'Checks evaluate server-returned HTML rather than running headless Chrome scripts. Checks blocked by target firewalls are honestly labeled Unverified without inflating or penalizing scores, and raw HTML is never stored.',
          },
        ],
      };
    }

    if (topRoute === 'tools') {
      return {
        status: 200,
        locale,
        dir: localeMeta.dir,
        title: `${t.toolsUi.directoryTitle} | naviseo.org`,
        description: t.toolsUi.directorySubtitle,
        canonicalUrl,
        subPath,
        noindex: false,
        hreflangMode: 'all',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              name: t.toolsUi.directoryTitle,
              description: t.toolsUi.directorySubtitle,
              url: canonicalUrl,
            },
            breadcrumbLd([
              { name: t.nav.home, path: `/${locale}` },
              { name: t.nav.tools, path: `/${locale}/tools` },
            ]),
          ],
        },
        h1: t.toolsUi.directoryTitle,
        lead: t.toolsUi.directorySubtitle,
        breadcrumbs: [{ label: t.nav.home, href: `/${locale}` }, { label: t.nav.tools }],
        sections: [
          {
            heading: `All ${SEO_TOOLS_CATALOG.length} Dedicated Browser-Local & Live Server SEO Tools`,
            body: 'Every tool below runs on its own dedicated URL with worked examples, practical fixes, limitations, and FAQs.',
            links: SEO_TOOLS_CATALOG.map((tool) => ({
              label: `${tool.name} — ${tool.summary}`,
              href: `/${locale}/tools/${tool.id}`,
            })),
          },
        ],
      };
    }

    if (topRoute === 'blog') {
      return {
        status: 200,
        locale,
        dir: localeMeta.dir,
        title: 'SEO Blog & Technical Guides | naviseo.org',
        description: `${BLOG_ARTICLES.length} technical SEO, AEO, and GEO playbooks authored by Naveed Afzal on naviseo.org.`,
        canonicalUrl,
        subPath,
        noindex: false,
        hreflangMode: 'bilingual',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              name: t.sections.blogTitle,
              description: `${BLOG_ARTICLES.length} technical SEO playbooks authored by Naveed Afzal.`,
              url: canonicalUrl,
            },
            breadcrumbLd([
              { name: t.nav.home, path: `/${locale}` },
              { name: t.nav.blog, path: `/${locale}/blog` },
            ]),
          ],
        },
        h1: t.sections.blogTitle,
        lead: t.sections.blogSubtitle,
        breadcrumbs: [{ label: t.nav.home, href: `/${locale}` }, { label: t.nav.blog }],
        sections: [
          {
            heading: `Browse by Topic (${BLOG_CATEGORIES.length} Categories)`,
            body: 'Explore structured tutorials mapped directly to naviseo.org diagnostic tools.',
            links: BLOG_CATEGORIES.map((cat) => ({
              label: locale === 'fr' ? cat.frName : cat.name,
              href: `/${locale}/blog/category/${cat.slug}`,
            })),
          },
          {
            heading: `Featured Technical Guides (${BLOG_ARTICLES.length} Total)`,
            body: 'Each guide contains direct Q&A answers, worked examples, tool checklists, and verified FAQs.',
            links: BLOG_ARTICLES.slice(0, 20).map((a) => ({
              label: locale === 'fr' ? a.frTitle : a.title,
              href: `/${locale}/blog/${a.slug}`,
            })),
          },
        ],
      };
    }

    if (topRoute === 'pricing') {
      return {
        status: 200,
        locale,
        dir: localeMeta.dir,
        title: `${t.pricingUi.title} – €0 (10 Sites), €9.99/mo (100 Sites) & €29/mo Unlimited | naviseo.org`,
        description: t.pricingUi.subtitle,
        canonicalUrl,
        subPath,
        noindex: false,
        hreflangMode: 'all',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebPage',
              name: t.pricingUi.title,
              description: t.pricingUi.subtitle,
              url: canonicalUrl,
            },
            breadcrumbLd([
              { name: t.nav.home, path: `/${locale}` },
              { name: t.nav.pricing, path: `/${locale}/pricing` },
            ]),
          ],
        },
        h1: t.pricingUi.title,
        lead: t.pricingUi.subtitle,
        breadcrumbs: [{ label: t.nav.home, href: `/${locale}` }, { label: t.nav.pricing }],
        sections: [
          {
            heading: 'Transparent Workspace Plans',
            body: 'All live single-page audits, PDF exports, and 31 SEO tools are free. Upgrade workspace storage only when managing larger website portfolios.',
            items: [
              'Free Plan (€0 forever): Up to 10 saved websites, full single-page audits, PDF exports, all 31 SEO tools.',
              'Pro Plan (€9.99/month): Up to 100 saved websites, expanded client dashboard history, all 31 SEO tools.',
              'Unlimited Plan (€29/month): Unlimited saved websites, agency-scale tracking, all 31 SEO tools.',
              'Human-Reviewed Audits (From €99): Manual technical review, developer tickets, and remediation walkthrough by Naveed Afzal.',
            ],
            links: [
              { label: 'Explore Human-Reviewed Consulting Services', href: `/${locale}/services` },
              { label: 'Run a Free SEO Audit Now', href: `/${locale}/checker` },
            ],
          },
        ],
      };
    }

    if (topRoute === 'services') {
      return {
        status: 200,
        locale,
        dir: localeMeta.dir,
        title: 'Professional SEO Services & Technical Audits | naviseo.org',
        description: t.servicesPage.subtitle,
        canonicalUrl,
        subPath,
        noindex: false,
        hreflangMode: 'all',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Service',
              name: 'Technical SEO Audit & Consulting Services – naviseo.org',
              provider: { '@type': 'Person', name: 'Naveed Afzal', url: `${cleanOrigin}/${locale}/about` },
              areaServed: 'Worldwide',
              description: t.servicesPage.subtitle,
            },
            breadcrumbLd([
              { name: t.nav.home, path: `/${locale}` },
              { name: t.nav.services, path: `/${locale}/services` },
            ]),
          ],
        },
        h1: t.servicesPage.headline,
        lead: t.servicesPage.subtitle,
        breadcrumbs: [{ label: t.nav.home, href: `/${locale}` }, { label: t.nav.services }],
        sections: [
          {
            heading: 'Manual Consulting Packages by Naveed Afzal',
            body: 'Honest, verifiable technical SEO audits, developer ticket specifications, and hands-on fixes—never guaranteed ranking promises.',
            items: [
              'Basic SEO Website Review (€99): Homepage + up to 10 key templates reviewed manually with PDF action plan.',
              'Technical SEO Audit (€199): Status codes, redirect chains, sitemaps, canonicals, schema specs, and 30-min walkthrough.',
              'SEO Optimization Package (€299+): Audit plus direct template metadata, JSON-LD, and robots/sitemap updates.',
              'Monthly SEO Consulting (Custom): Staging reviews, migration redirect mapping, and multilingual hreflang advisory.',
            ],
            links: [
              { label: 'Contact Naveed Afzal', href: `/${locale}/contact` },
              { label: 'Compare Workspace Plans', href: `/${locale}/pricing` },
            ],
          },
        ],
      };
    }

    if (topRoute === 'about') {
      return {
        status: 200,
        locale,
        dir: localeMeta.dir,
        title: 'Naveed Afzal — Full Stack Developer & Technical SEO Portfolio | naviseo.org',
        description: t.about.heroBio,
        canonicalUrl,
        subPath,
        noindex: false,
        hreflangMode: 'all',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'ProfilePage',
              mainEntity: {
                '@type': 'Person',
                name: 'Naveed Afzal',
                jobTitle: 'Full Stack Developer, Technical SEO Specialist & Freelance Consultant',
                worksFor: { '@type': 'Organization', name: 'naviseo.org', url: `${cleanOrigin}/` },
                alumniOf: 'Wah Degree College, Pakistan',
                address: { '@type': 'PostalAddress', addressLocality: 'Issy-les-Moulineaux, Paris', addressCountry: 'FR' },
              },
            },
            breadcrumbLd([
              { name: t.nav.home, path: `/${locale}` },
              { name: t.nav.about, path: `/${locale}/about` },
            ]),
          ],
        },
        h1: t.about.heroHeadline,
        lead: `${t.about.heroRole} — ${t.about.heroBio}`,
        breadcrumbs: [{ label: t.nav.home, href: `/${locale}` }, { label: t.nav.about }],
        sections: [
          {
            heading: t.about.experienceHeading,
            body: t.about.experienceDetail,
            items: [
              'Education: ' + t.about.educationDetail,
              'Flagship Platforms: naviseo.org, 2QRCode (https://2qrcode.com), FixPDF (https://fixpdf.org/make)',
              'Engineering Principles: Verifiable evidence only, open HTML/W3C/Schema.org standards, zero fake metrics, browser-local privacy.',
            ],
          },
          {
            heading: 'Audit Methodology, Limitations & Data Handling',
            body: 'Live checks score HTML and HTTP headers across 5 weighted categories, label unreachable checks transparently as Unverified, and never store raw target HTML on disk.',
          },
        ],
      };
    }

    if (topRoute === 'contact') {
      return {
        status: 200,
        locale,
        dir: localeMeta.dir,
        title: `${t.contactUi.title} – naviseo.org`,
        description: t.contactUi.subtitle,
        canonicalUrl,
        subPath,
        noindex: false,
        hreflangMode: 'all',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'ContactPage',
              name: `${t.contactUi.title} | naviseo.org`,
              description: t.contactUi.subtitle,
              url: canonicalUrl,
            },
            breadcrumbLd([
              { name: t.nav.home, path: `/${locale}` },
              { name: t.nav.contact, path: `/${locale}/contact` },
            ]),
          ],
        },
        h1: t.contactUi.title,
        lead: t.contactUi.subtitle,
        breadcrumbs: [{ label: t.nav.home, href: `/${locale}` }, { label: t.nav.contact }],
        sections: [
          {
            heading: t.contactUi.channelsTitle,
            body: `${t.contactUi.consultantLabel}: Naveed Afzal · Issy-les-Moulineaux, Paris · Email: contact@naviseo.org`,
            items: [
              `${t.contactUi.responseLabel}: ${t.contactUi.responseValue}`,
              'Direct enquiries can specify website URL, platform stack, and migration/audit scope.',
            ],
          },
        ],
      };
    }

    if (topRoute === 'faq') {
      const faqs = [
        ...t.homeFaqs,
        {
          q: 'Which languages are supported on naviseo.org?',
          a: `naviseo.org supports ${SUPPORTED_LOCALES.length} languages with country flags and instant switching, including full right-to-left (RTL) layout rendering for Arabic and Urdu.`,
        },
      ];
      return {
        status: 200,
        locale,
        dir: localeMeta.dir,
        title: `${t.sections.faqTitle} | naviseo.org`,
        description: 'Answers to common questions about naviseo.org technical SEO audits, scoring calculations, dedicated tool URLs, broken links, and privacy.',
        canonicalUrl,
        subPath,
        noindex: false,
        hreflangMode: 'all',
        jsonLd: {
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
            breadcrumbLd([
              { name: t.nav.home, path: `/${locale}` },
              { name: t.nav.faq, path: `/${locale}/faq` },
            ]),
          ],
        },
        h1: t.sections.faqTitle,
        lead: 'Transparent technical answers about live HTML inspection, Unverified checks, and workspace pricing.',
        breadcrumbs: [{ label: t.nav.home, href: `/${locale}` }, { label: t.nav.faq }],
        sections: [
          {
            heading: 'Frequently Asked Questions',
            body: 'Clear technical documentation for website owners, SEOs, and developers.',
            items: faqs.map((item) => `${item.q} — ${item.a}`),
          },
        ],
      };
    }

    if (topRoute === 'privacy' || topRoute === 'terms' || topRoute === 'cookies' || topRoute === 'disclaimer') {
      const legalTitleMap = {
        privacy: t.footer.privacy,
        terms: t.footer.terms,
        cookies: t.footer.cookies,
        disclaimer: t.footer.disclaimer,
      };
      const legalBodyMap = {
        privacy:
          'naviseo.org inspects public URLs on demand without storing raw page HTML. Browser-local SEO tools execute strictly in client memory.',
        terms:
          'Submit only public websites you own or are authorized to inspect. Workspace plans: Free (10 sites, €0), Pro (100 sites, €9.99/mo), Unlimited (€29/mo).',
        cookies:
          'naviseo.org operates without invasive tracking cookies. Anonymous audit history uses browser localStorage and can be cleared at any time.',
        disclaimer:
          'Technical audit scores measure adherence to HTML, indexability, and Schema.org standards and do not guarantee search rankings or traffic.',
      };
      const legalTitle = legalTitleMap[topRoute];
      const legalDesc = legalBodyMap[topRoute];
      return {
        status: 200,
        locale,
        dir: localeMeta.dir,
        title: `${legalTitle} | naviseo.org`,
        description: legalDesc,
        canonicalUrl: `${cleanOrigin}/en/${topRoute}`,
        subPath,
        noindex: false,
        hreflangMode: 'en-only',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            { '@type': 'WebPage', name: `${legalTitle} | naviseo.org`, url: `${cleanOrigin}/en/${topRoute}` },
            breadcrumbLd([
              { name: t.nav.home, path: `/${locale}` },
              { name: legalTitle, path: `/en/${topRoute}` },
            ]),
          ],
        },
        h1: legalTitle,
        lead: legalDesc,
        breadcrumbs: [{ label: t.nav.home, href: `/${locale}` }, { label: legalTitle }],
        sections: [{ heading: legalTitle, body: legalDesc }],
      };
    }

    if (topRoute === 'audit' || topRoute === 'dashboard') {
      return {
        status: 200,
        locale,
        dir: localeMeta.dir,
        title: topRoute === 'dashboard' ? `${t.dashboardUi.title} | naviseo.org` : 'Audit Report | naviseo.org',
        description:
          topRoute === 'dashboard'
            ? t.dashboardUi.subtitle
            : 'Live technical SEO audit scorecard generated on naviseo.org.',
        canonicalUrl: null,
        subPath,
        noindex: true,
        hreflangMode: 'none',
        jsonLd: null,
        h1: topRoute === 'dashboard' ? t.dashboardUi.title : 'Live SEO Audit Report',
        lead:
          topRoute === 'dashboard'
            ? t.dashboardUi.subtitle
            : 'Weighted technical, on-page, indexability, link, and structured data results.',
        breadcrumbs: [{ label: t.nav.home, href: `/${locale}` }, { label: topRoute === 'dashboard' ? t.nav.dashboard : 'Audit' }],
        sections: [{ heading: 'Private / Session Workspace', body: 'This workspace view is intentionally excluded from search engine indexing (noindex, nofollow).' }],
      };
    }
  }

  // Fallback for any unknown route -> genuine HTTP 404 + noindex + clear 404 HTML
  return {
    status: 404,
    locale,
    dir: localeMeta.dir,
    title: '404 – Page Not Found | naviseo.org',
    description: 'The requested page could not be found on naviseo.org.',
    canonicalUrl: null,
    subPath: '',
    noindex: true,
    hreflangMode: 'none',
    jsonLd: null,
    h1: '404 — Page Not Found',
    lead: 'The page you requested does not exist or may have moved.',
    breadcrumbs: [{ label: t.nav.home, href: `/${locale}` }, { label: '404 Not Found' }],
    sections: [
      {
        heading: 'Explore Verified Platform Pages',
        body: 'Return to the homepage, launch the live SEO checker, or pick any of the 31 dedicated SEO tools.',
        links: [
          { label: t.nav.home, href: `/${locale}` },
          { label: t.nav.checker, href: `/${locale}/checker` },
          { label: t.nav.tools, href: `/${locale}/tools` },
          { label: t.nav.blog, href: `/${locale}/blog` },
        ],
      },
    ],
  };
}

function buildHreflangHtml(payload: RouteSeoPayload, cleanOrigin: string): string {
  if (payload.hreflangMode === 'none' || payload.noindex) {
    return '';
  }
  const suffix = payload.subPath ? `/${payload.subPath}` : '';
  if (payload.hreflangMode === 'en-only') {
    return `    <link rel="alternate" hreflang="en" href="${escapeHtml(`${cleanOrigin}/en${suffix}`)}" data-seo-inspector="true" />\n`;
  }
  const targetLocales =
    payload.hreflangMode === 'bilingual'
      ? SUPPORTED_LOCALES.filter((l) => l.code === 'en' || l.code === 'fr')
      : SUPPORTED_LOCALES;

  const links = targetLocales.map(
    (loc) =>
      `    <link rel="alternate" hreflang="${loc.code}" href="${escapeHtml(`${cleanOrigin}/${loc.code}${suffix}`)}" data-seo-inspector="true" />`
  );
  links.push(
    `    <link rel="alternate" hreflang="x-default" href="${escapeHtml(`${cleanOrigin}/en${suffix}`)}" data-seo-inspector="true" />`
  );
  return links.join('\n') + '\n';
}

export function resolveRouteSeoResult(baseHtml: string, pathname: string, origin: string): RouteSeoResult {
  const payload = buildRouteSeoPayload(pathname, origin);
  const cleanOrigin = origin.replace(/\/$/, '');
  const escapedTitle = escapeHtml(payload.title);
  const escapedDesc = escapeHtml(payload.description);
  const ogImage = escapeHtml(`${cleanOrigin}/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png`);
  const ogUrl = escapeHtml(payload.canonicalUrl || `${cleanOrigin}${pathname === '/' ? '/' : pathname.replace(/\/+$/, '')}`);

  let out = baseHtml;

  // Replace root html attributes
  out = out.replace(/<html\b[^>]*>/i, `<html lang="${payload.locale}" dir="${payload.dir}">`);

  // Strip hardcoded root hreflang & robots tags before injecting route-accurate tags
  out = out.replace(/^\s*<link\s+rel="alternate"\s+hreflang="[^"]+"\s+[^>]*\/?>\r?\n?/gim, '');
  out = out.replace(/^\s*<meta\s+name="robots"\s+[^>]*\/?>\r?\n?/gim, '');

  // Replace head metadata cleanly
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapedTitle}</title>`);
  out = out.replace(
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta name="description" content="${escapedDesc}" />`
  );

  // Replace or remove canonical link
  if (payload.canonicalUrl) {
    const escapedCanonical = escapeHtml(payload.canonicalUrl);
    if (/<link\s+rel="canonical"[\s\S]*?\/>/i.test(out)) {
      out = out.replace(
        /<link\s+rel="canonical"[\s\S]*?\/>/i,
        `<link rel="canonical" href="${escapedCanonical}" />`
      );
    } else {
      out = out.replace(/<\/head>/i, `    <link rel="canonical" href="${escapedCanonical}" />\n  </head>`);
    }
  } else {
    out = out.replace(/^\s*<link\s+rel="canonical"[\s\S]*?\/>\r?\n?/gim, '');
  }

  out = out.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/i,
    `<meta property="og:title" content="${escapedTitle}" />`
  );
  out = out.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/i,
    `<meta property="og:description" content="${escapedDesc}" />`
  );
  out = out.replace(
    /<meta\s+property="og:url"[\s\S]*?\/>/i,
    `<meta property="og:url" content="${ogUrl}" />`
  );
  out = out.replace(
    /<meta\s+property="og:image"[\s\S]*?\/>/i,
    `<meta property="og:image" content="${ogImage}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
    `<meta name="twitter:title" content="${escapedTitle}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
    `<meta name="twitter:description" content="${escapedDesc}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:image"[\s\S]*?\/>/i,
    `<meta name="twitter:image" content="${ogImage}" />`
  );

  // Inject explicit robots directive and route-accurate hreflang tags
  const robotsTag = `    <meta name="robots" content="${payload.noindex ? 'noindex, nofollow' : 'index, follow'}" />\n`;
  const hreflangTags = buildHreflangHtml(payload, cleanOrigin);
  out = out.replace(/<\/head>/i, `${robotsTag}${hreflangTags}  </head>`);

  // Update or remove JSON-LD block
  if (payload.jsonLd && !payload.noindex) {
    const ldTag = `<script type="application/ld+json" data-seo-inspector-ld="true">${JSON.stringify(payload.jsonLd)}</script>`;
    if (/<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/i.test(out)) {
      out = out.replace(/<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/i, ldTag);
    } else {
      out = out.replace(/<\/head>/i, `    ${ldTag}\n  </head>`);
    }
  } else {
    out = out.replace(/^\s*<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\r?\n?/gim, '');
  }

  // Inject route-accurate semantic fallback inside #root
  const breadcrumbHtml =
    payload.breadcrumbs.length > 0
      ? `<nav aria-label="Breadcrumb" class="mb-4 text-xs text-[#6B442A]">${payload.breadcrumbs
          .map((b) => (b.href ? `<a href="${escapeHtml(b.href)}">${escapeHtml(b.label)}</a>` : `<span>${escapeHtml(b.label)}</span>`))
          .join(' / ')}</nav>`
      : '';

  const sectionHtml = payload.sections
    .map((sec) => {
      const listHtml =
        sec.items && sec.items.length > 0
          ? `<ul class="mt-2 list-disc list-inside space-y-1 text-sm">${sec.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
          : '';
      const linksHtml =
        sec.links && sec.links.length > 0
          ? `<ul class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">${sec.links
              .map((l) => `<li><a href="${escapeHtml(l.href)}" class="underline text-[#6B442A]">${escapeHtml(l.label)}</a></li>`)
              .join('')}</ul>`
          : '';
      return `<section class="mt-8"><h2 class="text-xl font-bold text-[#2A1A10]">${escapeHtml(sec.heading)}</h2><p class="mt-2 text-sm text-[#5C4332]">${escapeHtml(sec.body)}</p>${listHtml}${linksHtml}</section>`;
    })
    .join('\n');

  const routeRootHtml = `<div id="root">
      <header class="border-b border-[#E5D5BE] bg-[#FFFDF8] px-6 py-4">
        <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <a href="/${payload.locale}">
            <img src="/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png" alt="naviseo.org SEO platform logo" width="600" height="220" class="h-10 w-auto rounded-md" />
          </a>
          <nav aria-label="Primary Navigation" class="flex flex-wrap gap-5 text-sm font-semibold text-[#4A2C1D]">
            <a href="/${payload.locale}/checker">SEO Checker</a>
            <a href="/${payload.locale}/tools">SEO Tools</a>
            <a href="/${payload.locale}/blog">Blog</a>
            <a href="/${payload.locale}/pricing">Pricing</a>
            <a href="/${payload.locale}/services">Services</a>
            <a href="/${payload.locale}/about">About</a>
            <a href="/${payload.locale}/contact">Contact</a>
          </nav>
        </div>
      </header>
      <main class="mx-auto max-w-5xl px-6 py-12">
        ${breadcrumbHtml}
        <h1 class="text-3xl font-bold text-[#2A1A10]">${escapeHtml(payload.h1)}</h1>
        <p class="mt-3 text-base text-[#5C4332]">${escapeHtml(payload.lead)}</p>
        ${sectionHtml}
        <img src="/assets/aistudio/Portrait_professionnel_au_bureau_parisien_2e8850fa.png" alt="Naveed Afzal, Technical SEO Architect in Paris" width="600" height="340" class="mt-8 rounded-lg" />
      </main>
      <footer class="border-t border-[#E5D5BE] px-6 py-8 text-sm text-[#6B442A]">
        <div class="mx-auto flex max-w-6xl flex-wrap gap-5">
          <a href="/${payload.locale}/faq">FAQ</a>
          <a href="/en/privacy">Privacy Policy</a>
          <a href="/en/terms">Terms &amp; Conditions</a>
          <a href="/en/cookies">Cookie Policy</a>
          <a href="/en/disclaimer">Disclaimer</a>
          <a href="/sitemap.xml">XML Sitemap</a>
          <a href="/robots.txt">robots.txt</a>
          <a href="/llms.txt">llms.txt</a>
        </div>
      </footer>
    </div>`;

  // Replace entire #root container cleanly in both dev (before module script) and prod (before </body>)
  out = out.replace(
    /<div id="root">[\s\S]*<\/div>(?=\s*(?:<script\s+type="module"|<\/body>))/i,
    routeRootHtml
  );

  return {
    status: payload.status,
    indexable: !payload.noindex && payload.status === 200,
    canonicalUrl: ogUrl,
    html: out,
  };
}

export function renderSeoHtmlShell(baseHtml: string, pathname: string, origin: string): string {
  return resolveRouteSeoResult(baseHtml, pathname, origin).html;
}
