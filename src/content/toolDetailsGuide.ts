import type { SeoToolDef } from './toolsCatalog.ts';

export interface ToolFaqItem {
  q: string;
  a: string;
}

export interface ToolProblemSolution {
  problem: string;
  solution: string;
}

export interface ToolRichGuide {
  exampleInput: string;
  exampleOutputExplanation: string;
  commonProblems: ToolProblemSolution[];
  limitations: string[];
  faqs: ToolFaqItem[];
}

const TOOL_SPECIFIC_GUIDES: Record<string, ToolRichGuide> = {
  'meta-title-checker': {
    exampleInput: 'https://www.wikipedia.org  (or draft: "Technical SEO Audit Guide & Free Checker | naviseo.org")',
    exampleOutputExplanation:
      'Returns the exact <title> string from raw HTML alongside its character count and estimated display width (~580px editorial desktop reference). There is no fixed Google character limit; these estimates help keep descriptive, unique titles legible on narrower screens.',
    commonProblems: [
      {
        problem: 'Important topic words appear near the end of a long title and get clipped with "..." on narrower search displays.',
        solution: 'Keep the title descriptive and unique, and place important words naturally and early so core meaning remains visible even if Google truncates by display width.',
      },
      {
        problem: 'Title shows "Missing" or boilerplate name on a JavaScript SPA.',
        solution: 'Ensure your server or prerendering layer injects a unique, descriptive <title> inside the initial HTML response before hydration.',
      },
    ],
    limitations: [
      'Inspects the raw HTTP HTML <title> tag, not post-JavaScript client mutations.',
      'Character counts and pixel width (~8.6px average per character) are editorial guidance only — Google truncates titles by available display width, has no fixed character limit, and does not treat 30–60 or 50–60 characters as ranking requirements.',
    ],
    faqs: [
      {
        q: 'Does Google enforce a strict 30–60 or 50–60 character limit on title tags?',
        a: 'No. Google has no fixed title character limit or mandatory length rule for rankings. Google truncates titles according to available display width, so keeping important words early and editorial length concise simply prevents visual clipping.',
      },
      {
        q: 'How should I write effective HTML title tags without chasing arbitrary character rules?',
        a: 'Write descriptive, unique titles for every URL, place important topic words naturally and early, and treat our character and pixel numbers strictly as editorial guidance.',
      },
      {
        q: 'Why can Google show a different title than my <title> tag?',
        a: 'Google may adjust or shorten titles that look repetitive, boilerplate, truncated by display width, or mismatched with the visible H1 and anchor text.',
      },
    ],
  },
  'meta-description-checker': {
    exampleInput: 'https://www.w3.org  (or draft: "Inspect live HTML metadata, headings, and canonical tags free on naviseo.org.")',
    exampleOutputExplanation:
      'Extracts <meta name="description"> from live HTML or measures your live draft against the 120–160 character target window and generates copy-ready HTML.',
    commonProblems: [
      {
        problem: 'Pages share one site-wide default meta description or leave the tag empty.',
        solution: 'Write one unique 135–155 character summary per page describing the concrete answer, audience, or tool capability.',
      },
      {
        problem: 'Important call-to-action appears after character 155 and is clipped on mobile devices.',
        solution: 'Put the clearest value statement inside the first 120 characters so both desktop and mobile snippets stay intact.',
      },
    ],
    limitations: [
      'Google frequently generates custom snippets from page body copy when the query matches a specific paragraph better than the meta description.',
      'Checks the initial static HTML response rather than client-injected DOM tags.',
    ],
    faqs: [
      {
        q: 'Does meta description length directly change Google rankings?',
        a: 'Meta descriptions are not a direct ranking signal, but clear summaries improve search snippet clarity and click-through behavior.',
      },
      {
        q: 'How long should a meta description be for mobile and desktop?',
        a: 'Target 120–160 characters overall while placing the primary takeaway inside the first 120 characters for mobile viewports.',
      },
      {
        q: 'Should every indexed page have a distinct meta description?',
        a: 'Yes. Unique descriptions prevent duplicate snippet warnings in Search Console and clarify each URL’s distinct purpose.',
      },
    ],
  },
  'h1-checker': {
    exampleInput: 'https://www.wikipedia.org',
    exampleOutputExplanation:
      'Lists every <h1> heading found in the server-fetched HTML response along with its exact text, character length, and health badge ("Healthy: Single H1", "Missing H1", or "Warning: Multiple H1s").',
    commonProblems: [
      {
        problem: 'Zero <h1> tags detected in raw HTML on a React or Vue storefront.',
        solution: 'Prerender or server-render the main page heading in the initial HTML payload rather than waiting for client JS.',
      },
      {
        problem: 'Navbar logo uses an <h1> tag, causing two <h1> headings on every page.',
        solution: 'Switch the header brand logo to an <a> or <span> and reserve <h1> strictly for the unique primary headline.',
      },
    ],
    limitations: [
      'Inspects server-delivered HTML only; headings rendered solely via client-side JavaScript after load will show as Missing until prerendered.',
      'Does not evaluate visual CSS font-size—use the Heading Hierarchy Analyzer to inspect full H1–H6 nesting.',
    ],
    faqs: [
      {
        q: 'Can a webpage have more than one H1 heading?',
        a: 'HTML5 permits multiple H1s inside sections, but one clear visible H1 per page remains the clearest signal for both SEO and screen readers.',
      },
      {
        q: 'Should the H1 match the page <title> tag?',
        a: 'They should express the same primary topic, though the H1 can be slightly more natural for on-page reading without brand suffixes.',
      },
      {
        q: 'Why does H1 Checker report 0 H1s even though I see a heading in Chrome?',
        a: 'That indicates your page relies purely on client-side rendering. Crawlers inspecting raw HTML see an empty mount container unless prerendering or SSR is active.',
      },
    ],
  },
  'word-counter': {
    exampleInput: 'Paste an article draft or click "Load Sample Article" to inspect word, character, sentence, paragraph, and reading-time metrics.',
    exampleOutputExplanation:
      'Computes exact word tokens, character counts with and without whitespace, sentence boundaries, paragraph count, and reading time at a 200 WPM baseline entirely inside your browser.',
    commonProblems: [
      {
        problem: 'Informational guides fall below 300 words and fail to answer follow-up user questions.',
        solution: 'Add concrete examples, limitation notes, or concise FAQ sections that directly address user intent instead of padding fluff.',
      },
      {
        problem: 'Very long walls of text with low paragraph count hurt scannability.',
        solution: 'Break body copy into 2–4 sentence paragraphs separated by clear H2/H3 headings.',
      },
    ],
    limitations: [
      'Counts whitespace-delimited tokens in pasted plain text; HTML tags pasted verbatim are counted as words unless stripped first.',
      'Word count alone never guarantees rankings—topical completeness and clarity matter more than arbitrary length.',
    ],
    faqs: [
      {
        q: 'Is my draft text uploaded to naviseo.org servers?',
        a: 'No. Word Counter executes 100% locally inside your browser memory with zero network uploads.',
      },
      {
        q: 'How is reading time calculated?',
        a: 'Reading time divides total word count by 200 words per minute, rounded up to the nearest minute.',
      },
      {
        q: 'Does Google require a minimum word count to index a page?',
        a: 'No fixed minimum exists, but thin informational pages with very little unique text struggle to demonstrate helpful depth.',
      },
    ],
  },
  'keyword-density': {
    exampleInput: 'Paste draft copy to view top single terms and 2-word bigrams immediately.',
    exampleOutputExplanation:
      'Filters common English stop words and ranks top 1-word terms and 2-word phrases with occurrence count and percentage density.',
    commonProblems: [
      {
        problem: 'A single phrase appears above 3.5% density and sounds repetitive when read aloud.',
        solution: 'Replace forced exact-match repetitions with natural synonyms, pronouns, and related technical nouns.',
      },
      {
        problem: 'Core topic phrase barely appears in the top 2-word bigrams.',
        solution: 'Clarify your main H2 headings and opening summary paragraph so the primary subject is unmistakable.',
      },
    ],
    limitations: [
      'Optimized for whitespace-separated text using English stop-word filtering.',
      'Should be paired with editorial review; modern search engines evaluate semantic context rather than hitting a rigid percentage.',
    ],
    faqs: [
      {
        q: 'What is a healthy keyword density percentage?',
        a: 'Most well-written articles naturally land around 0.8% to 2.2% for main terms. Above 3.5% often signals unnatural repetition.',
      },
      {
        q: 'When should I use Keyword Density Calculator vs Keyword Density Checker?',
        a: 'Use Keyword Density Calculator for a fast 1- and 2-word baseline, or Keyword Density Checker when tracking multiple target phrases, 3-word n-grams, and CSV exports.',
      },
      {
        q: 'Does it send unpublished drafts to any API?',
        a: 'No. All tokenization runs purely locally in browser JavaScript.',
      },
    ],
  },
  'keyword-density-checker': {
    exampleInput: 'Click "Load Sample Article" and set target keywords like "technical seo, canonical tags, xml sitemap".',
    exampleOutputExplanation:
      'Calculates real-time 1-, 2-, and 3-word n-gram tables, highlights tracked target keyword density against 0.5%–2.5% guidelines, and exports a downloadable CSV.',
    commonProblems: [
      {
        problem: 'Important 3-word long-tail phrases are completely missing from drafts.',
        solution: 'Include exact user-question wording naturally inside an H2 subheading or Worked Example section.',
      },
      {
        problem: 'Single keyword dominates over 4% density while related concepts are absent.',
        solution: 'Broaden vocabulary around adjacent concepts (e.g., canonicalization, crawlability, schema) instead of repeating one phrase.',
      },
    ],
    limitations: [
      'N-gram tokenization splits on punctuation and whitespace, making it most accurate for Latin-script languages.',
      'Does not evaluate hidden HTML attributes like alt text or title tags unless pasted into the box.',
    ],
    faqs: [
      {
        q: 'Can I track multiple short-tail and long-tail keywords at once?',
        a: 'Yes. Enter comma-separated phrases in the Target Keywords box to track exact counts and density percentages simultaneously.',
      },
      {
        q: 'Why toggle stop-word filtering on or off?',
        a: 'Turning stop-word filtering on focuses on meaningful nouns/verbs, while turning it off helps inspect exact prepositional long-tail phrases.',
      },
      {
        q: 'Can I export results for editorial briefs?',
        a: 'Yes. Click Export CSV or Copy Summary Report to attach n-gram tables directly to content briefs.',
      },
    ],
  },
  'robots-txt-viewer': {
    exampleInput: 'https://www.wikipedia.org',
    exampleOutputExplanation:
      'Fetches <origin>/robots.txt over HTTPS/HTTP, verifies HTTP status (200 vs 404), extracts declared User-agent blocks and Sitemap URLs, and displays the verbatim rules.',
    commonProblems: [
      {
        problem: 'Staging rule "Disallow: /" was deployed to production.',
        solution: 'Replace "Disallow: /" with targeted exclusions only for private dashboards, APIs, or internal search parameters.',
      },
      {
        problem: 'XML Sitemap directive is missing from robots.txt.',
        solution: 'Add an absolute "Sitemap: https://yourdomain.com/sitemap.xml" line at the bottom of robots.txt.',
      },
    ],
    limitations: [
      'Inspects only the root /robots.txt file per standard specification (RFC 9309).',
      'Some strict bot firewalls return HTTP 403/429 to automated fetchers—verify with Google Search Console robots report if blocked.',
    ],
    faqs: [
      {
        q: 'Does Disallow in robots.txt remove an already-indexed URL from Google?',
        a: 'No. If external links point to a disallowed URL, Google may still index the URL without crawling its content. Use noindex on crawlable pages to deindex cleanly.',
      },
      {
        q: 'Should JavaScript, CSS, or image directories be disallowed?',
        a: 'No. Googlebot needs full access to JS, CSS, and image files in order to render layouts and verify mobile usability.',
      },
      {
        q: 'What HTTP status is required for robots.txt?',
        a: 'HTTP 200 OK for active directives. Repeated 5xx errors on robots.txt can temporarily halt Googlebot crawling of the entire site.',
      },
    ],
  },
  'xml-sitemap-viewer': {
    exampleInput: 'https://2qrcode.com/sitemap.xml  (or a domain root like https://schema.org)',
    exampleOutputExplanation:
      'Auto-discovers sitemaps from robots.txt or checks /sitemap.xml directly, detects whether the file is a <sitemapindex> or <urlset>, counts <loc> nodes, and previews extracted URLs.',
    commonProblems: [
      {
        problem: 'Sitemap endpoint returns an HTML 404 or SPA fallback page instead of application/xml.',
        solution: 'Ensure static hosting redirects do not intercept /sitemap.xml and serve valid UTF-8 XML with Content-Type application/xml.',
      },
      {
        problem: 'Sitemap lists redirected, noindex, or private /dashboard URLs.',
        solution: 'Remove non-200, non-canonical, and private URLs so crawl budget concentrates on canonical indexable pages.',
      },
    ],
    limitations: [
      'PreViews up to the first 150 <loc> entries per file and reports total parsed <loc> count up to the 2 MB fetch limit.',
      'Does not recursively crawl nested child sitemaps inside a <sitemapindex> automatically—inspect child sitemap URLs individually.',
    ],
    faqs: [
      {
        q: 'How many URLs can one XML sitemap contain?',
        a: 'The Sitemaps protocol caps a single sitemap at 50,000 URLs or 50 MB uncompressed. Split larger sites under a <sitemapindex>.',
      },
      {
        q: 'Why did my sitemap fail with "server returned an HTML page"?',
        a: 'Your server or CDN catch-all SPA rule rewrote the XML sitemap URL to index.html. Exclude .xml files or configure a dedicated sitemap route.',
      },
      {
        q: 'Should non-canonical language variants or 404 URLs appear in sitemap.xml?',
        a: 'Never. Only include canonical HTTP 200 indexable URLs.',
      },
    ],
  },
  'canonical-checker': {
    exampleInput: 'https://www.wikipedia.org',
    exampleOutputExplanation:
      'Compares the resolved final HTTP URL (after redirects) against the <link rel="canonical"> href attribute and flags "Self-Referencing Match", "Points to Different URL", or "Missing Canonical Tag".',
    commonProblems: [
      {
        problem: 'Every subpage declares <link rel="canonical" href="https://domain.com/"> pointing back to the homepage.',
        solution: 'Use route-aware server/prerender metadata so each unique indexable page points its canonical to its own clean HTTPS URL.',
      },
      {
        problem: 'Trailing slash inconsistency (/en/ vs /en) between HTML canonical, og:url, and sitemap.xml.',
        solution: 'Normalize path formatting everywhere (SSR shell, client metadata hook, and XML sitemap) to one canonical URL convention.',
      },
    ],
    limitations: [
      'Reads the HTML <link rel="canonical"> element; HTTP Link header canonicals (rel="canonical") can be checked using the HTTP Header Checker.',
      'Checks server-returned HTML before client JavaScript overrides.',
    ],
    faqs: [
      {
        q: 'Should every public page have a self-referencing canonical URL?',
        a: 'Yes. Self-referencing canonicals protect pages from accidental query-parameter duplication (UTM tags, session IDs, print views).',
      },
      {
        q: 'Should canonical URLs be relative or absolute HTTPS URLs?',
        a: 'Always use full absolute HTTPS URLs (including scheme and preferred hostname) to avoid ambiguity across subdomains or protocols.',
      },
      {
        q: 'Should I put rel="canonical" on a 404 or noindex error page?',
        a: 'On 404 pages omit canonicalization back to the homepage and emit <meta name="robots" content="noindex, nofollow" /> with HTTP 404.',
      },
    ],
  },
  'open-graph-checker': {
    exampleInput: 'https://www.wikipedia.org',
    exampleOutputExplanation:
      'Extracts og:title, og:description, og:image, og:url, og:type, and Twitter fallbacks, resolves relative image paths to absolute URLs, and renders a live social card preview.',
    commonProblems: [
      {
        problem: 'Relative image path "/logo.png" fails to display thumbnails in LinkedIn or X.',
        solution: 'Declare full absolute https:// URLs in og:image and twitter:image tags across every route.',
      },
      {
        problem: 'Every subpage shares the exact same homepage og:title and og:url.',
        solution: 'Update og:title, og:description, and og:url dynamically alongside your route-specific <title> and canonical.',
      },
    ],
    limitations: [
      'External CDNs that set hotlink protection or X-Frame/CORP policies may block browser preview rendering even when the remote URL returns HTTP 200 to bots.',
    ],
    faqs: [
      {
        q: 'What is the recommended Open Graph image size?',
        a: '1200 × 630 pixels (1.91:1 aspect ratio) ensures crisp card previews across LinkedIn, X, Facebook, and Slack.',
      },
      {
        q: 'Do AI and messaging previews fall back to og:tags?',
        a: 'Yes. Messaging apps and many link preview scrapers read og:title, og:description, and og:image directly from initial HTML.',
      },
      {
        q: 'Should og:url match my canonical URL?',
        a: 'Yes. Keeping og:url identical to the page’s self-referencing canonical concentrates social share signals on one URL.',
      },
    ],
  },
  'schema-validator': {
    exampleInput: 'https://schema.org  (or paste raw JSON-LD and click "Format JSON" / "Load FAQ Sample")',
    exampleOutputExplanation:
      'Fetches every <script type="application/ld+json"> block on a live page, validates RFC 8259 JSON syntax in real time, and lists every declared Schema.org @type.',
    commonProblems: [
      {
        problem: 'Trailing comma or unescaped quote inside JSON-LD breaks parsing silently.',
        solution: 'Use "Format JSON" and check the inline JSON Parse Error pointer to fix syntax issues immediately.',
      },
      {
        problem: 'FAQPage or SoftwareApplication JSON-LD claims visible content or ratings that do not exist on the page.',
        solution: 'Only emit structured data describing visible, truthful content—never inject fake AggregateRating stars.',
      },
    ],
    limitations: [
      'Validates RFC 8259 JSON syntax and inspects @type/@graph discovery; run Google Rich Results Test after deployment to confirm eligibility for specific Google features.',
    ],
    faqs: [
      {
        q: 'Should JSON-LD be present in initial server HTML?',
        a: 'Yes. Including verified JSON-LD in SSR/prerendered HTML guarantees immediate parsing by both Googlebot and AI crawlers.',
      },
      {
        q: 'Can one page output multiple schema types inside @graph?',
        a: 'Yes. Combining Organization, WebSite, WebApplication, BreadcrumbList, Article, or FAQPage cleanly under @graph is recommended.',
      },
      {
        q: 'What happens if JSON-LD has invalid syntax?',
        a: 'Crawlers discard the entire script block when JSON parsing fails, preventing structured data recognition.',
      },
    ],
  },
  'serp-snippet-preview': {
    exampleInput: 'Fetch https://www.wikipedia.org or edit the Title, Display URL, and Meta Description fields live.',
    exampleOutputExplanation:
      'Simulates how desktop and mobile Google search cards may display your breadcrumb URL, headline link, and snippet description. Estimates use typical display widths as editorial guidance — Google has no fixed character limit.',
    commonProblems: [
      {
        problem: 'Important words at the end of a title or description get clipped on narrower mobile containers.',
        solution: 'Toggle between Desktop and Mobile views and place important words naturally and early so both previews stay clear.',
      },
    ],
    limitations: [
      'Google truncates titles according to available display width and may rewrite snippets based on query context — character/pixel counts are editorial guidance, not ranking rules.',
    ],
    faqs: [
      {
        q: 'Why does mobile preview truncate descriptions sooner than desktop?',
        a: 'Smaller mobile screens wrap snippets around 115–125 characters before ellipsis compared to ~155–160 characters on desktop.',
      },
      {
        q: 'Can I import a live URL directly into the snippet simulator?',
        a: 'Yes. Enter any public URL and click "Import Live Title & Meta" to preview and refine existing production tags.',
      },
      {
        q: 'Does the preview modify my live website?',
        a: 'No. Edits are purely for drafting; copy the updated HTML back into your CMS or codebase once satisfied.',
      },
    ],
  },
  'redirect-checker': {
    exampleInput: 'http://wikipedia.org  (traces HTTP -> HTTPS and apex -> www hops)',
    exampleOutputExplanation:
      'Follows up to 8 server redirects with SSRF protection, recording every HTTP 301/302/307/308 hop URL, status code, final destination status, and total response time.',
    commonProblems: [
      {
        problem: 'Old http://non-www links trigger 3 sequential hops (http -> https -> www -> /locale).',
        solution: 'Collapse intermediate rules so old URLs redirect in a single 301 hop directly to the final canonical HTTPS destination.',
      },
      {
        problem: 'Permanent page moves use temporary 302 redirects.',
        solution: 'Update server redirect rules to HTTP 301 (or 308) for permanent URL migrations.',
      },
    ],
    limitations: [
      'Traces server-level HTTP Location redirects up to 8 hops; client-side JS location.replace redirects and <meta http-equiv="refresh"> are not executed.',
    ],
    faqs: [
      {
        q: 'How many redirect hops are acceptable for SEO?',
        a: 'Zero hops for canonical links; at most 1 hop (HTTP 301) for legacy or HTTP-to-HTTPS forwarding.',
      },
      {
        q: 'What is the difference between 301 and 302 redirects?',
        a: '301 signals a permanent move and passes canonical signals cleanly; 302 indicates a temporary relocation.',
      },
      {
        q: 'Why does redirect checking fail on private/localhost URLs?',
        a: 'Our SSRF guard blocks loopback, private LAN, and cloud metadata IPs so checks run safely on public web URLs only.',
      },
    ],
  },
  'broken-link-checker': {
    exampleInput: 'https://www.w3.org',
    exampleOutputExplanation:
      'Extracts up to 15 unique links from the target HTML document and verifies HTTP status for each destination, classifying 2xx/3xx as OK, 404/410/5xx as Broken, and firewall/timeout responses honestly as Unverified.',
    commonProblems: [
      {
        problem: 'Internal links point to deleted blog posts or renamed tool slugs returning HTTP 404.',
        solution: 'Update source templates to link directly to the active canonical URL and set a single 301 redirect for retired paths.',
      },
    ],
    limitations: [
      'Samples up to 15 unique links per single-page inspection so requests finish quickly under server timeouts.',
      'External targets protected by anti-bot firewalls may return 403/429 and are marked Unverified rather than falsely reported broken.',
    ],
    faqs: [
      {
        q: 'Why are some working links labeled "Unverified"?',
        a: 'Sites behind strict WAFs or rate limiters reject automated HEAD/GET probes (HTTP 403/429). Marking them Unverified avoids false broken-link alarms.',
      },
      {
        q: 'Do internal broken links hurt search crawling?',
        a: 'Yes. Internal 404 links waste crawl budget and break navigation paths between guides and tools.',
      },
      {
        q: 'How can I inspect all links on a page without checking status?',
        a: 'Use the companion Internal & External Link Extractor to dump up to 80 unique href targets and anchor texts in one call.',
      },
    ],
  },
  'image-alt-checker': {
    exampleInput: 'https://www.wikipedia.org',
    exampleOutputExplanation:
      'Scans up to 50 <img> tags in raw HTML and reports missing alt attributes, empty alt="" attributes, and missing width/height layout attributes.',
    commonProblems: [
      {
        problem: 'Hero graphics and blog thumbnails omit alt attributes altogether.',
        solution: 'Add concise, descriptive alt text explaining what the graphic depicts, or explicit alt="" for purely decorative dividers.',
      },
      {
        problem: 'Missing width/height attributes cause Cumulative Layout Shift (CLS).',
        solution: 'Include explicit intrinsic width and height attributes on every image element.',
      },
    ],
    limitations: [
      'Inspects up to 50 <img> elements in initial server HTML; CSS background-images and JS-injected lazy DOM nodes are excluded.',
    ],
    faqs: [
      {
        q: 'Is empty alt="" ever valid?',
        a: 'Yes—purely decorative icons or spacers should use alt="" so screen readers skip them cleanly, whereas informative photos need descriptive alt text.',
      },
      {
        q: 'Should keywords be stuffed into image alt text?',
        a: 'No. Describe the image naturally and accurately for visually impaired users and Google Images.',
      },
      {
        q: 'Why check image width and height alongside alt attributes?',
        a: 'Explicit dimensions let browsers reserve exact space before image download, protecting Core Web Vitals (CLS <= 0.1).',
      },
    ],
  },
  'utm-url-builder': {
    exampleInput: 'Base URL: https://naviseo.org/en/tools | utm_source: newsletter | utm_medium: email | utm_campaign: technical_audit_guide',
    exampleOutputExplanation:
      'Safely normalizes UTM parameters to lowercase snake_case and encodes them with standard URLSearchParams without duplicating query delimiters.',
    commonProblems: [
      {
        problem: 'Mixed-case UTM values ("Email" vs "email") fragment campaign reporting in analytics.',
        solution: 'Normalize all utm_source, utm_medium, and utm_campaign values to lowercase automatically before sharing.',
      },
    ],
    limitations: [
      'Generates client-side tracking URLs only; ensure destination pages keep self-referencing canonicals so UTM query strings never create duplicate search indexation.',
    ],
    faqs: [
      {
        q: 'Do UTM parameters hurt SEO?',
        a: 'Never on external links when the target page uses a clean self-referencing canonical URL—and avoid using UTM parameters on internal site navigation.',
      },
      {
        q: 'Why does the builder convert spaces and capitals?',
        a: 'Consistent lowercase underscores prevent analytics dashboards from splitting one campaign into multiple rows.',
      },
      {
        q: 'Which UTM fields are essential?',
        a: 'utm_source, utm_medium, and utm_campaign are the standard minimum required for clean acquisition attribution.',
      },
    ],
  },
  'slug-generator': {
    exampleInput: 'How to Fix Missing Image Alt Text in 2026!',
    exampleOutputExplanation:
      'Normalizes accented characters (NFKD), strips punctuation and optional English stop words, and outputs a hyphenated lowercase slug ready for clean URLs.',
    commonProblems: [
      {
        problem: 'CMS auto-generates noisy slugs containing punctuation, accented letters, or excessive filler words.',
        solution: 'Keep slugs concise (3–6 descriptive lowercase hyphenated words) before publishing and avoid changing live URLs unnecessarily.',
      },
    ],
    limitations: [
      'Stop-word stripping targets common English short words ("a", "the", "in", "for"); toggle it off for non-English slugs.',
    ],
    faqs: [
      {
        q: 'Should URL slugs use hyphens or underscores?',
        a: 'Google recommends hyphens (-) rather than underscores (_) as clear word separators in URLs.',
      },
      {
        q: 'Should I change existing URL slugs on older ranking posts?',
        a: 'Avoid changing already-indexed URLs unless strictly necessary; if you must rename one, configure an immediate 301 redirect and update internal links.',
      },
      {
        q: 'Does this tool store or upload page titles?',
        a: 'No. Formatting runs locally in browser JavaScript.',
      },
    ],
  },
  'xml-sitemap-generator': {
    exampleInput: 'https://naviseo.org/en\nhttps://naviseo.org/en/tools\nhttps://naviseo.org/en/blog',
    exampleOutputExplanation:
      'Generates well-formed UTF-8 XML under the standard Sitemaps 0.9 schema with automatic XML entity escaping (&, <) and optional download.',
    commonProblems: [
      {
        problem: 'Unescaped ampersands (&) or non-canonical staging domains break XML parsers.',
        solution: 'Paste only verified HTTPS canonical URLs and download the validated UTF-8 sitemap.xml output directly.',
      },
    ],
    limitations: [
      'Generates standard <urlset> files; for multi-language hreflang sitemaps use the dedicated Hreflang Tag & Sitemap Generator.',
    ],
    faqs: [
      {
        q: 'Does XML changefreq force Google to recrawl faster?',
        a: 'Google treats changefreq and priority mainly as minor hints; accurate <lastmod> dates and genuine content updates matter far more.',
      },
      {
        q: 'Should HTTP 301 or noindex URLs be included?',
        a: 'Never. Exclude redirects, 404s, parameterized duplicates, and noindex pages.',
      },
      {
        q: 'Where do I upload the generated sitemap.xml file?',
        a: 'Place it at your domain root (/sitemap.xml), reference it in /robots.txt, and submit it inside Google Search Console.',
      },
    ],
  },
  'robots-txt-generator': {
    exampleInput: 'User-agent: * | Disallow: /dashboard/ /api/ | Sitemap: https://naviseo.org/sitemap.xml',
    exampleOutputExplanation:
      'Builds a compliant plain-text robots.txt block with explicit Allow: /, sanitized Disallow path prefixes, and an absolute Sitemap declaration.',
    commonProblems: [
      {
        problem: 'Missing leading slash on Disallow paths or omitting the Sitemap line.',
        solution: 'Verify every Disallow path begins with "/" and includes your full https://.../sitemap.xml location.',
      },
    ],
    limitations: [
      'Generates single User-agent blocks quickly offline; add separate User-agent blocks manually if targeting specific AI or search bots individually.',
    ],
    faqs: [
      {
        q: 'Can robots.txt secure private files or user passwords?',
        a: 'No. robots.txt is publicly readable and relies on voluntary crawler compliance. Protect sensitive routes with real server authentication.',
      },
      {
        q: 'Is "Allow: /" safe with private Disallow rules?',
        a: 'Yes. Crawlers evaluate the most specific matching rule length across Allow and Disallow.',
      },
      {
        q: 'Where must robots.txt be hosted?',
        a: 'Always at the exact host root (https://example.com/robots.txt) returning HTTP 200 text/plain.',
      },
    ],
  },
  'keyword-tracking-template': {
    exampleInput: 'how to fix truncated meta title tags, https://naviseo.org/en/tools/meta-title-checker, High',
    exampleOutputExplanation:
      'Formats target queries, landing URLs, priority tiers, and date columns into an RFC 4180 escaped CSV spreadsheet for manual Search Console tracking.',
    commonProblems: [
      {
        problem: 'Commas inside keyword notes shift spreadsheet columns in Excel or Google Sheets.',
        solution: 'All fields are double-quote escaped automatically so CSV exports open cleanly in Google Sheets and Excel.',
      },
    ],
    limitations: [
      'Generates structured tracking templates only—manual Search Console inspection or your own analytics data populates live positions without paid rank-tracker APIs.',
    ],
    faqs: [
      {
        q: 'Why track one target URL per keyword cluster?',
        a: 'Assigning one clear canonical URL per intent prevents internal keyword cannibalization between competing articles or tools.',
      },
      {
        q: 'Does this fetch live Google SERP rankings automatically?',
        a: 'No. naviseo.org never uses unauthorized scraping or fake metrics; pair this template directly with verified Google Search Console performance exports.',
      },
      {
        q: 'Can I import the exported CSV into Google Sheets?',
        a: 'Yes. The downloaded .csv imports seamlessly into Google Sheets, Excel, or LibreOffice Calc.',
      },
    ],
  },
  'content-outline-generator': {
    exampleInput: 'Topic: Technical SEO Audit for E-commerce | Intent: checklist | Audience: E-commerce founders & developers',
    exampleOutputExplanation:
      'Builds a structured Markdown H1 -> H2 -> H3 hierarchy tailored to how-to, checklist, or comparison search intent before drafting begins.',
    commonProblems: [
      {
        problem: 'Articles jump straight from H1 to H4 or skip practical verification/FAQ sections.',
        solution: 'Follow a clean sequential H1 -> H2 -> H3 outline and close with pre-launch checks and reader FAQs.',
      },
    ],
    limitations: [
      'Deterministic structural template generator—adapt headings with real product data, original screenshots, and worked examples when writing.',
    ],
    faqs: [
      {
        q: 'Why plan H1–H3 structure before writing paragraphs?',
        a: 'A clean heading outline ensures search engines, accessibility tools, and AI overviews grasp every section topic cleanly.',
      },
      {
        q: 'Should an article outline contain multiple H1 tags?',
        a: 'No. Keep one H1 (#) for the main document title and nest subtopics under H2 (##) and H3 (###).',
      },
      {
        q: 'Can I copy the outline directly into Notion, WordPress, or GitHub?',
        a: 'Yes. Copy clean Markdown with one click and paste it straight into your editor.',
      },
    ],
  },
  'http-header-checker': {
    exampleInput: 'https://www.wikipedia.org',
    exampleOutputExplanation:
      'Sends a HEAD/GET request and inspects HTTP status, redirect path, X-Robots-Tag directives, Content-Type, Cache-Control, and Strict-Transport-Security headers.',
    commonProblems: [
      {
        problem: 'CDN or server config sends "X-Robots-Tag: noindex" on PDF or HTML responses invisibly.',
        solution: 'Check X-Robots-Tag here because HTTP headers override <meta name="robots"> tags without appearing in HTML source.',
      },
    ],
    limitations: [
      'Inspects server HTTP headers at request time; anti-bot CDN firewalls may return 403 challenge headers instead of origin cache policies.',
    ],
    faqs: [
      {
        q: 'How does X-Robots-Tag differ from <meta name="robots">?',
        a: 'X-Robots-Tag works at the HTTP header level, meaning it applies to HTML pages as well as PDFs, XML files, and images.',
      },
      {
        q: 'Why check HTTP headers on a SPA?',
        a: 'If nonexistent routes return HTTP 200 instead of 404, crawlers interpret error views as Soft 404s or duplicate pages.',
      },
      {
        q: 'Does Strict-Transport-Security (HSTS) help SEO?',
        a: 'HSTS enforces HTTPS cleanly at the browser level alongside 301 HTTP-to-HTTPS redirects.',
      },
    ],
  },
  'meta-robots-checker': {
    exampleInput: 'https://www.wikipedia.org',
    exampleOutputExplanation:
      'Compares HTML <meta name="robots">, <meta name="googlebot">, and HTTP X-Robots-Tag directives side by side to verify indexability.',
    commonProblems: [
      {
        problem: 'A staging "noindex, nofollow" tag remained active after launch.',
        solution: 'Remove restrictive noindex directives on public routes while keeping them strictly on private dashboards or 404 pages.',
      },
    ],
    limitations: [
      'Inspects initial HTTP headers and server HTML tags; does not simulate JavaScript-appended noindex tags.',
    ],
    faqs: [
      {
        q: 'What wins if robots.txt disallows a URL that also has noindex?',
        a: 'If Googlebot is blocked by robots.txt, it cannot crawl the page to read the noindex tag! Allow crawling on URLs you want Google to drop via noindex.',
      },
      {
        q: 'Does removing <meta name="robots"> default to index, follow?',
        a: 'Yes, absent blocking HTTP X-Robots-Tag or robots.txt rules, pages are indexable and links are followed by default.',
      },
      {
        q: 'Should 404 pages carry noindex?',
        a: 'Yes—both HTTP 404 status and noindex prevent crawlers from treating error templates as thin indexable content.',
      },
    ],
  },
  'hreflang-checker': {
    exampleInput: 'https://www.wikipedia.org',
    exampleOutputExplanation:
      'Parses all <link rel="alternate" hreflang="..."> annotations alongside <html lang>, lists every target hreflang URL, and verifies whether x-default is declared.',
    commonProblems: [
      {
        problem: 'Root fallback hreflang links stay hardcoded across every localized subpage.',
        solution: 'Generate route-specific reciprocal hreflang alternates matching each page’s exact canonical path across languages.',
      },
    ],
    limitations: [
      'Inspects HTML <link rel="alternate" hreflang="..."> tags on the requested URL; does not crawl every return-tag target page automatically.',
    ],
    faqs: [
      {
        q: 'Do hreflang tags require reciprocal return links?',
        a: 'Yes. If /en/tools links to /fr/tools via hreflang="fr", /fr/tools must link back to both itself and /en/tools.',
      },
      {
        q: 'What is hreflang="x-default" used for?',
        a: 'x-default specifies the fallback language version (commonly /en or a country selector) when a visitor’s browser locale does not match any listed code.',
      },
      {
        q: 'Should non-indexable or 404 pages include hreflang tags?',
        a: 'No. Only canonical, indexable pages should advertise hreflang alternates.',
      },
    ],
  },
  'heading-hierarchy-checker': {
    exampleInput: 'https://www.w3.org',
    exampleOutputExplanation:
      'Extracts the ordered H1–H6 outline from live HTML, counts each heading tier, and highlights skipped jumps (e.g., H1 -> H3 without H2) or multiple H1s.',
    commonProblems: [
      {
        problem: 'Visual styling choices caused headings to jump from H1 directly to H4.',
        solution: 'Keep semantic heading levels sequential (H1 -> H2 -> H3) and use CSS classes for typography sizes instead.',
      },
    ],
    limitations: [
      'Analyzes heading tags present in initial server-rendered HTML rather than post-hydration DOM.',
    ],
    faqs: [
      {
        q: 'Why does sequential H1–H6 structure help both SEO and AI search?',
        a: 'Clear nested outlines let both accessibility screen readers and LLM chunking parsers associate every paragraph with its parent topic.',
      },
      {
        q: 'Are footer widgets using H2/H3 problematic?',
        a: 'Keep semantic main headings inside <main> clearly structured and avoid empty or decorative heading tags in navbars.',
      },
      {
        q: 'How many H2 headings should an article have?',
        a: 'Enough to organize distinct logical subtopics cleanly—typically 3 to 7 focused H2s on informational guides.',
      },
    ],
  },
  'internal-external-link-extractor': {
    exampleInput: 'https://www.w3.org',
    exampleOutputExplanation:
      'Extracts up to 80 unique HTTP/HTTPS links from raw HTML, separates internal vs external hosts, surfaces exact anchor text, and flags rel="nofollow" attributes.',
    commonProblems: [
      {
        problem: 'Generic "click here" or empty anchor texts weaken internal navigation clarity.',
        solution: 'Use descriptive anchor labels naming the target tool or guide topic naturally.',
      },
      {
        problem: 'Important internal links exist only inside JS click handlers without <a href>.',
        solution: 'Always render crawlable <a href="..."> elements for primary and footer navigation.',
      },
    ],
    limitations: [
      'Lists up to 80 unique resolved HTTP/HTTPS href links from initial HTML; does not check HTTP status of every link (pair with Broken Link Checker).',
    ],
    faqs: [
      {
        q: 'Should internal navigation links ever use rel="nofollow"?',
        a: 'No. Internal links should remain clean followed <a href> links so crawlers discover site hierarchy freely.',
      },
      {
        q: 'How do external links help editorial credibility?',
        a: 'Citing authoritative primary documentation (Google Search Central, W3C, RFCs, Schema.org) strengthens reader trust and verifiable E-E-A-T.',
      },
      {
        q: 'Why do JS-only links fail crawler discovery?',
        a: 'Search bots rely on <a href="..."> attributes; onClick JavaScript router pushes without hrefs are invisible in raw HTML extraction.',
      },
    ],
  },
  'faq-schema-generator': {
    exampleInput: 'Add 2–4 visible question-and-answer pairs from your page and click Copy JSON-LD.',
    exampleOutputExplanation:
      'Outputs syntax-validated Schema.org FAQPage JSON-LD with automatic JSON escaping so questions and answers paste cleanly into <head> or body templates.',
    commonProblems: [
      {
        problem: 'FAQPage schema lists questions that are hidden from human visitors on the page.',
        solution: 'Include every question and answer visibly in HTML on the same page where the JSON-LD is published.',
      },
    ],
    limitations: [
      'Google limits FAQ rich result display in SERPs primarily to authoritative government and health domains, though valid FAQPage markup remains useful for entity clarity and AI parsing.',
    ],
    faqs: [
      {
        q: 'Must every FAQPage question be visible on the page?',
        a: 'Yes. Google’s structured data policies strictly require FAQ markup to match visible, user-accessible text on the page.',
      },
      {
        q: 'Can FAQ answers contain basic formatting or plain text?',
        a: 'Clear plain text or concise single-paragraph answers parse cleanly and match Google Search Central guidance.',
      },
      {
        q: 'How should I validate the output before deploying?',
        a: 'Paste it into naviseo.org Schema Validator to verify JSON syntax, then test the live URL in Google Rich Results Test.',
      },
    ],
  },
  'article-schema-generator': {
    exampleInput: 'Type: BlogPosting | Headline, Author (Naveed Afzal), Dates, Canonical URL, and Publisher naviseo.org',
    exampleOutputExplanation:
      'Produces complete Schema.org Article or BlogPosting JSON-LD with author, publisher logo, datePublished, dateModified, and mainEntityOfPage fields.',
    commonProblems: [
      {
        problem: 'Date strings use informal formats ("Dec 15, 2026") instead of ISO 8601.',
        solution: 'Always use YYYY-MM-DD (or full ISO timestamps with timezone) matching the visible publish/update date on the page.',
      },
    ],
    limitations: [
      'Generates valid Article/BlogPosting JSON-LD; ensure image URLs return HTTP 200 publicly with high resolution (>= 1200px wide recommended).',
    ],
    faqs: [
      {
        q: 'Should I choose Article or BlogPosting?',
        a: 'Use BlogPosting for blog posts and tutorials, or Article/TechArticle for broader evergreen documentation and reports.',
      },
      {
        q: 'Why include author url and publisher logo in Article schema?',
        a: 'Linking author entities to a real /about biography strengthens transparent E-E-A-T attribution.',
      },
      {
        q: 'Should dateModified match the visible article header?',
        a: 'Yes. Only update dateModified when meaningful technical updates are actually made to the guide.',
      },
    ],
  },
  'hreflang-tag-generator': {
    exampleInput: 'en -> https://naviseo.org/en/tools\nfr -> https://naviseo.org/fr/tools\nx-default -> https://naviseo.org/en/tools',
    exampleOutputExplanation:
      'Converts language-URL pairs into both HTML <link rel="alternate" hreflang="..."> tags and XML sitemap <xhtml:link> blocks in one step.',
    commonProblems: [
      {
        problem: 'Using non-ISO codes like "uk" instead of "en-GB" or omitting self-referencing rows.',
        solution: 'Always include the current page’s own language row and use valid ISO 639-1 (plus optional ISO 3166-1 region) codes.',
      },
    ],
    limitations: [
      'Browser-local formatter—verify that every generated target URL returns HTTP 200 and omits conflicting canonical tags pointing to another language.',
    ],
    faqs: [
      {
        q: 'Should I use HTML link tags or XML sitemap hreflang?',
        a: 'Either method is valid for Google. XML sitemap <xhtml:link> keeps HTML heads lean on large multi-language sites.',
      },
      {
        q: 'Does every hreflang URL need to be indexable?',
        a: 'Yes. Never point hreflang tags at 404s, redirects, or canonicalized URLs.',
      },
      {
        q: 'Can I use x-default without creating an extra page?',
        a: 'Yes—typically point hreflang="x-default" to your primary English or language-selector URL.',
      },
    ],
  },
  'readability-checker': {
    exampleInput: 'Paste an article draft or documentation section to measure Flesch Reading Ease, average sentence length, and long-sentence warnings.',
    exampleOutputExplanation:
      'Estimates syllable counts per word, calculates Flesch Reading Ease (0–100 scale), counts long sentences (>25 words), and highlights readability targets purely in the browser.',
    commonProblems: [
      {
        problem: 'Long 40-word technical sentences reduce Flesch score below 40.',
        solution: 'Split multi-clause explanations into crisp active-voice sentences averaging 12–18 words.',
      },
    ],
    limitations: [
      'Uses heuristic English syllable estimation; specialized technical terms with many syllables naturally score lower even when clear to engineers.',
    ],
    faqs: [
      {
        q: 'What Flesch Reading Ease score should technical SEO guides target?',
        a: '60+ is ideal for broad web audiences; 50–65 is realistic and comfortable for developer/technical documentation.',
      },
      {
        q: 'Is readability a direct Google ranking factor?',
        a: 'No direct score exists, but clear writing improves reader comprehension, reduces pogo-sticking, and makes answers easy for AI summaries to quote.',
      },
      {
        q: 'Does Readability Checker upload my draft?',
        a: 'No. Calculations execute instantaneously inside your browser.',
      },
    ],
  },
  'open-graph-generator': {
    exampleInput: 'Enter page title, description, canonical https:// URL, 1200×630 image URL, and Twitter handle.',
    exampleOutputExplanation:
      'Generates ready-to-paste Open Graph (og:*) and Twitter Card (twitter:*) meta tags while rendering a live preview card simultaneously.',
    commonProblems: [
      {
        problem: 'Forgotten twitter:card="summary_large_image" causes X to render tiny square thumbnails or plain links.',
        solution: 'Include both Open Graph tags and explicit twitter:card="summary_large_image" with an absolute HTTPS og:image.',
      },
    ],
    limitations: [
      'Browser-local tag builder; after pasting tags into your site template, run Open Graph Checker on the live URL to confirm server HTML output.',
    ],
    faqs: [
      {
        q: 'Can I include one set of Open Graph tags to cover both LinkedIn and X?',
        a: 'Yes. LinkedIn, Facebook, and Slack read og:* tags directly, and X falls back to og:title/og:description/og:image when twitter:card is declared.',
      },
      {
        q: 'Should og:url change across UTM campaign shares?',
        a: 'No—keep og:url locked to the clean canonical URL without UTM query parameters.',
      },
      {
        q: 'How big should my OG preview image be?',
        a: 'Aim for 1200 × 630 pixels in PNG, JPEG, or WebP under 5 MB, hosted on a publicly accessible HTTPS path.',
      },
    ],
  },
  'backlink-checker': {
    exampleInput: 'Target: https://www.w3.org | Brand: W3C | Referring URLs: https://www.sitemaps.org/protocol.html, https://schema.org/',
    exampleOutputExplanation:
      'Live-fetches each referring page concurrently, confirms whether a matching <a href> exists in initial HTML, extracts rel attributes, classifies anchor text against your brand and keywords, detects DOM placement (article/main vs. footer/nav/sidebar), checks referring-page robots/canonical tags, and provides surrounding context snippets.',
    commonProblems: [
      {
        problem: 'A known backlink returns Missing / Not Found even though you can see it in Chrome.',
        solution: 'The referring page may inject the link via client-side JavaScript after hydration or require a login/cookie. Check page source (view-source:) directly.',
      },
      {
        problem: 'Referring page returns Blocked (403 / 429 / 503).',
        solution: 'Strict WAFs or bot-protection rules block automated server fetches. Verify those URLs manually in a browser rather than assuming the link is gone.',
      },
      {
        problem: 'A live backlink comes from a noindex or canonical-mismatched page.',
        solution: 'Inspect the referring page robots and canonical details in the expanded row—noindex or cross-canonicalized pages pass significantly weaker search signals.',
      },
    ],
    limitations: [
      'Verifies up to 25 referring URLs per run using static server-side HTML fetching (no JavaScript rendering).',
      'Does not maintain a multi-petabyte web-wide backlink index and never fabricates Domain Authority (DA/DR), Spam Scores, or invented backlink lists—pair with Google Search Console CSV exports or search operators for discovery.',
      'Snapshots and disavow selections are stored in your browser memory / localStorage rather than a cloud email-alerting database.',
    ],
    faqs: [
      {
        q: 'How is naviseo.org Backlink Checker different from Linko, Linkody, or Linkio?',
        a: 'Linko-style tools focus mainly on short links and QR codes, while Linkody and Linkio require paid plans for monitoring and anchor tracking. naviseo.org gives you free, real-time HTML verification, deterministic anchor ratios, DOM placement context, robots/canonical checks, snapshot diffing, and disavow.txt export—with zero fabricated DA/DR metrics.',
      },
      {
        q: 'Where do I get a list of real referring URLs pointing to my site?',
        a: 'Open Google Search Console > Links > External links > More > Export external links to download a CSV, then upload that CSV directly into the verifier (it is parsed locally in your browser).',
      },
      {
        q: 'Should I submit private staging URLs with secret tokens?',
        a: 'No. Live verification fetches public URLs from the naviseo.org server and blocks private/local addresses. Only submit public webpages you want inspected.',
      },
    ],
  },
};

export function getToolGuideDetails(tool: SeoToolDef): ToolRichGuide {
  if (TOOL_SPECIFIC_GUIDES[tool.id]) {
    return TOOL_SPECIFIC_GUIDES[tool.id];
  }
  return {
    exampleInput: tool.usesServerFetch
      ? 'https://www.wikipedia.org'
      : `Sample input for ${tool.name}`,
    exampleOutputExplanation: tool.executionNote,
    commonProblems: [
      {
        problem: `Inconsistent HTML or metadata configuration detected with ${tool.name}.`,
        solution: tool.howItImprovesSite[0] || 'Standardize template output according to W3C and Google Search Central guidelines.',
      },
    ],
    limitations: [tool.executionNote],
    faqs: [
      {
        q: `How does ${tool.name} work on naviseo.org?`,
        a: tool.executionNote,
      },
      {
        q: `Does ${tool.name} require a paid account or external API?`,
        a: 'No. All 32 dedicated tools run free on naviseo.org with zero third-party paid SEO APIs.',
      },
      {
        q: `When should I use ${tool.name}?`,
        a: tool.bestWayToUse[0] || tool.summary,
      },
    ],
  };
}
