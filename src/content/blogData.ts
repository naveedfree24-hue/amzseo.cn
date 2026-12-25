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
    relatedArticleSlugs: ['how-to-check-website-seo-for-free', 'technical-seo-checklist-for-beginners'],
  },
  {
    slug: 'how-to-check-website-seo-for-free',
    title: 'How to Check Website SEO for Free',
    frTitle: 'Comment vérifier le SEO d’un site web gratuitement',
    metaDescription: 'Learn how to inspect any public webpage using free browser and server-side tools without paid subscriptions.',
    frMetaDescription: 'Apprenez à inspecter gratuitement n’importe quelle page web avec des outils fiables et sans abonnement payant.',
    categorySlug: 'seo-tools',
    publishedAt: '2026-10-18',
    updatedAt: '2026-11-22',
    readingTimeMinutes: 6,
    popular: true,
    coverImage: '/src/assets/images/blog_onpage_seo_1797029964536.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro: 'Vous n’avez pas besoin d’abonnements coûteux pour diagnostiquer les erreurs SEO critiques d’une page. L’analyse directe du DOM HTML, des en-têtes HTTP et du fichier robots.txt couvre l’essentiel.',
    sections: [
      {
        heading: 'What Free HTML Inspection Can Reliably Measure',
        paragraphs: [
          'A server-side HTML analyzer fetches the exact markup returned to search crawlers and measures title tags, meta descriptions, canonical declarations, robots directives, heading hierarchy, image alt coverage, and JSON-LD syntax.',
          'Unlike proprietary third-party estimates that guess search traffic, direct HTML inspection reports verifiable facts present in your live code.',
        ],
      },
      {
        heading: 'Combining Automated Checks with Manual Review',
        paragraphs: [
          'Use an automated checker to catch technical regressions quickly, then preview your SERP snippet, inspect mobile layout legibility, and confirm your primary call-to-action matches visitor intent.',
        ],
        checklist: [
          'Run a single-URL technical inspection on your homepage and key landing pages',
          'Inspect /robots.txt and /sitemap.xml accessibility',
          'Preview search snippet truncation with a SERP Snippet Preview tool',
        ],
      },
    ],
    faqs: [
      {
        question: 'Why do some tools require registration before showing results?',
        answer: 'Many platforms gate basic checks for lead generation. naviseo.org lets you run single-page inspections immediately with zero registration.',
      },
    ],
    relatedToolIds: ['serp-snippet-preview', 'robots-txt-viewer', 'xml-sitemap-viewer'],
    relatedArticleSlugs: ['how-to-perform-complete-website-seo-audit', 'technical-seo-checklist-for-beginners'],
  },
  {
    slug: 'technical-seo-checklist-for-beginners',
    title: 'Technical SEO Checklist for Beginners',
    frTitle: 'Liste de contrôle SEO technique pour débutants',
    metaDescription: 'A plain-language technical SEO checklist covering HTTPS, mobile viewports, canonical URLs, sitemaps, and clean status codes.',
    frMetaDescription: 'Une checklist claire pour débutants : HTTPS, viewport mobile, URLs canoniques, sitemaps XML et codes de statut HTTP.',
    categorySlug: 'technical-seo',
    publishedAt: '2026-10-20',
    updatedAt: '2026-11-19',
    readingTimeMinutes: 7,
    popular: true,
    coverImage: '/src/assets/images/blog_web_performance_1797029965094.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro: 'Le SEO technique garantit que les moteurs de recherche peuvent explorer, comprendre et indexer votre site sans obstacle.',
    sections: [
      {
        heading: 'Essential Technical Foundations',
        paragraphs: [
          'Technical SEO focuses on how your website is delivered and structured rather than the prose on the page. Five foundational checks resolve the majority of beginner issues.',
        ],
        checklist: [
          'Serve every page over HTTPS with valid TLS certificates',
          'Include <meta name="viewport" content="width=device-width, initial-scale=1.0">',
          'Declare a self-referencing canonical URL on every indexable page',
          'Publish an XML sitemap and reference it inside robots.txt',
          'Eliminate 404 internal links and multi-hop redirect chains',
        ],
      },
      {
        heading: 'Keep Crawl Paths Simple',
        paragraphs: [
          'Every important page should be reachable via standard <a href> links within a few clicks from your homepage rather than hidden behind JavaScript-only click handlers.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Do beginners need to edit server configuration files?',
        answer: 'Most modern hosts and CMS platforms handle HTTPS and basic redirects automatically, while robots.txt and metadata can be managed cleanly through templates or configuration.',
      },
    ],
    relatedToolIds: ['canonical-checker', 'redirect-checker', 'robots-txt-generator'],
    relatedArticleSlugs: ['how-to-perform-complete-website-seo-audit', 'what-is-a-canonical-url'],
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
    relatedArticleSlugs: ['how-to-write-effective-meta-descriptions', 'how-to-fix-duplicate-title-tags'],
  },
  {
    slug: 'how-to-write-effective-meta-descriptions',
    title: 'How to Write Effective Meta Descriptions',
    frTitle: 'Comment rédiger des méta-descriptions efficaces',
    metaDescription: 'Craft accurate 120–160 character meta descriptions that summarize page value and encourage qualified clicks.',
    frMetaDescription: 'Rédigez des méta-descriptions précises de 120 à 160 caractères résumant la valeur réelle de votre page.',
    categorySlug: 'on-page-seo',
    publishedAt: '2026-10-24',
    updatedAt: '2026-11-12',
    readingTimeMinutes: 5,
    author: EDITORIAL_AUTHOR,
    frIntro: 'Bien qu’elle ne soit pas un facteur de classement direct, une méta-description précise aide l’internaute à comprendre pourquoi votre page répond à sa question.',
    sections: [
      {
        heading: 'Summarize What the Visitor Actually Gets',
        paragraphs: [
          'Treat the meta description as an honest two-sentence summary. State what the page covers, who it helps, and what action the reader can take, staying within 120 to 160 characters.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Why does Google sometimes rewrite my meta description?',
        answer: 'Search engines dynamically generate snippets from page text when a query targets a specific subsection not covered by the static meta description.',
      },
    ],
    relatedToolIds: ['meta-description-checker', 'serp-snippet-preview'],
    relatedArticleSlugs: ['how-to-write-seo-friendly-titles', 'how-to-structure-h1-h2-h3-headings'],
  },
  {
    slug: 'what-is-a-canonical-url',
    title: 'What Is a Canonical URL?',
    frTitle: 'Qu’est-ce qu’une URL canonique ?',
    metaDescription: 'Understand how <link rel="canonical"> prevents duplicate content across query parameters, trailing slashes, and HTTP/HTTPS variants.',
    frMetaDescription: 'Comprenez comment la balise <link rel="canonical"> évite la duplication entre paramètres URL et variantes HTTP/HTTPS.',
    categorySlug: 'technical-seo',
    publishedAt: '2026-10-26',
    updatedAt: '2026-11-18',
    readingTimeMinutes: 6,
    author: EDITORIAL_AUTHOR,
    frIntro: 'Une URL canonique indique aux moteurs de recherche quelle adresse doit être considérée comme la version principale d’une page.',
    sections: [
      {
        heading: 'Why Duplicate URLs Happen Naturally',
        paragraphs: [
          'Tracking parameters (?utm_source=...), sorting filters, and trailing slash differences create multiple URLs serving identical content. A self-referencing canonical tag consolidates indexing signals onto one clean URL.',
        ],
        codeExample: `<link rel="canonical" href="https://example.com/pricing" />`,
      },
    ],
    faqs: [
      {
        question: 'Can a page have more than one canonical tag?',
        answer: 'No. Multiple canonical tags create conflicting instructions and may cause crawlers to ignore them.',
      },
    ],
    relatedToolIds: ['canonical-checker', 'utm-url-builder'],
    relatedArticleSlugs: ['technical-seo-checklist-for-beginners', 'technical-seo-for-online-stores'],
  },
  {
    slug: 'how-to-find-broken-links',
    title: 'How to Find Broken Links',
    frTitle: 'Comment trouver et réparer les liens cassés',
    metaDescription: 'Detect 404 and 410 broken links across your pages and learn how to distinguish confirmed errors from bot-protected endpoints.',
    frMetaDescription: 'Détectez les liens en erreur 404 ou 410 sur vos pages et distinguez les vraies pannes des protections anti-bot.',
    categorySlug: 'technical-seo',
    publishedAt: '2026-10-28',
    updatedAt: '2026-11-20',
    readingTimeMinutes: 6,
    author: EDITORIAL_AUTHOR,
    frIntro: 'Les liens cassés dégradent l’expérience utilisateur et gaspillent l’exploration des robots.',
    sections: [
      {
        heading: 'Confirmed Broken Links vs Unverified Responses',
        paragraphs: [
          'When checking external links programmatically, some websites return HTTP 403 or time out to automated HEAD requests even though browsers load them fine. Good audit tools clearly separate confirmed 404/410/5xx failures from unverified responses.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Should I delete a broken external link or replace it?',
        answer: 'If an updated URL exists, update the href; otherwise remove the stale link or cite an active authoritative reference.',
      },
    ],
    relatedToolIds: ['broken-link-checker', 'redirect-checker'],
    relatedArticleSlugs: ['how-to-perform-complete-website-seo-audit', 'how-to-find-technical-seo-errors'],
  },
  {
    slug: 'how-to-fix-missing-image-alt-text',
    title: 'How to Fix Missing Image Alt Text',
    frTitle: 'Comment corriger les attributs alt manquants sur les images',
    metaDescription: 'Write helpful image alt attributes for accessibility and image SEO, and know when to use an empty alt="" for decorative graphics.',
    frMetaDescription: 'Rédigez des textes alternatifs utiles pour l’accessibilité et le SEO, et sachez quand utiliser alt="" pour les visuels décoratifs.',
    categorySlug: 'on-page-seo',
    publishedAt: '2026-10-30',
    updatedAt: '2026-11-16',
    readingTimeMinutes: 5,
    author: EDITORIAL_AUTHOR,
    frIntro: 'L’attribut alt décrit une image aux lecteurs d’écran et aide les moteurs de recherche à en comprendre le contexte.',
    sections: [
      {
        heading: 'Informative vs Decorative Images',
        paragraphs: [
          'Describe what the image shows concisely without stuffing keywords. For purely decorative icons or dividers, use an explicit empty alt="" attribute so screen readers skip them cleanly.',
        ],
        codeExample: `<!-- Informative image -->\n<img src="/chart.png" alt="Quarterly organic traffic breakdown by category" width="800" height="450" />\n\n<!-- Purely decorative graphic -->\n<img src="/divider.svg" alt="" width="40" height="4" />`,
      },
    ],
    faqs: [
      {
        question: 'Is missing alt attribute different from alt=""?',
        answer: 'Yes. Missing alt causes screen readers to read the raw image filename aloud, whereas alt="" intentionally marks the image as decorative.',
      },
    ],
    relatedToolIds: ['image-alt-checker'],
    relatedArticleSlugs: ['how-to-perform-complete-website-seo-audit', 'improve-website-loading-performance'],
  },
  {
    slug: 'how-to-fix-duplicate-title-tags',
    title: 'How to Fix Duplicate Title Tags',
    frTitle: 'Comment corriger les balises title en double',
    metaDescription: 'Eliminate duplicate page titles caused by pagination, archive templates, and parameterized URLs.',
    frMetaDescription: 'Éliminez les balises title dupliquées causées par la pagination, les archives et les paramètres URL.',
    categorySlug: 'on-page-seo',
    publishedAt: '2026-11-01',
    updatedAt: '2026-11-21',
    readingTimeMinutes: 5,
    author: EDITORIAL_AUTHOR,
    frIntro: 'Les titres identiques sur plusieurs URLs rendent plus difficile la distinction entre vos pages dans les résultats de recherche.',
    sections: [
      {
        heading: 'Common Sources of Duplicate Titles',
        paragraphs: [
          'Paginated category pages (/blog?page=2), print views, and tag archives frequently reuse the exact same title template. Append page numbers or category qualifiers dynamically in your layout template.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Do paginated pages need unique titles?',
        answer: 'Yes—adding "Page 2" to the title tag clarifies page identity for both users and crawlers.',
      },
    ],
    relatedToolIds: ['meta-title-checker', 'canonical-checker'],
    relatedArticleSlugs: ['how-to-write-seo-friendly-titles', 'what-is-a-canonical-url'],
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
    relatedArticleSlugs: ['how-to-fix-common-robots-txt-problems', 'what-is-an-xml-sitemap'],
  },
  {
    slug: 'what-is-an-xml-sitemap',
    title: 'What Is an XML Sitemap?',
    frTitle: 'Qu’est-ce qu’un sitemap XML ?',
    metaDescription: 'Learn how XML sitemaps list canonical URLs for search crawlers and how to structure clean sitemap.xml files.',
    frMetaDescription: 'Découvrez comment un sitemap XML liste vos URLs canoniques et facilite la découverte de vos pages.',
    categorySlug: 'technical-seo',
    publishedAt: '2026-11-05',
    updatedAt: '2026-11-24',
    readingTimeMinutes: 5,
    author: EDITORIAL_AUTHOR,
    frIntro: 'Un sitemap XML fournit aux moteurs de recherche une liste propre et à jour des URLs publiques que vous souhaitez voir indexées.',
    sections: [
      {
        heading: 'Include Only Clean, Indexable Canonical URLs',
        paragraphs: [
          'Never include 404 pages, 301 redirect URLs, or noindex pages inside sitemap.xml. Every <loc> entry should return HTTP 200 OK and match its canonical tag.',
        ],
        codeExample: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>https://example.com/en</loc>\n    <changefreq>weekly</changefreq>\n  </url>\n</urlset>`,
      },
    ],
    faqs: [
      {
        question: 'Where should I declare my sitemap URL?',
        answer: 'Reference it at the bottom of your robots.txt file with "Sitemap: https://yourdomain.com/sitemap.xml".',
      },
    ],
    relatedToolIds: ['xml-sitemap-viewer', 'xml-sitemap-generator'],
    relatedArticleSlugs: ['how-to-fix-common-robots-txt-problems', 'check-whether-google-can-index-website'],
  },
  {
    slug: 'how-to-fix-common-robots-txt-problems',
    title: 'How to Fix Common Robots.txt Problems',
    frTitle: 'Comment corriger les erreurs courantes du fichier robots.txt',
    metaDescription: 'Avoid accidental sitewide crawl blocks, invalid syntax, and missing sitemap directives in robots.txt.',
    frMetaDescription: 'Évitez les blocages globaux accidentels, les erreurs de syntaxe et les sitemaps absents dans robots.txt.',
    categorySlug: 'technical-seo',
    publishedAt: '2026-11-07',
    updatedAt: '2026-11-23',
    readingTimeMinutes: 5,
    author: EDITORIAL_AUTHOR,
    frIntro: 'Une seule ligne mal configurée dans robots.txt peut bloquer l’exploration de tout un site web.',
    sections: [
      {
        heading: 'Clean Baseline Robots.txt Pattern',
        paragraphs: [
          'Keep robots.txt focused on blocking internal search results, private dashboards, and API endpoints—never block CSS or JavaScript assets required to render your layout.',
        ],
        codeExample: `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /dashboard/\nSitemap: https://example.com/sitemap.xml`,
      },
    ],
    faqs: [
      {
        question: 'Is robots.txt a security mechanism for private files?',
        answer: 'No. robots.txt is publicly readable and only advises compliant crawlers. Protect private endpoints with authentication.',
      },
    ],
    relatedToolIds: ['robots-txt-viewer', 'robots-txt-generator'],
    relatedArticleSlugs: ['what-is-an-xml-sitemap', 'check-whether-google-can-index-website'],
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
    relatedArticleSlugs: ['technical-seo-checklist-for-beginners', 'how-to-fix-missing-image-alt-text'],
  },
  {
    slug: 'how-to-structure-h1-h2-h3-headings',
    title: 'How to Structure H1, H2 and H3 Headings',
    frTitle: 'Comment structurer les titres H1, H2 et H3',
    metaDescription: 'Build logical, accessible document outlines using sequential H1, H2, and H3 headings without skipping hierarchy levels.',
    frMetaDescription: 'Construisez une hiérarchie documentaire logique et accessible avec des balises H1, H2 et H3 séquentielles.',
    categorySlug: 'content-optimization',
    publishedAt: '2026-11-11',
    updatedAt: '2026-11-22',
    readingTimeMinutes: 5,
    author: EDITORIAL_AUTHOR,
    frIntro: 'Une hiérarchie de titres claire facilite la lecture rapide des visiteurs et la structuration sémantique des moteurs.',
    sections: [
      {
        heading: 'Treat Headings as an Outline, Not Font Styling',
        paragraphs: [
          'Never choose an H3 instead of an H2 simply because you want smaller text—use CSS classes for visual size and keep semantic HTML levels strictly ordered.',
        ],
      },
    ],
    faqs: [
      {
        question: 'How many H1 tags should a page have?',
        answer: 'Use one clear H1 for the primary page topic, then use H2 for major sections and H3 for subsections.',
      },
    ],
    relatedToolIds: ['h1-checker', 'content-outline-generator'],
    relatedArticleSlugs: ['how-to-write-seo-friendly-titles', 'how-to-perform-complete-website-seo-audit'],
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
    relatedArticleSlugs: ['how-to-perform-complete-website-seo-audit', 'how-to-find-broken-links'],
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
    relatedArticleSlugs: ['technical-seo-checklist-for-beginners', 'how-to-fix-duplicate-title-tags'],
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
    relatedArticleSlugs: ['what-is-a-canonical-url', 'how-to-perform-complete-website-seo-audit'],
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
    relatedArticleSlugs: ['how-to-structure-h1-h2-h3-headings', 'how-to-write-seo-friendly-titles'],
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
    relatedArticleSlugs: ['how-to-perform-complete-website-seo-audit', 'what-is-a-canonical-url'],
  },
];

export const BLOG_ARTICLES: BlogArticle[] = [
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
