import { EDITORIAL_AUTHOR, type BlogArticle, type BlogCategory, type BlogSection } from './blogTypes.ts';
import { MASTER_BLOG_POSTS_BATCH_1 } from './masterBlogPostsBatch1.ts';
import { MASTER_BLOG_POSTS_BATCH_2 } from './masterBlogPostsBatch2.ts';
import { MASTER_BLOG_POSTS_BATCH_3 } from './masterBlogPostsBatch3.ts';
import { MASTER_BLOG_POSTS_BATCH_4 } from './masterBlogPostsBatch4.ts';
import { MASTER_BLOG_POSTS_BATCH_5 } from './masterBlogPostsBatch5.ts';
import { MASTER_BLOG_POSTS_BATCH_6 } from './masterBlogPostsBatch6.ts';
import { MASTER_BLOG_POSTS_BATCH_7 } from './masterBlogPostsBatch7.ts';
import { MASTER_BLOG_POSTS_BATCH_8 } from './masterBlogPostsBatch8.ts';
import { MASTER_BLOG_POSTS_BATCH_9 } from './masterBlogPostsBatch9.ts';
import { MASTER_BLOG_POSTS_BATCH_10 } from './masterBlogPostsBatch10.ts';
import { MASTER_BLOG_POSTS_BATCH_11 } from './masterBlogPostsBatch11.ts';

export type { BlogArticle, BlogCategory, BlogSection };

export const BLOG_CATEGORIES: BlogCategory[] = [
  { slug: 'technical-seo', name: 'Technical SEO', frName: 'SEO Technique', description: 'Crawling, indexing, canonicalization, HTTP headers, and site architecture.' },
  { slug: 'on-page-seo', name: 'On-Page SEO', frName: 'SEO On-Page', description: 'Title tags, meta descriptions, heading hierarchy, and semantic HTML.' },
  { slug: 'seo-tutorials', name: 'SEO Tutorials', frName: 'Tutoriels SEO', description: 'Step-by-step walkthroughs for auditing and improving websites.' },
  { slug: 'website-optimization', name: 'Website Optimization', frName: 'Optimisation Web', description: 'HTML payload efficiency, image dimensions, and page delivery speed.' },
  { slug: 'wordpress-seo', name: 'WordPress SEO', frName: 'SEO WordPress', description: 'Practical configuration checklists for WordPress themes and plugins.' },
  { slug: 'local-seo', name: 'Local SEO', frName: 'SEO Local', description: 'Location pages, schema markup, and consistency for local businesses.' },
  { slug: 'ecommerce-seo', name: 'E-commerce SEO', frName: 'SEO E-commerce', description: 'Faceted navigation, product schema, and canonical rules for online stores.' },
  { slug: 'seo-tools', name: 'SEO Tools', frName: 'Outils SEO', description: 'How to get reliable diagnostics using browser and server-side utilities.' },
  { slug: 'content-optimization', name: 'Content Optimization', frName: 'Optimisation Contenu', description: 'Content outlines, readability, internal linking, and intent alignment.' },
  { slug: 'seo-case-studies', name: 'SEO Case Studies', frName: 'Études de Cas SEO', description: 'Architectural migration checklists and pre-acquisition audit frameworks.' },
];

const LEGACY_BLOG_ARTICLES: BlogArticle[] = [
  {
    slug: 'how-to-perform-complete-website-seo-audit',
    title: 'How to Perform a Complete Website SEO Audit',
    frTitle: 'Comment réaliser un audit SEO complet de votre site web',
    metaDescription: 'Follow a structured workflow to inspect HTTP status codes, indexability, metadata, headings, images, and internal links.',
    frMetaDescription: 'Suivez une méthode structurée pour vérifier les codes HTTP, l’indexabilité, les métadonnées, les titres et les liens internes.',
    categorySlug: 'seo-tutorials',
    publishedAt: '2026-10-14',
    updatedAt: '2026-11-28',
    readingTimeMinutes: 8,
    featured: true,
    popular: true,
    coverImage: '/src/assets/images/blog_technical_seo_1797029964142.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro: 'Un audit SEO efficace commence par des faits mesurables : réponses HTTP, directives d’indexation, balises canoniques et hiérarchie HTML. Ce guide détaille chaque étape sans suppositions.',
    sections: [
      {
        heading: '1. Verify Server Response and Indexability First',
        paragraphs: [
          'Before reviewing copy or keywords, confirm that search crawlers can reach your pages cleanly. Check that primary URLs return HTTP 200 OK without long redirect chains and are served over HTTPS.',
          'Inspect both the HTML <meta name="robots"> tag and the HTTP X-Robots-Tag response header. A leftover noindex directive from a staging environment is one of the most common reasons pages fail to appear in search results.',
        ],
        checklist: [
          'Confirm HTTP 200 status on final canonical URLs',
          'Ensure HTTPS is enforced with a single-hop 301 redirect from HTTP',
          'Check /robots.txt for accidental Disallow: / rules',
          'Verify no unexpected noindex headers or meta tags exist',
        ],
      },
      {
        heading: '2. Audit Titles, Meta Descriptions, and Heading Outline',
        paragraphs: [
          'Every indexable page needs a unique, descriptive <title> tag with important words appearing naturally and early (concise editorial targets like ~30–60 characters help fit typical display widths, though Google has no fixed character limit), paired with a clear meta description around 120 to 160 characters.',
          'Review your document outline from H1 to H3. Use one primary H1 matching the visible page headline, followed by sequential H2 and H3 subheadings.',
        ],
        codeExample: `<title>Technical SEO Audit Checklist | Your Brand</title>\n<meta name="description" content="Inspect HTTP status, canonical tags, headings, and broken links with our practical technical SEO checklist." />\n<link rel="canonical" href="https://example.com/seo-audit-checklist" />`,
      },
      {
        heading: '3. Check Images, Links, and Structured Data',
        paragraphs: [
          'Scan <img> tags for missing alt attributes and missing width/height dimensions. Descriptive alt text supports accessibility and image search, while explicit dimensions help prevent layout shifts.',
          'Finally, check outbound and internal links for 404/410 failures and validate any JSON-LD structured data blocks so syntax errors never invalidate rich result eligibility.',
        ],
      },
    ],
    faqs: [
      {
        question: 'How often should I run a technical SEO audit?',
        answer: 'Run a full check after major template changes, CMS updates, or domain migrations, and perform routine spot checks quarterly.',
      },
      {
        question: 'Does a 100/100 technical score guarantee top Google rankings?',
        answer: 'No. Technical health ensures search engines can crawl and understand your pages cleanly, while rankings also depend on relevance, content depth, competition, and authority.',
      },
    ],
    relatedToolIds: ['meta-title-checker', 'broken-link-checker', 'schema-validator'],
    relatedArticleSlugs: ['free-seo-checker-complete-page-audit-guide', 'seo-website-check-before-publishing-any-new-page'],
  },
  {
    slug: 'how-to-write-seo-friendly-titles',
    title: 'How to Write SEO-Friendly Titles',
    frTitle: 'Comment rédiger des balises title optimisées pour le SEO',
    metaDescription: 'Practical principles for writing descriptive, unique HTML <title> tags aligned with Google display-width truncation without keyword stuffing.',
    frMetaDescription: 'Principes pratiques pour rédiger des balises <title> descriptives et uniques, adaptées à la largeur d’affichage Google sans bourrage de mots-clés.',
    categorySlug: 'on-page-seo',
    publishedAt: '2026-10-22',
    updatedAt: '2026-12-16',
    readingTimeMinutes: 5,
    author: EDITORIAL_AUTHOR,
    frIntro: 'La balise title est souvent le premier élément lu par un utilisateur dans les résultats de recherche. Google tronque selon la largeur d’affichage disponible, sans limite fixe de caractères.',
    sections: [
      {
        heading: 'Clarity, Specificity, and Display-Width Guidance',
        paragraphs: [
          'Google truncates title tags according to available display width rather than a fixed character limit. Write descriptive, unique titles with important words placed naturally and early—keeping them around ~30 to 60 characters is helpful editorial guidance rather than a Google ranking rule.',
        ],
        codeExample: `<!-- Weak: repetitive and vague -->\n<title>SEO Tools, Best SEO Tools, Free SEO Tools Online</title>\n\n<!-- Strong: specific and natural -->\n<title>Free XML Sitemap Viewer & Validator | naviseo.org</title>`,
      },
    ],
    faqs: [
      {
        question: 'Should every page have a different title tag?',
        answer: 'Yes. Unique titles prevent search engines from confusing distinct pages and help users pick the exact page matching their intent.',
      },
    ],
    relatedToolIds: ['meta-title-checker', 'serp-snippet-preview'],
    relatedArticleSlugs: ['how-to-write-155-character-meta-descriptions-without-truncation', 'check-meta-title-duplicates-rewrites-and-missing-guide'],
  },
  {
    slug: 'check-whether-google-can-index-website',
    title: 'How to Check Whether Google Can Index Your Website',
    frTitle: 'Comment vérifier si Google peut indexer votre site web',
    metaDescription: 'Inspect HTTP status codes, meta robots tags, X-Robots-Tag headers, robots.txt rules, and canonical targets.',
    frMetaDescription: 'Vérifiez les codes HTTP, les balises meta robots, les en-têtes X-Robots-Tag, robots.txt et les balises canoniques.',
    categorySlug: 'technical-seo',
    publishedAt: '2026-11-03',
    updatedAt: '2026-11-24',
    readingTimeMinutes: 6,
    author: EDITORIAL_AUTHOR,
    frIntro: 'Avant de travailler la visibilité, assurez-vous qu’aucune règle technique ne bloque l’exploration ou l’indexation.',
    sections: [
      {
        heading: 'Four Layers That Control Indexability',
        paragraphs: [
          'Search indexing can be blocked at four distinct layers: server HTTP status (4xx/5xx), robots.txt crawl restrictions, HTML <meta name="robots" content="noindex">, or HTTP X-Robots-Tag headers. Check all four systematically.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Does Disallow in robots.txt remove an already indexed URL?',
        answer: 'No. Blocking crawl access in robots.txt prevents Google from seeing a noindex tag. To remove a page from search results, allow crawling and serve a noindex directive.',
      },
    ],
    relatedToolIds: ['robots-txt-viewer', 'canonical-checker'],
    relatedArticleSlugs: ['how-to-audit-robots-txt-disallow-rules-blocking-googlebot-crawl', 'how-to-audit-xml-sitemaps-for-clean-indexation-and-zero-404s'],
  },
  {
    slug: 'improve-website-loading-performance',
    title: 'How to Improve Website Loading Performance',
    frTitle: 'Comment améliorer la vitesse de chargement d’un site web',
    metaDescription: 'Reduce HTML payload size, prevent layout shift with explicit image dimensions, and eliminate slow redirect chains.',
    frMetaDescription: 'Réduisez la taille du HTML, évitez les décalages de mise en page et supprimez les chaînes de redirection.',
    categorySlug: 'website-optimization',
    publishedAt: '2026-11-09',
    updatedAt: '2026-11-25',
    readingTimeMinutes: 7,
    author: EDITORIAL_AUTHOR,
    frIntro: 'La rapidité d’affichage améliore l’expérience utilisateur et soutient de meilleurs signaux Core Web Vitals.',
    sections: [
      {
        heading: 'Fast Document Delivery and Layout Stability',
        paragraphs: [
          'Start with server response time: compress responses with Brotli or gzip, cache static HTML where possible, and avoid redirect chains. On the markup side, add width and height attributes to images and load non-critical scripts asynchronously.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Why do image width and height attributes matter for speed?',
        answer: 'They reserve exact layout space before the image finishes downloading, preventing Cumulative Layout Shift (CLS).',
      },
    ],
    relatedToolIds: ['redirect-checker', 'image-alt-checker'],
    relatedArticleSlugs: ['seo-website-check-before-publishing-any-new-page', 'how-to-fix-missing-image-alt-text-and-cls-dimensions-seo'],
  },
  {
    slug: 'how-to-find-technical-seo-errors',
    title: 'How to Find Technical SEO Errors',
    frTitle: 'Comment détecter les erreurs SEO techniques',
    metaDescription: 'A diagnostic process for uncovering redirect loops, malformed JSON-LD, conflicting canonicals, and non-200 status codes.',
    frMetaDescription: 'Méthode de diagnostic pour repérer boucles de redirection, JSON-LD invalides, canoniques conflictuelles et codes d’erreur.',
    categorySlug: 'technical-seo',
    publishedAt: '2026-11-13',
    updatedAt: '2026-11-26',
    readingTimeMinutes: 6,
    author: EDITORIAL_AUTHOR,
    frIntro: 'Les erreurs techniques silencieuses passent souvent inaperçues dans un navigateur classique mais bloquent les robots d’exploration.',
    sections: [
      {
        heading: 'Prioritize High-Impact Technical Failures',
        paragraphs: [
          'Fix indexing blockers (5xx errors, unintended noindex, broken canonicals) before spending time on minor informational tweaks.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can valid-looking pages still have JSON-LD errors?',
        answer: 'Yes. A single trailing comma inside a <script type="application/ld+json"> tag fails silently in the browser while invalidating structured data.',
      },
    ],
    relatedToolIds: ['schema-validator', 'redirect-checker', 'broken-link-checker'],
    relatedArticleSlugs: ['how-to-perform-complete-website-seo-audit', 'how-to-find-and-fix-broken-404-links-before-losing-rankings'],
  },
  {
    slug: 'wordpress-technical-seo-checklist',
    title: 'WordPress Technical SEO Checklist',
    frTitle: 'Checklist SEO technique pour WordPress',
    metaDescription: 'Essential WordPress checks for permalinks, search engine visibility settings, category archives, and image alt attributes.',
    frMetaDescription: 'Vérifications essentielles sur WordPress : permaliens, visibilité moteurs de recherche, archives et textes alternatifs.',
    categorySlug: 'wordpress-seo',
    publishedAt: '2026-11-15',
    updatedAt: '2026-11-26',
    readingTimeMinutes: 7,
    author: EDITORIAL_AUTHOR,
    frIntro: 'WordPress offre une base solide, mais certains réglages par défaut peuvent générer des pages inutiles ou bloquer l’indexation.',
    sections: [
      {
        heading: 'Key WordPress Settings to Audit',
        paragraphs: [
          'Verify that Settings -> Reading does not have "Discourage search engines from indexing this site" enabled after launch. Configure clean post-name permalinks and noindex empty tag or author archives where appropriate.',
        ],
        checklist: [
          'Verify "Discourage search engines" is unchecked in Reading settings',
          'Use clean descriptive URL slugs without numeric query IDs',
          'Ensure only one SEO plugin outputs canonical and Open Graph tags',
        ],
      },
    ],
    faqs: [
      {
        question: 'Why do duplicate Open Graph tags appear on WordPress sites?',
        answer: 'Often both the active theme and an SEO plugin output og:title and og:description simultaneously. Disable one source.',
      },
    ],
    relatedToolIds: ['slug-generator', 'open-graph-checker'],
    relatedArticleSlugs: ['seo-website-check-before-publishing-any-new-page', 'check-meta-title-duplicates-rewrites-and-missing-guide'],
  },
  {
    slug: 'technical-seo-for-online-stores',
    title: 'Technical SEO for Online Stores',
    frTitle: 'SEO technique pour boutiques e-commerce',
    metaDescription: 'Manage product variations, filter URLs, out-of-stock pages, and Product JSON-LD markup cleanly for e-commerce sites.',
    frMetaDescription: 'Gérez proprement les variantes produits, filtres à facettes, ruptures de stock et données structurées Product.',
    categorySlug: 'ecommerce-seo',
    publishedAt: '2026-11-17',
    updatedAt: '2026-11-27',
    readingTimeMinutes: 7,
    author: EDITORIAL_AUTHOR,
    frIntro: 'Les sites e-commerce génèrent rapidement des milliers d’URLs filtrées. Sans contrôle canonique strict, l’exploration se disperse.',
    sections: [
      {
        heading: 'Control Faceted Navigation and Product Schema',
        paragraphs: [
          'Point color/size filter parameter URLs back to the clean category canonical URL unless a specific combination targets distinct search demand. Include valid Product JSON-LD with name, description, and availability.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Should temporarily out-of-stock product pages return 404?',
        answer: 'Keep returning HTTP 200 with clear restock status and related product links if the item will return.',
      },
    ],
    relatedToolIds: ['canonical-checker', 'schema-validator'],
    relatedArticleSlugs: ['how-to-fix-duplicate-url-canonical-conflicts-and-parameter-bloat', 'how-to-perform-complete-website-seo-audit'],
  },
  {
    slug: 'local-seo-guide-for-small-businesses',
    title: 'Local SEO Guide for Small Businesses',
    frTitle: 'Guide SEO local pour petites entreprises',
    metaDescription: 'Structure location pages, LocalBusiness JSON-LD, consistent contact details, and mobile-friendly navigation for local search.',
    frMetaDescription: 'Structurez vos pages locales, le schéma LocalBusiness, vos coordonnées cohérentes et votre navigation mobile.',
    categorySlug: 'local-seo',
    publishedAt: '2026-11-19',
    updatedAt: '2026-11-27',
    readingTimeMinutes: 6,
    author: EDITORIAL_AUTHOR,
    frIntro: 'Pour les entreprises locales, des pages de service claires associées à des données structurées LocalBusiness facilitent la compréhension géographique.',
    sections: [
      {
        heading: 'Consistent NAP Details and LocalBusiness Markup',
        paragraphs: [
          'Display your exact business name, street address, and phone number in plain crawlable HTML (not trapped inside images) and mirror those details in LocalBusiness JSON-LD.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Do local businesses need separate pages per service?',
        answer: 'Dedicated pages for distinct core services perform better for clarity than squeezing ten unrelated offerings onto one homepage.',
      },
    ],
    relatedToolIds: ['schema-validator', 'meta-description-checker'],
    relatedArticleSlugs: ['how-to-optimize-h1-h6-heading-hierarchy-for-google-and-llm-extraction', 'how-to-write-seo-friendly-titles'],
  },
  {
    slug: 'how-to-audit-website-before-buying',
    title: 'How to Audit a Website Before Buying It',
    frTitle: 'Comment auditer un site web avant de l’acheter',
    metaDescription: 'Verify indexation, redirect history, technical debt, content quality, and canonical integrity during website acquisition due diligence.',
    frMetaDescription: 'Vérifiez l’indexation, l’historique de redirections, la dette technique et la cohérence canonique avant d’acquérir un site.',
    categorySlug: 'seo-case-studies',
    publishedAt: '2026-11-21',
    updatedAt: '2026-11-28',
    readingTimeMinutes: 6,
    author: EDITORIAL_AUTHOR,
    frIntro: 'Avant d’acquérir un site ou un nom de domaine, un audit technique indépendant permet d’évaluer l’état réel de l’architecture.',
    sections: [
      {
        heading: 'Due Diligence Technical Checks',
        paragraphs: [
          'Inspect key landing pages for hidden noindex tags, cross-domain canonicals pointing elsewhere, broken internal navigation, and over-reliance on unmaintained plugins.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can technical checks detect Google manual penalties?',
        answer: 'No public crawler can view private Search Console manual actions—always request read-only Search Console verification directly from the seller during due diligence.',
      },
    ],
    relatedToolIds: ['redirect-checker', 'canonical-checker', 'robots-txt-viewer'],
    relatedArticleSlugs: ['how-to-perform-complete-website-seo-audit', 'prepare-website-for-seo-migration'],
  },
  {
    slug: 'prepare-website-for-seo-migration',
    title: 'How to Prepare a Website for an SEO Migration',
    frTitle: 'Comment préparer un site web à une migration SEO',
    metaDescription: 'Plan URL mapping, 301 redirects, canonical updates, and post-launch technical checks to protect search visibility during redesigns.',
    frMetaDescription: 'Planifiez la correspondance d’URLs, les redirections 301, les balises canoniques et les vérifications post-lancement.',
    categorySlug: 'seo-case-studies',
    publishedAt: '2026-11-24',
    updatedAt: '2026-11-29',
    readingTimeMinutes: 7,
    author: EDITORIAL_AUTHOR,
    frIntro: 'Une refonte ou un changement de domaine exige une préparation rigoureuse pour préserver les liens et l’indexation existants.',
    sections: [
      {
        heading: 'Pre-Launch and Post-Launch Migration Workflow',
        paragraphs: [
          'Inventory every existing URL before launch and build a one-to-one 301 redirect map to its closest equivalent new URL. Immediately after launch, verify that staging noindex rules were removed and canonicals point to the new production domain.',
        ],
        checklist: [
          'Export complete inventory of existing URLs before switching DNS',
          'Test every major 301 redirect rule in staging',
          'Update internal links directly to new URLs rather than relying on redirects',
          'Publish an updated sitemap.xml on launch day',
        ],
      },
    ],
    faqs: [
      {
        question: 'How long should 301 redirects stay active after a migration?',
        answer: 'Keep 301 redirects active permanently (or at least several years) so external links and bookmarks never break.',
      },
    ],
    relatedToolIds: ['redirect-checker', 'xml-sitemap-viewer', 'broken-link-checker'],
    relatedArticleSlugs: ['how-to-perform-complete-website-seo-audit', 'how-to-fix-duplicate-url-canonical-conflicts-and-parameter-bloat'],
  },
];

export const BLOG_ARTICLES: BlogArticle[] = [
  ...MASTER_BLOG_POSTS_BATCH_11,
  ...MASTER_BLOG_POSTS_BATCH_10.slice().reverse(),
  ...MASTER_BLOG_POSTS_BATCH_9.slice().reverse(),
  ...MASTER_BLOG_POSTS_BATCH_8,
  ...MASTER_BLOG_POSTS_BATCH_7,
  ...MASTER_BLOG_POSTS_BATCH_6,
  ...MASTER_BLOG_POSTS_BATCH_5,
  ...MASTER_BLOG_POSTS_BATCH_4,
  ...MASTER_BLOG_POSTS_BATCH_3,
  ...MASTER_BLOG_POSTS_BATCH_2,
  ...MASTER_BLOG_POSTS_BATCH_1,
  ...LEGACY_BLOG_ARTICLES,
].sort((a, b) => {
  const dateA = a.updatedAt || a.publishedAt || '';
  const dateB = b.updatedAt || b.publishedAt || '';
  return dateB.localeCompare(dateA);
});

export function getArticleBySlug(slug: string | undefined): BlogArticle | undefined {
  return BLOG_ARTICLES.find((a) => a.slug === slug);
}

export function getCategoryBySlug(slug: string | undefined): BlogCategory | undefined {
  return BLOG_CATEGORIES.find((c) => c.slug === slug);
}
