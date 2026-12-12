export interface ToolSpecRow {
  metric: string;
  target: string;
  notes: string;
}

export interface SeoToolDef {
  id: string;
  name: string;
  category: 'Metadata' | 'Technical' | 'Content' | 'Generators';
  usesServerFetch: boolean;
  summary: string;
  metaTitle: string;
  metaDescription: string;
  executionNote: string;
  bestWayToUse: string[];
  howItImprovesSite: string[];
  specsTable: ToolSpecRow[];
  companionToolIds: string[];
  relatedBlogSlugs: string[];
}

export const SEO_TOOLS_CATALOG: SeoToolDef[] = [
  {
    id: 'meta-title-checker',
    name: 'Meta Title Checker',
    category: 'Metadata',
    usesServerFetch: true,
    summary: 'Inspect live page <title> tags and test exact character lengths to prevent Google SERP truncation.',
    metaTitle: 'Free Meta Title Checker & Length Tester | amzseo.cn',
    metaDescription: 'Fetch live page <title> tags or draft optimized titles between 50–60 characters without truncation. Free browser & server tool on amzseo.cn.',
    executionNote: 'Uses SSRF-hardened live HTML fetch on amzseo.cn or instant browser-local character testing.',
    bestWayToUse: [
      'Enter any public page URL and click Fetch Live Page Title to inspect the rendered <title> element.',
      'Check whether the extracted length falls between 30 and 60 characters (~580px SERP width).',
      'Draft revised variations in the live tester below, placing your primary keyword in the first 35 characters.',
      'Copy the clean <title> HTML tag directly into your CMS header or React metadata component.',
    ],
    howItImprovesSite: [
      'Prevents awkward ellipsis truncation (...) on competitive search results pages.',
      'Improves organic click-through rate (CTR) by highlighting value propositions upfront.',
      'Eliminates duplicate or empty title tags across template-generated product and blog routes.',
      'Clarifies primary topical focus for both search crawlers and AI answer engines.',
    ],
    specsTable: [
      { metric: 'Optimal Character Range', target: '50 – 60 characters', notes: 'Prevents desktop and mobile SERP truncation.' },
      { metric: 'Pixel Width Budget', target: '≤ 580 px', notes: 'Wide uppercase letters like W or M consume extra width.' },
      { metric: 'Tag Uniqueness', target: '1 unique <title> per URL', notes: 'Avoid repeating identical boilerplate titles.' },
    ],
    companionToolIds: ['meta-description-checker', 'serp-snippet-preview', 'h1-checker'],
    relatedBlogSlugs: [
      'how-to-fix-truncated-meta-title-tags-in-google-search-results',
      'how-to-write-seo-friendly-titles',
      'how-to-fix-duplicate-title-tags',
    ],
  },
  {
    id: 'meta-description-checker',
    name: 'Meta Description Checker',
    category: 'Metadata',
    usesServerFetch: true,
    summary: 'Extract live meta descriptions and validate 120–160 character snippet clarity.',
    metaTitle: 'Free Meta Description Checker & Tester | amzseo.cn',
    metaDescription: 'Check live meta description tags and craft high-CTR 140–155 character search snippets free on amzseo.cn with zero third-party APIs.',
    executionNote: 'Fetches the live HTML document via amzseo.cn or measures your draft locally in real time.',
    bestWayToUse: [
      'Paste the target landing page or article URL and run Fetch Live Meta Description.',
      'Verify that the tag is neither missing nor exceeding 160 characters where Google cuts off text.',
      'Write a concrete summary in the draft editor including clear action verbs and outcome specs.',
      'Copy the escaped <meta name="description"> tag and preview it side-by-side in SERP Snippet Preview.',
    ],
    howItImprovesSite: [
      'Reduces Google auto-generated snippet rewrites caused by missing or vague descriptions.',
      'Communicates exact page benefits before a visitor clicks, lowering bounce rates.',
      'Aligns organic snippet promises with on-page H1 and intro content.',
    ],
    specsTable: [
      { metric: 'Recommended Length', target: '140 – 155 characters', notes: 'Safe zone across desktop and mobile SERPs.' },
      { metric: 'Minimum Threshold', target: '≥ 70 characters', notes: 'Very short summaries rarely hold intent context.' },
      { metric: 'HTML Escaping', target: 'Escape double quotes', notes: 'Prevents broken HTML attribute parsing.' },
    ],
    companionToolIds: ['meta-title-checker', 'serp-snippet-preview', 'open-graph-checker'],
    relatedBlogSlugs: [
      'how-to-write-155-character-meta-descriptions-without-truncation',
      'how-to-write-effective-meta-descriptions',
    ],
  },
  {
    id: 'h1-checker',
    name: 'H1 Checker',
    category: 'Content',
    usesServerFetch: true,
    summary: 'Verify that every public URL renders exactly one clear primary H1 heading.',
    metaTitle: 'Free H1 Heading Tag Checker | amzseo.cn',
    metaDescription: 'Inspect live page H1 tags to detect missing or multiple H1 headings across WordPress, Shopify, and React sites free on amzseo.cn.',
    executionNote: 'Inspects rendered DOM HTML returned from the public target URL.',
    bestWayToUse: [
      'Enter the full page URL you want to verify and click Inspect Live H1 Tags.',
      'Confirm that the tool reports exactly 1 primary H1 element describing the main page topic.',
      'If 0 or 2+ H1 elements appear, inspect header logos or hero banners styled as <h1> and switch them to <p> or <span>.',
      'Align your single H1 closely with the core topic of your <title> tag.',
    ],
    howItImprovesSite: [
      'Establishes unambiguous document hierarchy for screen readers and search bots.',
      'Fixes broken WordPress themes or React layouts wrapping brand logos inside <h1> tags.',
      'Strengthens topical relevance on commercial category and pillar guide pages.',
    ],
    specsTable: [
      { metric: 'Primary H1 Count', target: 'Exactly 1 per page', notes: 'Clear main document topic signal.' },
      { metric: 'Heading Nesting', target: 'H1 → H2 → H3', notes: 'Avoid skipping heading levels.' },
      { metric: 'H1 Text Clarity', target: '20 – 70 characters', notes: 'Descriptive, natural-language phrasing.' },
    ],
    companionToolIds: ['content-outline-generator', 'meta-title-checker', 'word-counter'],
    relatedBlogSlugs: [
      'how-to-fix-multiple-h1-headings-on-wordpress-and-react-pages',
      'how-to-structure-h1-h2-h3-headings',
    ],
  },
  {
    id: 'word-counter',
    name: 'Word Counter',
    category: 'Content',
    usesServerFetch: false,
    summary: 'Count words, characters with/without spaces, sentences, and reading time locally.',
    metaTitle: 'Free SEO Word & Character Counter | amzseo.cn',
    metaDescription: 'Measure word count, character limits, sentence totals, and estimated reading time 100% locally in your browser on amzseo.cn.',
    executionNote: 'Runs 100% locally inside your browser memory with zero text transmitted to any server.',
    bestWayToUse: [
      'Paste your draft blog post, product description, or landing page copy into the text area.',
      'Review word count and reading time against the depth expected for your target search query.',
      'Check character counts with and without spaces before copying text into constrained CMS fields.',
    ],
    howItImprovesSite: [
      'Identifies thin landing pages under 300 words that struggle to establish semantic context.',
      'Helps editors pace long-form guides with scannable paragraphs and balanced reading times.',
      'Ensures privacy when auditing unreleased or confidential drafts.',
    ],
    specsTable: [
      { metric: 'Reading Speed Model', target: '200 words / minute', notes: 'Standard adult web reading cadence.' },
      { metric: 'Thin Content Warning', target: '< 300 words', notes: 'Informational guides usually need deeper coverage.' },
      { metric: 'Execution Privacy', target: '100% Client-Side', notes: 'Zero network calls while editing.' },
    ],
    companionToolIds: ['keyword-density', 'content-outline-generator', 'h1-checker'],
    relatedBlogSlugs: [
      'how-to-check-seo-word-count-and-track-keywords-with-csv',
      'how-to-check-keyword-density-without-over-optimizing-blog-articles',
      'how-to-structure-h1-h2-h3-headings',
    ],
  },
  {
    id: 'keyword-density',
    name: 'Keyword Density Calculator',
    category: 'Content',
    usesServerFetch: false,
    summary: 'Analyze top single terms and 2-word phrases offline to avoid accidental keyword stuffing.',
    metaTitle: 'Free Keyword Density Calculator | amzseo.cn',
    metaDescription: 'Analyze top 1-word terms and 2-word bigrams in your draft copy 100% offline in the browser on amzseo.cn.',
    executionNote: '100% client-side tokenization with English stop-word filtering.',
    bestWayToUse: [
      'Paste your complete article draft into the text editor.',
      'Review the Top Single Terms and Top 2-Word Phrases tables on the right.',
      'Check whether any single phrase exceeds 2.5%–3.0% of total non-stop words and replace excess repeats with natural synonyms.',
    ],
    howItImprovesSite: [
      'Prevents repetitive, unnatural phrasing that harms reader trust and triggers spam filters.',
      'Reveals semantic variations and 2-word phrases naturally missing from a draft.',
      'Improves editorial clarity before publishing cornerstone articles.',
    ],
    specsTable: [
      { metric: 'Healthy Term Frequency', target: '0.8% – 2.2%', notes: 'Natural repetition without forcing exact matches.' },
      { metric: 'Bigram Window', target: '2-word phrases', notes: 'Highlights core subtopics appearing across headings.' },
      { metric: 'Privacy Guarantee', target: 'Browser-Only', notes: 'Draft text never leaves browser memory.' },
    ],
    companionToolIds: ['word-counter', 'keyword-tracking-template', 'content-outline-generator'],
    relatedBlogSlugs: [
      'how-to-check-keyword-density-without-over-optimizing-blog-articles',
      'how-to-perform-complete-website-seo-audit',
    ],
  },
  {
    id: 'robots-txt-viewer',
    name: 'Robots.txt Viewer',
    category: 'Technical',
    usesServerFetch: true,
    summary: 'Fetch any domain /robots.txt live to verify Allow, Disallow, and Sitemap directives.',
    metaTitle: 'Free Live Robots.txt Viewer & Inspector | amzseo.cn',
    metaDescription: 'Fetch and inspect live robots.txt files, User-agent blocks, and declared XML Sitemap directives on amzseo.cn.',
    executionNote: 'Fetches <origin>/robots.txt over HTTPS/HTTP with SSRF protection.',
    bestWayToUse: [
      'Enter any root domain or page URL and click Fetch robots.txt.',
      'Inspect the returned HTTP status code (200 vs 404) and list of declared Sitemap lines.',
      'Look closely for accidental Disallow: / or blocked CSS/JS asset folders that stop Googlebot rendering.',
    ],
    howItImprovesSite: [
      'Uncovers staging Disallow: / rules accidentally left behind after a site launch.',
      'Ensures every XML sitemap is advertised to search engines right inside robots.txt.',
      'Protects crawl budget by blocking infinite filter or internal search paths cleanly.',
    ],
    specsTable: [
      { metric: 'Expected Status', target: 'HTTP 200 OK', notes: '404 leaves crawlers unconstrained; 5xx halts crawling.' },
      { metric: 'Max Recommended Size', target: '≤ 500 KiB', notes: 'Googlebot caps robots.txt parsing at 500 KiB.' },
      { metric: 'Sitemap Line', target: 'Absolute https:// URL', notes: 'Point directly to your sitemap index.' },
    ],
    companionToolIds: ['robots-txt-generator', 'xml-sitemap-viewer', 'canonical-checker'],
    relatedBlogSlugs: [
      'how-to-audit-robots-txt-disallow-rules-blocking-googlebot-crawl',
      'how-to-fix-common-robots-txt-problems',
      'check-whether-google-can-index-website',
    ],
  },
  {
    id: 'xml-sitemap-viewer',
    name: 'XML Sitemap Viewer',
    category: 'Technical',
    usesServerFetch: true,
    summary: 'Parse live XML sitemaps and sitemap indexes to verify clean indexable URLs.',
    metaTitle: 'Free Live XML Sitemap Viewer | amzseo.cn',
    metaDescription: 'Fetch and parse live XML sitemaps and sitemap indexes to extract listed URLs cleanly on amzseo.cn.',
    executionNote: 'Fetches /sitemap.xml or the specified .xml endpoint and parses <loc> nodes.',
    bestWayToUse: [
      'Paste a domain (automatically checks /sitemap.xml) or exact sitemap .xml URL.',
      'Confirm whether the file resolves as a <urlset> or <sitemapindex> and inspect parsed URLs.',
      'Spot-check listed URLs in Redirect Checker or Broken Link Checker to verify every sitemap URL returns HTTP 200.',
    ],
    howItImprovesSite: [
      'Identifies broken 404, 301-redirected, or non-canonical URLs wasting crawl budget.',
      'Verifies clean XML syntax free from HTML error pages or BOM header issues.',
      'Helps large sites verify sub-sitemap references across localized URL structures.',
    ],
    specsTable: [
      { metric: 'URL Limit per File', target: '≤ 50,000 URLs', notes: 'Sitemaps.org protocol limit per XML file.' },
      { metric: 'Uncompressed Size Limit', target: '≤ 50 MB', notes: 'Use a sitemapindex if larger.' },
      { metric: 'URL Status Requirement', target: 'HTTP 200 + Canonical', notes: 'Never list 404, 301, or noindex URLs.' },
    ],
    companionToolIds: ['xml-sitemap-generator', 'robots-txt-viewer', 'redirect-checker'],
    relatedBlogSlugs: [
      'how-to-inspect-xml-sitemap-urls-returning-404-or-redirect-errors',
      'what-is-an-xml-sitemap',
      'prepare-website-for-seo-migration',
    ],
  },
  {
    id: 'canonical-checker',
    name: 'Canonical URL Checker',
    category: 'Technical',
    usesServerFetch: true,
    summary: 'Compare inspected URLs against declared <link rel="canonical"> targets.',
    metaTitle: 'Free Canonical Tag URL Checker | amzseo.cn',
    metaDescription: 'Inspect live <link rel="canonical"> HTML tags to catch duplicate URLs, query parameters, and cross-domain canonical conflicts on amzseo.cn.',
    executionNote: 'Inspects rendered HTML head links and final post-redirect URL.',
    bestWayToUse: [
      'Paste a page URL—especially URLs with ?utm_source=, ?sort=, or pagination query parameters.',
      'Compare the Inspected URL against the Declared Canonical URL returned.',
      'Confirm canonical URLs use absolute https:// paths, clean lowercase slugs, and match your preferred trailing slash.',
    ],
    howItImprovesSite: [
      'Consolidates link equity when ad campaigns, UTM tags, or e-commerce filters create duplicate URLs.',
      'Prevents cross-environment canonical mistakes (such as staging domains leaking into production).',
      'Keeps search indexes focused on one authoritative URL per page.',
    ],
    specsTable: [
      { metric: 'URL Format', target: 'Absolute https://', notes: 'Avoid relative paths inside rel="canonical".' },
      { metric: 'HTTP Status Target', target: 'HTTP 200 OK', notes: 'Never point canonicals at 404 or redirected URLs.' },
      { metric: 'Query Params', target: 'Strip tracking params', notes: 'Canonicalize ?utm_* back to the clean base URL.' },
    ],
    companionToolIds: ['utm-url-builder', 'redirect-checker', 'meta-title-checker'],
    relatedBlogSlugs: [
      'how-to-fix-duplicate-query-string-urls-using-self-referencing-canonicals',
      'what-is-a-canonical-url',
      'technical-seo-for-online-stores',
    ],
  },
  {
    id: 'open-graph-checker',
    name: 'Open Graph Checker',
    category: 'Metadata',
    usesServerFetch: true,
    summary: 'Inspect og:title, og:description, og:image, and og:url with a live social share card preview.',
    metaTitle: 'Free Open Graph Tag Checker & Social Card Tester | amzseo.cn',
    metaDescription: 'Check live og:title, og:description, og:image, and og:url tags for LinkedIn, Facebook, Slack, and X link previews free on amzseo.cn.',
    executionNote: 'Parses live HTML meta property="og:*" tags via SSRF-safe inspection.',
    bestWayToUse: [
      'Paste an article or product URL and click Inspect Open Graph Tags.',
      'Verify og:image resolves to an absolute HTTPS image URL (not a missing or relative path).',
      'Review the rendered preview card to make sure og:title and og:description read clearly without truncation.',
    ],
    howItImprovesSite: [
      'Stops blank grey boxes when links are shared across LinkedIn, Slack, Discord, or X.',
      'Increases social referral click-through rates with crisp headlines and imagery.',
      'Ensures canonical sharing metadata stays aligned across CMS templates.',
    ],
    specsTable: [
      { metric: 'Recommended Image Ratio', target: '1200 × 630 px (1.91:1)', notes: 'Optimal landscape framing across major feeds.' },
      { metric: 'URL Format', target: 'Absolute https://', notes: 'Relative og:image paths fail on many scrapers.' },
      { metric: 'Essential Tags', target: 'title, description, image, url', notes: 'Minimum complete social card set.' },
    ],
    companionToolIds: ['meta-description-checker', 'image-alt-checker', 'schema-validator'],
    relatedBlogSlugs: [
      'how-to-fix-missing-open-graph-preview-images-on-linkedin-and-x',
      'wordpress-technical-seo-checklist',
    ],
  },
  {
    id: 'schema-validator',
    name: 'Schema Markup Validator',
    category: 'Metadata',
    usesServerFetch: true,
    summary: 'Extract JSON-LD script blocks from any live URL and validate JSON syntax + @type entities.',
    metaTitle: 'Free JSON-LD Schema Markup Validator | amzseo.cn',
    metaDescription: 'Extract live JSON-LD structured data blocks from any URL and validate JSON syntax and Schema.org @type definitions free on amzseo.cn.',
    executionNote: 'Supports both live URL JSON-LD extraction and offline browser-local JSON validation.',
    bestWayToUse: [
      'Enter a live URL and click Extract JSON-LD from URL, or paste your raw JSON-LD block directly.',
      'Click Load Block #1 into Validator to parse syntax and list detected @type objects.',
      'Fix trailing commas, unescaped quotes, or missing @context declarations before deploying.',
    ],
    howItImprovesSite: [
      'Catches silent JSON syntax errors that prevent eligibility for FAQ, Article, or Product rich results.',
      'Verifies Schema.org @type coverage across blogs, tools, and local business pages.',
      'Makes entity relationships machine-readable for search engines and AI systems.',
    ],
    specsTable: [
      { metric: 'Format Standard', target: 'application/ld+json', notes: 'Recommended structured data format.' },
      { metric: 'Context Declaration', target: 'https://schema.org', notes: 'Required root vocabulary pointer.' },
      { metric: 'Parsing Rule', target: 'Strict RFC 8259 JSON', notes: 'No trailing commas or single quotes.' },
    ],
    companionToolIds: ['open-graph-checker', 'canonical-checker', 'meta-title-checker'],
    relatedBlogSlugs: [
      'how-to-validate-json-ld-schema-markup-syntax-errors-before-launch',
      'local-seo-guide-for-small-businesses',
      'how-to-find-technical-seo-errors',
    ],
  },
  {
    id: 'serp-snippet-preview',
    name: 'SERP Snippet Preview',
    category: 'Metadata',
    usesServerFetch: false,
    summary: 'Simulate live Google search result title, breadcrumb URL, and meta description formatting.',
    metaTitle: 'Free Google SERP Snippet Preview Tool | amzseo.cn',
    metaDescription: 'Preview how your page title, URL, and meta description display in organic search results before publishing on amzseo.cn.',
    executionNote: 'Runs 100% client-side with real-time truncation preview.',
    bestWayToUse: [
      'Enter your draft Page Title, Display URL, and Meta Description in the fields above.',
      'Watch the Search Snippet Preview box update live and eliminate ellipsis truncation past 60 / 160 characters.',
      'Front-load compelling numbers, outcomes, and brand clarity into the visible portion.',
    ],
    howItImprovesSite: [
      'Improves organic search click-through rates before publishing new pages or updates.',
      'Lets writers and SEOs test multiple headline angles side by side without touching production.',
      'Coordinates title and description messaging as one cohesive snippet.',
    ],
    specsTable: [
      { metric: 'Title Cut-Off Preview', target: '60 characters', notes: 'Trimmed with ... beyond limit.' },
      { metric: 'Description Cut-Off', target: '160 characters', notes: 'Mobile often trims tighter around 120–155 chars.' },
      { metric: 'Runtime Mode', target: '100% Browser-Local', notes: 'Zero latency as you type.' },
    ],
    companionToolIds: ['meta-title-checker', 'meta-description-checker', 'slug-generator'],
    relatedBlogSlugs: [
      'how-to-fix-truncated-meta-title-tags-in-google-search-results',
      'how-to-write-155-character-meta-descriptions-without-truncation',
      'how-to-check-website-seo-for-free',
    ],
  },
  {
    id: 'redirect-checker',
    name: 'Redirect Checker',
    category: 'Technical',
    usesServerFetch: true,
    summary: 'Trace HTTP 301/302/307/308 redirect chains, hop count, final status, and response time.',
    metaTitle: 'Free HTTP 301/302 Redirect Chain Checker | amzseo.cn',
    metaDescription: 'Trace multi-hop HTTP redirects, inspect status codes, and eliminate slow 301 chains hurting crawl efficiency free on amzseo.cn.',
    executionNote: 'Server-side hop-by-hop HTTP tracer capturing up to 8 redirects.',
    bestWayToUse: [
      'Paste an old URL, HTTP non-HTTPS URL, or www/non-www variant into the URL field.',
      'Click Trace Redirects to view every intermediate HTTP status code and total response latency.',
      'Collapse 2+ redirect hops directly into a single HTTP 301 redirect pointing straight to the canonical 200 destination.',
    ],
    howItImprovesSite: [
      'Accelerates Time to First Byte (TTFB) by removing unnecessary network round trips.',
      'Preserves link authority during domain rebrands, URL migrations, and HTTPS enforcement.',
      'Eliminates redirect loops and accidental temporary 302s left after migrations.',
    ],
    specsTable: [
      { metric: 'Recommended Hops', target: '0 – 1 hop max', notes: 'Keep legacy redirects to a single 301 hop.' },
      { metric: 'Permanent Move Code', target: 'HTTP 301 / 308', notes: 'Avoid 302 temporary codes for permanent moves.' },
      { metric: 'Chain Ceiling', target: 'Never ≥ 3 hops', notes: 'Crawlers may stop following deep chains.' },
    ],
    companionToolIds: ['broken-link-checker', 'canonical-checker', 'xml-sitemap-viewer'],
    relatedBlogSlugs: [
      'how-to-find-and-eliminate-301-redirect-chains-slowing-page-speed',
      'prepare-website-for-seo-migration',
      'improve-website-loading-performance',
    ],
  },
  {
    id: 'broken-link-checker',
    name: 'Broken Link Checker',
    category: 'Technical',
    usesServerFetch: true,
    summary: 'Sample up to 15 internal and external page hyperlinks and report live HTTP 404/410 status codes.',
    metaTitle: 'Free Live Broken Link Checker (404 Finder) | amzseo.cn',
    metaDescription: 'Scan live internal and external hyperlinks on any public webpage to spot 404 and 410 dead links free on amzseo.cn.',
    executionNote: 'Extracts page <a href> targets and verifies HEAD status safely with SSRF checks.',
    bestWayToUse: [
      'Enter the high-traffic article or landing page URL you want to inspect.',
      'Click Scan Sampled Page Links and examine the Status column for red Broken (404/410/5xx) entries.',
      'Update dead internal paths directly to live 200 URLs or replace dead external citations.',
    ],
    howItImprovesSite: [
      'Fixes frustrating dead ends that hurt user experience and conversion journeys.',
      'Stops internal link equity from leaking into 404 error responses.',
      'Keeps cornerstone guides accurate as external references move or retire.',
    ],
    specsTable: [
      { metric: 'Healthy Status', target: 'HTTP 200 – 399', notes: '3xx links should ideally be updated to final 200 URLs.' },
      { metric: 'Broken Classification', target: 'HTTP 404 / 410 / 5xx', notes: 'Remove or redirect broken destinations immediately.' },
      { metric: 'Sample Scope', target: 'Up to 15 unique links', notes: 'Fast per-page spot verification.' },
    ],
    companionToolIds: ['redirect-checker', 'xml-sitemap-viewer', 'canonical-checker'],
    relatedBlogSlugs: [
      'how-to-find-and-fix-broken-404-links-before-losing-rankings',
      'how-to-find-broken-links',
      'how-to-perform-complete-website-seo-audit',
      'prepare-website-for-seo-migration',
    ],
  },
  {
    id: 'image-alt-checker',
    name: 'Image Alt Text Checker',
    category: 'Technical',
    usesServerFetch: true,
    summary: 'Audit every <img> tag on a live URL for missing alt attributes and width/height dimensions.',
    metaTitle: 'Free Image Alt Text & Dimensions Checker | amzseo.cn',
    metaDescription: 'Inspect all images on a public webpage for missing alt attributes and explicit width/height attributes to prevent CLS on amzseo.cn.',
    executionNote: 'Parses up to 50 <img> tags on the live rendered HTML document.',
    bestWayToUse: [
      'Paste any article or product page URL and click Inspect Images on Page.',
      'Identify rows flagged as Missing alt and add concise descriptive alt text.',
      'Check the Size Attrs column for Missing width/height values to stop layout shifts while images load.',
    ],
    howItImprovesSite: [
      'Improves accessibility for screen reader users and WCAG compliance.',
      'Helps product photos and diagrams rank accurately inside Google Images.',
      'Reduces Cumulative Layout Shift (CLS) by reserving explicit aspect ratios.',
    ],
    specsTable: [
      { metric: 'Alt Attribute Presence', target: '100% of <img> tags', notes: 'Use alt="" only for purely decorative icons.' },
      { metric: 'Explicit Dimensions', target: 'width & height attrs', notes: 'Prevents layout shift during progressive decode.' },
      { metric: 'Alt Text Style', target: '≤ 125 chars descriptive', notes: 'Describe the photo accurately without keyword stuffing.' },
    ],
    companionToolIds: ['open-graph-checker', 'broken-link-checker', 'meta-description-checker'],
    relatedBlogSlugs: [
      'how-to-fix-missing-image-alt-text-and-cls-dimensions-seo',
      'how-to-fix-missing-image-alt-text',
      'improve-website-loading-performance',
    ],
  },
  {
    id: 'utm-url-builder',
    name: 'UTM URL Builder',
    category: 'Generators',
    usesServerFetch: false,
    summary: 'Construct clean, standardized utm_source, utm_medium, and utm_campaign tracking URLs offline.',
    metaTitle: 'Free UTM Campaign URL Builder | amzseo.cn',
    metaDescription: 'Generate accurate lowercase UTM campaign links with utm_source, utm_medium, and utm_campaign 100% locally on amzseo.cn.',
    executionNote: 'Runs locally via standard browser URL APIs with proper query encoding.',
    bestWayToUse: [
      'Enter your canonical Destination URL (always use the final non-redirecting URL).',
      'Fill in consistent lowercase values for utm_source, utm_medium, and utm_campaign.',
      'Verify with Canonical URL Checker that your destination page strips UTM query parameters in rel="canonical".',
    ],
    howItImprovesSite: [
      'Prevents fragmented analytics reporting caused by inconsistent capitalization (e.g., Email vs email).',
      'Ensures marketing campaign links never corrupt or duplicate indexed search URLs.',
      'Eliminates manual ? and & encoding mistakes.',
    ],
    specsTable: [
      { metric: 'Naming Convention', target: 'lowercase_snake_case', notes: 'Prevents duplicate analytics rows.' },
      { metric: 'Canonical Rule', target: 'Self-ref canonical without UTMs', notes: 'Avoids index bloat from tagged URLs.' },
      { metric: 'Security Note', target: 'Never use UTM on internal links', notes: 'Internal UTMs overwrite original session attribution.' },
    ],
    companionToolIds: ['canonical-checker', 'slug-generator', 'redirect-checker'],
    relatedBlogSlugs: [
      'how-to-build-clean-utm-tracking-urls-without-breaking-canonical-tags',
      'what-is-a-canonical-url',
    ],
  },
  {
    id: 'slug-generator',
    name: 'Slug Generator',
    category: 'Generators',
    usesServerFetch: false,
    summary: 'Convert long titles with accents or punctuation into clean, hyphenated SEO URL slugs.',
    metaTitle: 'Free SEO URL Slug Generator | amzseo.cn',
    metaDescription: 'Convert titles and headlines into clean lowercase ASCII hyphenated URL slugs with optional stop-word removal offline on amzseo.cn.',
    executionNote: '100% local Unicode NFKD normalization and hyphen sanitization.',
    bestWayToUse: [
      'Paste your draft blog title or product name into the Page or Article Title field.',
      'Keep "Remove common English stop words" checked for concise, evergreen URLs.',
      'Copy the generated slug before publishing so you avoid changing URLs after launch.',
    ],
    howItImprovesSite: [
      'Produces short, human-readable URLs that earn higher trust and click-throughs.',
      'Normalizes accented characters cleanly without ugly %C3%A9 percent-encoding.',
      'Avoids dates or fragile words inside slugs so evergreen guides age cleanly.',
    ],
    specsTable: [
      { metric: 'Word Separator', target: 'Hyphen (-)', notes: 'Always prefer hyphens over underscores.' },
      { metric: 'Ideal Slug Length', target: '3 – 6 keywords', notes: 'Readable and easy to paste cleanly.' },
      { metric: 'Character Case', target: 'All lowercase ASCII', notes: 'Eliminates Linux case-sensitivity 404s.' },
    ],
    companionToolIds: ['utm-url-builder', 'meta-title-checker', 'canonical-checker'],
    relatedBlogSlugs: [
      'how-to-generate-seo-friendly-url-slugs-and-robots-txt-offline',
      'wordpress-technical-seo-checklist',
    ],
  },
  {
    id: 'xml-sitemap-generator',
    name: 'XML Sitemap Generator',
    category: 'Generators',
    usesServerFetch: false,
    summary: 'Build standards-compliant Sitemaps.org 0.9 XML markup and download sitemap.xml directly.',
    metaTitle: 'Free XML Sitemap Generator & Downloader | amzseo.cn',
    metaDescription: 'Generate clean Sitemaps.org 0.9 XML files from your canonical URLs and download sitemap.xml 100% locally on amzseo.cn.',
    executionNote: 'Client-side XML builder with proper & and < entity escaping.',
    bestWayToUse: [
      'Paste one canonical HTTPS URL per line into the editor.',
      'Choose an accurate changefreq hint (weekly for active guides, monthly for static pages).',
      'Copy the generated XML or click Download sitemap.xml and upload it to your root domain.',
    ],
    howItImprovesSite: [
      'Helps search engines discover new landing pages immediately after deployment.',
      'Guarantees strict XML schema compliance with zero encoding errors.',
      'Pairs with Robots.txt Generator to announce your sitemap in seconds.',
    ],
    specsTable: [
      { metric: 'Namespace', target: 'sitemaps.org/schemas/sitemap/0.9', notes: 'Universally supported by Google & Bing.' },
      { metric: 'Encoding', target: 'UTF-8', notes: 'Amperands automatically escaped as &amp;.' },
      { metric: 'Output Format', target: 'Downloadable sitemap.xml', notes: 'Zero signup or watermarks.' },
    ],
    companionToolIds: ['xml-sitemap-viewer', 'robots-txt-generator', 'canonical-checker'],
    relatedBlogSlugs: [
      'how-to-create-a-valid-xml-sitemap-and-robots-txt-from-scratch',
      'what-is-an-xml-sitemap',
      'how-to-inspect-xml-sitemap-urls-returning-404-or-redirect-errors',
    ],
  },
  {
    id: 'robots-txt-generator',
    name: 'Robots.txt Generator',
    category: 'Generators',
    usesServerFetch: false,
    summary: 'Create clean robots.txt crawler directives with custom Disallow rules and Sitemap pointer.',
    metaTitle: 'Free Robots.txt File Generator | amzseo.cn',
    metaDescription: 'Generate and download clean robots.txt rules with User-agent, Disallow folders, and XML Sitemap directives offline on amzseo.cn.',
    executionNote: 'Generates plain-text robots.txt rules 100% locally in browser memory.',
    bestWayToUse: [
      'Keep User-agent set to * unless targeting a specific crawler.',
      'List private folders like /dashboard/ or /api/ (never block CSS, JS, or image paths needed for rendering).',
      'Include your absolute Sitemap URL and click Download robots.txt.',
    ],
    howItImprovesSite: [
      'Keeps internal admin routes, account screens, and API paths out of crawler queues.',
      'Gives Googlebot and Bingbot a direct pointer to your XML sitemap.',
      'Prevents syntax typos that can accidentally block your entire domain.',
    ],
    specsTable: [
      { metric: 'Placement Path', target: 'Root /robots.txt', notes: 'Must live at root domain, not subdirectories.' },
      { metric: 'Allow/Disallow Scope', target: 'Path-prefix matching', notes: 'Always start paths with a leading slash (/).' },
      { metric: 'Asset Rule', target: 'Never block .css or .js', notes: 'Modern search engines render JS pages.' },
    ],
    companionToolIds: ['robots-txt-viewer', 'xml-sitemap-generator', 'slug-generator'],
    relatedBlogSlugs: [
      'how-to-create-a-valid-xml-sitemap-and-robots-txt-from-scratch',
      'how-to-generate-seo-friendly-url-slugs-and-robots-txt-offline',
      'how-to-audit-robots-txt-disallow-rules-blocking-googlebot-crawl',
      'how-to-fix-common-robots-txt-problems',
    ],
  },
  {
    id: 'keyword-tracking-template',
    name: 'Keyword Tracking Template Generator',
    category: 'Generators',
    usesServerFetch: false,
    summary: 'Export clean RFC-4180 CSV keyword mapping spreadsheets synced with Search Console exports.',
    metaTitle: 'Free Keyword Tracking CSV Template Generator | amzseo.cn',
    metaDescription: 'Generate downloadable CSV keyword mapping templates for tracking target URLs and Search Console rankings offline on amzseo.cn.',
    executionNote: 'Runs 100% client-side and outputs standard UTF-8 CSV files.',
    bestWayToUse: [
      'Enter one target query per line formatted as: Keyword, Target URL, Priority.',
      'Click Download CSV Template and open it in Excel, LibreOffice, or Google Sheets.',
      'Update Baseline and Current Position weekly from your first-party Google Search Console exports.',
    ],
    howItImprovesSite: [
      'Prevents keyword cannibalization by assigning every priority query to exactly one URL.',
      'Eliminates recurring monthly fees for lightweight rank-tracking spreadsheets.',
      'Creates a disciplined audit trail of ranking changes after technical fixes.',
    ],
    specsTable: [
      { metric: 'Export Format', target: 'UTF-8 CSV', notes: 'Double-quoted fields for clean Excel/Sheets import.' },
      { metric: 'Data Source', target: 'Google Search Console', notes: 'Zero paid third-party rank APIs needed.' },
      { metric: 'Mapping Rule', target: '1 Primary Query : 1 URL', notes: 'Avoid competing pages targeting identical terms.' },
    ],
    companionToolIds: ['keyword-density', 'content-outline-generator', 'meta-title-checker'],
    relatedBlogSlugs: [
      'how-to-check-seo-word-count-and-track-keywords-with-csv',
      'how-to-check-keyword-density-without-over-optimizing-blog-articles',
      'how-to-perform-complete-website-seo-audit',
    ],
  },
  {
    id: 'content-outline-generator',
    name: 'SEO Content Outline Generator',
    category: 'Content',
    usesServerFetch: false,
    summary: 'Structure H1, H2, and H3 topic hierarchies for how-to, checklist, or comparison articles.',
    metaTitle: 'Free SEO Content Outline Generator | amzseo.cn',
    metaDescription: 'Generate semantic H1/H2/H3 article outlines tailored to how-to guides, audit checklists, and comparison pages locally on amzseo.cn.',
    executionNote: 'Instant deterministic structure builder running 100% locally in browser memory.',
    bestWayToUse: [
      'Enter your Primary Topic, Format Template (How-To, Audit Checklist, or Comparison), and Target Audience.',
      'Review the semantic H1 → H2 → H3 tree generated immediately below.',
      'Use the generated H2 questions to draft concise Direct Answer opening sentences before writing body copy.',
    ],
    howItImprovesSite: [
      'Prevents disorganized walls of text by planning clean H2 and H3 subtopics upfront.',
      'Improves Answer Engine Optimization (AEO) extractability with logical section boundaries.',
      'Aligns writers, SEOs, and reviewers around user intent before drafting begins.',
    ],
    specsTable: [
      { metric: 'Hierarchy Depth', target: 'H1 → H2 → H3', notes: 'Single H1 with scannable H2 & H3 branches.' },
      { metric: 'Templates Supported', target: 'How-To, Checklist, Comparison', notes: 'Covers primary informational & commercial intents.' },
      { metric: 'Privacy Mode', target: '100% Client-Side', notes: 'Zero external AI calls or latency.' },
    ],
    companionToolIds: ['h1-checker', 'word-counter', 'keyword-density'],
    relatedBlogSlugs: [
      'how-to-build-an-seo-content-outline-using-h1-h2-h3-hierarchy',
      'how-to-structure-h1-h2-h3-headings',
      'how-to-fix-multiple-h1-headings-on-wordpress-and-react-pages',
    ],
  },
];

export function getToolById(id: string | undefined): SeoToolDef | undefined {
  if (!id) return undefined;
  return SEO_TOOLS_CATALOG.find((tool) => tool.id === id);
}
