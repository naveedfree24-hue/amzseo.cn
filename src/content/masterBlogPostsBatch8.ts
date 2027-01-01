import { EDITORIAL_AUTHOR, type BlogArticle } from './blogTypes.ts';

export const MASTER_BLOG_POSTS_BATCH_8: BlogArticle[] = [
  {
    slug: 'meta-title-checker-complete-audit-workflow-guide',
    title: 'Meta Title Checker Guide: Complete Diagnostic Workflow to Audit Live Pages',
    frTitle: 'Guide Vérificateur de Meta Title : Workflow Complet d’Audit SEO en Direct',
    metaTitle: 'Meta Title Checker: Complete Live Audit Guide | naviseo.org',
    metaDescription:
      'Use a live meta title checker workflow to extract raw HTML <title> tags, catch duplicate titles, check display width, and prevent Google title rewrites.',
    frMetaDescription:
      'Utilisez un vérificateur de balise title en direct pour extraire le HTML brut, détecter les doublons et éviter les réécritures dans Google.',
    primaryKeyword: 'meta title checker',
    shortTailKeywords: ['meta title checker', 'title tag audit', 'seo title analysis'],
    longTailKeywords: [
      'how to use a meta title checker on any live webpage without plugins',
      'how to diagnose rewritten or duplicate title tags across a site',
    ],
    backlinkAnchorText: 'Open Meta Title Checker',
    categorySlug: 'seo-tools',
    publishedAt: '2026-12-19',
    updatedAt: '2026-12-19',
    readingTimeMinutes: 8,
    featured: true,
    popular: true,
    coverImage: '/src/assets/images/blog_serp_snippet_photo_1797088283179.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro:
      'Un vérificateur de meta title fiable lit le HTML réel renvoyé par le serveur afin de repérer les balises manquantes, dupliquées ou trop génériques avant que Google ne réécrive vos titres dans les résultats.',
    sections: [
      {
        heading: 'What should a live meta title checker inspect beyond basic character count?',
        directAnswer:
          'A thorough meta title checker inspects whether the <title> element exists in the initial server HTML <head>, counts total occurrences to catch duplicate tags, measures real Arial pixel width as editorial guidance, verifies uniqueness across the site, and compares the title against the page H1 and Open Graph title.',
        paragraphs: [
          'Counting letters alone misses the real technical failures that hurt clicks and indexing. Pages frequently ship with two <title> tags injected by competing CMS plugins, an empty fallback title on dynamic routes, or a generic label like "Home" that gives Google no reason to keep it.',
          'Google does not enforce a fixed character limit or ranking cutoff on title links. Instead, Google truncates display text based on available screen width and may rewrite titles entirely when they feel repetitive, stuffed with boilerplate, or out of sync with the visible H1 headline.',
          'Run any public URL through the naviseo.org Meta Title Checker (/en/tools/meta-title-checker) to inspect the raw server-fetched <title> string, real Arial pixel-width fit, desktop/mobile SERP previews, and actionable diagnostics in one pass without paid APIs or browser extensions.',
        ],
        tableData: {
          caption: '5-Layer Diagnostic Matrix for a Live Meta Title Audit',
          headers: ['Audit Layer', 'Healthy Signal', 'Red Flag', 'Recommended Tool'],
          rows: [
            ['Raw HTML Presence', 'Exactly 1 <title> inside <head>', '0 tags, 2+ tags, or JS-only injection', '/en/tools/meta-title-checker'],
            ['Display Width Fit', 'Key topic reads clearly early on', 'Core value buried behind brand prefix', '/en/tools/serp-snippet-preview'],
            ['H1 Alignment', '<title> and visible <h1> agree on topic', 'Clickbait title contradicting H1', '/en/tools/h1-checker'],
            ['Sitewide Uniqueness', 'Distinct title per canonical URL', 'Same template title across 20 pages', '/en/checker'],
            ['Social Parity', 'og:title complements <title>', 'Outdated draft title left in og:title', '/en/tools/open-graph-checker'],
          ],
        },
      },
      {
        heading: 'How do you run an end-to-end meta title checker audit on a priority landing page?',
        directAnswer:
          'Fetch the live URL first to inspect the server-delivered <title> tag, confirm it matches the main H1 topic, preview how it renders on desktop and mobile widths, compare it against competing search results, and verify the canonical tag points to the same URL.',
        paragraphs: [
          'Start with pages that already receive Search Console impressions but earn low click-through rates. Comparing the actual query in Google Search Console against the live <title> output often reveals missing specificity—for example, omitting words like "free", "checklist", or the exact product category.',
          'Keep important topic words near the start of the tag naturally so readers scanning both mobile and desktop snippets immediately confirm the page answers their query.',
        ],
        codeExample: `<!-- Healthy, descriptive server-rendered <head> title pairing -->
<title>Free Invoice Template for Freelancers (PDF &amp; Word) | Brand</title>
<meta name="description" content="Download clean, customizable freelance invoice templates in PDF and Word formats with automatic tax line guidance." />
<link rel="canonical" href="https://example.com/freelance-invoice-template" />

<!-- Weak boilerplate pattern that invites truncation & rewrites -->
<title>Brand Name - Official Website - Services - Downloads - Home</title>`,
      },
      {
        heading: 'Why does Google sometimes rewrite a title that passed every checker test?',
        directAnswer:
          'Google generates title links from multiple page signals—including <title>, the primary <h1>, large visual text, anchor text, and og:title—so it rewrites titles that are overly long, stuffed with repeated keywords, mismatched with the heading, or duplicated across many URLs.',
        paragraphs: [
          'Treat any rewrite spotted in live search results as diagnostic feedback rather than a technical penalty. Look closely at whether Google pulled text from your H1 or a subheading: that usually signals readers and Google both prefer a clearer, more concise description of the page.',
        ],
        checklist: [
          'Confirm exactly one <title> element exists in raw server HTML <head>',
          'Place the primary topic naturally and early without keyword repetition',
          'Align the <title> phrasing with the visible <h1> headline on the page',
          'Avoid repeating long taglines or location lists on every template page',
          'Preview desktop and mobile truncation in /en/tools/serp-snippet-preview',
          'Re-check cached og:title and canonical consistency after publishing updates',
        ],
      },
    ],
    plusPoint: {
      title: 'Audit Titles Alongside Click-Through Data, Never in Isolation',
      insight:
        'A clean checker result confirms technical eligibility, while Search Console CTR over 28 days proves whether humans actually prefer your wording over competing results.',
      actionTip: 'Log your title change date and compare clicks and impressions on the exact same URL four weeks later before editing again.',
    },
    externalSources: [
      { label: 'Google Search Central: Influencing Your Title Links in Search Results', url: 'https://developers.google.com/search/docs/appearance/title-link' },
      { label: 'WHATWG HTML Living Standard: The title Element', url: 'https://html.spec.whatwg.org/multipage/semantics.html#the-title-element' },
      { label: 'MDN Web Docs: HTML <title> Element', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/title' },
    ],
    faqs: [
      {
        question: 'Is there a mandatory character limit enforced by Google for meta titles?',
        answer: 'No. Google has no fixed character limit; it displays titles according to available viewport pixel width. Character and pixel meters in checkers are editorial guidance to keep important wording visible.',
      },
      {
        question: 'Can a JavaScript-only title tag hurt SEO?',
        answer: 'Yes. While Google can eventually render JavaScript, social scrapers and fast HTML crawlers rely on the initial server-rendered <title> inside <head>. Always output the final title in SSR or static HTML.',
      },
      {
        question: 'Should I put my brand name at the start or end of every <title>?',
        answer: 'On most content, product, and tool pages, placing your brand name at the end keeps the unique topic visible first. Putting the brand first works best on the homepage or branded legal pages.',
      },
      {
        question: 'Does a meta title checker need a paid API to work accurately?',
        answer: 'No. Fetching the public HTML document directly and parsing the <head> <title> element gives exact, verifiable ground truth without third-party estimates.',
      },
    ],
    relatedToolIds: ['meta-title-checker', 'serp-snippet-preview', 'h1-checker'],
    relatedArticleSlugs: [
      'meta-title-check-fast-pre-publish-qa-guide',
      'meta-title-length-checker-pixel-width-guide',
    ],
  },
  {
    slug: 'meta-title-check-fast-pre-publish-qa-guide',
    title: 'Meta Title Check: The 60-Second Pre-Publish QA Routine for Editors & Teams',
    frTitle: 'Vérification Meta Title : Routine QA de 60 Secondes Avant Publication',
    metaTitle: 'Meta Title Check: 60-Second Pre-Publish QA | naviseo.org',
    metaDescription:
      'Run a fast 60-second meta title check before publishing any blog post, landing page, or product URL in WordPress, Shopify, Webflow, or React.',
    frMetaDescription:
      'Effectuez une vérification rapide du meta title en 60 secondes avant de publier sur WordPress, Shopify, Webflow ou React.',
    primaryKeyword: 'meta title check',
    shortTailKeywords: ['meta title check', 'pre-publish seo qa', 'title checklist'],
    longTailKeywords: [
      'how to run a quick meta title check before publishing a blog post',
      'pre publish title tag qa checklist for wordpress and shopify editors',
    ],
    backlinkAnchorText: 'Run a Quick Meta Title Check',
    categorySlug: 'on-page-seo',
    publishedAt: '2026-12-19',
    updatedAt: '2026-12-19',
    readingTimeMinutes: 6,
    popular: true,
    coverImage: '/src/assets/images/blog_onpage_seo_1797029964536.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro:
      'Une vérification rapide du meta title juste avant publication évite les titres provisoires, les doublons de copier-coller et les années obsolètes oubliées dans le CMS.',
    sections: [
      {
        heading: 'What is the fastest way to complete a reliable meta title check before going live?',
        directAnswer:
          'Before clicking Publish, read the browser tab title aloud, confirm it contains zero draft text or outdated years, make sure the main topic sits early, check that no sibling page uses the same title, and run the staging or live URL through a live HTML checker immediately after deployment.',
        paragraphs: [
          'Editorial teams rarely make complex HTML mistakes—most real-world title errors are simple human slips: cloning an existing page and forgetting to change the SEO title field, leaving "Copy of" or "Draft" in the snippet, or appending a stale brand suffix twice (`| Brand | Brand`).',
          'A repeatable 60-second meta title check catches those slips before Googlebot crawls the URL for the first time, keeping your initial search impression accurate from day one.',
        ],
        tableData: {
          caption: '60-Second Pre-Publish Meta Title Check Table',
          headers: ['Step (Seconds)', 'What to Verify', 'Fast Pass Criteria', 'Common Slip Caught'],
          rows: [
            ['0–15s', 'Uniqueness & Draft Hygiene', 'No "Copy of", "Draft", or old year', 'Cloned CMS templates'],
            ['15–30s', 'Early Topic Clarity', 'Subject reads clearly on a phone tab', 'Generic intro fluff'],
            ['30–45s', 'Separator & Suffix Sanity', 'Single separator, brand appears once', 'Double "| Brand | Brand"'],
            ['45–60s', 'Post-Publish Live Fetch', 'Exact match in /en/tools/meta-title-checker', 'Plugin overriding CMS field'],
          ],
        },
      },
      {
        heading: 'Where do CMS editors accidentally break meta titles on WordPress, Shopify, and Webflow?',
        directAnswer:
          'Each CMS exposes separate fields for the visible page heading and the HTML <title> tag, so editors commonly leave SEO plugin overrides blank, duplicate site names inside custom title fields, or forget to publish updated social preview titles alongside them.',
        paragraphs: [
          'When a CMS appends your site name automatically via a global template, typing the brand name manually into every post creates awkward double branding in search results. Always inspect the rendered preview—not just the raw input box.',
        ],
        codeExample: `<!-- Double-suffix bug caused by manual brand + CMS template -->
Input field:   "Spring Pruning Guide | GardenCo"
CMS template:  "%title% | GardenCo"
Live HTML:     <title>Spring Pruning Guide | GardenCo | GardenCo</title>

<!-- Clean fix: enter topic only when CMS appends brand automatically -->
Input field:   "Spring Pruning Guide for Roses"
Live HTML:     <title>Spring Pruning Guide for Roses | GardenCo</title>`,
      },
      {
        heading: 'Which five-point sign-off checklist should every writer follow?',
        directAnswer:
          'Confirm the title accurately summarizes the article, uses plain natural language, reads cleanly alongside the URL slug and H1, avoids exaggerated claims not backed by the body content, and passes a live HTML check right after publishing.',
        paragraphs: [
          'Even if a post ranks on page one temporarily, a misleading title drives quick pogo-sticking back to search results. Honest, specific wording outperforms sensational phrasing over the long run.',
        ],
        checklist: [
          'Check browser tab title and remove any "Untitled", "Copy", or placeholder tokens',
          'Confirm the brand name appears at most once with one consistent separator (| or –)',
          'Verify the date or version number matches the content if one is included',
          'Ensure no identical title already exists in your blog archive or category pages',
          'Verify the final live URL with /en/tools/meta-title-checker right after publishing',
        ],
      },
    ],
    plusPoint: {
      title: 'Keep a One-Line "Title + Slug + H1" Pairing in Your Content Brief',
      insight:
        'Writing the <title>, URL slug, and H1 side-by-side inside the draft brief guarantees topic consistency before copywriting or CMS formatting even starts.',
      actionTip: 'Pair /en/tools/slug-generator with /en/tools/meta-title-checker during final editorial sign-off.',
    },
    externalSources: [
      { label: 'Google Search Central: Control Your Title Links', url: 'https://developers.google.com/search/docs/appearance/title-link' },
      { label: 'W3C WAI: Providing Informative, Unique Page Titles', url: 'https://www.w3.org/WAI/WCAG22/Understanding/page-titled.html' },
    ],
    faqs: [
      {
        question: 'Should I use a pipe (|), hyphen (-), or en dash (–) in my meta title?',
        answer: 'All three are safe for Google. Choose one clean separator across your entire site for consistency; the pipe (|) is slightly narrower visually than spaced dashes.',
      },
      {
        question: 'Can I keep the exact same wording for my <title> and <h1>?',
        answer: 'Yes, exact or close alignment is completely valid and actually helps reduce unexpected title rewrites. Only shorten the <title> slightly when the H1 is very long for search snippets.',
      },
      {
        question: 'How soon after publishing should I run a live meta title check?',
        answer: 'Check within one minute of publishing (and after clearing any CDN/page cache) so Googlebot sees the intended title on its very first crawl.',
      },
      {
        question: 'Does changing an old meta title hurt existing rankings?',
        answer: 'A small clarity improvement rarely hurts, and often lifts CTR. Avoid stripping out core descriptive terms that already drive qualified Search Console impressions.',
      },
    ],
    relatedToolIds: ['meta-title-checker', 'slug-generator', 'meta-description-checker'],
    relatedArticleSlugs: [
      'meta-title-checker-complete-audit-workflow-guide',
      'check-seo-title-intent-and-ctr-guide',
    ],
  },
  {
    slug: 'check-seo-title-intent-and-ctr-guide',
    title: 'How to Check SEO Title Quality for Search Intent, Clarity & Higher CTR',
    frTitle: 'Comment Vérifier la Qualité d’un Titre SEO : Intention de Recherche et CTR',
    metaTitle: 'Check SEO Title: Intent, Clarity & CTR Guide | naviseo.org',
    metaDescription:
      'Go beyond character counts to check SEO title relevance against search intent, modifier words, competitive differentiation, and click-through clarity.',
    frMetaDescription:
      'Allez au-delà du nombre de caractères pour vérifier la pertinence de votre titre SEO face à l’intention de recherche et améliorer votre CTR.',
    primaryKeyword: 'check seo title',
    shortTailKeywords: ['check seo title', 'seo title ctr', 'search intent title'],
    longTailKeywords: [
      'how to check seo title alignment with user search intent',
      'how to rewrite low ctr seo titles without clickbait',
    ],
    backlinkAnchorText: 'Preview Your SEO Title',
    categorySlug: 'content-optimization',
    publishedAt: '2026-12-19',
    updatedAt: '2026-12-19',
    readingTimeMinutes: 7,
    coverImage: '/src/assets/images/blog_serp_snippet_photo_1797088283179.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro:
      'Un titre techniquement valide peut tout de même perdre des clics s’il ne reflète pas l’intention réelle de l’internaute. Ce guide montre comment évaluer l’attractivité et la précision d’un titre SEO.',
    sections: [
      {
        heading: 'How do you check an SEO title against real Google search intent?',
        directAnswer:
          'Compare your title wording directly against the top five organic results for the same query: verify whether users expect a free tool, a step-by-step tutorial, a pricing page, a comparison, or a product listing, and make sure your title clearly promises that exact format.',
        paragraphs: [
          'If every top result for a query says "Calculator" or "Free Tool" and your title reads "Guide to Calculations", users assume your page is a long essay and skip past it. Matching intent is often the highest-leverage click-through upgrade you can make.',
          'Be equally careful not to over-promise. Labeling a static article as an "Interactive Tool" triggers immediate bounces and erodes brand trust.',
        ],
        tableData: {
          caption: 'Matching SEO Title Patterns to Four Search Intent Types',
          headers: ['Search Intent', 'Example Query', 'Effective Title Pattern', 'Mismatch to Avoid'],
          rows: [
            ['Utility / Action', 'meta title checker', 'Free Meta Title Checker: Inspect Live <title> Tags', 'Long essay title with no tool mention'],
            ['Informational', 'what is canonical url', 'What Is a Canonical URL? Simple Guide & Examples', 'Sales-heavy "Buy Our SEO Suite" title'],
            ['Commercial', 'best pdf compressor', 'PDF Compressor Comparison: Browser vs Cloud Tools', 'Vague single-word "PDF Tool" title'],
            ['Transactional', 'seo audit pricing', 'Transparent SEO Audit Pricing & Plans | Brand', 'Hiding pricing context behind "Learn More"'],
          ],
        },
      },
      {
        heading: 'Which natural qualifier words lift SEO title CTR without feeling spammy?',
        directAnswer:
          'Concrete qualifiers—such as "Free", "Step-by-Step", "Checklist", "Template", "Live", "Offline", or the exact file format ("PDF", "CSV", "JSON-LD")—help searchers scan results faster when they truthfully describe what the page delivers.',
        paragraphs: [
          'Skip hollow superlatives like "Best Ever #1 Amazing Ultimate Guide". Readers ignore hype words after years of ad-saturated search results, whereas a concrete benefit like "No Signup" or "Browser-Local" answers a real objection instantly.',
        ],
        codeExample: `<!-- Weak generic SEO title (low click differentiation) -->
<title>XML Sitemap Guide and Tips | Example</title>

<!-- Intent-matched, concrete SEO title (answers format & value immediately) -->
<title>XML Sitemap Generator: Build &amp; Download Valid Sitemaps Free</title>

<!-- Weak e-commerce title -->
<title>Running Shoes - Store</title>

<!-- Specific product category title -->
<title>Men's Waterproof Trail Running Shoes (EU 40–47) | Store</title>`,
      },
      {
        heading: 'How can you run a fair before-and-after SEO title test in Search Console?',
        directAnswer:
          'Pick pages with high impressions and below-average CTR on positions 3–10, update only the <title> (keep body content and URL stable), record the exact edit date, and compare CTR and average position across equal 28-day windows.',
        paragraphs: [
          'Changing five elements at once makes it impossible to know whether the new title actually drove the improvement. Isolating title rewrites builds a reliable playbook tailored to your own audience.',
        ],
        checklist: [
          'Inspect the live top-ranking titles for your target query before drafting',
          'Confirm your page format matches the dominant intent (tool, guide, product, or service)',
          'Use concrete qualifiers (Free, PDF, CSV, Examples, Checklist) only when truthful',
          'Cut redundant filler words like "Welcome to" or "Official Page of"',
          'Check live wording and editorial fit inside /en/tools/serp-snippet-preview',
        ],
      },
    ],
    plusPoint: {
      title: 'Check How Your Title Reads Inside AI Answer Citation Cards',
      insight:
        'Modern search experiences and AI citation chips often show only the first few meaningful words next to your favicon, so clear noun-first phrasing improves both classic CTR and AI referral clicks.',
      actionTip: 'Pair your title check with /en/tools/meta-description-checker so the snippet body reinforces the promise in the title.',
    },
    externalSources: [
      { label: 'Google Search Central: Writing Good Title Links', url: 'https://developers.google.com/search/docs/appearance/title-link#page-titles' },
      { label: 'Google Search Console Help: Performance Report (Clicks, Impressions & CTR)', url: 'https://support.google.com/webmasters/answer/7576553' },
    ],
    faqs: [
      {
        question: 'Does putting the exact keyword first always improve SEO title rankings?',
        answer: 'No. Clarity and natural phrasing matter most. Placing the primary concept early helps readers confirm relevance immediately, but awkward keyword-first syntax can hurt clicks.',
      },
      {
        question: 'Should every blog post title include the current year?',
        answer: 'Only include a year when the topic genuinely changes every year (such as pricing rules, standards, or annual reports). For evergreen definitions and tool workflows, omit the year so the title never looks stale.',
      },
      {
        question: 'How long should I wait after rewriting an SEO title before judging CTR?',
        answer: 'Allow at least 21 to 28 days after Google re-crawls the page so weekday traffic swings and temporary position tests settle.',
      },
      {
        question: 'Is there any penalty for using parentheses or brackets in SEO titles?',
        answer: 'No. Clean parenthetical details like "(PDF)" or "(Free Tool)" are valid and help readers scan format details quickly when used sparingly.',
      },
    ],
    relatedToolIds: ['serp-snippet-preview', 'meta-title-checker', 'meta-description-checker'],
    relatedArticleSlugs: [
      'meta-title-check-fast-pre-publish-qa-guide',
      'check-meta-title-duplicates-rewrites-and-missing-guide',
    ],
  },
  {
    slug: 'meta-title-length-checker-pixel-width-guide',
    title: 'Meta Title Length Checker Guide: Pixel Width, Truncation & Real Google Rules',
    frTitle: 'Vérificateur Longueur Meta Title : Pixels, Troncature et Règles Google Réelles',
    metaTitle: 'Meta Title Length Checker: Pixel Width Guide | naviseo.org',
    metaDescription:
      'Understand why Google has no fixed title character limit, how proportional pixel width drives ellipsis truncation, and how to use a meta title length checker wisely.',
    frMetaDescription:
      'Comprenez pourquoi Google n’impose pas de limite fixe en caractères et comment utiliser la largeur en pixels comme repère éditorial.',
    primaryKeyword: 'meta title length checker',
    shortTailKeywords: ['meta title length checker', 'title pixel width', 'serp truncation'],
    longTailKeywords: [
      'does google have a fixed character limit for meta title length',
      'how proportional pixel width affects title truncation on desktop and mobile',
    ],
    backlinkAnchorText: 'Measure Editorial Title Width',
    categorySlug: 'on-page-seo',
    publishedAt: '2026-12-19',
    updatedAt: '2026-12-19',
    readingTimeMinutes: 7,
    coverImage: '/src/assets/images/blog_serp_snippet_photo_1797088283179.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro:
      'Google n’applique aucune limite fixe de 60 caractères aux balises title : l’affichage dépend de la largeur en pixels disponible. Voici comment interpréter correctement un vérificateur de longueur.',
    sections: [
      {
        heading: 'Does Google have a fixed character limit for meta titles?',
        directAnswer:
          'No—Google has no fixed character limit for title tags. Google truncates displayed title links based on the available pixel width on each device, so any character count (such as 30–60 chars) or pixel meter (~580–600 px) in a meta title length checker is editorial guidance rather than a Google ranking rule.',
        paragraphs: [
          'Proportional fonts mean two 55-character titles can occupy wildly different horizontal space. A title full of narrow letters like "i", "l", "t", and "j" fits far more characters than a title using wide uppercase letters like "W", "M", "G", and "O".',
          'Because Google indexes words beyond the ellipsis cutoff, slightly longer descriptive titles are not penalized automatically—they simply risk hiding secondary words at the end on narrow screens.',
        ],
        tableData: {
          caption: 'Proportional Character Width Comparison (Editorial Estimate at ~20px Arial)',
          headers: ['Title Sample (Same 45 Characters)', 'Character Count', 'Relative Visual Width', 'Truncation Risk'],
          rows: [
            ['lilies in little hills list it initially | il', '45 chars', 'Narrow (~330 px)', 'Very low on desktop & mobile'],
            ['Free SEO Title Checker for Live Pages | Brand', '45 chars', 'Balanced (~430 px)', 'Low across standard viewports'],
            ['WWW.GROWTH MARKETING COMPANY OVERVIEW | BRAND', '45 chars', 'Very wide (~595 px)', 'High (ALL CAPS expands width ~25–35%)'],
          ],
        },
      },
      {
        heading: 'How do desktop and mobile viewports affect meta title truncation?',
        directAnswer:
          'Desktop search results generally display titles inside a single line constrained around 580–600 pixels, while mobile results wrap or adjust dynamically across smaller screens depending on device width, font scaling, and query highlighting.',
        paragraphs: [
          'Notice also that Google bolds or emphasizes query terms in snippets slightly differently across experiments, which changes rendered width by a few pixels. That is another reason strict character formulas break in practice.',
          'Rather than chasing an exact number like "58 characters", verify that the core promise and primary topic read completely within the front half of your title while keeping trailing brand suffixes optional to sacrifice if truncated.',
        ],
        codeExample: `<!-- Editorial test comparison: both are valid HTML, different truncation risk -->

<!-- ALL CAPS widens glyphs and triggers early "..." truncation -->
<title>COMPLETE TECHNICAL SEO AUDIT PLATFORM AND FREE CHECKER | BRAND</title>

<!-- Mixed case + concise phrasing fits cleanly across mobile & desktop -->
<title>Free Technical SEO Audit Checker &amp; Reports | Brand</title>`,
      },
      {
        heading: 'How should you interpret green, yellow, and red bars in a length checker?',
        directAnswer:
          'Use length checker meters as visual sanity checks: green means the title is concise and readable, amber warns that either context may be thin or trailing words might clip on narrow screens, and long titles simply deserve a quick check to ensure critical words come first.',
        paragraphs: [
          'Never delete an important disambiguating word—like a product model number, city, or file format—just to turn a yellow meter green. Meaning and accuracy always beat arbitrary character budgets.',
        ],
        checklist: [
          'Treat character and pixel counts as editorial guidance, never mandatory Google rules',
          'Avoid ALL CAPS titles that inflate pixel width by 25%–35%',
          'Front-load your essential topic naturally so truncation only clips trailing context',
          'Preserve essential model numbers, units, or location details even if slightly longer',
          'Test real-world appearance in /en/tools/meta-title-checker and /en/tools/serp-snippet-preview',
        ],
      },
    ],
    plusPoint: {
      title: 'Check Truncation at Word Boundaries, Not Just Total Pixels',
      insight:
        'When a title clips on a clean word boundary before a separator (`|`), the remaining snippet still reads like a complete thought instead of cutting a key noun in half.',
      actionTip: 'Place optional brand names after the final `|` so Google clips boilerplate rather than your main value proposition.',
    },
    externalSources: [
      { label: 'Google Search Central: How Google Generates Title Links', url: 'https://developers.google.com/search/docs/appearance/title-link' },
      { label: 'W3C CSS Fonts & Proportional Glyph Metrics', url: 'https://www.w3.org/TR/css-fonts-4/' },
    ],
    faqs: [
      {
        question: 'Will Google penalize my page if my meta title is 75 characters long?',
        answer: 'No. Google does not penalize longer titles; it simply truncates excess display width with an ellipsis (...) or selects a shorter phrase if appropriate. Just put essential words early.',
      },
      {
        question: 'Are words cut off by "..." still indexed by Google?',
        answer: 'Yes. Google reads and evaluates the complete <title> tag in your HTML even when only the first portion fits visually in a search result snippet.',
      },
      {
        question: 'Why does a 50-character title sometimes truncate before a 60-character title?',
        answer: 'Wide characters (such as W, M, G, and uppercase letters) consume far more pixel width than narrow lowercase letters (i, l, t, f). Display width—not character count—causes truncation.',
      },
      {
        question: 'Is there a minimum title length required by Google?',
        answer: 'No strict numeric minimum exists, though extremely short 1- or 2-word titles (like "Home" or "Pricing") often lack context and encourage Google to rewrite them.',
      },
    ],
    relatedToolIds: ['meta-title-checker', 'serp-snippet-preview', 'meta-description-checker'],
    relatedArticleSlugs: [
      'seo-title-length-checker-cms-and-template-guide',
      'title-tag-length-checker-html-source-and-truncation-guide',
    ],
  },
  {
    slug: 'seo-title-length-checker-cms-and-template-guide',
    title: 'SEO Title Length Checker for Dynamic CMS Templates, E-Commerce & Multilingual Sites',
    frTitle: 'Vérificateur Longueur Titre SEO : Templates CMS, E-commerce et Multilingue',
    metaTitle: 'SEO Title Length Checker: CMS & Multilingual Guide | naviseo.org',
    metaDescription:
      'Audit dynamic CMS title templates, long e-commerce product titles, and multilingual text expansion (DE, FR, JA, AR) using editorial display-width checks.',
    frMetaDescription:
      'Auditez vos templates de titres CMS, produits e-commerce longs et l’expansion multilingue (allemand, français, japonais, arabe).',
    primaryKeyword: 'seo title length checker',
    shortTailKeywords: ['seo title length checker', 'cms title templates', 'multilingual seo titles'],
    longTailKeywords: [
      'how to audit dynamic ecommerce seo title length templates',
      'how german french and japanese titles affect serp display width',
    ],
    backlinkAnchorText: 'Test Template Title Output',
    categorySlug: 'ecommerce-seo',
    publishedAt: '2026-12-19',
    updatedAt: '2026-12-19',
    readingTimeMinutes: 7,
    coverImage: '/src/assets/images/portfolio_ecommerce_audit_1797029964991.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro:
      'Un template CMS parfait en anglais devient vite trop long en allemand, en français ou sur une fiche produit contenant marque, couleur et SKU. Ce guide règle les problèmes à la source.',
    sections: [
      {
        heading: 'Why do dynamic CMS title templates overflow on product and multilingual pages?',
        directAnswer:
          'Templates that concatenate multiple variables—such as `%product% - %category% - %color% - %brand% | %store%`—work on short sample SKUs in English but balloon past readable display widths on real inventory names and languages like German or French that expand by 15% to 30%.',
        paragraphs: [
          'Instead of hand-editing 500 individual titles, fix the template logic once at the platform level. Trim repetitive category prefixes, keep the SKU out of the <title> unless buyers search by part number, and make the trailing store suffix conditional when the core product name is already descriptive.',
          'Remember that CJK scripts (Japanese, Chinese, Korean) use full-width glyphs that occupy roughly twice the pixel width of Latin lowercase characters, so a 32-character Japanese title can visually match a 60-character English title.',
        ],
        tableData: {
          caption: 'How Language Scripts & Templates Change Editorial Display Width',
          headers: ['Locale / Pattern', 'Expansion vs. English', 'Template Pitfall', 'Clean Template Rule'],
          rows: [
            ['English (EN)', 'Baseline (1.0x)', 'Stuffing "%title% | Free | Brand Name"', '%title% | %brand% (optional suffix)'],
            ['French / Spanish (FR/ES)', '+15% to +25% wider', 'Long prepositions ("Pour les / De la")', 'Shorten suffix to brand name only'],
            ['German (DE)', '+20% to +35% wider', 'Long compound nouns overflowing fast', 'Lead with core noun; drop filler'],
            ['Japanese / Chinese (JA/ZH)', 'Full-width (~2x px/char)', 'Applying 60-char Latin rules blindly', 'Check visual width, not 60 chars'],
          ],
        },
      },
      {
        heading: 'How should e-commerce stores build a conditional SEO title template?',
        directAnswer:
          'Put the exact product name and distinguishing attribute (size, material, or model) first, include the category only when the product name is ambiguous, and drop the trailing store name automatically whenever the assembled title grows overly wide.',
        paragraphs: [
          'Clean template logic eliminates both unreadable walls of keywords and duplicate titles across color/size variants—making every canonical product page instantly recognizable in search results.',
        ],
        codeExample: `// Example conditional SEO title builder (no hardcoded Google limit — purely editorial brevity)
export function buildProductSeoTitle(name: string, brand: string, variant?: string): string {
  const core = variant ? \`\${name} (\${variant})\` : name;
  const withBrand = \`\${core} | \${brand}\`;
  // Drop optional brand suffix only when the product title itself is already long
  return core.length >= 48 ? core : withBrand;
}`,
      },
      {
        heading: 'How do you spot overflowing CMS templates quickly across a large catalog?',
        directAnswer:
          'Test five edge-case URLs—your longest product name, shortest category, a translated German or French page, a paginated archive, and a filtered collection—inside a live title checker to expose template bugs in minutes.',
        paragraphs: [
          'Testing only the homepage or one tidy blog post hides almost every real template overflow in production. Edge-case sampling surfaces concatenation bugs before they affect hundreds of URLs.',
        ],
        checklist: [
          'Audit the longest real product/article name alongside the shortest one',
          'Remove duplicate category names or location taglines injected by global SEO plugins',
          'Check translated templates separately (German/French expand; CJK glyphs are wider)',
          'Ensure paginated pages clearly label page context (e.g., "Page 2") when appropriate',
          'Verify rendered output across sample URLs using /en/tools/meta-title-checker',
        ],
      },
    ],
    plusPoint: {
      title: 'Test One URL Per Page Type Whenever You Ship a Template Release',
      insight:
        'A single code deploy to a shared `<Layout>` component can accidentally double a brand suffix across thousands of indexed pages overnight.',
      actionTip: 'Add a quick smoke check on homepage, category, product, and blog URLs right after every deployment.',
    },
    externalSources: [
      { label: 'W3C Internationalization: Text Size in Translation', url: 'https://www.w3.org/International/articles/article-text-size' },
      { label: 'Google Search Central: Localized Versions & Hreflang', url: 'https://developers.google.com/search/docs/specialty/international/localized-versions' },
    ],
    faqs: [
      {
        question: 'Should every SKU variant (size/color) have its own unique SEO title?',
        answer: 'If variants share a canonical product URL, only the canonical page needs a clean title. If variants are separately indexable landing pages, include the variant attribute (such as color or capacity) to prevent duplicates.',
      },
      {
        question: 'Why does my Japanese or Chinese SEO title look cut off at only 30 characters?',
        answer: 'Full-width CJK characters take roughly twice the pixel width of typical Latin letters, so display-width truncation happens at fewer total characters—completely normal and not a bug.',
      },
      {
        question: 'Is it safe to omit the brand name on very long product titles?',
        answer: 'Yes. Google often displays your site name separately above the title link via site-name markup and breadcrumbs, so preserving unique product details matters more.',
      },
      {
        question: 'How do I check multilingual hreflang consistency after updating localized titles?',
        answer: 'Pair title audits with /en/tools/hreflang-checker to confirm every language version points back reciprocally with accurate ISO codes.',
      },
    ],
    relatedToolIds: ['meta-title-checker', 'hreflang-checker', 'serp-snippet-preview'],
    relatedArticleSlugs: [
      'meta-title-length-checker-pixel-width-guide',
      'technical-seo-for-online-stores',
    ],
  },
  {
    slug: 'title-tag-length-checker-html-source-and-truncation-guide',
    title: 'Title Tag Length Checker: HTML <title> Parsing, Entities & React Hydration Fixes',
    frTitle: 'Vérificateur Longueur Balise <title> : Parsing HTML, Entités et Hydratation React',
    metaTitle: 'Title Tag Length Checker: HTML & React Fixes | naviseo.org',
    metaDescription:
      'Use a technical title tag length checker approach to catch HTML entity bugs (&amp;), duplicate <title> tags, SVG <title> confusion, and React SSR hydration mismatches.',
    frMetaDescription:
      'Diagnostiquez les erreurs techniques de balise <title> : entités HTML (&amp;), doublons dans le DOM, balises <title> SVG et désynchronisation SSR React.',
    primaryKeyword: 'title tag length checker',
    shortTailKeywords: ['title tag length checker', 'html title tag bugs', 'react ssr title'],
    longTailKeywords: [
      'how html entities like amp affect title tag length checker results',
      'how to fix duplicate title tags and svg title confusion in react',
    ],
    backlinkAnchorText: 'Inspect Live HTML Title Tag',
    categorySlug: 'technical-seo',
    publishedAt: '2026-12-19',
    updatedAt: '2026-12-19',
    readingTimeMinutes: 7,
    coverImage: '/src/assets/images/blog_canonical_architecture_photo_1797088283485.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro:
      'Les développeurs rencontrent des bugs subtils que les éditeurs ne voient jamais : entités HTML mal échappées, double balise <title> après hydratation ou sélecteurs CSS attrapant le <title> d’un SVG.',
    sections: [
      {
        heading: 'How can raw HTML source differ from what a browser tab shows for <title>?',
        directAnswer:
          'HTML source may contain encoded entities like `&amp;` (5 raw bytes for 1 displayed `&`), newline whitespace, duplicate `<title>` elements injected by plugins, or placeholder text that JavaScript only replaces after hydration—causing raw-HTML crawlers and browsers to disagree.',
        paragraphs: [
          'Always measure editorial length on the *decoded, whitespace-collapsed* title string—not the raw encoded byte string. Five occurrences of `&amp;` inflate raw character counts by 20 nonexistent characters that searchers never see.',
          'Even worse, unescaped `<` or raw `&` characters in server templates can corrupt markup parsers or fail HTML validation. Rely on your framework escaping or proper entity encoding in SSR shells.',
        ],
        tableData: {
          caption: 'Technical HTML <title> Edge Cases & How to Fix Them',
          headers: ['Edge Case', 'Symptom', 'Root Cause', 'Engineering Fix'],
          rows: [
            ['Entity Inflation', 'Raw length shows +4 chars per "&"', 'Counting `&amp;` instead of decoded `&`', 'Decode HTML entities before measuring'],
            ['Duplicate <title>', 'Checker flags 2+ <title> tags', 'Static index.html tag + client helmet append', 'Replace/update existing tag node'],
            ['SVG <title> Trap', 'Scraper reads an icon label as page title', 'Regex /<title>/ matching inline <svg><title>', 'Query inside `<head>` only'],
            ['SSR/CSR Mismatch', 'View Source shows homepage title everywhere', 'Client-only SPA router title updates', 'Emit route-specific <title> on server'],
          ],
        },
      },
      {
        heading: 'How do you safely update document titles in React SSR + Vite without creating duplicates?',
        directAnswer:
          'Replace the single `<title>` element server-side before returning HTTP 200 HTML, and update `document.title` (never append a new `<title>` node) during client-side route transitions so both View Source and hydrated DOM stay identical.',
        paragraphs: [
          'Keeping server-rendered HTML and client-side `document.title` synchronized eliminates the classic SPA SEO failure where crawlers extract the homepage title from every route.',
        ],
        codeExample: `// Safe server HTML <title> replacement (matches <head> only, escapes HTML entities)
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const safeTitle = escapeHtml(routeMeta.title);
const nextHtml = templateHtml.replace(/<title>[\\s\\S]*?<\\/title>/i, \`<title>\${safeTitle}</title>\`);`,
      },
      {
        heading: 'Which technical verification steps confirm your <title> tag is clean for Googlebot?',
        directAnswer:
          'Inspect raw `curl` output (no JavaScript) to confirm exactly one `<title>` inside `<head>`, verify it matches the rendered `document.title` in DevTools, confirm no `<svg><title>` leaks into `<head>`, and validate with a live server-fetch checker.',
        paragraphs: [
          'Running both a non-JS check and a rendered browser check takes under 30 seconds and catches 100% of SPA fallback, caching, and plugin-conflict title bugs.',
        ],
        checklist: [
          'Confirm raw HTTP response contains exactly one `<title>` inside `<head>`',
          'Measure editorial width on the decoded text (not raw `&amp;` entities)',
          'Verify `document.title` matches the server-rendered `<title>` after hydration',
          'Ensure no client-side library appends a second `<title>` tag on route navigation',
          'Validate live server HTML output in /en/tools/meta-title-checker',
        ],
      },
    ],
    plusPoint: {
      title: 'Check `curl -s` Before Trusting the Browser Tab',
      insight:
        'A React SPA can look completely unique in Chrome while serving identical homepage `<title>` tags in raw HTML to search engines and social scrapers.',
      actionTip: 'Inspect `/en/tools/http-header-checker` and `/en/tools/meta-title-checker` together whenever you change routing or caching.',
    },
    externalSources: [
      { label: 'WHATWG HTML Standard: Parsing the <title> Element', url: 'https://html.spec.whatwg.org/multipage/semantics.html#the-title-element' },
      { label: 'Google Search Central: JavaScript SEO Basics', url: 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics' },
    ],
    faqs: [
      {
        question: 'Does writing &amp; inside HTML <title> make the title look wrong in Google?',
        answer: 'No. `&amp;` is the correct HTML encoding for `&` and browsers plus Google decode it to a single `&` character visually.',
      },
      {
        question: 'What happens if a page has two <title> tags in the HTML <head>?',
        answer: 'Browsers display the first `<title>`, while some scrapers and auditors flag ambiguity or pick unpredictably. Always output exactly one `<title>` tag inside `<head>`.',
      },
      {
        question: 'Can an inline SVG <title> tag interfere with SEO?',
        answer: 'Proper HTML parsers distinguish `<head><title>` from `<svg><title>`, but naive regex scrapers sometimes grab the SVG label. Always keep valid `<head><title>` first and audit with a real HTML parser.',
      },
      {
        question: 'How do I verify Google sees the same <title> as my local build?',
        answer: 'Run URL Inspection in Google Search Console → View Crawled Page → HTML, or compare your live deployed URL with /en/tools/meta-title-checker.',
      },
    ],
    relatedToolIds: ['meta-title-checker', 'http-header-checker', 'meta-robots-checker'],
    relatedArticleSlugs: [
      'meta-title-length-checker-pixel-width-guide',
      'how-to-check-if-a-react-or-spa-website-is-indexable-by-google',
    ],
  },
  {
    slug: 'check-meta-title-duplicates-rewrites-and-missing-guide',
    title: 'How to Check Meta Title Errors: Missing, Duplicate & Rewritten Titles Fixed',
    frTitle: 'Comment Vérifier les Erreurs de Meta Title : Manquants, Doublons et Réécritures',
    metaTitle: 'Check Meta Title: Fix Missing & Duplicate Tags | naviseo.org',
    metaDescription:
      'Diagnose and fix the three biggest title problems—missing tags, duplicate titles across URLs, and unwanted Google title rewrites—without guesswork.',
    frMetaDescription:
      'Diagnostiquez et corrigez les balises title manquantes, dupliquées ou réécrites par Google sans suppositions.',
    primaryKeyword: 'check meta title',
    shortTailKeywords: ['check meta title', 'duplicate title tags', 'google title rewrite'],
    longTailKeywords: [
      'how to check meta title duplicates causing indexing issues',
      'how to fix missing or rewritten meta titles in google search console',
    ],
    backlinkAnchorText: 'Audit Live Meta Titles',
    categorySlug: 'technical-seo',
    publishedAt: '2026-12-19',
    updatedAt: '2026-12-19',
    readingTimeMinutes: 7,
    coverImage: '/src/assets/images/blog_technical_seo_1797029964142.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro:
      'Des balises title dupliquées ou absentes poussent Google à ignorer vos pages ou à les regrouper comme doublons. Apprenez à repérer et corriger chaque scénario proprement.',
    sections: [
      {
        heading: 'Why are duplicate or missing meta titles linked to "Crawled - currently not indexed"?',
        directAnswer:
          'When dozens of URLs share the exact same `<title>` (for example, a fallback homepage title returned across SPA routes or filtered URLs), Google sees near-identical signals and often groups them as duplicates or leaves them out of the index.',
        paragraphs: [
          'This is one of the first things to check whenever Search Console reports *Duplicate, Google chose different canonical than user* or a spike in *Crawled - currently not indexed* pages.',
          'Before rewriting copy, verify HTTP status codes and canonical URLs first: a missing page should return HTTP 404 (not a fake 200 homepage with the homepage title), and parameter variations should canonicalize back to the clean primary URL.',
        ],
        tableData: {
          caption: 'Troubleshooting Matrix: Missing, Duplicate & Rewritten Titles',
          headers: ['Failure Mode', 'What You See', 'Most Likely Cause', 'Permanent Fix'],
          rows: [
            ['Missing / Empty', 'Raw HTML has no `<title>` or blank text', 'Error template or broken CMS field', 'Provide fallback server-side title logic'],
            ['Sitewide Duplicate', '5+ URLs share homepage `<title>`', 'SPA fallback HTML without SSR/prerender', 'Prerender or SSR route-specific HTML'],
            ['Canonical Duplicate', '?page=2 or ?utm= shares exact title', 'Missing self/primary canonical separation', 'Canonicalize params; label real pages'],
            ['Unwanted Rewrite', 'Google shows different text than `<title>`', 'Generic, stuffed, or H1-mismatched title', 'Align `<title>` tightly with visible `<h1>`'],
          ],
        },
      },
      {
        heading: 'How do you quickly verify that Google is reading distinct meta titles across key sections?',
        directAnswer:
          'Spot-check one URL from every major section—homepage, tools/category hub, product/detail page, blog index, blog post, pricing, and about—and verify each returns a unique `<title>`, unique `<h1>`, and matching self-referencing canonical URL.',
        paragraphs: [
          'Checking only your homepage misses routing bugs completely. If `/en/tools`, `/en/blog`, and `/en/about` all echo the homepage `<title>` in raw HTML, external crawlers treat your entire site as one repeated page.',
        ],
        codeExample: `# Quick terminal audit to check raw <title> tags across core URLs
for path in "/" "/en/tools" "/en/blog" "/en/pricing" "/en/about"; do
  echo "=== $path ==="
  curl -sL "https://naviseo.org$path" | grep -oi "<title>[^<]*</title>" | head -n 1
done`,
      },
      {
        heading: 'What should you fix first when checking meta titles across an existing website?',
        directAnswer:
          'Fix routing-level duplicate titles first (highest indexing impact), then empty or missing `<title>` tags on revenue pages, then duplicate titles caused by query parameters, and finally refine rewritten titles using Search Console impression data.',
        paragraphs: [
          'Fixing architectural duplicates delivers immediate clarity for Googlebot across every affected URL at once—far faster than tweaking word choices on isolated articles.',
        ],
        checklist: [
          'Confirm core routes return distinct `<title>` tags in raw server HTML',
          'Return real HTTP 404 status on nonexistent URLs (never 200 homepage clones)',
          'Verify canonical tags match the preferred clean URL without trailing-slash duplicates',
          'Eliminate query-parameter index bloat with clean canonicals or proper noindex rules',
          'Spot-check title vs. H1 alignment on priority pages with /en/tools/meta-title-checker',
        ],
      },
    ],
    plusPoint: {
      title: 'Check `og:title` and `BreadcrumbList` Whenever You Fix a Duplicate Title',
      insight:
        'Google reads multiple headline clues during title-link selection. Leaving an old draft string inside `og:title` or mismatched breadcrumb names sends conflicting signals.',
      actionTip: 'Run /en/tools/canonical-checker alongside /en/tools/meta-title-checker to confirm both title and canonical agree.',
    },
    externalSources: [
      { label: 'Google Search Central: Consolidate Duplicate URLs', url: 'https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls' },
      { label: 'Google Search Console Help: Page Indexing Report', url: 'https://support.google.com/webmasters/answer/7440203' },
    ],
    faqs: [
      {
        question: 'Why does Search Console say "Duplicate, Google chose different canonical than user"?',
        answer: 'It means two or more URLs returned substantially similar titles, headings, or content—or had a conflicting internal link/redirect—so Google picked a different preferred URL than your canonical tag declared.',
      },
      {
        question: 'Can identical titles on paginated blog pages hurt indexing?',
        answer: 'Adding a clear page suffix (such as "Page 2") distinguishes paginated archives cleanly while keeping the canonical pointing appropriately to the paginated URL.',
      },
      {
        question: 'Should I use `noindex` to fix duplicate meta titles?',
        answer: 'Only use `noindex` for genuinely private, duplicate-locale fallback, or low-value utility pages. For important public pages, give each URL a unique title and complete content instead.',
      },
      {
        question: 'How do I check if a sitemap URL redirects or duplicates another URL?',
        answer: 'Inspect your XML sitemap with /en/tools/xml-sitemap-viewer and test suspicious paths in /en/tools/redirect-checker to keep only HTTP 200 canonical URLs listed.',
      },
    ],
    relatedToolIds: ['meta-title-checker', 'canonical-checker', 'xml-sitemap-viewer'],
    relatedArticleSlugs: [
      'meta-title-checker-complete-audit-workflow-guide',
      'check-meta-title-duplicates-rewrites-and-missing-guide',
    ],
  },
  {
    slug: 'open-graph-checker-social-preview-debug-guide',
    title: 'Open Graph Checker Guide: Debug Social Preview Cards on LinkedIn, X & WhatsApp',
    frTitle: 'Guide Vérificateur Open Graph : Déboguer LinkedIn, X et WhatsApp',
    metaTitle: 'Open Graph Checker: Debug Social Cards | naviseo.org',
    metaDescription:
      'Use an Open Graph checker to debug broken link previews, blurry thumbnails, stale social caches, and missing cards across LinkedIn, X, Facebook, WhatsApp, and Slack.',
    frMetaDescription:
      'Utilisez un vérificateur Open Graph pour corriger les aperçus cassés, images floues et caches obsolètes sur LinkedIn, X, Facebook et WhatsApp.',
    primaryKeyword: 'open graph checker',
    shortTailKeywords: ['open graph checker', 'social preview debugger', 'og image debug'],
    longTailKeywords: [
      'how to use an open graph checker to fix broken linkedin and whatsapp previews',
      'why social share cards show old thumbnails after updating og image',
    ],
    backlinkAnchorText: 'Open Graph Checker Tool',
    categorySlug: 'seo-tools',
    publishedAt: '2026-12-19',
    updatedAt: '2026-12-19',
    readingTimeMinutes: 7,
    popular: true,
    coverImage: '/src/assets/images/blog_social_opengraph_photo_1797088284663.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro:
      'Un lien partagé sans miniature ou avec un vieux titre réduit immédiatement les clics sur LinkedIn, X, Slack et WhatsApp. Voici la méthode complète pour déboguer chaque aperçu social.',
    sections: [
      {
        heading: 'What does an Open Graph checker verify to prevent blank link previews?',
        directAnswer:
          'An Open Graph checker inspects your raw server HTML for absolute HTTPS `og:image`, matching `og:url`, concise `og:title`, helpful `og:description`, and `og:type`, then checks that your image loads with HTTP 200 status, correct MIME type, and crisp 1200×630 (1.91:1) dimensions.',
        paragraphs: [
          'Social crawlers do not execute React or client-side JavaScript—and they never resolve broken relative paths like `/images/cover.png` reliably. One missing `https://` protocol or a blocked firewall header turns a sharp article card into a plain naked URL.',
          'Run any live page through the naviseo.org Open Graph Checker (/en/tools/open-graph-checker) to see exact parsed tags and catch missing properties before posting to social media or newsletters.',
        ],
        tableData: {
          caption: 'Social Platform Open Graph Preview Requirements Compared',
          headers: ['Platform', 'Recommended Image Size', 'Key Extra Behavior', 'Cache Refresh Note'],
          rows: [
            ['LinkedIn', '1200 × 627 px (1.91:1)', 'Strictly reads `og:title` & `og:image`', 'Caches aggressively (~7 days); re-scrape via Post Inspector'],
            ['X (Twitter)', '1200 × 675 or 1200 × 630', 'Reads `twitter:card="summary_large_image"`', 'Falls back to `og:*` tags when `twitter:*` omitted'],
            ['WhatsApp', '1200 × 630 px (<300–500 KB ideal)', 'Slow or oversized PNGs often drop thumbnail', 'JPEG/WebP under 300 KB renders fastest'],
            ['Slack / Discord', '1200 × 630 px', 'Shows `og:site_name` + `og:description` cleanly', 'Caches per exact URL string'],
          ],
        },
      },
      {
        heading: 'Why does a social platform still display an old image after you update your Open Graph tags?',
        directAnswer:
          'Social platforms cache scraped thumbnails and titles by exact URL string for hours or days, so updating your HTML without changing the image filename or forcing a cache re-scrape leaves the old card visible.',
        paragraphs: [
          'Changing the filename or appending a harmless version query string on the *image URL itself* (such as `cover-v2.jpg` or `?v=2`) forces instant fresh fetches across LinkedIn, Slack, WhatsApp, and Facebook while keeping your canonical page URL untouched.',
        ],
        codeExample: `<!-- Reliable Open Graph + Twitter Card block (versioned image URL breaks stale caches) -->
<meta property="og:type" content="article" />
<meta property="og:site_name" content="naviseo.org" />
<meta property="og:title" content="Open Graph Checker: Debug Social Cards" />
<meta property="og:description" content="Fix broken thumbnails, relative image URLs, and stale caches on LinkedIn, X, and WhatsApp." />
<meta property="og:url" content="https://naviseo.org/en/blog/open-graph-checker-social-preview-debug-guide" />
<meta property="og:image" content="https://naviseo.org/assets/social/og-checker-v2.jpg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />`,
      },
      {
        heading: 'What quick debug sequence fixes missing social thumbnails in under 5 minutes?',
        directAnswer:
          'First fetch the raw HTML to verify `og:image` is present and absolute HTTPS, second open the image URL directly to confirm HTTP 200 and non-hotlink-blocked delivery, third check file weight and dimensions (1200×630), and fourth verify `twitter:card` is set to `summary_large_image`.',
        paragraphs: [
          'Many CDNs quietly block headless scrapers on `/assets/` with 403 hotlink rules or serve SVG images, which almost every social platform refuses to render as a link preview card.',
        ],
        checklist: [
          'Use absolute `https://` URLs for `og:image` and `og:url` (never relative paths)',
          'Serve PNG, JPEG, or WebP images (avoid SVG for `og:image` previews)',
          'Keep image size 1200×630 px and compress under ~300–500 KB for fast WhatsApp loading',
          'Include `og:image:alt` for accessibility and clearer preview context',
          'Confirm HTTP 200 delivery without login walls or hotlink blocking',
          'Verify live output in /en/tools/open-graph-checker before sharing publicly',
        ],
      },
    ],
    plusPoint: {
      title: 'Keep a Clean 15% Safe Margin Around Text Inside Every OG Image',
      insight:
        'Mobile chat apps and square thumbnails sometimes crop the left and right edges of a 1200×630 card, cutting off edge-aligned headlines or logos.',
      actionTip: 'Generate clean, pre-escaped tags in seconds using /en/tools/open-graph-generator whenever launching a new page.',
    },
    externalSources: [
      { label: 'The Open Graph Protocol Official Specification', url: 'https://ogp.me/' },
      { label: 'X Developer Docs: Cards Markup Tag Reference', url: 'https://developer.x.com/en/docs/x-for-websites/cards/overview/markup' },
    ],
    faqs: [
      {
        question: 'Can I use an SVG file as my og:image?',
        answer: 'No. LinkedIn, X, Facebook, WhatsApp, and Slack do not reliably support SVG for link preview thumbnails. Always use JPEG, PNG, or widely supported WebP.',
      },
      {
        question: 'Do Open Graph tags directly improve Google search rankings?',
        answer: 'No. Open Graph tags do not directly boost Google rankings, but they dramatically improve social click-through rate, brand credibility, and referral traffic when users share your links.',
      },
      {
        question: 'Why does WhatsApp skip my preview image even when LinkedIn shows it?',
        answer: 'WhatsApp enforces tighter file-size and timeout budgets. Compress your `og:image` below ~300–500 KB and host it on a fast CDN with HTTP 200 response.',
      },
      {
        question: 'Do I still need separate twitter:title and twitter:description tags?',
        answer: 'X falls back automatically to `og:title`, `og:description`, and `og:image`, though explicitly declaring `<meta name="twitter:card" content="summary_large_image">` ensures a full-width card.',
      },
    ],
    relatedToolIds: ['open-graph-checker', 'open-graph-generator', 'http-header-checker'],
    relatedArticleSlugs: [
      'open-graph-check-wordpress-react-and-nextjs-guide',
      'open-graph-tag-check-complete-property-reference-guide',
    ],
  },
  {
    slug: 'open-graph-check-wordpress-react-and-nextjs-guide',
    title: 'Open Graph Check for Developers: WordPress, Shopify, React SSR & Next.js',
    frTitle: 'Vérification Open Graph pour Développeurs : WordPress, Shopify, React et Next.js',
    metaTitle: 'Open Graph Check: WordPress, React & Next.js | naviseo.org',
    metaDescription:
      'Run a stack-specific Open Graph check to output server-rendered og:* tags properly in WordPress, Shopify, React/Vite SSR, and Next.js App Router.',
    frMetaDescription:
      'Vérifiez et corrigez le rendu serveur des balises Open Graph sur WordPress, Shopify, React/Vite SSR et Next.js App Router.',
    primaryKeyword: 'open graph check',
    shortTailKeywords: ['open graph check', 'react open graph', 'nextjs og tags'],
    longTailKeywords: [
      'how to pass an open graph check on react vite and nextjs apps',
      'why client side javascript fails open graph checks on social bots',
    ],
    backlinkAnchorText: 'Run an Open Graph Check',
    categorySlug: 'technical-seo',
    publishedAt: '2026-12-19',
    updatedAt: '2026-12-19',
    readingTimeMinutes: 7,
    coverImage: '/src/assets/images/blog_social_opengraph_photo_1797088284663.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro:
      'Les robots sociaux ne lancent presque jamais JavaScript : un contrôle Open Graph réussi dépend donc entièrement du HTML initial généré côté serveur ou pré-rendu.',
    sections: [
      {
        heading: 'Why does a React or Vite app fail an Open Graph check even when tags appear in DevTools?',
        directAnswer:
          'Social bots (LinkedInBot, Twitterbot, facebookexternalhit, WhatsApp, Slackbot) read only the raw initial HTTP response without executing JavaScript, so tags added client-side inside `useEffect` or React Helmet are invisible during a real Open Graph check.',
        paragraphs: [
          'This is the #1 surprise for frontend developers: Chrome DevTools shows every `<meta property="og:...">` tag perfectly after hydration, yet pasting the link into Slack or LinkedIn displays the generic homepage title and logo.',
          'The reliable fix is generating route-specific HTML on the server (SSR), via prerendering at build time, or through framework metadata exports like Next.js `generateMetadata()`.',
        ],
        tableData: {
          caption: 'Open Graph Implementation Check Across 4 Common Web Stacks',
          headers: ['Platform / Stack', 'Where OG Tags Live', 'Typical Failure', 'Verified Fix'],
          rows: [
            ['WordPress', 'Yoast / Rank Math social tab', '2 plugins emitting conflicting `og:image`', 'Keep 1 SEO plugin outputting OG tags'],
            ['Shopify', 'Theme `meta-tags.liquid` snippet', 'Relative CDN paths missing `https:`', 'Use `image_url` filter with protocol'],
            ['React / Vite SPA', 'Build-time prerender or SSR HTML shell', 'Tags updated only in `useEffect`', 'Inject `og:*` into initial HTML per route'],
            ['Next.js App Router', '`export async function generateMetadata()`', 'Relative image without `metadataBase`', 'Set `metadataBase: new URL(origin)`'],
          ],
        },
      },
      {
        heading: 'How do you configure reliable server-rendered Open Graph tags in Next.js and Vite SSR?',
        directAnswer:
          'Define a canonical origin (`metadataBase` in Next.js or `cleanOrigin` in a Vite SSR HTML shell) so every generated `og:url` and `og:image` outputs an absolute HTTPS URL in the very first HTTP 200 HTML response.',
        paragraphs: [
          'Verify your output with `curl` immediately after building—never assume a social preview works solely because your local browser renders React components cleanly.',
        ],
        codeExample: `// Next.js App Router — server-rendered Open Graph metadata
import type { Metadata } from 'next';

export const metadata: Metadata = {
  metadataBase: new URL('https://example.com'),
  title: 'Technical SEO Guide',
  openGraph: {
    type: 'article',
    url: '/blog/technical-seo-guide',
    title: 'Technical SEO Guide',
    description: 'Actionable HTML and indexing checklist.',
    images: [{ url: '/og/technical-seo-guide.jpg', width: 1200, height: 630 }],
  },
  twitter: { card: 'summary_large_image' },
};`,
      },
      {
        heading: 'What deployment checks confirm your Open Graph setup cannot silently regress?',
        directAnswer:
          'Curl two deep routes (a detail page and a category page) with JavaScript disabled, assert unique `og:title` and valid absolute `og:image` URLs, check there are no duplicate `og:image` tags pointing to broken dev paths, and inspect one live URL in an Open Graph checker.',
        paragraphs: [
          'Also double-check that production builds never leak unbundled Vite dev paths (under `src/assets/`) inside server-side `<meta property="og:image">` tags—those URLs 404 after bundling.',
        ],
        checklist: [
          'Verify `og:*` tags appear in raw non-JS HTML (`curl -sL <url>`)',
          'Set `metadataBase` or an explicit production origin to avoid relative URLs',
          'Ensure zero `/src/assets/` dev-only paths appear in built HTML metadata',
          'Keep only one WordPress plugin responsible for Open Graph output',
          'Test a deep page (not just `/`) in /en/tools/open-graph-checker after deploy',
        ],
      },
    ],
    plusPoint: {
      title: 'Test Both Raw HTML and Image Status Code in One CI Command',
      insight:
        'A broken CDN rewrite often leaves the `og:image` tag present in HTML while the image URL itself returns a 404 or redirects to an HTML login page.',
      actionTip: 'Pair /en/tools/open-graph-checker with /en/tools/http-header-checker to confirm the image responds with HTTP 200 and an `image/*` content type.',
    },
    externalSources: [
      { label: 'Next.js Docs: Metadata & Open Graph Configuration', url: 'https://nextjs.org/docs/app/building-your-application/optimizing/metadata' },
      { label: 'The Open Graph Protocol Specification', url: 'https://ogp.me/' },
    ],
    faqs: [
      {
        question: 'Why does Chrome DevTools show my og:image tag when LinkedIn says it is missing?',
        answer: 'DevTools displays the DOM *after* JavaScript executes, whereas LinkedIn fetches the raw HTML before JS runs. Put `og:image` directly into server-rendered or prerendered HTML.',
      },
      {
        question: 'Can WordPress emit duplicate og:title or og:image tags?',
        answer: 'Yes. Running two SEO/social plugins simultaneously (or a theme with built-in OG tags alongside Yoast/Rank Math) causes duplicate tags. Disable duplicates so one system owns them.',
      },
      {
        question: 'Does a staging password or HTTP 403 block break Open Graph checks?',
        answer: 'Yes. Social bots cannot log in or bypass strict bot-block firewalls, so protected staging pages always appear without thumbnails until publicly reachable.',
      },
      {
        question: 'What is the easiest way to verify og:url matches my canonical URL?',
        answer: 'Run the live URL through /en/tools/open-graph-checker and /en/tools/canonical-checker and confirm both resolve to the exact same absolute HTTPS URL.',
      },
    ],
    relatedToolIds: ['open-graph-checker', 'open-graph-generator', 'canonical-checker'],
    relatedArticleSlugs: [
      'open-graph-checker-social-preview-debug-guide',
      'how-to-check-if-a-react-or-spa-website-is-indexable-by-google',
    ],
  },
  {
    slug: 'open-graph-tag-check-complete-property-reference-guide',
    title: 'Open Graph Tag Check: Complete og:* & twitter:* Property Reference & Syntax Guide',
    frTitle: 'Vérification Balises Open Graph : Référence Complète og:* et twitter:*',
    metaTitle: 'Open Graph Tag Check: Property Reference | naviseo.org',
    metaDescription:
      'Complete Open Graph tag check reference covering property vs name attributes, og:title, og:type, og:image, og:url, og:locale, article tags, and twitter:card syntax.',
    frMetaDescription:
      'Référence complète pour vérifier chaque balise Open Graph : attribut property vs name, og:title, og:type, og:image, og:url, og:locale et twitter:card.',
    primaryKeyword: 'open graph tag check',
    shortTailKeywords: ['open graph tag check', 'og tags reference', 'twitter card syntax'],
    longTailKeywords: [
      'open graph tag check property vs name attribute mistake',
      'complete list of required og and twitter meta tags for articles',
    ],
    backlinkAnchorText: 'Validate Open Graph Tags',
    categorySlug: 'on-page-seo',
    publishedAt: '2026-12-19',
    updatedAt: '2026-12-19',
    readingTimeMinutes: 8,
    coverImage: '/src/assets/images/blog_social_opengraph_photo_1797088284663.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro:
      'Une simple faute d’attribut HTML (`name="og:title"` au lieu de `property="og:title"`) suffit à invalider votre balise. Ce guide rassemble toutes les propriétés Open Graph et Twitter essentielles.',
    sections: [
      {
        heading: 'Which HTML attribute mistake causes an Open Graph tag check to fail silently?',
        directAnswer:
          'Open Graph tags require `property="og:..."` (RDFa syntax), while Twitter Card tags use `name="twitter:..."`. Writing `name="og:image"` or pasting plain HTTP links causes strict parsers to skip the tag entirely.',
        paragraphs: [
          'Another frequent syntax bug is leaving unescaped double quotes inside `content="..."`—for example, a product title reading `24" Monitor` truncates the HTML attribute right at `24` and drops the rest of your headline.',
          'Performing a quick open graph tag check ensures both valid HTML attribute quoting and the exact canonical `property` vs `name` convention expected by every major social parser.',
        ],
        tableData: {
          caption: 'Required & Recommended Open Graph + Twitter Card Property Reference',
          headers: ['Tag / Property', 'HTML Attribute', 'Valid Example Value', 'Priority'],
          rows: [
            ['og:title', 'property=', 'Concise page headline (no double brand)', 'Required'],
            ['og:type', 'property=', 'website | article | product', 'Required'],
            ['og:image', 'property=', 'https://example.com/og-1200x630.jpg', 'Required'],
            ['og:url', 'property=', 'Exact canonical https:// URL', 'Required'],
            ['og:description', 'property=', '1–2 clear summary sentences (~120–160 chars)', 'Recommended'],
            ['og:image:width / height', 'property=', '1200 / 630', 'Recommended'],
            ['og:image:alt', 'property=', 'Descriptive visual caption for accessibility', 'Recommended'],
            ['og:site_name', 'property=', 'naviseo.org', 'Optional'],
            ['og:locale', 'property=', 'en_US (underscore, not hyphen)', 'Optional'],
            ['twitter:card', 'name=', 'summary_large_image', 'Recommended'],
          ],
        },
      },
      {
        heading: 'What does a clean, standards-compliant Open Graph & Article tag block look like?',
        directAnswer:
          'Include the four core `og:*` properties (`title`, `type`, `image`, `url`), descriptive image dimensions and alt text, matching `og:locale` (using an underscore like `en_US`), and `name="twitter:card"` for full-width social previews.',
        paragraphs: [
          'Notice the subtle locale rule: HTML `<html lang="en-US">` uses a **hyphen**, whereas `og:locale` uses an **underscore** (`en_US`, `fr_FR`, `de_DE`). Keeping both formatted per specification avoids validator warnings.',
        ],
        codeExample: `<!-- Standards-compliant Article Open Graph & Twitter Card block -->
<meta property="og:type" content="article" />
<meta property="og:locale" content="en_US" />
<meta property="og:site_name" content="Example Site" />
<meta property="og:title" content="Open Graph Tag Check Reference" />
<meta property="og:description" content="Verify property vs name attributes, image dimensions, and escaping rules." />
<meta property="og:url" content="https://example.com/blog/open-graph-tag-check" />
<meta property="og:image" content="https://example.com/assets/og-reference.jpg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="Diagram comparing Open Graph property attributes" />
<meta property="article:published_time" content="2026-12-19" />
<meta property="article:modified_time" content="2026-12-19" />
<meta name="twitter:card" content="summary_large_image" />`,
      },
      {
        heading: 'How do you validate every Open Graph tag quickly before launching a new template?',
        directAnswer:
          'Verify attribute names (`property` for `og:*`, `name` for `twitter:*`), escape double quotes (`&quot;`) inside content values, confirm `og:url` matches your canonical URL, verify `og:locale` uses underscores, and inspect the live output with an automated tag checker.',
        paragraphs: [
          'Using the naviseo.org Open Graph Generator (/en/tools/open-graph-generator) produces properly escaped HTML automatically—eliminating manual typo risks on new pages.',
        ],
        checklist: [
          'Use `property="og:..."` for Open Graph tags and `name="twitter:..."` for Twitter Card tags',
          'Escape quotes inside `content=""` (`&quot;`) so titles never truncate mid-attribute',
          'Format `og:locale` with an underscore (`en_US`, `fr_FR`), not a hyphen',
          'Match `og:url` verbatim with `<link rel="canonical">`',
          'Confirm `og:image:width`, `og:image:height`, and `og:image:alt` match the actual image file',
          'Run a final open graph tag check on the live URL in /en/tools/open-graph-checker',
        ],
      },
    ],
    plusPoint: {
      title: 'Match `article:modified_time` With Your JSON-LD `dateModified`',
      insight:
        'Keeping Open Graph article timestamps synchronized with your `Article` JSON-LD schema and XML sitemap `lastmod` presents one consistent freshness signal across search engines and social scrapers.',
      actionTip: 'Generate matching Article JSON-LD offline via /en/tools/article-schema-generator whenever you update a guide.',
    },
    externalSources: [
      { label: 'The Open Graph Protocol: Object Types & Structured Properties', url: 'https://ogp.me/#structured' },
      { label: 'X Developer Docs: Cards Markup & Fallbacks', url: 'https://developer.x.com/en/docs/x-for-websites/cards/overview/markup' },
    ],
    faqs: [
      {
        question: 'Should I use `name="og:title"` or `property="og:title"`?',
        answer: 'Always use `property="og:title"`. Open Graph follows RDFa syntax (`property=`), while Twitter Card tags use `name="twitter:..."`.',
      },
      {
        question: 'Why does `og:locale` use en_US instead of en-US?',
        answer: 'The Open Graph specification defines locale identifiers as `language_TERRITORY` separated by an underscore (`en_US`, `fr_FR`), unlike HTML `lang` and `hreflang` which use hyphens (`en-US`).',
      },
      {
        question: 'What happens if `og:url` differs from `<link rel="canonical">`?',
        answer: 'Social share counts and previews can fragment across two URLs, and conflicting signals can confuse crawlers about the preferred page URL. Keep them identical.',
      },
      {
        question: 'Is `og:image:type` required?',
        answer: 'It is optional when your image server sends a valid `Content-Type: image/jpeg` or `image/png` HTTP header, though declaring it explicitly is harmless and helpful for strict parsers.',
      },
    ],
    relatedToolIds: ['open-graph-checker', 'open-graph-generator', 'article-schema-generator'],
    relatedArticleSlugs: [
      'open-graph-checker-social-preview-debug-guide',
      'open-graph-check-wordpress-react-and-nextjs-guide',
    ],
  },
];
