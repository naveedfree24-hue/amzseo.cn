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

interface RouteSection {
  heading: string;
  body: string;
  paragraphs?: string[];
  image?: { src: string; alt: string; caption?: string };
  items?: string[];
  codeExample?: string;
  tableData?: { caption?: string; headers: string[]; rows: string[][] };
  links?: Array<{ label: string; href: string }>;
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
  robotsDirective: 'index, follow' | 'noindex, follow' | 'noindex, nofollow';
  hreflangMode: 'en-only' | 'none';
  jsonLd: Record<string, unknown> | null;
  h1: string;
  lead: string;
  heroImage?: { src: string; alt: string };
  breadcrumbs: Array<{ label: string; href?: string }>;
  sections: RouteSection[];
}

function buildRouteSeoPayload(pathname: string, origin: string): RouteSeoPayload {
  const cleanOrigin = origin.replace(/\/$/, '');
  const segments = pathname.split('/').filter(Boolean);

  // Root URL `/` — single canonical English homepage
  if (segments.length === 0) {
    const t = getTranslations('en');
    const featuredGuides = BLOG_ARTICLES.filter((a) => a.popular || a.featured).slice(0, 12);
    return {
      status: 200,
      locale: 'en',
      dir: 'ltr',
      title: 'Free SEO Checker & 44 SEO Tools | Naviseo',
      description: t.hero.subheadline,
      canonicalUrl: `${cleanOrigin}/`,
      subPath: '',
      noindex: false,
      robotsDirective: 'index, follow',
      hreflangMode: 'en-only',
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
      h1: t.hero.headline,
      lead: t.hero.subheadline,
      heroImage: {
        src: '/assets/aistudio/Portrait_professionnel_au_bureau_parisien_2e8850fa.png',
        alt: 'Naveed Afzal, Paris-based Full Stack Developer and Technical SEO Architect',
      },
      breadcrumbs: [{ label: t.nav.home }],
      sections: [
        {
          heading: t.sections.toolsTitle,
          body: t.sections.toolsSubtitle,
          links: SEO_TOOLS_CATALOG.map((item) => ({
            label: `${item.name} — ${item.summary}`,
            href: `/en/tools/${item.id}`,
          })),
        },
        {
          heading: t.sections.featuresTitle,
          body: t.sections.featuresSubtitle,
          items: t.homeFeatures.map((f) => `${f.title}: ${f.desc}`),
        },
        {
          heading: t.sections.howItWorksTitle,
          body: 'Five transparent diagnostic steps built on server-fetched HTML, W3C validation, and Schema.org standards.',
          items: t.homeSteps.map((s) => `${s.title}: ${s.desc}`),
        },
        {
          heading: t.sections.blogTitle,
          body: t.sections.blogSubtitle,
          links: featuredGuides.map((g) => ({
            label: g.title,
            href: `/en/blog/${g.slug}`,
          })),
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
      robotsDirective: 'noindex, nofollow',
      hreflangMode: 'none',
      jsonLd: null,
      h1: '404 — Page Not Found',
      lead: 'The URL you requested does not match an active page on naviseo.org.',
      breadcrumbs: [{ label: 'Home', href: '/' }, { label: '404 Not Found' }],
      sections: [
        {
          heading: 'Where to Go Next',
          body: `Use the links below to launch our free technical SEO checker, browse ${SEO_TOOLS_CATALOG.length} dedicated SEO tools (${SEO_TOOLS_CATALOG.length + 1} total), or read ${BLOG_ARTICLES.length} technical SEO guides.`,
          links: [
            { label: 'Homepage (naviseo.org)', href: '/' },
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
  const homeHref = locale === 'en' ? '/' : `/${locale}`;
  const isFallbackLocale = locale !== 'en';
  const canonicalUrl = isFallbackLocale
    ? null
    : rest.length === 0
      ? `${cleanOrigin}/`
      : `${cleanOrigin}/en/${subPath}`;
  const publicRobots: RouteSeoPayload['robotsDirective'] = isFallbackLocale
    ? 'noindex, follow'
    : 'index, follow';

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
        noindex: isFallbackLocale,
        robotsDirective: publicRobots,
        hreflangMode: isFallbackLocale ? 'none' : 'en-only',
        jsonLd: isFallbackLocale
          ? null
          : {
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
                  author: { '@type': 'Person', name: 'Naveed Afzal', url: `${cleanOrigin}/en/about` },
                },
                breadcrumbLd([
                  { name: t.nav.home, path: '/' },
                  { name: t.nav.tools, path: '/en/tools' },
                  { name: tool.name, path: `/en/tools/${tool.id}` },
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
          { label: t.nav.home, href: homeHref },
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
            heading: t.toolsUi.specsTitle,
            body: `Verified technical benchmarks and editorial thresholds for ${tool.name}.`,
            tableData: {
              caption: `${tool.name} Specifications`,
              headers: ['Metric', 'Target / Spec', 'Engineering Notes'],
              rows: tool.specsTable.map((row) => [row.metric, row.target, row.notes]),
            },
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
              ...companions.map((c) => ({ label: c.name, href: `/en/tools/${c.id}` })),
              ...guides.map((g) => ({
                label: g.title,
                href: `/en/blog/${g.slug}`,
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
      const otherCats = BLOG_CATEGORIES.filter((c) => c.slug !== category.slug).slice(0, 6);
      return {
        status: 200,
        locale,
        dir: localeMeta.dir,
        title: `${category.name} Guides | naviseo.org`,
        description: category.description,
        canonicalUrl,
        subPath,
        noindex: isFallbackLocale,
        robotsDirective: publicRobots,
        hreflangMode: isFallbackLocale ? 'none' : 'en-only',
        jsonLd: isFallbackLocale
          ? null
          : {
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'CollectionPage',
                  name: category.name,
                  description: category.description,
                  url: canonicalUrl,
                },
                breadcrumbLd([
                  { name: t.nav.home, path: '/' },
                  { name: t.nav.blog, path: '/en/blog' },
                  { name: category.name, path: `/en/blog/category/${category.slug}` },
                ]),
              ],
            },
        h1: `${catName} — Technical SEO Guides`,
        lead: category.description,
        breadcrumbs: [
          { label: t.nav.home, href: homeHref },
          { label: t.nav.blog, href: `/${locale}/blog` },
          { label: catName },
        ],
        sections: [
          {
            heading: `Published Guides in ${catName} (${catArticles.length})`,
            body: `Browse practical workflows, checklists, and verifiable tool references inside ${catName}.`,
            links: catArticles.map((a) => ({
              label: locale === 'fr' ? a.frTitle : a.title,
              href: `/en/blog/${a.slug}`,
            })),
          },
          {
            heading: 'Explore Other SEO Guide Categories & Free Tools',
            body: 'Continue exploring related technical SEO topics or test your pages with our live diagnostic suite.',
            links: [
              ...otherCats.map((c) => ({ label: `${c.name} Guides`, href: `/en/blog/category/${c.slug}` })),
              { label: 'Free SEO Checker', href: '/en/checker' },
              { label: 'All 44 Dedicated SEO Tools', href: '/en/tools' },
            ],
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
      const relatedTools = article.relatedToolIds
        .map((id) => SEO_TOOLS_CATALOG.find((tool) => tool.id === id))
        .filter((tool): tool is NonNullable<typeof tool> => Boolean(tool));
      const relatedArticles = article.relatedArticleSlugs
        .map((slug) => BLOG_ARTICLES.find((a) => a.slug === slug))
        .filter((a): a is NonNullable<typeof a> => Boolean(a));

      return {
        status: 200,
        locale,
        dir: localeMeta.dir,
        title: rawMetaTitle.includes('naviseo.org') ? rawMetaTitle : `${rawMetaTitle} | naviseo.org`,
        description: descText,
        canonicalUrl,
        subPath,
        noindex: isFallbackLocale,
        robotsDirective: publicRobots,
        hreflangMode: isFallbackLocale ? 'none' : 'en-only',
        jsonLd: isFallbackLocale
          ? null
          : {
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'Article',
                  headline: article.title,
                  description: article.metaDescription,
                  datePublished: article.publishedAt,
                  dateModified: article.updatedAt,
                  mainEntityOfPage: canonicalUrl,
                  ...(article.coverImage && article.coverImage.startsWith('/assets/')
                    ? { image: `${cleanOrigin}${article.coverImage}` }
                    : {}),
                  author: { '@type': 'Person', name: article.author.name, url: `${cleanOrigin}/en/about` },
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
                  { name: t.nav.home, path: '/' },
                  { name: t.nav.blog, path: '/en/blog' },
                  { name: article.title, path: `/en/blog/${article.slug}` },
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
        lead: `${descText} Authored by ${article.author.name} · Updated ${article.updatedAt} · ${article.readingTimeMinutes} min read.`,
        heroImage:
          article.coverImage && article.coverImage.startsWith('/assets/')
            ? { src: article.coverImage, alt: article.title }
            : undefined,
        breadcrumbs: [
          { label: t.nav.home, href: homeHref },
          { label: t.nav.blog, href: `/${locale}/blog` },
          { label: titleText },
        ],
        sections: [
          ...article.sections.map((sec) => ({
            heading: sec.heading,
            body: sec.directAnswer || sec.paragraphs[0] || '',
            paragraphs: sec.directAnswer ? sec.paragraphs : sec.paragraphs.slice(1),
            image: sec.image && sec.image.src.startsWith('/assets/') ? sec.image : undefined,
            items: sec.checklist,
            tableData: sec.tableData,
            codeExample: sec.codeExample,
          })),
          ...(article.plusPoint
            ? [
                {
                  heading: `Pro Tip: ${article.plusPoint.title}`,
                  body: article.plusPoint.insight,
                  paragraphs: [`Next Step: ${article.plusPoint.actionTip}`],
                },
              ]
            : []),
          {
            heading: 'Frequently Asked Questions, Tools & Further Reading',
            body: descText,
            items: article.faqs.map((f) => `${f.question} — ${f.answer}`),
            links: [
              ...relatedTools.map((tool) => ({
                label: `Tool: ${tool.name}`,
                href: `/en/tools/${tool.id}`,
              })),
              ...relatedArticles.map((rel) => ({
                label: `Guide: ${rel.title}`,
                href: `/en/blog/${rel.slug}`,
              })),
              ...(article.externalSources || []).map((ext) => ({
                label: `Reference: ${ext.label}`,
                href: ext.url,
              })),
            ],
          },
        ],
      };
    }
  }

  // 4. Locale Root `/:locale` (e.g. `/fr`, `/es`, `/de`... non-English marked noindex, follow; `/en` canonicalizes to `/`)
  if (rest.length === 0) {
    const featuredGuides = BLOG_ARTICLES.filter((a) => a.popular || a.featured).slice(0, 12);
    return {
      status: 200,
      locale,
      dir: localeMeta.dir,
      title:
        locale === 'en'
          ? 'Free SEO Checker & 44 SEO Tools | Naviseo'
          : `${localeMeta.nativeName}: ${t.hero.headline} | Naviseo`,
      description: t.hero.subheadline,
      canonicalUrl,
      subPath: '',
      noindex: isFallbackLocale,
      robotsDirective: publicRobots,
      hreflangMode: isFallbackLocale ? 'none' : 'en-only',
      jsonLd: isFallbackLocale
        ? null
        : {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Organization',
                '@id': `${cleanOrigin}/#organization`,
                name: 'naviseo.org',
                url: `${cleanOrigin}/`,
                logo: `${cleanOrigin}/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png`,
                founder: { '@type': 'Person', name: 'Naveed Afzal', url: `${cleanOrigin}/en/about` },
              },
              {
                '@type': 'WebSite',
                '@id': `${cleanOrigin}/#website`,
                name: 'naviseo.org',
                url: `${cleanOrigin}/`,
                inLanguage: 'en',
                publisher: { '@id': `${cleanOrigin}/#organization` },
              },
            ],
          },
      h1: t.hero.headline,
      lead: t.hero.subheadline,
      heroImage: {
        src: '/assets/aistudio/Portrait_professionnel_au_bureau_parisien_2e8850fa.png',
        alt: 'Naveed Afzal, Technical SEO Architect in Paris',
      },
      breadcrumbs: [{ label: t.nav.home }],
      sections: [
        {
          heading: t.sections.toolsTitle,
          body: t.sections.toolsSubtitle,
          links: SEO_TOOLS_CATALOG.map((item) => ({
            label: item.name,
            href: `/en/tools/${item.id}`,
          })),
        },
        {
          heading: t.sections.featuresTitle,
          body: t.sections.featuresSubtitle,
          items: t.homeFeatures.map((f) => `${f.title}: ${f.desc}`),
        },
        {
          heading: t.sections.blogTitle,
          body: t.sections.blogSubtitle,
          links: featuredGuides.map((g) => ({
            label: g.title,
            href: `/en/blog/${g.slug}`,
          })),
        },
        {
          heading: t.sections.faqTitle,
          body: 'Transparent technical answers verified directly against server HTML and HTTP headers.',
          items: t.homeFaqs.map((item) => `${item.q} — ${item.a}`),
        },
      ],
    };
  }

  // 5. Exact Top-Level Known Routes (rest.length === 1)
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
        noindex: isFallbackLocale,
        robotsDirective: publicRobots,
        hreflangMode: isFallbackLocale ? 'none' : 'en-only',
        jsonLd: isFallbackLocale
          ? null
          : {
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
                  { name: t.nav.home, path: '/' },
                  { name: t.nav.checker, path: '/en/checker' },
                ]),
              ],
            },
        h1: t.checkerUi.title,
        lead: t.checkerUi.subtitle,
        breadcrumbs: [{ label: t.nav.home, href: homeHref }, { label: t.nav.checker }],
        sections: [
          {
            heading: 'What the Live Technical SEO Audit Checks',
            body: 'Evaluates live HTTP status codes, redirect hops, robots.txt, X-Robots-Tag, canonical tags, title & meta lengths, H1–H6 hierarchy, image alt text & CLS attributes, sampled links, JSON-LD schema, and Open Graph previews.',
            items: [
              'Technical SEO (20%): HTTPS, HTTP 200, response timing, viewport, robots.txt',
              'On-Page SEO (25%): Title tags, meta descriptions, H1 uniqueness, visible word depth',
              'Indexability (20%): Meta robots, X-Robots-Tag, self-referencing canonicals, html lang',
              'Images & Links (20%): Alt attributes, width/height dimensions, broken link checks',
              'Structured Data & Social (15%): JSON-LD validation, Open Graph, Twitter Card tags',
            ],
            links: [
              { label: 'Explore 44 Dedicated SEO Tools', href: '/en/tools' },
              { label: 'Read How to Run a Complete Page Audit', href: '/en/blog/free-seo-checker-complete-page-audit-guide' },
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
        noindex: isFallbackLocale,
        robotsDirective: publicRobots,
        hreflangMode: isFallbackLocale ? 'none' : 'en-only',
        jsonLd: isFallbackLocale
          ? null
          : {
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'CollectionPage',
                  name: t.toolsUi.directoryTitle,
                  description: t.toolsUi.directorySubtitle,
                  url: canonicalUrl,
                },
                breadcrumbLd([
                  { name: t.nav.home, path: '/' },
                  { name: t.nav.tools, path: '/en/tools' },
                ]),
              ],
            },
        h1: t.toolsUi.directoryTitle,
        lead: t.toolsUi.directorySubtitle,
        breadcrumbs: [{ label: t.nav.home, href: homeHref }, { label: t.nav.tools }],
        sections: [
          {
            heading: `All ${SEO_TOOLS_CATALOG.length} Dedicated Browser-Local & Live Server SEO Tools`,
            body: 'Every tool below runs on its own dedicated URL with worked examples, practical fixes, limitations, and FAQs.',
            links: SEO_TOOLS_CATALOG.map((tool) => ({
              label: `${tool.name} — ${tool.summary}`,
              href: `/en/tools/${tool.id}`,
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
        noindex: isFallbackLocale,
        robotsDirective: publicRobots,
        hreflangMode: isFallbackLocale ? 'none' : 'en-only',
        jsonLd: isFallbackLocale
          ? null
          : {
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'CollectionPage',
                  name: t.sections.blogTitle,
                  description: `${BLOG_ARTICLES.length} technical SEO playbooks authored by Naveed Afzal.`,
                  url: canonicalUrl,
                },
                breadcrumbLd([
                  { name: t.nav.home, path: '/' },
                  { name: t.nav.blog, path: '/en/blog' },
                ]),
              ],
            },
        h1: t.sections.blogTitle,
        lead: t.sections.blogSubtitle,
        breadcrumbs: [{ label: t.nav.home, href: homeHref }, { label: t.nav.blog }],
        sections: [
          {
            heading: `Browse by Topic (${BLOG_CATEGORIES.length} Categories)`,
            body: 'Explore structured tutorials mapped directly to naviseo.org diagnostic tools.',
            links: BLOG_CATEGORIES.map((cat) => ({
              label: locale === 'fr' ? cat.frName : cat.name,
              href: `/en/blog/category/${cat.slug}`,
            })),
          },
          {
            heading: `All Technical Guides (${BLOG_ARTICLES.length} Total)`,
            body: 'Each guide contains direct Q&A answers, worked examples, tool checklists, and verified FAQs.',
            links: BLOG_ARTICLES.map((a) => ({
              label: locale === 'fr' ? a.frTitle : a.title,
              href: `/en/blog/${a.slug}`,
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
        noindex: isFallbackLocale,
        robotsDirective: publicRobots,
        hreflangMode: isFallbackLocale ? 'none' : 'en-only',
        jsonLd: isFallbackLocale
          ? null
          : {
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'WebPage',
                  name: t.pricingUi.title,
                  description: t.pricingUi.subtitle,
                  url: canonicalUrl,
                },
                breadcrumbLd([
                  { name: t.nav.home, path: '/' },
                  { name: t.nav.pricing, path: '/en/pricing' },
                ]),
              ],
            },
        h1: t.pricingUi.title,
        lead: t.pricingUi.subtitle,
        breadcrumbs: [{ label: t.nav.home, href: homeHref }, { label: t.nav.pricing }],
        sections: [
          {
            heading: 'Transparent Workspace Plans',
            body: 'All live single-page audits, PDF exports, and 44 SEO tools are free. Upgrade workspace storage only when managing larger website portfolios.',
            items: [
              'Free Plan (€0 forever): Up to 10 saved websites, full single-page audits, PDF exports, all 44 SEO tools.',
              'Pro Plan (€9.99/month): Up to 100 saved websites, expanded client dashboard history, all 44 SEO tools.',
              'Unlimited Plan (€29/month): Unlimited saved websites, agency-scale tracking, all 44 SEO tools.',
              'Human-Reviewed Audits (From €99): Manual technical review, developer tickets, and remediation walkthrough by Naveed Afzal.',
            ],
            links: [
              { label: 'Explore Human-Reviewed Consulting Services', href: '/en/services' },
              { label: 'Run a Free SEO Audit Now', href: '/en/checker' },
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
        noindex: isFallbackLocale,
        robotsDirective: publicRobots,
        hreflangMode: isFallbackLocale ? 'none' : 'en-only',
        jsonLd: isFallbackLocale
          ? null
          : {
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'Service',
                  name: 'Technical SEO Audit & Consulting Services – naviseo.org',
                  provider: { '@type': 'Person', name: 'Naveed Afzal', url: `${cleanOrigin}/en/about` },
                  areaServed: 'Worldwide',
                  description: t.servicesPage.subtitle,
                },
                breadcrumbLd([
                  { name: t.nav.home, path: '/' },
                  { name: t.nav.services, path: '/en/services' },
                ]),
              ],
            },
        h1: t.servicesPage.headline,
        lead: t.servicesPage.subtitle,
        breadcrumbs: [{ label: t.nav.home, href: homeHref }, { label: t.nav.services }],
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
              { label: 'Contact Naveed Afzal', href: '/en/contact' },
              { label: 'Compare Workspace Plans', href: '/en/pricing' },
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
        title: 'About Naveed Afzal — 15 Years Computer Skills & Languages | naviseo.org',
        description: t.about.heroBio,
        canonicalUrl,
        subPath,
        noindex: isFallbackLocale,
        robotsDirective: publicRobots,
        hreflangMode: isFallbackLocale ? 'none' : 'en-only',
        jsonLd: isFallbackLocale
          ? null
          : {
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'ProfilePage',
                  mainEntity: {
                    '@type': 'Person',
                    name: 'Naveed Afzal',
                    jobTitle: t.about.heroRole,
                    worksFor: { '@type': 'Organization', name: 'naviseo.org', url: `${cleanOrigin}/` },
                    knowsLanguage: ['French', 'English', 'Italian', 'Urdu', 'Punjabi', 'Turkish'],
                  },
                },
                breadcrumbLd([
                  { name: t.nav.home, path: '/' },
                  { name: t.nav.about, path: '/en/about' },
                ]),
              ],
            },
        h1: t.about.heroHeadline,
        lead: `${t.about.heroRole} — ${t.about.heroBio}`,
        heroImage: {
          src: '/assets/aistudio/Portrait_professionnel_au_bureau_parisien_2e8850fa.png',
          alt: 'Naveed Afzal — naviseo.org',
        },
        breadcrumbs: [{ label: t.nav.home, href: homeHref }, { label: t.nav.about }],
        sections: [
          {
            heading: t.about.skillsHeading,
            body: t.about.experienceDetail,
            items: [
              'JavaScript (JS), Python, CSS / HTML, React / Next.js, WordPress',
              'SEO & Digital Marketing, Analytics & Data, Project Management, UI/UX Design',
            ],
          },
          {
            heading: t.about.languagesHeading,
            body: 'Communication and support available across six spoken languages.',
            items: ['French (Fluent)', 'English (Fluent)', 'Italian (Fluent)', 'Urdu (Native)', 'Punjabi (Native)', 'Turkish (Conversational)'],
            links: [
              { label: 'Run a Free Website SEO Audit', href: '/en/checker' },
              { label: `Browse All ${BLOG_ARTICLES.length} Technical SEO Guides`, href: '/en/blog' },
            ],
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
        noindex: isFallbackLocale,
        robotsDirective: publicRobots,
        hreflangMode: isFallbackLocale ? 'none' : 'en-only',
        jsonLd: isFallbackLocale
          ? null
          : {
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'ContactPage',
                  name: `${t.contactUi.title} | naviseo.org`,
                  description: t.contactUi.subtitle,
                  url: canonicalUrl,
                },
                breadcrumbLd([
                  { name: t.nav.home, path: '/' },
                  { name: t.nav.contact, path: '/en/contact' },
                ]),
              ],
            },
        h1: t.contactUi.title,
        lead: t.contactUi.subtitle,
        breadcrumbs: [{ label: t.nav.home, href: homeHref }, { label: t.nav.contact }],
        sections: [
          {
            heading: t.contactUi.channelsTitle,
            body: `${t.contactUi.consultantLabel}: Naveed Afzal · Issy-les-Moulineaux, Paris · Email: contact@naviseo.org`,
            items: [
              `${t.contactUi.responseLabel}: ${t.contactUi.responseValue}`,
              'Direct enquiries can specify website URL, platform stack, and migration/audit scope.',
            ],
            links: [
              { label: 'View Consulting Service Packages', href: '/en/services' },
              { label: 'About Naveed Afzal', href: '/en/about' },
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
        noindex: isFallbackLocale,
        robotsDirective: publicRobots,
        hreflangMode: isFallbackLocale ? 'none' : 'en-only',
        jsonLd: isFallbackLocale
          ? null
          : {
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
                  { name: t.nav.home, path: '/' },
                  { name: t.nav.faq, path: '/en/faq' },
                ]),
              ],
            },
        h1: t.sections.faqTitle,
        lead: 'Transparent technical answers about live HTML inspection, Unverified checks, and workspace pricing.',
        breadcrumbs: [{ label: t.nav.home, href: homeHref }, { label: t.nav.faq }],
        sections: [
          {
            heading: 'Frequently Asked Questions',
            body: 'Clear technical documentation for website owners, SEOs, and developers.',
            items: faqs.map((item) => `${item.q} — ${item.a}`),
            links: [
              { label: 'Launch Free SEO Checker', href: '/en/checker' },
              { label: 'Browse All 44 Dedicated SEO Tools', href: '/en/tools' },
            ],
          },
        ],
      };
    }

    if (
      topRoute === 'privacy' ||
      topRoute === 'terms' ||
      topRoute === 'cookies' ||
      topRoute === 'disclaimer' ||
      topRoute === 'data-sources' ||
      topRoute === 'bot'
    ) {
      const legalTitleMap = {
        privacy: t.footer.privacy,
        terms: t.footer.terms,
        cookies: t.footer.cookies,
        disclaimer: t.footer.disclaimer,
        'data-sources': 'Data Sources & Honesty Policy',
        bot: 'NaviseoBot/1.0 Crawler Information',
      };
      const legalSectionsMap: Record<
        'privacy' | 'terms' | 'cookies' | 'disclaimer' | 'data-sources' | 'bot',
        { desc: string; sections: RouteSection[] }
      > = {
        privacy: {
          desc: 'How naviseo.org collects, processes, and protects personal and technical audit data.',
          sections: [
            {
              heading: '1. Data Collected & Retention',
              body: 'When you submit a public URL for live inspection, our server fetches only that public webpage and does not store raw target HTML. Client-side utilities run strictly inside your browser memory without uploading text or files. Account and enquiry metadata in our SQLite workspace is retained only until deleted or requested removed via contact@naviseo.org.',
            },
            {
              heading: '2. Passwords, Security & Advertising Readiness',
              body: 'Account passwords are salted and hashed with cryptographic scrypt before storage. We never store plaintext passwords, sell personal information, or load invasive third-party advertising trackers by default.',
            },
          ],
        },
        terms: {
          desc: 'Terms of use for naviseo.org tools, audit reports, Free (10 websites), Pro (€9.99/mo), and Unlimited (€29/mo) workspace plans.',
          sections: [
            {
              heading: '1. Acceptable Use & SSRF Safeguards',
              body: 'By using naviseo.org, you agree to submit only public website URLs that you own or are authorized to inspect. Automated abuse, denial-of-service attempts, or probing internal or restricted network endpoints is strictly prohibited and blocked by server-side validation and rate limits.',
            },
            {
              heading: '2. Workspace Plans & Consulting Services',
              body: 'The Free plan includes up to 10 saved websites at €0 forever, the Pro plan expands capacity to 100 websites at €9.99/month, and the Unlimited plan (€29/month) supports unlimited saved websites. Custom human-reviewed audit packages (from €99) are governed by written scope confirmation.',
            },
          ],
        },
        cookies: {
          desc: 'Information about browser storage and cookie usage on naviseo.org.',
          sections: [
            {
              heading: 'Browser Storage & Cookie Policy',
              body: 'naviseo.org operates without invasive tracking cookies. Anonymous audit history may be saved locally inside your browser localStorage for convenient comparison and can be cleared at any time.',
              paragraphs: [
                'Advertising cookies are not active unless and until third-party advertising is approved and explicitly consented to by the visitor.',
              ],
            },
          ],
        },
        disclaimer: {
          desc: 'Important scope limitations and SEO ranking disclaimers for naviseo.org.',
          sections: [
            {
              heading: 'Diagnostic Scope & Ranking Disclaimer',
              body: 'naviseo.org provides technical and on-page HTML diagnostics based on live webpage responses. Technical audit scores reflect adherence to structural web standards and do not guarantee search engine rankings, organic traffic volume, or revenue outcomes.',
              paragraphs: [
                'naviseo.org operates without external paid SEO API dependencies; if affiliate links are ever introduced in editorial guides, they will be clearly disclosed.',
              ],
            },
          ],
        },
        'data-sources': {
          desc: 'Every real data source used by naviseo.org—live HTML crawls, PageSpeed Insights, Google Autocomplete, DNS/RDAP, and user-supplied lists—and what we never fabricate.',
          sections: [
            {
              heading: 'Real, Verifiable Data Sources Only',
              body: 'Every metric on naviseo.org is labelled with its real source and timestamp: live HTML crawls via NaviseoBot/1.0, Google PageSpeed Insights / CrUX field data, Google Autocomplete suggestions (never fake volumes), DNS/RDAP records, and user-supplied link or keyword lists.',
            },
            {
              heading: 'Metrics We Never Invent',
              body: 'Naviseo never fabricates domain authority, competitor traffic estimates, monthly keyword volumes, hidden backlink counts, or synthetic rankings. Every score displays its exact weighted formula.',
            },
          ],
        },
        bot: {
          desc: 'Information for website owners about NaviseoBot/1.0: user-agent, rate limiting, security safeguards, and robots.txt opt-out instructions.',
          sections: [
            {
              heading: 'User-Agent & Politeness Policy',
              body: 'NaviseoBot/1.0 (+https://naviseo.org/bot) only visits public pages when a user explicitly requests an audit or inspection on naviseo.org. It obeys robots.txt Allow/Disallow rules, honors Crawl-delay up to 2 seconds, enforces strict timeouts and size caps, and blocks private/internal IPs.',
            },
            {
              heading: 'Opt Out via robots.txt',
              body: 'To prevent NaviseoBot from crawling your website, add User-agent: NaviseoBot and Disallow: / to your /robots.txt file.',
            },
          ],
        },
      };

      const legalTitle = legalTitleMap[topRoute];
      const legalInfo = legalSectionsMap[topRoute];
      const legalCanonical = isFallbackLocale ? null : `${cleanOrigin}/en/${topRoute}`;
      return {
        status: 200,
        locale,
        dir: localeMeta.dir,
        title: `${legalTitle} | naviseo.org`,
        description: legalInfo.desc,
        canonicalUrl: legalCanonical,
        subPath,
        noindex: isFallbackLocale,
        robotsDirective: publicRobots,
        hreflangMode: isFallbackLocale ? 'none' : 'en-only',
        jsonLd: isFallbackLocale
          ? null
          : {
              '@context': 'https://schema.org',
              '@graph': [
                { '@type': 'WebPage', name: `${legalTitle} | naviseo.org`, url: `${cleanOrigin}/en/${topRoute}` },
                breadcrumbLd([
                  { name: t.nav.home, path: '/' },
                  { name: legalTitle, path: `/en/${topRoute}` },
                ]),
              ],
            },
        h1: legalTitle,
        lead: legalInfo.desc,
        breadcrumbs: [{ label: t.nav.home, href: homeHref }, { label: legalTitle }],
        sections: legalInfo.sections,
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
        robotsDirective: 'noindex, nofollow',
        hreflangMode: 'none',
        jsonLd: null,
        h1: topRoute === 'dashboard' ? t.dashboardUi.title : 'Live SEO Audit Report',
        lead:
          topRoute === 'dashboard'
            ? t.dashboardUi.subtitle
            : 'Weighted technical, on-page, indexability, link, and structured data results.',
        breadcrumbs: [{ label: t.nav.home, href: homeHref }, { label: topRoute === 'dashboard' ? t.nav.dashboard : 'Audit' }],
        sections: [{ heading: 'Private / Session Workspace', body: 'This workspace view is intentionally excluded from search engine indexing (noindex, nofollow).' }],
      };
    }
  }

  // Fallback for any unknown route -> genuine HTTP 404 + noindex, nofollow
  return {
    status: 404,
    locale,
    dir: localeMeta.dir,
    title: '404 – Page Not Found | naviseo.org',
    description: 'The requested page could not be found on naviseo.org.',
    canonicalUrl: null,
    subPath: '',
    noindex: true,
    robotsDirective: 'noindex, nofollow',
    hreflangMode: 'none',
    jsonLd: null,
    h1: '404 — Page Not Found',
    lead: 'The page you requested does not exist or may have moved.',
    breadcrumbs: [{ label: t.nav.home, href: '/' }, { label: '404 Not Found' }],
    sections: [
      {
        heading: 'Explore Verified Platform Pages',
        body: 'Return to the homepage, launch the live SEO checker, or pick any of the 44 dedicated SEO tools.',
        links: [
          { label: t.nav.home, href: '/' },
          { label: t.nav.checker, href: '/en/checker' },
          { label: t.nav.tools, href: '/en/tools' },
          { label: t.nav.blog, href: '/en/blog' },
        ],
      },
    ],
  };
}

function buildHreflangHtml(payload: RouteSeoPayload, cleanOrigin: string): string {
  if (payload.hreflangMode === 'none' || payload.noindex || !payload.canonicalUrl) {
    return '';
  }
  const canonical = escapeHtml(payload.canonicalUrl);
  return [
    `    <link rel="alternate" hreflang="en" href="${canonical}" data-seo-inspector="true" />`,
    `    <link rel="alternate" hreflang="x-default" href="${canonical}" data-seo-inspector="true" />`,
  ].join('\n') + '\n';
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
  if (payload.canonicalUrl && !payload.noindex) {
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
  const robotsTag = `    <meta name="robots" content="${payload.robotsDirective}" />\n`;
  const hreflangTags = buildHreflangHtml(payload, cleanOrigin);
  out = out.replace(/<\/head>/i, `${robotsTag}${hreflangTags}  </head>`);

  // Update or remove JSON-LD block
  if (payload.jsonLd && !payload.noindex) {
    const ldTag = `<script type="application/ld+json" data-seo-inspector-ld="true">${JSON.stringify(payload.jsonLd).replace(/</g, '\\u003c')}</script>`;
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
      ? `<nav aria-label="Breadcrumb" class="mb-4 text-xs text-slate-600">${payload.breadcrumbs
          .map((b) => (b.href ? `<a href="${escapeHtml(b.href)}">${escapeHtml(b.label)}</a>` : `<span>${escapeHtml(b.label)}</span>`))
          .join(' / ')}</nav>`
      : '';

  const escapeHtmlRichText = (raw: string): string => {
    const tokenRegex = /\[([^\]]+)\]\(((?:\/|https?:\/\/)[^)\s]+)\)|`([^`]+)`|\*\*([^*]+)\*\*/g;
    let out = '';
    let lastIdx = 0;
    let m: RegExpExecArray | null;
    while ((m = tokenRegex.exec(raw)) !== null) {
      if (m.index > lastIdx) out += escapeHtml(raw.slice(lastIdx, m.index));
      if (m[1] !== undefined && m[2] !== undefined) {
        const isExt = m[2].startsWith('http://') || m[2].startsWith('https://');
        out += `<a href="${escapeHtml(m[2])}"${isExt ? ' target="_blank" rel="noopener noreferrer"' : ''} class="underline text-slate-600">${escapeHtml(m[1])}</a>`;
      } else if (m[3] !== undefined) {
        out += `<code>${escapeHtml(m[3])}</code>`;
      } else if (m[4] !== undefined) {
        out += `<strong>${escapeHtml(m[4])}</strong>`;
      }
      lastIdx = m.index + m[0].length;
    }
    if (lastIdx < raw.length) out += escapeHtml(raw.slice(lastIdx));
    return out;
  };

  const sectionHtml = payload.sections
    .map((sec) => {
      const extraParagraphsHtml =
        sec.paragraphs && sec.paragraphs.length > 0
          ? sec.paragraphs.map((p) => `<p class="mt-2 text-sm text-slate-600">${escapeHtmlRichText(p)}</p>`).join('')
          : '';
      const listHtml =
        sec.items && sec.items.length > 0
          ? `<ul class="mt-2 list-disc list-inside space-y-1 text-sm">${sec.items.map((item) => `<li>${escapeHtmlRichText(item)}</li>`).join('')}</ul>`
          : '';
      const tableHtml = sec.tableData
        ? `<div class="mt-3 overflow-x-auto"><table class="w-full text-left text-xs border border-[#D0C0A0]"><thead><tr>${sec.tableData.headers
            .map((h) => `<th class="py-2 px-3 border-b border-[#D0C0A0]">${escapeHtmlRichText(h)}</th>`)
            .join('')}</tr></thead><tbody>${sec.tableData.rows
            .map(
              (r) =>
                `<tr>${r.map((cell) => `<td class="py-2 px-3 border-b border-[#DFD3B8]">${escapeHtmlRichText(cell)}</td>`).join('')}</tr>`
            )
            .join('')}</tbody></table></div>`
        : '';
      const codeHtml = sec.codeExample
        ? `<pre class="mt-3 p-3 rounded-lg bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto"><code>${escapeHtml(sec.codeExample)}</code></pre>`
        : '';
      const linksHtml =
        sec.links && sec.links.length > 0
          ? `<ul class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">${sec.links
              .map((l) => `<li><a href="${escapeHtml(l.href)}" class="underline text-slate-600">${escapeHtml(l.label)}</a></li>`)
              .join('')}</ul>`
          : '';
      const inlineImgHtml = sec.image
        ? `<figure class="mt-4"><img src="${escapeHtml(sec.image.src)}" alt="${escapeHtml(sec.image.alt)}" loading="lazy" width="800" height="450" class="rounded-lg border border-[#D0C0A0]" />${
            sec.image.caption ? `<figcaption class="mt-1.5 text-xs text-slate-600">${escapeHtml(sec.image.caption)}</figcaption>` : ''
          }</figure>`
        : '';
      return `<section class="mt-8"><h2 class="text-xl font-bold text-slate-900">${escapeHtml(sec.heading)}</h2><p class="mt-2 text-sm text-slate-600">${escapeHtmlRichText(sec.body)}</p>${extraParagraphsHtml}${inlineImgHtml}${listHtml}${tableHtml}${codeHtml}${linksHtml}</section>`;
    })
    .join('\n');

  const heroImageHtml = payload.heroImage
    ? `<img src="${escapeHtml(payload.heroImage.src)}" alt="${escapeHtml(payload.heroImage.alt)}" width="600" height="340" class="mt-8 rounded-lg" />`
    : '';

  const homeHref = payload.locale === 'en' ? '/' : `/${payload.locale}`;
  const routeRootHtml = `<div id="root">
      <header class="border-b border-[#DFD3B8] bg-[#FCF8EE] px-6 py-4">
        <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <a href="${homeHref}">
            <img src="/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png" alt="naviseo.org SEO platform logo" width="600" height="220" class="h-10 w-auto rounded-md" />
          </a>
          <nav aria-label="Primary Navigation" class="flex flex-wrap gap-5 text-sm font-semibold text-slate-700">
            <a href="/en/checker">SEO Checker</a>
            <a href="/en/tools">SEO Tools</a>
            <a href="/en/blog">Blog</a>
            <a href="/en/pricing">Pricing</a>
            <a href="/en/services">Services</a>
            <a href="/en/about">About</a>
            <a href="/en/contact">Contact</a>
          </nav>
        </div>
      </header>
      <main class="mx-auto max-w-5xl px-6 py-12">
        ${breadcrumbHtml}
        <h1 class="text-3xl font-bold text-slate-900">${escapeHtml(payload.h1)}</h1>
        <p class="mt-3 text-base text-slate-600">${escapeHtml(payload.lead)}</p>
        ${sectionHtml}
        ${heroImageHtml}
      </main>
      <footer class="border-t border-[#DFD3B8] px-6 py-8 text-sm text-slate-600">
        <div class="mx-auto flex max-w-6xl flex-wrap gap-5">
          <a href="/en/faq">FAQ</a>
          <a href="/en/privacy">Privacy Policy</a>
          <a href="/en/terms">Terms &amp; Conditions</a>
          <a href="/en/cookies">Cookie Policy</a>
          <a href="/en/disclaimer">Disclaimer</a>
          <a href="https://2qrcode.com">2QRCode (QR Code Generator)</a>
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
