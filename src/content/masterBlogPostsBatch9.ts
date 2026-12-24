import { EDITORIAL_AUTHOR, type BlogArticle } from './blogTypes.ts';

export const MASTER_BLOG_POSTS_BATCH_9: BlogArticle[] = [
  {
    slug: 'utm-url-builder-complete-ga4-and-seo-guide',
    title: 'UTM URL Builder Guide: Create Clean Tracking Links for GA4',
    frTitle: 'Guide UTM URL Builder : Créer des liens de suivi propres pour GA4',
    metaTitle: 'UTM URL Builder for GA4: Naming Rules, Tracking & SEO',
    metaDescription:
      'Build clean UTM links for GA4. Learn campaign naming conventions, fix Unassigned traffic, prevent canonical URL issues, and verify campaign tracking.',
    frMetaDescription:
      'Créez des liens UTM propres pour GA4 : règles de nommage, correction du trafic Unassigned, gestion des balises canoniques et vérification du suivi.',
    primaryKeyword: 'utm url builder',
    shortTailKeywords: ['utm url builder', 'utm parameters', 'campaign url builder'],
    longTailKeywords: [
      'ga4 default channel group utm naming rules',
      'how to prevent utm canonical url issues',
    ],
    backlinkAnchorText: 'Open Free UTM URL Builder',
    categorySlug: 'seo-tools',
    publishedAt: '2026-12-24',
    updatedAt: '2026-12-24',
    readingTimeMinutes: 10,
    featured: true,
    popular: true,
    coverImage: '/src/assets/images/blog_canonical_architecture_photo_1797088283485.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro:
      'Des paramètres UTM incohérents faussent vos rapports d’acquisition dans GA4 et peuvent multiplier les variantes d’URL si vos balises canoniques ne sont pas configurées correctement. Ce guide explique comment structurer, tester et déployer vos liens de campagne avec rigueur.',
    sections: [
      {
        heading: 'How do UTM parameters work in Google Analytics 4?',
        directAnswer:
          'UTM parameters are query tags appended after a "?" on external inbound URLs so Google Analytics 4 can record the source, medium, campaign, and optional creative or keyword details for a visit.',
        paragraphs: [
          'Without campaign tags, traffic from desktop email clients, printed QR codes, or partner mentions often lacks reliable referrer data and gets grouped under "Direct." A structured tagging workflow removes that guesswork so your team can compare newsletter sends, paid placements, and referral links on equal footing.',
          'Three parameters cover most day-to-day campaigns: utm_source, utm_medium, and utm_campaign. Two optional tags—utm_term and utm_content—add detail for paid keywords or A/B creative testing. GA4 also documents additional campaign fields (such as utm_id, utm_source_platform, utm_creative_format, and utm_marketing_tactic) for teams running larger multi-platform reporting setups.',
        ],
        tableData: {
          caption: 'Standard UTM Parameters & GA4 Acquisition Roles',
          headers: ['Parameter', 'Recommended?', 'Purpose', 'Clean Example', 'Primary GA4 Dimension'],
          rows: [
            ['utm_source', 'Yes', 'Platform, newsletter, or referrer sending the visit', 'newsletter, linkedin, partner_blog', 'Session source'],
            ['utm_medium', 'Yes', 'Broad marketing channel category', 'email, paid_social, cpc, referral', 'Session medium & Default Channel Group'],
            ['utm_campaign', 'Yes', 'Specific initiative, launch, or promo identifier', 'winter_audit_guide_2026', 'Session campaign'],
            ['utm_term', 'Optional', 'Targeted paid keyword or audience note', 'technical_seo_audit', 'Session manual term'],
            ['utm_content', 'Optional', 'Ad variation, placement, or link label', 'footer_cta, hero_banner_v2', 'Session manual ad content'],
          ],
        },
      },
      {
        heading: 'How do you align UTM naming conventions with GA4 Default Channel Groups?',
        directAnswer:
          'Keep every value lowercase, agree on one delimiter across your team, and choose utm_medium values that satisfy Google Analytics 4’s documented Default Channel Group rules—otherwise valid clicks can be classified as "Unassigned."',
        paragraphs: [
          'A frequent cause of "Unassigned" traffic is inventing shorthand mediums such as "nl", "mailblast", or "ig_bio". GA4 does not interpret human abbreviations; it applies fixed pattern-matching rules against session source and medium values. Checking your values against Google’s official channel documentation prevents surprises after launch.',
          'Watch carefully for subtle distinctions documented by Google: for Email, GA4 explicitly recognizes "email", "e-mail", "e_mail", and "e mail" in either source or medium. By contrast, shorthand labels like "nl" or "digest" do not match Email and fall back to Unassigned unless mapped through a custom channel group. Consistency still matters—sticking to "email" keeps reporting rows tidy and readable.',
          'Treat case sensitivity as a strict rule as well: "LinkedIn", "linkedin", and "LINKEDIN" can appear as separate rows in reporting exports. Normalize casing once before distributing any campaign link. Choosing campaign name patterns (for example, product_launch_2026_q4 vs. 2026_12_launch) is an internal team preference—document it in one shared spreadsheet and reuse it.',
        ],
        tableData: {
          caption: 'utm_medium Patterns Aligned with Official GA4 Default Channel Grouping',
          headers: ['Channel', 'Documented Matching Pattern / Safe Values', 'Example utm_source', 'Notes & Common Unassigned Pitfalls'],
          rows: [
            ['Email', 'email (also recognized: e-mail, e_mail, e mail)', 'newsletter, brevo, mailchimp', 'Shorthand like nl, digest, or mailblast does not match Email'],
            ['Paid Search', 'cpc, ppc, paidsearch, or paid* (with recognized search source)', 'google, bing', 'Using generic labels like paid without a recognized search source breaks matching'],
            ['Paid Social', 'paid_social, cpc, ppc, retargeting, or paid* (with recognized social source)', 'linkedin, meta, tiktok', 'Words like boost or sponsored alone do not match Paid Social'],
            ['Organic Social', 'social, social-network, social-media, sm (or recognized social source)', 'linkedin, x, instagram, youtube', 'Unrecognized domains paired with bio or profile fall to Unassigned'],
            ['Referral / Affiliate', 'referral, app, link (Referral) · affiliate (Affiliate)', 'partner_site, directory_name', 'Custom words like collab or backlink route outside Referral'],
            ['QR Codes / Print', 'No built-in GA4 QR channel group', 'event_flyer, packaging', 'Use a custom channel group for qr_code, or use referral where appropriate'],
          ],
        },
        checklist: [
          'Maintain one shared naming table with approved source and medium values',
          'Standardize on lowercase strings so reports never fragment across capitalization variants',
          'Include a quarter or year inside utm_campaign when running recurring promotions',
          'Reserve utm_content for differentiating placements or variants inside the same campaign',
          'Review Google’s official GA4 Default Channel Group documentation whenever creating a new medium',
        ],
      },
      {
        heading: 'How does the naviseo.org UTM URL Builder work and what are its verified limits?',
        directAnswer:
          'Static code inspection shows that the naviseo.org UTM URL Builder builds URLs directly in the browser using native JavaScript URL and URLSearchParams APIs, without calling a backend API endpoint for your entered values.',
        paragraphs: [
          'Checking the tool’s actual React implementation (src/pages/ToolsPage.tsx) confirms five specific behaviors on every input change:',
          '1) Protocol handling: if you omit http:// or https://, the builder automatically prepends https:// after trimming outer whitespace. 2) Normalization: each populated parameter passes through val.trim().toLowerCase().replace(/\\s+/g, "_"), turning mixed caps and spaces into lowercase underscores. 3) Safe query merging: calling u.searchParams.set(...) on a native URL instance preserves existing query parameters separated with "&" (avoiding accidental double "?") and overwrites any duplicate UTM key of the same name. 4) Fragment preservation: any #section hash stays at the end of the URL after the query string, unlike naive string concatenation. 5) Encoding: u.toString() serializes special characters using standard URLSearchParams encoding rules.',
          'Privacy qualification: the URL-building function itself performs zero fetch or POST requests, so the destination URL and campaign tags you type are not submitted by the tool to any Naviseo API route. As with any website, loading the page itself still sends normal browser requests for HTML, scripts, and static assets. For full independent verification, you can inspect the Network tab in your browser DevTools while entering values.',
        ],
        checklist: [
          'Supported inputs: destination URL, utm_source, utm_medium, utm_campaign, utm_term, and utm_content',
          'Not built in: optional GA4 tags (utm_id, utm_source_platform, utm_creative_format, utm_marketing_tactic) must be appended manually if needed',
          'Delimiter behavior: whitespace always converts to underscores (_); type hyphens manually if your team prefers kebab-case',
          'No live URL check inside the builder: confirm HTTP 200 status and canonical tags separately before launch',
          'No built-in shortening or QR rendering: encode verified long links externally when needed (for instance, permanent QR codes via https://2qrcode.com)',
        ],
      },
      {
        heading: 'Which technical mistakes affect analytics attribution or search indexing?',
        directAnswer:
          'Avoid tagging internal site links with UTM parameters, check that redirects preserve query strings, keep ?utm_* out of canonical tags and XML sitemaps, and rely on self-referencing canonicals rather than blanket robots.txt blocks for typical parameter variants.',
        paragraphs: [
          'Internal links: Google Analytics guidance advises against adding UTM parameters to navigation buttons, banners, or cross-links pointing to another page on the same domain. Doing so can trigger new manual campaign source attribution mid-visit and distort how sessions appear to originate—making an organic search or referral visit look like an internal banner click. Keep UTM tags strictly on external inbound links.',
          'Canonical URLs and duplicate content: Google does not apply a "duplicate content penalty" simply because tracking parameters exist on inbound links. Issues arise when a site omits a canonical tag, echoes the incoming ?utm_* query string inside <link rel="canonical">, or links internally to tagged URLs—giving crawlers conflicting signals about the preferred URL. A clean self-referencing canonical pointing to the parameter-free URL helps consolidate signals.',
          'Robots.txt trade-off: for typical campaign parameters, Google generally recommends canonical consolidation over Disallow rules in robots.txt. If crawling is blocked on a ?utm_* URL, crawlers cannot fetch the page to observe its canonical tag (or a noindex directive) and may occasionally keep the bare URL indexed without a snippet. On very large sites experiencing severe crawl overload from uncontrolled parameter combinations, targeted crawl controls can still play a role—treat it as a trade-off rather than an absolute rule.',
          'Redirect chains: standard, properly configured HTTP 301/302/307/308 redirects normally preserve query strings. However, custom server rewrite rules, certain CMS plugins, or third-party redirectors occasionally omit or drop ?utm_* parameters—or introduce extra latency before the tracking tag loads. Testing the final destination avoids silent data loss.',
        ],
        codeExample: `<!-- Problematic: internal link uses UTM tags, uppercase, and a double "?" typo -->
<a href="https://example.com/pricing??utm_source=Homepage&amp;utm_medium=Banner">View Plans</a>

<!-- Problematic: canonical tag echoes tracking parameters -->
<link rel="canonical" href="https://example.com/pricing?utm_source=newsletter&amp;utm_medium=email" />

<!-- Clean external campaign URL (note: proper & separator, lowercase tags) -->
https://example.com/pricing?utm_source=newsletter&amp;utm_medium=email&amp;utm_campaign=winter_launch_2026

<!-- Clean destination <head> canonical tag (parameters stripped) -->
<link rel="canonical" href="https://example.com/pricing" />`,
      },
      {
        heading: 'How should you verify and deploy campaign links step by step?',
        directAnswer:
          'Use a repeatable six-step checklist before launching any paid ad, email broadcast, partner placement, or printed QR code: clean the base slug, verify direct HTTP 200 delivery, generate normalized UTM parameters, verify the parameter-free canonical tag, confirm incoming events in GA4, and log the final link.',
        paragraphs: [
          'This short routine catches almost every tracking or URL-hygiene mistake before real visitors click the link. Each check takes under a minute and uses focused browser or server-inspection utilities so nothing slips into a live campaign unverified.',
        ],
        checklist: [
          '1. Set a clean, lowercase base path with the Slug Generator (/en/tools/slug-generator) when publishing a new landing page',
          '2. Run the bare destination URL through the Redirect Checker (/en/tools/redirect-checker) to verify HTTP 200 status and check whether any redirects alter or strip query strings',
          '3. Build normalized lowercase parameters in the UTM URL Builder (/en/tools/utm-url-builder)',
          '4. Paste the tagged ?utm_source=... URL into the Canonical URL Checker (/en/tools/canonical-checker) and confirm the declared canonical strips all UTM parameters',
          '5. Open the tagged link in a clean test session and verify source, medium, and campaign populate inside GA4 Realtime or DebugView (if GA4 is active on your site)',
          '6. Save the final link, owner, launch date, and channel inside your campaign tracker—and when printing materials, consider a permanent QR code (such as 2QRCode at https://2qrcode.com) encoding that verified URL',
        ],
      },
      {
        heading: 'What should you remember before launching your next tagged campaign?',
        directAnswer:
          'Accurate UTM tracking comes from consistency, alignment with GA4’s documented channel rules, and clean canonical URLs—not complicated tooling. Clean tracking sharpens measurement clarity, though it does not directly guarantee higher rankings, indexing speed, or AI search visibility.',
        paragraphs: [
          'Start small: agree on approved utm_source and utm_medium pairs with everyone creating links, build outbound campaign URLs with normalized lowercase tags, never attach UTMs to internal site navigation, and verify redirects and canonicals on each major landing page before launch.',
          'When you are ready to tag your next email, social, partner, or QR campaign, open the free UTM URL Builder (/en/tools/utm-url-builder), generate your URL directly in the browser, and run a quick canonical sanity check before pressing send.',
        ],
      },
    ],
    plusPoint: {
      title: 'Check GA4’s "Unassigned" Row Within 48 Hours of Launch',
      insight:
        'A mismatch between your utm_medium label and GA4’s Default Channel Group rules (for example, using "nl" instead of "email") quietly routes real visits into Unassigned even when the link loads properly.',
      actionTip:
        'Review GA4 Traffic Acquisition shortly after publishing any major campaign so naming mistakes are caught early, and confirm your destination strips ?utm_* inside /en/tools/canonical-checker.',
    },
    externalSources: [
      { label: 'Google Analytics 4 Help: URL builders — Collect campaign data with custom URLs', url: 'https://support.google.com/analytics/answer/10917952' },
      { label: 'Google Analytics 4 Help: Default channel group', url: 'https://support.google.com/analytics/answer/9756891' },
      { label: 'Google Search Central: Consolidate duplicate URLs (Canonicalization)', url: 'https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls' },
      { label: 'MDN Web Docs: URLSearchParams Web API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams' },
      { label: 'IETF RFC 3986: Uniform Resource Identifier (URI) Generic Syntax', url: 'https://www.rfc-editor.org/rfc/rfc3986' },
    ],
    faqs: [
      {
        question: 'Should I put UTM parameters on internal links inside my own website?',
        answer: 'No. Google Analytics guidance recommends reserving UTM tags for external inbound links. Adding them to internal navigation or article banners can disrupt attribution by starting new manual campaign attribution mid-visit.',
      },
      {
        question: 'Why do some UTM-tagged campaigns appear under "Unassigned" in GA4?',
        answer: 'GA4 classifies sessions using fixed source/medium pattern rules. Labels such as "nl", "mailblast", or "qr_flyer" do not match built-in defaults unless you switch to recognized values (like "email" for newsletters) or configure a custom channel group. Note that "e-mail", "e_mail", and "e mail" are explicitly recognized as Email by GA4.',
      },
      {
        question: 'Do UTM parameters cause a Google duplicate content penalty?',
        answer: 'No direct penalty applies for standard tracking parameters. However, missing canonical tags, echoing ?utm_* inside rel="canonical", or linking internally to tagged URLs can cause search engines to crawl or pick parameter variants instead of your clean URL.',
      },
      {
        question: 'Should I block ?utm_* query strings in robots.txt?',
        answer: 'For most sites, no. Blocking crawling prevents search engines from fetching tagged URLs and reading their canonical tags pointing back to the clean URL. Self-referencing canonical tags are the recommended primary solution; targeted robots.txt controls are typically reserved for large sites managing severe crawl-budget overload.',
      },
    ],
    relatedToolIds: ['utm-url-builder', 'canonical-checker', 'redirect-checker', 'slug-generator'],
    relatedArticleSlugs: [
      'how-to-build-clean-utm-tracking-urls-without-breaking-canonical-tags',
      'how-to-fix-duplicate-query-string-urls-using-self-referencing-canonicals',
      'how-to-fix-301-302-redirect-chains-without-losing-link-equity',
    ],
  },
];
