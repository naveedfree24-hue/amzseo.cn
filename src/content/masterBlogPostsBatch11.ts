import { EDITORIAL_AUTHOR, type BlogArticle } from './blogTypes.ts';

export const MASTER_BLOG_POSTS_BATCH_11: BlogArticle[] = [
  {
    slug: 'fix-google-search-console-404-soft-404-canonical-noindex-guide',
    title: 'How to Fix 404 Errors, Soft 404s & Canonical Issues in Google Search Console (Without Losing Rankings)',
    frTitle: 'Corriger les erreurs 404, soft 404 et canoniques dans Google Search Console sans nuire au SEO',
    metaTitle: 'Fix 404 Errors & Canonical Issues in GSC | naviseo.org',
    metaDescription:
      'Fix 404 errors, soft 404s, redirects, and duplicate canonical issues in Google Search Console without harming rankings using our free Broken Link Checker.',
    frMetaDescription:
      'Corrigez les erreurs 404, soft 404, redirections et balises canoniques dupliquées dans Search Console sans perte de classement grâce à nos outils SEO gratuits.',
    primaryKeyword: 'how to fix 404 errors in google search console',
    shortTailKeywords: [
      'fix 404 errors google search console',
      'soft 404 error fix',
      'duplicate canonical google search console',
      'broken link checker free',
    ],
    longTailKeywords: [
      'how to remove 404 pages from google without hurting seo',
      'duplicate google chose different canonical than user fix',
      'crawled currently not indexed fix step by step',
      '404 vs 410 vs 301 redirect seo',
    ],
    backlinkAnchorText: 'Google Search Console 404 and canonical fix guide',
    categorySlug: 'technical-seo',
    publishedAt: '2026-12-30',
    updatedAt: '2026-12-30',
    readingTimeMinutes: 10,
    featured: true,
    popular: true,
    coverImage: '/assets/blog/gsc-404-fix-hero.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro:
      'Les erreurs 404, soft 404, redirections temporaires et conflits de balises canoniques font perdre du temps d’exploration et bloquent l’indexation dans Google Search Console. Ce guide pratique explique exactement quelle action appliquer pour chaque statut sans supprimer vos pages utiles.',
    sections: [
      {
        heading: 'Why Removing 404 Pages Wrong Hurts Traffic (And What Google Actually Wants)',
        directAnswer:
          'Google does not penalize a website for having real HTTP 404 errors on nonexistent URLs. Problems happen when you serve HTTP 200 homepage clones for dead links (soft 404s), leave broken internal links inside your navigation, or accidentally redirect deleted pages into irrelevant content.',
        paragraphs: [
          'Every week site owners panic when **Page Indexing** in Google Search Console flags dozens of **Not found (404)**, **Excluded by `noindex` tag**, **Page with redirect**, or **Duplicate, Google chose different canonical than user** URLs. Mass-redirecting every dead URL to your homepage is one of the fastest ways to make Google treat your entire redirect set as **soft 404s**.',
          'The safe, ranking-preserving rule is simple: **keep every real, useful page returning `HTTP 200 OK` with a single self-referencing canonical, point old moved URLs to their exact replacement with a single-hop `301`, and return a genuine `HTTP 404` (`noindex, nofollow`) for URLs that never should exist.**',
        ],
      },
      {
        heading: '404 vs. 410 vs. 301 Redirect vs. Noindex: Exact Decision Table',
        directAnswer:
          'Use a 301 redirect only when a deleted URL has a direct replacement page, return HTTP 404 or 410 when content is intentionally gone with no equivalent, and apply noindex only to private or utility pages that must stay live for users but hidden from search results.',
        paragraphs: [
          'Before touching a single route or deleting a single file, classify each flagged Search Console URL using this exact decision matrix. Picking the right HTTP status code cleans up indexing reports **without harming rankings on your performing pages**.',
        ],
        tableData: {
          caption: 'Exact HTTP status code decision guide for Google Search Console indexing cleanup',
          headers: ['URL Situation in GSC', 'Correct Status / Directive', 'Include in Sitemap?', 'Harm If Done Wrong'],
          rows: [
            [
              'Moved article or renamed slug with a direct replacement',
              'HTTP 301 (permanent, single hop)',
              'No — list only the new 200 URL',
              '307 temporary redirect or multi-hop chain loses clarity',
            ],
            [
              'Old typo, spam query, or nonexistent path (e.g. /random-page)',
              'HTTP 404 + noindex, nofollow (zero canonical)',
              'No',
              'Serving 200 index.html creates Soft 404 & duplicate canonicals',
            ],
            [
              'Discontinued page permanently retired with zero replacement',
              'HTTP 404 or HTTP 410 Gone',
              'No',
              'Redirecting to homepage triggers Google soft 404 handling',
            ],
            [
              'Private dashboard, saved audit view, or internal search results',
              'HTTP 200 + meta/header noindex, nofollow',
              'No',
              'Leaving in sitemap wastes crawl budget & causes GSC warnings',
            ],
            [
              'Valid public tool, blog post, or landing page',
              'HTTP 200 + index, follow + self canonical',
              'Yes — exact canonical URL only',
              'Accidentally leaving noindex wipes page from Google',
            ],
          ],
        },
      },
      {
        heading: 'How to Fix Soft 404s & "Duplicate, Google Chose Different Canonical Than User"',
        directAnswer:
          'React, Vue, and Vite sites hosted on static CDNs often return HTTP 200 with the homepage HTML for every unknown URL. That single SPA catch-all rewrite triggers both Soft 404 errors and duplicate canonicals pointing back to your homepage. Removing the catch-all and serving a real 404.html fixes both immediately.',
        paragraphs: [
          'If you host a prerendered site on Cloudflare Pages or Netlify, test any nonsense URL right now: run `curl -I https://yourdomain.com/does-not-exist-test`. If you see **`HTTP 200 OK`** instead of **`HTTP 404`**, search engines receive your homepage HTML, title, and canonical tag for *every* broken link and old deleted slug—explaining why Search Console reports **Duplicate, Google chose different canonical than user**.',
          'The clean fix takes three quick steps:',
          '1. **Verify live status codes:** Test suspect URLs and internal navigation links using our free [Broken Link Checker](/en/tools/broken-link-checker) and [HTTP Header & Indexability Checker](/en/tools/http-header-checker) to catch disguised `200` soft 404s, stray `X-Robots-Tag: noindex` headers, and `307` redirects.',
          '2. **Drop the SPA catch-all rewrite:** Ensure every real indexable route is prerendered as static HTML (`dist/en/tools/<slug>.html`, `dist/en/blog/<slug>.html`), remove any `/* /index.html 200` rule from `_redirects`, and keep a dedicated `404.html` containing `<meta name="robots" content="noindex, nofollow">` with **no canonical tag**.',
          '3. **Enforce single-hop 301s for moved URLs:** Put explicit permanent `301` redirects in `_redirects` only for real moved slugs and `/en` → `/`—never for deleted garbage paths. Then verify zero chains remain with our [Redirect Checker](/en/tools/redirect-checker).',
        ],
        image: {
          src: '/assets/blog/redirect-audit-workflow.jpg',
          alt: 'Technical SEO architecture diagram mapping 404 errors, single-hop 301 redirects, internal links, XML sitemap, and canonical tags beside two laptops',
          caption: 'Mapping every flagged URL to either a live 200 canonical, a single-hop 301 replacement, or a genuine 404 keeps crawl equity focused on your best pages.',
        },
        codeExample: `# Clean Cloudflare Pages / Netlify _redirects (NO /* /index.html 200 catch-all!)
/en / 301
/en/ / 301
/old-blog-slug /en/blog/new-canonical-guide 301

# In _headers — match HTTP X-Robots-Tag to page <meta name="robots">
/en/dashboard
  X-Robots-Tag: noindex, nofollow
/en/audit
  X-Robots-Tag: noindex, nofollow
/404.html
  X-Robots-Tag: noindex, nofollow`,
      },
      {
        heading: 'How to Fix "Crawled – Currently Not Indexed" & "Excluded by Noindex Tag"',
        directAnswer:
          'To fix Crawled – Currently Not Indexed, strengthen internal links from authoritative pages, replace thin overlapping content with unique practical sections, and remove duplicate language clones. Leave intentional noindex tags alone on dashboards and remove those URLs from your XML sitemap.',
        paragraphs: [
          'Not every URL sitting outside Google’s index is broken. **Excluded by `noindex` tag** is **correct** for account dashboards, audit result views, and unlocalized language clones—Google is obeying your instruction. Problems only occur when a page you *want* to rank carries a leftover `noindex` tag or sits inside your XML sitemap.',
          'For **Crawled – currently not indexed**, Googlebot downloaded the page and decided it did not add enough distinct value or internal authority yet. Run this focused recovery checklist before requesting re-indexing:',
          '• **Remove near-duplicate clones:** Consolidate overlapping posts into one complete guide and stop publishing auto-cloned non-English URLs that share English body text.',
          '• **Audit your XML sitemap:** Paste your sitemap URL into our [XML Sitemap Viewer](/en/tools/xml-sitemap-viewer) and confirm **100% of listed `<loc>` URLs** return `HTTP 200`, `index, follow`, and match their self-referencing canonical checked via [Canonical URL Checker](/en/tools/canonical-checker).',
          '• **Add real original depth & internal links:** Include concrete decision tables, working code snippets, real screenshots or photography, and direct links from related tool pages and high-authority guides. Then run our full [Free SEO Checker](/en/checker) before clicking **Validate Fix** in Search Console.',
        ],
        checklist: [
          'Confirmed unknown URLs return genuine HTTP 404 (not HTTP 200 homepage soft 404)',
          'Updated every internal link to point straight to the final HTTP 200 canonical URL (zero 301/307 hops)',
          'Removed all noindex, redirecting, and 404 URLs from sitemap.xml',
          'Replaced temporary 307 redirects with permanent single-hop 301 redirects for moved content',
          'Matched HTTP X-Robots-Tag headers to each page’s HTML <meta name="robots"> directive',
          'Verified zero duplicate multi-language clones remain in production builds',
        ],
      },
      {
        heading: 'Pre-Publish 404 Prevention Routine (Takes Under 3 Minutes)',
        directAnswer:
          'Prevent new 404s from ever appearing in Search Console by checking every new page’s live status, internal links, external citations, canonical URL, and offline print/QR targets before sharing it.',
        paragraphs: [
          'Fixing indexing issues once is good; stopping them from returning after every content update is how smaller sites outrank bloated competitors. After publishing any guide or landing page, run three fast checks: inspect internal/outbound links with the [Broken Link Checker](/en/tools/broken-link-checker), confirm HTTP status and headers in the [HTTP Header Checker](/en/tools/http-header-checker), and verify the exact snippet and canonical using our [Free SEO Checker](/en/checker).',
          'And if you distribute your best guides on flyers, event handouts, PDF checklists, or product packaging, generate clean campaign links with our [UTM URL Builder](/en/tools/utm-url-builder) and crisp scannable QR codes on our sister platform [2QRCode](https://2qrcode.com) so offline visitors always land on a verified HTTP 200 page—never a dead redirect.',
        ],
      },
    ],
    externalSources: [
      { label: 'Google Search Central — Page Indexing Report Definitions', url: 'https://support.google.com/webmasters/answer/7440203' },
      { label: 'Google Search Central — Redirects and Google Search', url: 'https://developers.google.com/search/docs/crawling-indexing/301-redirects' },
      { label: 'Google Search Central — Specify a Canonical URL', url: 'https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls' },
      { label: '2QRCode — Free QR Code Generator (Sister Site)', url: 'https://2qrcode.com' },
    ],
    plusPoint: {
      title: 'Why You Should Fix Internal Links Before Clicking "Validate Fix"',
      insight:
        'Google re-crawls URLs in the order it discovers them. If your navigation, footer, or blog cards still link to an old 301 or 404 slug, Search Console keeps reporting the error even after you clean up your sitemap.',
      actionTip:
        'Fix internal links and `_redirects` first, confirm `curl -I` returns true `404` on bogus paths and `200` on every sitemap URL, and only then click Validate Fix in Google Search Console.',
    },
    faqs: [
      {
        question: 'Do 404 errors in Google Search Console hurt my SEO rankings?',
        answer:
          'No. Google explicitly confirms that genuine HTTP 404 responses on pages that should not exist do not hurt rankings for your healthy pages. Only broken internal links, high-value deleted URLs missing a 301 redirect, and soft 404s returning HTTP 200 create real SEO problems.',
      },
      {
        question: 'How do I remove 404 pages from Google Search Console without harming my site?',
        answer:
          'Check whether each 404 URL ever had traffic or backlinks. Redirect moved pages with a single-hop 301 to their closest matching replacement and update internal links. Leave deleted URLs with no replacement returning a true HTTP 404 or 410 and remove them from your XML sitemap so Google naturally drops them.',
      },
      {
        question: 'What is a soft 404 error and how do I fix it on Cloudflare Pages or React?',
        answer:
          'A soft 404 happens when a missing URL returns HTTP 200 OK instead of 404—commonly caused by a /* /index.html 200 SPA fallback rule. Remove the catch-all rewrite, prerender valid routes as static HTML, and serve a dedicated 404.html with noindex, nofollow so missing paths return a genuine HTTP 404.',
      },
      {
        question: 'Should I use a 301 redirect or 410 Gone for removed content?',
        answer:
          'Use a 301 redirect only when a relevant replacement page exists. Use 410 Gone (or 404 Not Found) when the page is permanently retired with no equivalent; never redirect unrelated deleted pages to your homepage.',
      },
      {
        question: 'Why does Search Console say "Duplicate, Google chose different canonical than user"?',
        answer:
          'That usually occurs when two URLs serve near-identical content (such as / vs /en, trailing-slash duplicates, HTTP vs HTTPS, or SPA fallbacks returning the homepage for unknown paths). Enforce a single canonical URL per page, remove duplicate clones, and return real 404s on nonexistent paths.',
      },
      {
        question: 'How long does Google take to clear fixed 404 and canonical warnings?',
        answer:
          'After deploying your fixes and clicking Validate Fix in Search Console, Google typically finishes re-evaluating URLs within 1 to 4 weeks depending on crawl frequency. Clean single-hop 301s and removed sitemap entries speed up verification.',
      },
    ],
    relatedToolIds: [
      'broken-link-checker',
      'redirect-checker',
      'canonical-checker',
      'http-header-checker',
      'xml-sitemap-viewer',
    ],
    relatedArticleSlugs: [
      'high-impressions-low-clicks-people-also-ask-ctr-guide',
      'how-to-reclaim-lost-authority-by-fixing-broken-404-links',
      'how-to-fix-duplicate-url-canonical-conflicts-and-parameter-bloat',
    ],
  },
  {
    slug: 'high-impressions-low-clicks-people-also-ask-ctr-guide',
    title: 'High Impressions, Low Clicks? Turn Search Queries Into Clicks With a Free People Also Ask Finder',
    frTitle: 'Beaucoup d’impressions, peu de clics ? Transformez vos requêtes avec un outil People Also Ask',
    metaTitle: 'High Impressions, Low Clicks? Fix CTR With People Also Ask | naviseo.org',
    metaDescription:
      'Getting Google Search Console impressions without clicks? Follow this 5-step workflow using our free People Also Ask Finder to earn real clicks, AI Overview citations, and cleaner indexing.',
    frMetaDescription:
      'Vos pages génèrent des impressions sans clics dans Search Console ? Appliquez cette méthode en 5 étapes avec notre outil People Also Ask gratuit.',
    primaryKeyword: 'high impressions low clicks people also ask finder',
    shortTailKeywords: [
      'high impressions low clicks',
      'people also ask finder',
      'increase organic ctr',
      'google search console ctr',
    ],
    longTailKeywords: [
      'why do i have high impressions and low clicks in google search console',
      'how to use people also ask questions to improve click through rate',
      'how to fix 404 and noindex pages hurting seo performance',
    ],
    backlinkAnchorText: 'people also ask CTR recovery guide',
    categorySlug: 'content-optimization',
    publishedAt: '2026-12-30',
    updatedAt: '2026-12-30',
    readingTimeMinutes: 9,
    featured: true,
    popular: true,
    coverImage: '/assets/blog/gsc-ctr-hero-desk.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro:
      'Obtenir des impressions dans Google Search Console sans recevoir de clics est l’un des signaux les plus prometteurs en SEO : Google comprend déjà votre page. Ce guide explique comment utiliser les vraies questions People Also Ask pour capter les clics tout en évitant les erreurs 404 et noindex.',
    sections: [
      {
        heading: 'Why Do Pages Get High Impressions and Almost Zero Clicks?',
        directAnswer:
          'High impressions with low clicks mean Google already considers your page relevant enough to rank on page one or two, but searchers either see their answer immediately or find a competing headline that matches their exact question better.',
        paragraphs: [
          'Open Google Search Console and sort **Performance → Pages** by impressions descending. When a URL receives 500, 2,000, or 10,000 impressions with a click-through rate (CTR) under 1.5%, the problem is rarely indexing—it is **question-to-promise mismatch**.',
          'Searchers scan results in under two seconds looking for the exact question sitting in their head. Generic titles like *"SEO Guide"* or *"Best Tools 2026"* blend into the wallpaper. Pages that echo the **real phrasing from People Also Ask (PAA)**—and back it up with a direct 40-word answer plus clean structured data—consistently outperform generic competitors on both classic clicks and AI Overview referrals.',
        ],
      },
      {
        heading: 'How to Turn Real People Also Ask Questions Into Higher-CTR Pages (5-Step Workflow)',
        directAnswer:
          'Export high-impression, low-CTR queries from Google Search Console, expand them inside our free People Also Ask Finder, rewrite your H2s and opening answers around those exact questions, add valid FAQPage JSON-LD, and verify there are zero 404s or accidental noindex tags.',
        paragraphs: [
          'You do not need expensive keyword software to diagnose why visitors skip your link. Run this exact 20-minute workflow on your top five high-impression URLs:',
          '1. **Isolate opportunity URLs in GSC:** Filter the last 28 days for `Position ≤ 15` and `CTR < 2%`. Those pages already earn visibility—small wording upgrades deliver the fastest traffic lift.',
          '2. **Extract live question intent:** Paste the page’s primary topic into our [People Also Ask Finder](/en/tools/people-also-ask-finder). Capture 4–6 specific *who, what, why, how, and vs.* questions your readers actually type.',
          '3. **Match your headline and meta promise:** Rewrite your `<title>` and meta description so the exact user problem and concrete outcome appear first—then preview desktop and mobile width with our [SERP Snippet Preview](/en/tools/serp-snippet-preview).',
          '4. **Put direct answers right below every H2:** Answer each PAA question plainly in 1–2 sentences immediately under the heading before expanding with examples, tables, or screenshots. This wins both skimmers and Google AI summaries.',
          '5. **Ship valid FAQ schema & cluster follow-ups:** Turn your verified Q&As into clean markup using our [FAQ Schema (JSON-LD) Generator](/en/tools/faq-schema-generator), and group secondary questions into fresh supporting posts with our [Keyword Cluster Generator](/en/tools/keyword-cluster-generator).',
        ],
        image: {
          src: '/assets/blog/paa-content-planning.jpg',
          alt: 'Two content strategists organizing printed search intent and People Also Ask question cards on a wooden desk',
          caption: 'Mapping real People Also Ask questions directly to H2 headings and opening answers eliminates guesswork and lifts organic CTR.',
        },
      },
      {
        heading: 'Before vs. After: Real Snippet Rewrites That Earn More Clicks',
        directAnswer:
          'Replacing vague keyword labels with a specific question, concrete format (checklist, comparison, or free tool), and honest value proposition makes searchers choose your listing over generic competitors.',
        paragraphs: [
          'Notice that none of these winning titles rely on clickbait. Google rewrites exaggerated titles—and users bounce immediately when content over-promises. Clear specificity wins both the click **and** the ranking signal.',
        ],
        tableData: {
          caption: 'High-impression, low-CTR title rewrites guided by People Also Ask phrasing',
          headers: ['Weak Generic Title (Low CTR)', 'PAA-Driven Title (Higher Click Intent)', 'Why Searchers Click'],
          rows: [
            [
              'Meta Title Guide',
              'Meta Title Length Checker: Why Google Cuts Titles Off',
              'Answers the exact frustration in plain language',
            ],
            [
              'SEO Checklist 2026',
              'High Impressions, Low Clicks? 5-Step CTR Fix (Free Tool)',
              'Names the reader’s symptom and exact outcome',
            ],
            [
              'Fix Redirects Online',
              'Page With Redirect in GSC: When to Fix vs. Ignore',
              'Matches a real Search Console status question',
            ],
            [
              'People Also Ask Tool',
              'Free People Also Ask Finder (Export Questions + FAQ Schema)',
              'Highlights concrete zero-cost deliverables',
            ],
          ],
        },
      },
      {
        heading: 'Preventing the Silent Traffic Killers: 404s, Accidental Noindex & Duplicate Clones',
        directAnswer:
          'Before rewriting content for more clicks, verify every target URL returns HTTP 200 OK, has a single self-referencing canonical, emits zero unintended noindex tags, and avoids duplicate multi-language clones sitting in your sitemap.',
        paragraphs: [
          'Nothing wastes hard-won impressions faster than sending a searcher—or Googlebot—to a dead **404 Page Not Found**, a multi-hop redirect chain, or a page accidentally tagged **`noindex`**. Whenever you consolidate or remove unindexed pages from Google Search Console, remember that **intentional exclusions are healthy**:',
          '• **Excluded by `noindex` tag:** Keep private dashboards, internal search pages, and partial-translation fallback URLs out of your XML sitemap—and do not generate hundreds of unnecessary static HTML clones that invite Googlebot to keep re-crawling them.',
          '• **Page with redirect:** A single clean `301` redirect from `/en` → `/` (or legacy deleted URLs → replacement guides) is completely normal. Just make sure **zero internal links** point to the old redirecting URL.',
          '• **Crawled – currently not indexed / Duplicate canonical:** Merge thin, overlapping articles into one definitive guide, double-check self-referencing canonical tags with our [Canonical URL Checker](/en/tools/canonical-checker), and run our [Broken Link Checker](/en/tools/broken-link-checker) after every publish.',
        ],
        checklist: [
          'Every sitemap URL returns HTTP 200 OK (no 404s, no 301 targets, no noindex tags)',
          'Every internal link points straight to the final canonical URL',
          'Zero duplicate partial-translation HTML clones are prerendered into production builds',
          'Both hero and inline photos live under static /assets/ paths and load cleanly with descriptive alt text',
          'New guides are added to XML sitemap, llms.txt, and linked from at least one relevant tool page',
        ],
      },
      {
        heading: 'Bonus Channel: Bringing Offline & Print Readers Back to Your Best Guides',
        directAnswer:
          'High-performing SEO guides also convert offline when paired with clean campaign tracking and short scannable QR links.',
        paragraphs: [
          'Once a high-impression page starts converting search clicks reliably, extend its reach to workshops, PDFs, client reports, or printed handouts. Generate clean campaign-tagged URLs with our [UTM URL Builder](/en/tools/utm-url-builder) and create crisp, reliable scannable QR codes using our free sister tool [2QRCode](https://2qrcode.com) so offline visitors land directly on your live HTTP 200 guide—never a broken link.',
        ],
      },
    ],
    externalSources: [
      { label: 'Google Search Central — Creating Helpful, Reliable, People-First Content', url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content' },
      { label: 'Google Search Central — Page Indexing Report Definitions', url: 'https://support.google.com/webmasters/answer/7440203' },
      { label: '2QRCode — Free QR Code Generator (Sister Site)', url: 'https://2qrcode.com' },
    ],
    plusPoint: {
      title: 'The 14-Day CTR Split Test Rule',
      insight:
        'Never rewrite a title tag and meta description every 48 hours. Wait at least 14 days after Google re-crawls your updated URL so you collect enough impressions to measure real CTR movement without confusing search snippets.',
      actionTip:
        'Request re-indexing once in Google Search Console URL Inspection after publishing your PAA rewrite, record baseline CTR, and compare day 1–14 against day 15–28.',
    },
    faqs: [
      {
        question: 'Why does my page have thousands of impressions in Google Search Console but almost no clicks?',
        answer:
          'That usually happens when a page ranks between positions 4 and 15 with a generic headline that does not match the exact question searchers asked, or when a SERP feature already answers a simple question without giving a reason to click deeper.',
      },
      {
        question: 'How does the free People Also Ask Finder help increase clicks?',
        answer:
          'It pulls real question-format queries from live autocomplete expansion so you can mirror the exact phrasing readers search inside your title, H2 headings, opening answers, and FAQPage JSON-LD schema.',
      },
      {
        question: 'Does removing noindex pages hurt my Google rankings?',
        answer:
          'No—keeping private, duplicate, or partial-translation pages marked noindex and out of your sitemap actually protects your crawl budget and prevents duplicate-content signals from dragging down your main English pages.',
      },
      {
        question: 'Should I delete every 404 URL reported in Search Console?',
        answer:
          'If a broken URL used to be a real page or has inbound links, add a single-hop 301 redirect to its closest replacement and update any internal links pointing to it. Truly bogus or nonexistent URLs should stay genuine HTTP 404 with noindex, nofollow.',
      },
      {
        question: 'Do I need to add FAQPage schema to earn more clicks?',
        answer:
          'Google reserves visible FAQ rich results primarily for authoritative sites today, yet clean FAQPage JSON-LD still clarifies question-and-answer relationships for search engines and AI answer systems when every Q&A is also visible on the page.',
      },
    ],
    relatedToolIds: [
      'people-also-ask-finder',
      'faq-schema-generator',
      'serp-snippet-preview',
      'canonical-checker',
      'broken-link-checker',
    ],
    relatedArticleSlugs: [
      'how-to-structure-blog-posts-for-google-ai-overviews-and-clicks',
      'check-seo-title-intent-and-ctr-guide',
      'how-to-audit-meta-robots-noindex-tags-for-seo-and-ai-crawlers',
    ],
  },
];
