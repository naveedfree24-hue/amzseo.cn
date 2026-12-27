import { EDITORIAL_AUTHOR, type BlogArticle } from './blogTypes.ts';

export const MASTER_BLOG_POSTS_BATCH_2: BlogArticle[] = [
  {
    slug: 'how-to-find-and-fix-broken-404-links-before-losing-rankings',
    title: 'How to Find and Fix Broken 404 Links Before Losing Search Rankings',
    frTitle: 'Comment détecter et réparer les liens cassés 404 avant de perdre vos positions',
    metaTitle: 'Find & Fix Broken 404 Links Free | naviseo.org',
    metaDescription: 'Scan up to 15 internal and external hyperlinks per URL, isolate confirmed HTTP 404/410 dead ends from 403 bot shields, free with zero APIs on naviseo.org.',
    frMetaDescription: 'Scannez les liens internes et externes de vos pages, isolez les erreurs 404/410 confirmées et réparez vos ancres gratuitement sur naviseo.org.',
    primaryKeyword: 'how to find and fix broken 404 links before losing search rankings',
    categorySlug: 'technical-seo',
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    readingTimeMinutes: 6,
    popular: true,
    coverImage: '/src/assets/images/blog_redirect_speed_photo_1797088283985.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro: 'Les liens internes cassés gaspillent le budget d’exploration et interrompent le parcours de vos visiteurs. Découvrez comment isoler les vraies erreurs 404 sans faux positifs.',
    sections: [
      {
        heading: 'Why do broken 404 links hurt crawl efficiency and visitor trust?',
        directAnswer: 'Every internal hyperlink pointing to an HTTP 404 or 410 dead end leaks internal PageRank equity, stops crawlers from discovering updated routes, and creates abrupt conversion drop-offs.',
        paragraphs: [
          'Over months of product updates, blog renames, and retired external references, even well-maintained websites accumulate silent broken hyperlinks inside navigation footers and older tutorials.',
          'Separating genuine 404/410/5xx failures from external servers returning HTTP 403 bot blocks prevents engineering teams from deleting valid citations unnecessarily.',
        ],
        tableData: {
          caption: 'HTTP Link Verification States & Corrective Actions',
          headers: ['Observed HTTP Code', 'Audit Classification', 'Meaning', 'Action to Take'],
          rows: [
            ['HTTP 200 – 299', 'Verified OK', 'Destination resolves cleanly', 'Keep link active'],
            ['HTTP 404 / 410 / 5xx', 'Confirmed Broken', 'Page removed or server failed', 'Update href or point 301 redirect cleanly'],
            ['HTTP 403 / Timeout', 'Unverified', 'Bot shield blocks automated HEAD checks', 'Verify target URL manually in browser'],
          ],
        },
      },
      {
        heading: 'How can you scan page links safely without paying for external crawl credits?',
        directAnswer: 'Paste any live article or landing page into the naviseo.org Broken Link Checker to verify up to 15 unique internal and external hyperlinks via our SSRF-hardened server fetcher.',
        paragraphs: [
          'Our server inspects each destination cleanly while blocking private IP ranges and loopback addresses—requiring zero third-party crawling API tokens or accounts.',
        ],
        checklist: [
          'Run a spot scan on key cornerstone URLs inside /en/tools/broken-link-checker',
          'Update any 301-redirected internal hrefs using /en/tools/redirect-checker',
          'Ensure deleted URLs are also removed from your sitemap via /en/tools/xml-sitemap-viewer',
          'Re-run the full SEO Checker after deploying template link fixes',
        ],
      },
      {
        heading: 'When should you set up a 301 redirect versus removing a dead link altogether?',
        directAnswer: 'Update internal links directly to the new HTTP 200 destination first, preserve single-hop 301 redirects for external bookmarks and backlinks, and return 410 Gone when an item has no equivalent replacement.',
        paragraphs: [
          'Relying solely on redirects for internal menu links still wastes extra round trips on every click—always fix internal <a href> attributes right in your source templates.',
        ],
      },
    ],
    externalSources: [
      { label: 'IETF RFC 9110: HTTP Semantics — Client Error 4xx Status Codes', url: 'https://www.rfc-editor.org/rfc/rfc9110#name-client-error-4xx' },
      { label: 'Google Search Central: How HTTP status codes affect search', url: 'https://developers.google.com/search/docs/crawling-indexing/http-network-errors' },
    ],
    faqs: [
      {
        question: 'Why does Broken Link Checker mark some working sites as Unverified instead of OK?',
        answer: 'Many news publishers and enterprise firewalls reject automated server HEAD requests with HTTP 403 or 429; labeling them Unverified prevents false 404 alarms.',
      },
      {
        question: 'Does scanning my website for broken links require paid crawler API keys?',
        answer: 'No. Link sampling runs natively on naviseo.org’s own SSRF-protected HTTP client with zero paid third-party services.',
      },
      {
        question: 'Can broken external links trigger a manual Google penalty?',
        answer: 'No direct manual penalty exists for a few dead citations, though clusters of broken outbound links erode content freshness and user helpfulness signals.',
      },
      {
        question: 'Which companion tool reveals if a link bounces through multiple 301 hops?',
        answer: 'Paste any suspicious redirect URL into the Redirect Checker to inspect every intermediate HTTP status code and response latency.',
      },
    ],
    relatedToolIds: ['broken-link-checker', 'redirect-checker', 'xml-sitemap-viewer'],
    relatedArticleSlugs: ['how-to-find-and-fix-broken-404-links-before-losing-rankings', 'how-to-find-and-eliminate-301-redirect-chains-slowing-page-speed'],
  },
  {
    slug: 'how-to-fix-missing-image-alt-text-and-cls-dimensions-seo',
    title: 'How to Fix Missing Image Alt Text and CLS Width-Height Attributes Safely',
    frTitle: 'Comment corriger les attributs alt manquants et stabiliser le CLS des images',
    metaTitle: 'Fix Image Alt Text & CLS Sizes Free | naviseo.org',
    metaDescription: 'Audit up to 50 live <img> tags per webpage for missing alt descriptions and explicit width/height attributes to stop layout shift free on naviseo.org.',
    frMetaDescription: 'Vérifiez jusqu’à 50 balises <img> par page pour corriger les attributs alt et dimensions manquantes gratuitement sur naviseo.org.',
    primaryKeyword: 'how to fix missing image alt text and cls dimensions seo',
    categorySlug: 'website-optimization',
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    readingTimeMinutes: 6,
    coverImage: '/src/assets/images/blog_web_performance_1797029965094.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro: 'Les images sans attributs width et height provoquent des sauts de mise en page (CLS), tandis que les attributs alt absents pénalisent l’accessibilité et Google Images.',
    sections: [
      {
        heading: 'How do missing width and height attributes trigger Cumulative Layout Shift (CLS)?',
        directAnswer: 'Without explicit HTML width and height attributes on an <img> element, browsers collapse image height to zero until the file downloads—causing paragraphs and buttons below to jump abruptly.',
        paragraphs: [
          'Modern browsers compute the intrinsic aspect ratio directly from HTML width and height attributes alongside CSS max-width: 100%; height: auto;, reserving exact vertical layout space on frame one.',
          'Meanwhile, descriptive alt attributes up to ~125 characters make charts, screenshots, and product photographs legible to screen readers and searchable inside Google Images.',
        ],
        tableData: {
          caption: 'Image HTML Attribute Rules for Accessibility & Core Web Vitals',
          headers: ['Image Role', 'Required alt Attribute', 'Width & Height Attributes', 'SEO & UX Benefit'],
          rows: [
            ['Product Photo / Diagram', 'alt="Concise 5–15 word description"', 'Explicit width="800" height="450"', 'Image SEO + Zero CLS layout jump'],
            ['Decorative UI Divider', 'alt="" (intentional empty string)', 'Explicit dimensions set', 'Screen readers skip cleanly'],
            ['Missing alt Attribute', 'None present in DOM', 'Often omitted on CMS embeds', 'Fails WCAG accessibility & SEO audit'],
          ],
        },
      },
      {
        heading: 'How can you inspect every image tag on a live page in one pass?',
        directAnswer: 'Enter any webpage URL into the naviseo.org Image Alt Text Checker to parse up to 50 rendered <img> elements and flag missing alt or dimension attributes instantly.',
        paragraphs: [
          'The inspector parses live HTML returned from the target origin with zero external paid APIs, listing every image src, alt state, and declared pixel dimension in a scannable table.',
        ],
        checklist: [
          'Inspect live page media via /en/tools/image-alt-checker',
          'Add concise descriptive alt text (≤ 125 chars) on informative diagrams and photos',
          'Set matching width and height attributes on hero and gallery <img> tags',
          'Pair clean social preview sizing using /en/tools/open-graph-checker',
        ],
        codeExample: `<!-- Prevents layout shift while preserving responsive CSS scaling -->\n<img src="/assets/seo-audit-chart.jpg" alt="Technical SEO category weight breakdown bar chart" width="1200" height="675" class="w-full h-auto" />`,
      },
      {
        heading: 'When is an empty alt="" attribute technically better than describing an icon?',
        directAnswer: 'Use an explicit empty alt="" strictly for purely decorative borders, background patterns, or redundant arrow icons adjacent to clear button text so assistive technology skips visual noise.',
        paragraphs: [
          'Omitting the alt attribute completely forces screen readers to vocalize ugly file hashes like image_179702.jpg, whereas alt="" deliberately signals decorative intent per W3C WAI standards.',
        ],
      },
    ],
    externalSources: [
      { label: 'W3C WAI Images Tutorial: Decision Tree for Decorative vs Informative Alt Text', url: 'https://www.w3.org/WAI/tutorials/images/decision-tree/' },
      { label: 'web.dev (Google): Optimize Cumulative Layout Shift (CLS) with Image Dimensions', url: 'https://web.dev/articles/optimize-cls#images_without_dimensions' },
    ],
    faqs: [
      {
        question: 'Does adding HTML width="1200" height="675" break responsive mobile layouts?',
        answer: 'No. When paired with CSS width: 100%; height: auto;, browsers use width and height solely to lock the aspect ratio before image pixels finish loading.',
      },
      {
        question: 'Does Image Alt Text Checker upload my private images to external vision AI?',
        answer: 'No. It reads only the public HTML <img> attributes returned by the URL without sending files to third-party vision models.',
      },
      {
        question: 'Can SVG icons cause CLS layout shifts if width and height are missing?',
        answer: 'Yes. Unconstrained inline or external SVGs without explicit viewBox/width/height sizing can briefly flash at full viewport width before CSS applies.',
      },
      {
        question: 'Which companion tool ensures my main article cover works smoothly on social shares?',
        answer: 'Use the Open Graph Checker to verify og:image points to an absolute 1200×630 HTTPS URL accessible to LinkedIn and X scrapers.',
      },
    ],
    relatedToolIds: ['image-alt-checker', 'open-graph-checker', 'meta-description-checker'],
    relatedArticleSlugs: ['how-to-fix-missing-image-alt-text-and-cls-dimensions-seo', 'improve-website-loading-performance'],
  },
  {
    slug: 'how-to-check-seo-word-count-and-track-keywords-with-csv',
    title: 'How to Check SEO Word Count and Track Keyword Targets Using Free CSV Templates',
    frTitle: 'Comment analyser le nombre de mots SEO et suivre vos mots-clés en CSV gratuit',
    metaTitle: 'Word Count & Keyword CSV Tracker | naviseo.org',
    metaDescription: 'Measure words, 200-WPM reading time, and export RFC 4180 Search Console keyword CSV sheets 100% locally in browser memory free on naviseo.org.',
    frMetaDescription: 'Mesurez vos mots, le temps de lecture et exportez vos feuilles de suivi CSV Search Console 100% localement sur naviseo.org.',
    primaryKeyword: 'how to check seo word count and track keywords with csv',
    categorySlug: 'seo-tools',
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    readingTimeMinutes: 5,
    coverImage: '/src/assets/images/blog_onpage_seo_1797029964536.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro: 'Mesurez la longueur réelle de vos textes sans envoyer de brouillons sur un serveur, puis associez chaque requête cible à une URL unique via un modèle CSV standard.',
    sections: [
      {
        heading: 'How much word count does an informational SEO guide actually need?',
        directAnswer: 'Target complete, concise coverage of the reader’s question rather than arbitrary word inflation—keeping core guides above 600–900 words only when subtopics, tables, and FAQs genuinely add value.',
        paragraphs: [
          'Extremely thin landing pages below 300 words often fail to give search engines enough topical context, whereas padded 3,000-word essays drive visitors away before reaching the answer.',
          'Monitoring sentence length and 200-words-per-minute reading time locally helps writers keep tutorials crisp, scannable, and faithful to user intent.',
        ],
        tableData: {
          caption: 'Browser-Local Content Sizing & Tracking Standards',
          headers: ['Page Type', 'Typical Word Range', 'Reading Time (200 WPM)', 'Primary Tracking Asset'],
          rows: [
            ['Focused Tool / Landing Page', '350 – 750 words', '2 – 4 minutes', 'Target URL + primary query row'],
            ['Step-by-Step Technical Guide', '850 – 1,500 words', '4 – 8 minutes', 'Primary query + FAQ coverage log'],
            ['Multi-Topic Hub Documentation', '1,600+ words', '8+ minutes', 'Sub-anchor cluster URL mapping'],
          ],
        },
      },
      {
        heading: 'How can you count words and organize keyword CSVs 100% privately in your browser?',
        directAnswer: 'Use the naviseo.org Word Counter and Keyword Tracking Template Generator locally in browser memory—zero draft text or keyword lists are ever sent over the network.',
        paragraphs: [
          'Every character calculation, bigram count, and UTF-8 RFC 4180 CSV export executes inside client-side JavaScript so unreleased product campaigns stay strictly on your machine.',
        ],
        checklist: [
          'Check total words, sentences, and reading time inside /en/tools/word-counter',
          'Audit repeated phrases for natural flow via /en/tools/keyword-density',
          'Map 1 primary query per unique URL using /en/tools/keyword-tracking-template',
          'Update monthly positions directly from free Google Search Console exports',
        ],
      },
      {
        heading: 'Why does mapping keywords in a CSV prevent accidental content cannibalization?',
        directAnswer: 'Assigning each long-tail query to one dedicated target URL in a spreadsheet makes overlapping article ideas obvious before writers accidentally publish two competing pages.',
        paragraphs: [
          'When two posts chase the exact same intent, search engines split impressions and links between them—consolidating queries cleanly in CSV form keeps site architecture disciplined.',
        ],
      },
    ],
    externalSources: [
      { label: 'Google Search Central: Monitoring Performance in Search Console', url: 'https://developers.google.com/search/docs/monitor-debug/search-console-start' },
      { label: 'IETF RFC 4180: Common Format and MIME Type for Comma-Separated Values (CSV)', url: 'https://www.rfc-editor.org/rfc/rfc4180' },
    ],
    faqs: [
      {
        question: 'Are my unpublished drafts or keyword CSV rows stored on naviseo.org servers?',
        answer: 'Never. Both Word Counter and Keyword Tracking Template Generator execute 100% locally inside your browser tab.',
      },
      {
        question: 'Does the exported CSV template open cleanly with accents in Excel and LibreOffice?',
        answer: 'Yes. Fields containing commas or quotes are properly RFC 4180 double-quoted in UTF-8 so spreadsheets parse columns cleanly.',
      },
      {
        question: 'Why does naviseo.org avoid paid third-party rank-tracker APIs?',
        answer: 'Combining our free CSV mapping template with first-party Google Search Console exports gives exact verified impression and position metrics at €0 ongoing cost.',
      },
      {
        question: 'Which companion tool helps draft clean H1–H3 subheadings before writing?',
        answer: 'Use the SEO Content Outline Generator to lay out sequential sections before counting final words.',
      },
    ],
    relatedToolIds: ['word-counter', 'keyword-tracking-template', 'keyword-density'],
    relatedArticleSlugs: ['how-to-check-keyword-density-without-over-optimizing-blog-articles', 'how-to-build-an-seo-content-outline-using-h1-h2-h3-hierarchy'],
  },
  {
    slug: 'how-to-build-an-seo-content-outline-using-h1-h2-h3-hierarchy',
    title: 'How to Build an SEO Content Outline Using Semantic H1, H2, and H3 Hierarchy',
    frTitle: 'Comment structurer un plan d’article SEO avec une hiérarchie H1, H2 et H3',
    metaTitle: 'Build Semantic SEO Outlines Free | naviseo.org',
    metaDescription: 'Generate sequential H1/H2/H3 outlines for how-to guides, checklists, and comparisons 100% offline with zero AI APIs or signup on naviseo.org.',
    frMetaDescription: 'Générez des plans sémantiques H1/H2/H3 pour guides pratiques, checklists et comparatifs 100% hors ligne sur naviseo.org.',
    primaryKeyword: 'how to build an seo content outline using h1 h2 h3 hierarchy',
    categorySlug: 'content-optimization',
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    readingTimeMinutes: 5,
    coverImage: '/src/assets/images/blog_serp_snippet_photo_1797088283179.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro: 'Un plan éditorial structuré avec un seul H1 et des H2/H3 séquentiels aide à la fois vos lecteurs à scanner l’article et les moteurs de recherche à extraire des réponses précises.',
    sections: [
      {
        heading: 'Why does semantic H1 -> H2 -> H3 nesting matter before you write paragraph one?',
        directAnswer: 'Sequential heading nesting lets crawlers, screen readers, and AI answer engines map every subtopic back to the page’s single primary H1 without guessing section boundaries.',
        paragraphs: [
          'Jumping directly from an H1 headline to an H4 because of smaller font styles breaks the document tree for assistive technology and dilutes topical hierarchy.',
          'Framing each H2 as a concrete user question—immediately followed by a one-sentence direct factual answer—also makes technical tutorials far easier to scan and quote accurately.',
        ],
        tableData: {
          caption: 'Content Outline Templates by Search Intent',
          headers: ['Search Intent', 'H1 Framing Pattern', 'Core H2 Sequence', 'Best Supporting Element'],
          rows: [
            ['How-To Workflow', 'How to [Action] [Constraint]', 'Why issue occurs -> Step-by-step fix -> Edge cases', 'Numbered action checklist'],
            ['Audit Checklist', '[Topic]: Complete Checklist', 'Prep checks -> Core audit steps -> Post-fix verify', 'Pass/fail specification table'],
            ['Method Comparison', '[Method A] vs [Method B]', 'Criteria overview -> Side-by-side tradeoffs -> Decision', 'Comparison matrix HTML table'],
          ],
        },
      },
      {
        heading: 'How can you generate clean article outlines offline without external LLM APIs?',
        directAnswer: 'Select How-To Guide, Audit Checklist, or Comparison Guide inside the naviseo.org SEO Content Outline Generator to build a complete semantic skeleton 100% locally in browser memory.',
        paragraphs: [
          'Because structure generation relies purely on deterministic client-side templates, confidential editorial calendars and unreleased product briefs stay strictly private.',
        ],
        checklist: [
          'Draft your structured H1 -> H2 -> H3 skeleton in /en/tools/content-outline-generator',
          'Confirm the published template renders exactly 1 H1 via /en/tools/h1-checker',
          'Track reading length and section pacing inside /en/tools/word-counter',
          'Test final headline truncation before publishing with /en/tools/meta-title-checker',
        ],
      },
      {
        heading: 'How should H2 headings pair with HTML tables and FAQ blocks for extractability?',
        directAnswer: 'Follow each H2 question immediately with a one-sentence summary, keep specification comparisons inside plain text-based HTML tables, and close with 4 non-repetitive FAQs.',
        paragraphs: [
          'Never trap numerical limits or step-by-step matrices inside flat JPEG screenshots where screen readers and crawlers cannot parse cell text reliably.',
        ],
      },
    ],
    externalSources: [
      { label: 'WHATWG HTML Living Standard: Headings and Sections Algorithm', url: 'https://html.spec.whatwg.org/multipage/sections.html#headings-and-sections' },
      { label: 'W3C WAI Web Accessibility Tutorials: Page Structure & Headings', url: 'https://www.w3.org/WAI/tutorials/page-structure/headings/' },
    ],
    faqs: [
      {
        question: 'Does SEO Content Outline Generator send my article topics to an external AI model?',
        answer: 'No. Outlines are assembled deterministically 100% locally inside browser JavaScript with zero third-party LLM calls.',
      },
      {
        question: 'Can a well-structured article skip H2 and go directly to H3 for sub-bullets?',
        answer: 'Avoid skipping levels. Keep major sections as H2 and reserve H3 strictly for nested subsections underneath an H2.',
      },
      {
        question: 'How many H2 headings should an 800-word technical guide contain?',
        answer: 'Three to five well-focused H2 sections provide crisp scannability without fragmenting short paragraphs excessively.',
      },
      {
        question: 'Which companion tool audits live H1 headings once my CMS publishes the draft?',
        answer: 'Run the live URL through our H1 Checker to make sure your theme header logo is not injecting an unexpected second H1.',
      },
    ],
    relatedToolIds: ['content-outline-generator', 'h1-checker', 'word-counter'],
    relatedArticleSlugs: ['how-to-optimize-h1-h6-heading-hierarchy-for-google-and-llm-extraction', 'how-to-fix-multiple-h1-headings-on-wordpress-and-react-pages'],
  },
  {
    slug: 'how-to-create-a-valid-xml-sitemap-and-robots-txt-from-scratch',
    title: 'How to Create a Valid XML Sitemap and Robots.txt File From Scratch Offline',
    frTitle: 'Comment créer un sitemap XML valide et un robots.txt de zéro hors ligne',
    metaTitle: 'Create Sitemap.xml & Robots.txt Free | naviseo.org',
    metaDescription: 'Build standards-compliant UTF-8 sitemap.xml and robots.txt launch files 100% offline in browser memory, validate URLs cleanly, and download free on naviseo.org.',
    frMetaDescription: 'Créez et téléchargez gratuitement un sitemap.xml UTF-8 valide et un robots.txt propre 100% hors ligne sur naviseo.org.',
    primaryKeyword: 'how to create a valid xml sitemap and robots txt from scratch',
    categorySlug: 'technical-seo',
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    readingTimeMinutes: 6,
    coverImage: '/src/assets/images/blog_crawler_robots_photo_1797088283820.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro: 'Préparer ensemble un sitemap XML UTF-8 et un fichier robots.txt avant le lancement d’un site garantit une découverte propre dès le premier passage des robots.',
    sections: [
      {
        heading: 'Why should XML sitemap generation and robots.txt creation happen together before launch?',
        directAnswer: 'Your robots.txt file tells search bots which private folders to skip while advertising the exact absolute URL of your sitemap.xml discovery feed in one coordinated crawl contract.',
        paragraphs: [
          'Publishing a clean sitemap without linking it in robots.txt delays initial discovery for smaller domains, while pointing robots.txt at a malformed sitemap containing unescaped ampersands breaks XML ingestion.',
          'Preparing both files offline lets developers review every route cleanly prior to opening DNS or switching off staging passwords.',
        ],
        tableData: {
          caption: 'Pre-Launch Sitemap.xml & Robots.txt Verification Specs',
          headers: ['Launch File', 'Root URL Path', 'Protocol Standard', 'Critical Pitfall to Prevent'],
          rows: [
            ['robots.txt', 'https://domain.com/robots.txt', 'IETF RFC 9309 plain text', 'Leaving Disallow: / or blocking .css/.js assets'],
            ['sitemap.xml', 'https://domain.com/sitemap.xml', 'Sitemaps.org 0.9 UTF-8 XML', 'Listing 404, 301, or unescaped &amp; URLs'],
            ['Cross-Reference', 'Bottom of robots.txt', 'Sitemap: https://.../sitemap.xml', 'Pointing to relative /sitemap.xml instead of full URL'],
          ],
        },
      },
      {
        heading: 'How can you generate and download clean launch files locally without plugins?',
        directAnswer: 'Paste canonical HTTPS URLs into the naviseo.org XML Sitemap Generator, configure private Disallow paths in the Robots.txt Generator, and download both files 100% offline.',
        paragraphs: [
          'Our XML Sitemap Generator automatically encodes ampersands (&amp;) and brackets cleanly, while both downloadable artifacts contain zero watermarks or hidden telemetry.',
        ],
        checklist: [
          'Compile UTF-8 Sitemaps.org 0.9 markup in /en/tools/xml-sitemap-generator',
          'Draft User-agent rules and Sitemap pointer in /en/tools/robots-txt-generator',
          'After deploying to production, verify live XML parsing via /en/tools/xml-sitemap-viewer',
          'Confirm HTTP 200 and rules immediately via /en/tools/robots-txt-viewer',
        ],
        codeExample: `User-agent: *\nAllow: /\nDisallow: /dashboard/\nDisallow: /api/\nSitemap: https://example.com/sitemap.xml`,
      },
      {
        heading: 'What should you verify immediately after uploading sitemap.xml and robots.txt?',
        directAnswer: 'Fetch both root files live over HTTPS to ensure your web server sends HTTP 200 OK with valid Content-Type headers instead of redirecting missing paths to an HTML homepage.',
        paragraphs: [
          'Single Page Application catch-all routes often mistakenly serve index.html on /sitemap.xml or /robots.txt, causing XML parsers and crawlers to fail silently unless excluded from SPA rewrites.',
        ],
      },
    ],
    externalSources: [
      { label: 'Sitemaps.org: Protocol & XML Tag Reference', url: 'https://www.sitemaps.org/protocol.html' },
      { label: 'IETF RFC 9309: Robots Exclusion Protocol', url: 'https://www.rfc-editor.org/rfc/rfc9309' },
    ],
    faqs: [
      {
        question: 'Does XML Sitemap Generator upload my domain URL list anywhere?',
        answer: 'No. XML formatting and file download execute strictly inside local browser memory with zero network uploads.',
      },
      {
        question: 'Why did my live sitemap inspection warn that the server returned an HTML page?',
        answer: 'Many React or Next.js catch-all rewrites serve index.html when /sitemap.xml is missing—always add explicit static/server handling for /sitemap.xml and /robots.txt.',
      },
      {
        question: 'Can a single sitemap.xml exceed 50,000 URLs?',
        answer: 'No. Per the Sitemaps.org protocol, split larger URL inventories across child sitemaps referenced by a root <sitemapindex>.',
      },
      {
        question: 'Which companion tool checks whether live robots.txt rules block important pages?',
        answer: 'Run the live domain through Robots.txt Viewer after deploying to inspect final HTTP status, Sitemap lines, and Disallow rules.',
      },
    ],
    relatedToolIds: ['xml-sitemap-generator', 'robots-txt-generator', 'xml-sitemap-viewer'],
    relatedArticleSlugs: ['how-to-inspect-xml-sitemap-urls-returning-404-or-redirect-errors', 'how-to-audit-robots-txt-disallow-rules-blocking-googlebot-crawl'],
  },
];
