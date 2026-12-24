import { EDITORIAL_AUTHOR, type BlogArticle } from './blogTypes.ts';

export const MASTER_BLOG_POSTS_BATCH_9: BlogArticle[] = [
  {
    slug: 'utm-url-builder-complete-ga4-and-seo-guide',
    title: 'UTM URL Builder Guide: How to Tag Campaigns Cleanly for GA4 & SEO',
    frTitle: 'Guide UTM URL Builder : Créer des liens de suivi propres pour GA4 et le SEO',
    metaTitle: 'UTM URL Builder Guide: GA4 Tagging & SEO | naviseo.org',
    metaDescription:
      'Learn how UTM parameters work, build clean GA4 campaign URLs with real examples, avoid common tagging mistakes, and understand how UTMs relate to SEO.',
    frMetaDescription:
      'Découvrez comment fonctionnent les paramètres UTM, créez des URL de campagne propres pour GA4, évitez les erreurs courantes et gérez le SEO.',
    primaryKeyword: 'utm url builder',
    categorySlug: 'seo-tools',
    publishedAt: '2026-12-24',
    updatedAt: '2026-12-24',
    readingTimeMinutes: 8,
    featured: true,
    popular: true,
    coverImage: '/src/assets/images/blog_canonical_architecture_photo_1797088283485.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro:
      'Les paramètres UTM sont des balises ajoutées à la fin d’une URL externe pour identifier l’origine d’un clic dans Google Analytics 4. Ils servent uniquement à la mesure d’audience et ne constituent pas un signal direct de classement organique. Ce guide explique comment construire, vérifier et déployer des liens de campagne cohérents.',
    sections: [
      {
        heading: 'What are UTM parameters and why do they matter?',
        directAnswer:
          'UTM parameters are query tags added after a "?" on external inbound URLs so Google Analytics 4 (GA4) can record where a visit came from, which marketing channel sent it, and which campaign generated the click. They are measurement parameters, not direct organic search ranking signals.',
        paragraphs: [
          'When someone clicks a link from an email client, a social media post, a partner article, or a printed document, the browser does not always pass reliable referrer information. Without UTM tags, those visits are more likely to appear as Direct traffic in analytics reports, making it harder to compare channel performance.',
          'Five standard parameters cover most day-to-day campaign tracking: utm_source, utm_medium, utm_campaign, utm_term, and utm_content. GA4 also documents optional extended fields—such as utm_id, utm_source_platform, utm_creative_format, and utm_marketing_tactic—when larger teams need additional reporting detail.',
        ],
        tableData: {
          caption: 'Five Standard UTM Parameters in GA4',
          headers: ['Parameter', 'Recommended?', 'What It Identifies', 'Example Value', 'GA4 Session Dimension'],
          rows: [
            ['utm_source', 'Yes', 'Platform, publication, or sender', 'newsletter, linkedin, partner_blog', 'Session source'],
            ['utm_medium', 'Yes', 'Broad marketing channel', 'email, paid_social, cpc, referral', 'Session medium'],
            ['utm_campaign', 'Yes', 'Specific campaign, launch, or promotion', 'spring_product_guide_2026', 'Session campaign'],
            ['utm_term', 'Optional', 'Paid keyword or targeting note', 'technical_seo_audit', 'Session manual term'],
            ['utm_content', 'Optional', 'Link placement or creative variation', 'hero_cta, footer_link', 'Session manual ad content'],
          ],
        },
      },
      {
        heading: 'How do you build clean UTM-tagged URLs with realistic examples?',
        directAnswer:
          'Start with the final, parameter-free destination URL, append lowercase, consistently formatted values for utm_source, utm_medium, and utm_campaign, and add utm_term or utm_content only when you need finer reporting splits.',
        paragraphs: [
          'Use one documented naming convention across your team—typically lowercase letters with underscores or hyphens—so campaign rows stay easy to read and compare. Never insert personal data such as email addresses, customer names, phone numbers, or account IDs into UTM values, because query parameters appear in browser bars, server logs, shared links, and analytics reports.',
          'Basic campaign URL: https://example.com/pricing?utm_source=partner_blog&utm_medium=referral&utm_campaign=pricing_comparison_2026',
          'Email newsletter example (using utm_content to distinguish link positions inside the same send): https://example.com/guides/seo-audit?utm_source=monthly_newsletter&utm_medium=email&utm_campaign=q1_audit_guide_2026&utm_content=header_cta',
          'Social media campaign example (using utm_medium=paid_social for a paid LinkedIn promotion): https://example.com/guides/seo-audit?utm_source=linkedin&utm_medium=paid_social&utm_campaign=q1_audit_guide_2026&utm_content=carousel_slide_1',
          'What the naviseo.org UTM URL Builder actually does: inspecting its implementation shows it runs in the browser using native JavaScript URL and URLSearchParams APIs. If you omit https://, it prepends https://; it trims spaces, converts values to lowercase, and replaces internal spaces with underscores (_); it preserves existing query parameters and #fragment hashes; and it supports the five core fields (utm_source, utm_medium, utm_campaign, utm_term, utm_content). Extended GA4 parameters like utm_id must be added manually, and the builder does not test whether the destination returns HTTP 200 or check canonical tags.',
        ],
        tableData: {
          caption: 'Consistent vs. Inconsistent Campaign Naming Examples',
          headers: ['Channel', 'Inconsistent Value (Splits Reports)', 'Consistent Standard Value'],
          rows: [
            ['Newsletter source', 'Newsletter, monthly newsletter, NL', 'monthly_newsletter'],
            ['Email medium', 'Email, nl, mailblast', 'email'],
            ['LinkedIn source', 'LinkedIn, LI, linkedin.com', 'linkedin'],
            ['Campaign name', 'Spring Launch 2026!, spring-launch', 'spring_launch_2026'],
          ],
        },
      },
      {
        heading: 'How do you track campaign traffic in GA4 and avoid Unassigned traffic?',
        directAnswer:
          'Open Reports > Acquisition > Traffic acquisition in GA4 to review Session default channel group, Session source / medium, and Session campaign—and align utm_medium with Google’s documented channel rules so sessions do not fall into Unassigned.',
        paragraphs: [
          'GA4 matches campaign values against pattern rules defined in its Default Channel Group documentation. For example, GA4 explicitly recognizes "email", "e-mail", "e_mail", and "e mail" as Email, while informal abbreviations such as "nl" or "digest" do not match Email and can be grouped under Unassigned unless you configure a custom channel group.',
          'Always account for attribution differences across platforms. GA4’s session-scoped acquisition dimensions, lookback windows, consent settings, and auto-tagging behavior (such as Google Ads gclid) can differ from ad platforms, email providers, or other analytics tools. Treat UTM reports as consistent directional measurement rather than expecting identical click counts across every dashboard.',
          'After tagging a link, click it in a test browser session and verify that your source, medium, and campaign values appear in GA4 Realtime or DebugView (assuming GA4 is installed and consent rules permit tracking on that page).',
        ],
        tableData: {
          caption: 'Common GA4 Default Channel Group Matching Examples',
          headers: ['Channel Group', 'Documented Matching Examples', 'Example utm_source', 'Common Mistake'],
          rows: [
            ['Email', 'email, e-mail, e_mail, e mail', 'monthly_newsletter, mailchimp', 'Using nl, digest, or mailblast'],
            ['Paid Search', 'cpc, ppc, paidsearch, or paid* with search source', 'google, bing', 'Omitting a recognized search source'],
            ['Paid Social', 'paid_social, cpc, ppc, or paid* with social source', 'linkedin, meta, tiktok', 'Using boost or sponsored without paid*'],
            ['Organic Social', 'social, social-network, social-media, sm', 'linkedin, instagram, youtube', 'Using bio or profile alone'],
            ['Referral / Affiliate', 'referral, app, link (Referral) · affiliate (Affiliate)', 'partner_site, directory', 'Using collab or backlink'],
          ],
        },
      },
      {
        heading: 'What are the most common UTM tagging mistakes?',
        directAnswer:
          'The most frequent mistakes are tagging internal website links, mixing uppercase and lowercase values, including personal information in URLs, introducing broken "?" syntax, and skipping redirect checks.',
        paragraphs: [
          'Each of the pitfalls below silently distorts reporting or breaks links before visitors even reach your landing page:',
        ],
        checklist: [
          'Adding UTMs to internal links (menus, homepage banners, blog cross-links), which can overwrite the original external acquisition source mid-visit in GA4',
          'Mixing capitalization or separators (for example, LinkedIn vs. linkedin, or spaces vs. underscores), which splits one campaign across separate report rows',
          'Placing personal information (names, email addresses, account IDs) inside UTM parameters where they are exposed in URLs, logs, and analytics',
          'Manually concatenating strings and accidentally creating double "?" characters instead of joining additional parameters with "&"',
          'Sending campaign clicks through custom redirect rules or third-party shorteners without confirming that query strings survive intact to the final HTTP 200 URL',
        ],
      },
      {
        heading: 'How do UTM parameters relate to SEO, canonical tags, and crawling?',
        directAnswer:
          'UTM parameters are not a direct Google ranking factor and do not trigger an automatic duplicate content penalty. Clean SEO hygiene depends on declaring a self-referencing canonical tag to the parameter-free URL and keeping tagged URLs out of internal links and XML sitemaps.',
        paragraphs: [
          'Search engines generally understand tracking parameters, but trouble can occur conditionally when a page echoes ?utm_* inside its <link rel="canonical"> tag, omits a canonical tag altogether, or gets linked internally with UTM parameters attached. Those signals can encourage crawlers to index parameter variants instead of your primary URL.',
          'For most websites, Google Search Central recommends consolidating duplicate parameter URLs with rel="canonical" rather than blocking ?utm_* in robots.txt. If robots.txt blocks crawling of a tagged URL, crawlers cannot fetch it to see the canonical tag pointing back to the clean version. On very large sites dealing with severe crawl-budget waste from huge parameter combinations, targeted crawl controls can still be evaluated as a separate trade-off.',
          'Always list only clean, parameter-free canonical URLs inside your XML sitemap.',
        ],
        codeExample: `<!-- Avoid: internal banner link with UTMs, uppercase, and double "?" -->
<a href="https://example.com/pricing??utm_source=Homepage&amp;utm_medium=Banner">View Plans</a>

<!-- Avoid: canonical tag echoing incoming UTM parameters -->
<link rel="canonical" href="https://example.com/pricing?utm_source=monthly_newsletter&amp;utm_medium=email" />

<!-- Recommended: clean external campaign URL -->
https://example.com/pricing?utm_source=monthly_newsletter&amp;utm_medium=email&amp;utm_campaign=q1_pricing_2026

<!-- Recommended: parameter-free canonical tag on the destination page -->
<link rel="canonical" href="https://example.com/pricing" />`,
      },
      {
        heading: 'How do you distinguish URL generation from tracking and privacy?',
        directAnswer:
          'Generating a UTM URL simply constructs a text string containing query parameters. Analytics collection, cookies, and privacy obligations only come into play when a visitor opens that URL on a page running tracking scripts.',
        paragraphs: [
          'Code inspection of the naviseo.org UTM URL Builder shows that its URL-generation logic does not issue fetch or POST requests to submit the destination URL or tag values you enter. However, loading any webpage still triggers standard browser requests for HTML, scripts, fonts, and static assets, and we do not make blanket guarantees about anonymity or regulatory compliance. You can inspect your browser’s DevTools Network tab to verify requests independently.',
          'When a tagged link is published and clicked, data collection depends entirely on the destination website’s analytics setup, consent banner, server logs, and third-party tools. Always review your privacy notice and applicable consent requirements before enabling campaign measurement.',
        ],
      },
      {
        heading: 'What should you verify before launching a tagged campaign?',
        directAnswer:
          'A short pre-launch check keeps reporting reliable: confirm clean lowercase naming, verify redirects preserve query parameters, confirm the landing page canonical excludes ?utm_*, and record the final link in a shared tracker.',
        paragraphs: [
          'Consistent campaign tagging takes only a minute per link, yet it saves hours of spreadsheet cleanup when comparing email, social, paid, and referral results month over month.',
          'To build a formatted campaign link right now, open the naviseo.org UTM URL Builder (/en/tools/utm-url-builder) to assemble encoded parameters, then double-check your landing page with the Canonical URL Checker (/en/tools/canonical-checker) and Redirect Checker (/en/tools/redirect-checker) before publishing.',
        ],
        checklist: [
          'Confirm utm_source, utm_medium, and utm_campaign match your team’s shared lowercase naming table',
          'Check that no personal information appears anywhere in the URL',
          'Run the URL through the Redirect Checker (/en/tools/redirect-checker) to confirm query parameters survive any redirect',
          'Check the destination page with the Canonical URL Checker (/en/tools/canonical-checker) to verify rel="canonical" omits ?utm_*',
          'Verify incoming attribution in GA4 Realtime or DebugView when GA4 tracking is enabled on the destination site',
          'Log the final link, owner, channel, and launch date in your campaign tracking sheet',
        ],
      },
    ],
    externalSources: [
      { label: 'Google Analytics Help: URL builders — Collect campaign data with custom URLs', url: 'https://support.google.com/analytics/answer/10917952' },
      { label: 'Google Analytics Help: Default channel group', url: 'https://support.google.com/analytics/answer/9756891' },
      { label: 'Google Search Central: Consolidate duplicate URLs', url: 'https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls' },
      { label: 'MDN Web Docs: URLSearchParams', url: 'https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams' },
      { label: 'IETF RFC 3986: Uniform Resource Identifier (URI) Generic Syntax', url: 'https://www.rfc-editor.org/rfc/rfc3986' },
    ],
    faqs: [
      {
        question: 'Do UTM parameters directly affect Google organic search rankings?',
        answer: 'No. UTM parameters are analytics measurement tags, not direct ranking signals. Issues only arise conditionally if canonical tags echo tracking parameters, internal links use UTMs, or sitemaps include tagged URLs.',
      },
      {
        question: 'Why does a tagged campaign sometimes appear as Unassigned in GA4?',
        answer: 'GA4 assigns sessions to Default Channel Groups using fixed source and medium matching rules. Values like "nl" or "mailblast" do not match Email rules (which recognize "email", "e-mail", "e_mail", and "e mail") unless you switch to recognized values or create a custom channel group.',
      },
      {
        question: 'Can I use UTM parameters on internal links inside my website?',
        answer: 'No. Google Analytics guidance recommends reserving UTM tags for external inbound links. Using UTMs on internal banners or navigation can start a new manual campaign attribution mid-visit and obscure how the visitor originally arrived.',
      },
      {
        question: 'Are UTM parameter values case-sensitive in GA4?',
        answer: 'Yes. Inconsistent capitalization (such as "LinkedIn" and "linkedin") can split reporting into separate rows, so standardize all campaign parameters in lowercase before publishing links.',
      },
    ],
    relatedToolIds: ['utm-url-builder', 'canonical-checker', 'redirect-checker'],
    relatedArticleSlugs: [
      'how-to-fix-duplicate-query-string-urls-using-self-referencing-canonicals',
      'how-to-fix-301-302-redirect-chains-without-losing-link-equity',
      'what-is-a-canonical-url',
    ],
  },
];
