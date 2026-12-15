import { isSupportedLocale, getLocaleMeta, getTranslations, type LocaleCode } from '../../i18n/locales.ts';
import { SEO_TOOLS_CATALOG } from '../../content/toolsCatalog.ts';
import { BLOG_ARTICLES, BLOG_CATEGORIES } from '../../content/blogData.ts';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface RouteSeoPayload {
  locale: LocaleCode;
  dir: 'ltr' | 'rtl';
  title: string;
  description: string;
  canonicalUrl: string;
  subPath: string;
  noindex?: boolean;
  jsonLd: Record<string, unknown>;
  h1: string;
  lead: string;
  sections: Array<{ heading: string; body: string; items?: string[] }>;
}

function buildRouteSeoPayload(pathname: string, origin: string): RouteSeoPayload {
  const cleanOrigin = origin.replace(/\/$/, '');
  const segments = pathname.split('/').filter(Boolean);
  const hasLocale = isSupportedLocale(segments[0]);
  const locale: LocaleCode = hasLocale ? (segments[0] as LocaleCode) : 'en';
  const rest = hasLocale ? segments.slice(1) : segments;
  const subPath = rest.join('/');
  const localeMeta = getLocaleMeta(locale);
  const t = getTranslations(locale);

  const canonicalPath = hasLocale ? `/${locale}${subPath ? `/${subPath}` : ''}` : '/';
  const canonicalUrl = `${cleanOrigin}${canonicalPath}`;

  // 1. Dedicated SEO Tool page: /:locale/tools/:toolSlug
  if (rest[0] === 'tools' && rest[1]) {
    const tool = SEO_TOOLS_CATALOG.find((item) => item.id === rest[1]);
    if (tool) {
      return {
        locale,
        dir: localeMeta.dir,
        title: tool.metaTitle,
        description: tool.metaDescription,
        canonicalUrl,
        subPath,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: `${tool.name} — naviseo.org`,
          description: tool.metaDescription,
          url: canonicalUrl,
          applicationCategory: 'SEOApplication',
          operatingSystem: 'Web',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
          author: { '@type': 'Person', name: 'Naveed Afzal' },
        },
        h1: tool.name,
        lead: tool.summary,
        sections: [
          {
            heading: t.toolsUi.bestWayToUseTitle,
            body: tool.metaDescription,
            items: tool.bestWayToUse,
          },
          {
            heading: t.toolsUi.howItImprovesTitle,
            body: 'Each recommendation follows Google Search Central, W3C, and Schema.org open web standards.',
            items: tool.howItImprovesSite,
          },
        ],
      };
    }
  }

  // 2. Blog Article page: /:locale/blog/:slug
  if (rest[0] === 'blog' && rest[1] && rest[1] !== 'category') {
    const article = BLOG_ARTICLES.find((a) => a.slug === rest[1]);
    if (article) {
      const titleText = locale === 'fr' ? article.frTitle : article.title;
      const descText = locale === 'fr' ? article.frMetaDescription : article.metaDescription;
      const rawMetaTitle = article.metaTitle || titleText;
      return {
        locale,
        dir: localeMeta.dir,
        title: rawMetaTitle.includes('naviseo.org') ? rawMetaTitle : `${rawMetaTitle} | naviseo.org`,
        description: descText,
        canonicalUrl,
        subPath,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: titleText,
          description: descText,
          datePublished: article.publishedAt,
          dateModified: article.updatedAt,
          mainEntityOfPage: canonicalUrl,
          author: { '@type': 'Person', name: article.author.name, url: `${cleanOrigin}/${locale}/about` },
          publisher: {
            '@type': 'Organization',
            name: 'naviseo.org',
            logo: { '@type': 'ImageObject', url: `${cleanOrigin}/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png` },
          },
        },
        h1: titleText,
        lead: descText,
        sections: article.sections.slice(0, 3).map((sec) => ({
          heading: sec.heading,
          body: sec.directAnswer || sec.paragraphs[0] || '',
          items: sec.checklist,
        })),
      };
    }
  }

  // 3. Blog Category page: /:locale/blog/category/:slug
  if (rest[0] === 'blog' && rest[1] === 'category' && rest[2]) {
    const category = BLOG_CATEGORIES.find((c) => c.slug === rest[2]);
    if (category) {
      return {
        locale,
        dir: localeMeta.dir,
        title: `${category.name} Guides | naviseo.org`,
        description: category.description,
        canonicalUrl,
        subPath,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: category.name,
          description: category.description,
          url: canonicalUrl,
        },
        h1: `${category.name} — Technical SEO Guides`,
        lead: category.description,
        sections: [
          {
            heading: `Articles in ${category.name}`,
            body: `Browse practical checklists and diagnostic workflows inside the ${category.name} archive on naviseo.org.`,
          },
        ],
      };
    }
  }

  // 4. Static Core Pages
  const topRoute = rest[0] || '';
  const routeMap: Record<string, { title: string; description: string; h1: string; body: string; noindex?: boolean }> = {
    '': {
      title: 'naviseo.org – Technical SEO Audit Platform & 31 Free SEO Tools',
      description: 'Run free technical SEO audits on naviseo.org. Check 31 dedicated SEO tools, read 69 technical guides by Naveed Afzal, and export PDF reports.',
      h1: t.hero.headline,
      body: t.hero.subheadline,
    },
    checker: {
      title: `${t.checkerUi.title} | naviseo.org`,
      description: t.checkerUi.subtitle,
      h1: t.checkerUi.title,
      body: t.checkerUi.subtitle,
    },
    audit: {
      title: `Audit Report | naviseo.org`,
      description: 'Live technical SEO audit scorecard generated on naviseo.org.',
      h1: 'Live SEO Audit Report',
      body: 'Weighted technical, on-page, indexability, link, and structured data results.',
      noindex: true,
    },
    dashboard: {
      title: `${t.dashboardUi.title} | naviseo.org`,
      description: t.dashboardUi.subtitle,
      h1: t.dashboardUi.title,
      body: t.dashboardUi.subtitle,
      noindex: true,
    },
    tools: {
      title: `${t.toolsUi.directoryTitle} | naviseo.org`,
      description: t.toolsUi.directorySubtitle,
      h1: t.toolsUi.directoryTitle,
      body: t.toolsUi.directorySubtitle,
    },
    blog: {
      title: `${t.sections.blogTitle} | naviseo.org`,
      description: `${BLOG_ARTICLES.length} technical SEO, AEO, and GEO playbooks authored by Naveed Afzal on naviseo.org.`,
      h1: t.sections.blogTitle,
      body: t.sections.blogSubtitle,
    },
    pricing: {
      title: `${t.pricingUi.title} | naviseo.org`,
      description: t.pricingUi.subtitle,
      h1: t.pricingUi.title,
      body: t.pricingUi.subtitle,
    },
    services: {
      title: `${t.servicesPage.headline} | naviseo.org`,
      description: t.servicesPage.subtitle,
      h1: t.servicesPage.headline,
      body: t.servicesPage.subtitle,
    },
    about: {
      title: `${t.about.title} | naviseo.org`,
      description: t.about.heroBio,
      h1: t.about.heroHeadline,
      body: t.about.heroBio,
    },
    contact: {
      title: `${t.contactUi.title} | naviseo.org`,
      description: t.contactUi.subtitle,
      h1: t.contactUi.title,
      body: t.contactUi.subtitle,
    },
    faq: {
      title: `${t.sections.faqTitle} | naviseo.org`,
      description: 'Answers to common technical SEO audit, tool workspace, and pricing questions on naviseo.org.',
      h1: t.sections.faqTitle,
      body: 'Transparent technical answers about live HTML inspection, unverified external checks, and plan pricing.',
    },
  };

  const info = routeMap[topRoute] ?? {
    title: 'naviseo.org – Technical SEO Audit Platform & 31 Free SEO Tools',
    description: 'Run free technical SEO audits on naviseo.org with 31 dedicated SEO tools and 69 technical guides by Naveed Afzal.',
    h1: 'naviseo.org — Technical SEO Audit Platform',
    body: 'Free single-page technical SEO audits, 31 dedicated SEO tool workspaces, and 69 technical guides.',
  };

  return {
    locale,
    dir: localeMeta.dir,
    title: info.title,
    description: info.description,
    canonicalUrl,
    subPath,
    noindex: info.noindex,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: info.h1,
      description: info.description,
      url: canonicalUrl,
      inLanguage: locale,
      isPartOf: { '@type': 'WebSite', name: 'naviseo.org', url: `${cleanOrigin}/` },
    },
    h1: info.h1,
    lead: info.body,
    sections: [
      {
        heading: 'Core SEO Capabilities & 31 Dedicated Tools',
        body: 'Inspect title tags, meta descriptions, HTTP X-Robots-Tag headers, canonical declarations, hreflang tags, H1-H6 heading outlines, broken links, and Schema.org JSON-LD scripts free.',
        items: SEO_TOOLS_CATALOG.slice(0, 6).map((item) => `${item.name}: ${item.summary}`),
      },
      {
        heading: 'Authoritative Engineering by Naveed Afzal',
        body: 'Built in Paris on verifiable HTML, RFC, W3C, and Google Search Central open standards without third-party paid SEO APIs.',
      },
    ],
  };
}

export function renderSeoHtmlShell(baseHtml: string, pathname: string, origin: string): string {
  const payload = buildRouteSeoPayload(pathname, origin);
  const cleanOrigin = origin.replace(/\/$/, '');
  const escapedTitle = escapeHtml(payload.title);
  const escapedDesc = escapeHtml(payload.description);
  const escapedCanonical = escapeHtml(payload.canonicalUrl);
  const ogImage = escapeHtml(`${cleanOrigin}/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png`);

  let out = baseHtml;

  // Replace root html attributes
  out = out.replace(
    /<html\b[^>]*>/i,
    `<html lang="${payload.locale}" dir="${payload.dir}">`
  );

  // Replace head metadata cleanly
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapedTitle}</title>`);
  out = out.replace(
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta name="description" content="${escapedDesc}" />`
  );
  out = out.replace(
    /<link\s+rel="canonical"[\s\S]*?\/>/i,
    `<link rel="canonical" href="${escapedCanonical}" />`
  );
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
    `<meta property="og:url" content="${escapedCanonical}" />`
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

  // Inject robots noindex if route requires it
  if (payload.noindex) {
    out = out.replace(/<\/head>/i, `    <meta name="robots" content="noindex, nofollow" />\n  </head>`);
  }

  // Update JSON-LD block
  out = out.replace(
    /<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/i,
    `<script type="application/ld+json" data-seo-inspector-ld="true">${JSON.stringify(payload.jsonLd)}</script>`
  );

  // Inject route-accurate semantic fallback inside #root
  const sectionHtml = payload.sections
    .map((sec) => {
      const listHtml =
        sec.items && sec.items.length > 0
          ? `<ul>${sec.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
          : '';
      return `<section><h2>${escapeHtml(sec.heading)}</h2><p>${escapeHtml(sec.body)}</p>${listHtml}</section>`;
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
            <a href="/${payload.locale}/about">About</a>
            <a href="/${payload.locale}/contact">Contact</a>
          </nav>
        </div>
      </header>
      <main class="mx-auto max-w-5xl px-6 py-12">
        <h1>${escapeHtml(payload.h1)}</h1>
        <p>${escapeHtml(payload.lead)}</p>
        ${sectionHtml}
        <p>
          Explore all <a href="/${payload.locale}/tools">31 dedicated SEO tools</a>,
          read <a href="/${payload.locale}/blog">69 technical SEO guides by Naveed Afzal</a>,
          or run a <a href="/${payload.locale}/checker">live website SEO audit</a>.
        </p>
        <img src="/assets/aistudio/Portrait_professionnel_au_bureau_parisien_2e8850fa.png" alt="Naveed Afzal, Technical SEO Architect in Paris" width="600" height="340" class="mt-6 rounded-lg" />
      </main>
      <footer class="border-t border-[#E5D5BE] px-6 py-8 text-sm text-[#6B442A]">
        <a href="/sitemap.xml">XML Sitemap</a> ·
        <a href="/robots.txt">robots.txt</a> ·
        <a href="/llms.txt">llms.txt</a>
      </footer>
    </div>`;

  // Replace entire #root container cleanly in both dev (before module script) and prod (before </body>)
  out = out.replace(
    /<div id="root">[\s\S]*<\/div>(?=\s*(?:<script\s+type="module"|<\/body>))/i,
    routeRootHtml
  );

  return out;
}
