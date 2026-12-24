import { EDITORIAL_AUTHOR, type BlogArticle } from './blogTypes.ts';

export const MASTER_BLOG_POSTS_BATCH_9: BlogArticle[] = [
  {
    slug: 'utm-url-builder-complete-ga4-and-seo-guide',
    title: 'UTM URL Builder Guide: How to Tag Campaigns Cleanly for GA4 & SEO',
    frTitle: 'Guide UTM URL Builder : Baliser vos campagnes proprement pour GA4 et le SEO',
    metaTitle: 'UTM URL Builder Guide: GA4 Tagging & SEO Hygiene | naviseo.org',
    metaDescription:
      'Use a UTM URL builder correctly for GA4 Default Channel Groups. Learn parameter naming rules, real tool limits, redirect and canonical checks, and mistakes to avoid.',
    frMetaDescription:
      'Utilisez un générateur d’URL UTM conforme à GA4 : règles de nommage, groupements de canaux, limites réelles, vérifications de redirections et balises canoniques.',
    primaryKeyword: 'utm url builder',
    shortTailKeywords: ['utm url builder', 'utm builder', 'campaign url builder', 'utm parameters'],
    longTailKeywords: [
      'how to use a utm url builder for ga4 default channel groups',
      'utm parameter naming conventions without breaking seo canonicals',
      'why utm links show up as unassigned in google analytics 4',
    ],
    backlinkAnchorText: 'Open Free UTM URL Builder',
    categorySlug: 'seo-tools',
    publishedAt: '2026-12-24',
    updatedAt: '2026-12-24',
    readingTimeMinutes: 11,
    featured: true,
    popular: true,
    coverImage: '/src/assets/images/blog_canonical_architecture_photo_1797088283485.jpg',
    author: EDITORIAL_AUTHOR,
    frIntro:
      'Un générateur d’URL UTM évite les erreurs de saisie et la fragmentation des rapports dans GA4, mais seulement si vos paramètres respectent les règles de groupement de canaux et si vos pages de destination protègent leurs balises canoniques.',
    sections: [
      {
        heading: 'What is a UTM URL builder and how do UTM parameters actually work in GA4?',
        directAnswer:
          'A UTM URL builder safely appends standardized query parameters—utm_source, utm_medium, utm_campaign, utm_term, and utm_content—to a destination URL using proper URL encoding so Google Analytics 4 (GA4) can attribute incoming external visits without guessing.',
        paragraphs: [
          'If you publish a newsletter, share a link in a LinkedIn bio, sponsor a podcast, or print a QR code on a flyer, analytics platforms cannot always determine exactly which placement drove each visit. Without campaign parameters, email clicks from desktop apps and mobile mail clients frequently appear as "Direct" traffic, obscuring which channels actually convert.',
          'UTM parameters (originally created for Urchin Tracking Module and standardized in Google Analytics) solve this problem by attaching explicit key-value labels after a "?" in the URL. When a visitor lands on the tagged page, GA4 reads those query values and records them against the session’s acquisition dimensions.',
          'In practical day-to-day workflows, three parameters do most of the attribution work—utm_source, utm_medium, and utm_campaign—while utm_term and utm_content handle keyword detail and creative A/B testing. For larger enterprise setups, GA4 also recognizes optional tags such as utm_id, utm_source_platform, utm_creative_format, and utm_marketing_tactic.',
        ],
        tableData: {
          caption: 'Standard UTM Parameters, Purpose & Clean Real-World Examples',
          headers: ['Parameter', 'Required?', 'What It Identifies', 'Clean Lowercase Example', 'GA4 Reporting Role'],
          rows: [
            ['utm_source', 'Recommended', 'The specific platform, publication, or referrer', 'newsletter, linkedin, partner_blog', 'Session source'],
            ['utm_medium', 'Recommended', 'The marketing channel category', 'email, paid_social, cpc, referral', 'Session medium & Default Channel Group'],
            ['utm_campaign', 'Recommended', 'The specific initiative, launch, or promo name', 'winter_audit_guide_2026', 'Session campaign'],
            ['utm_term', 'Optional', 'Paid keyword or targeted audience segment', 'technical_seo_audit', 'Manual term'],
            ['utm_content', 'Optional', 'Specific button, ad variant, or placement', 'footer_cta, hero_banner_v2', 'Manual ad content'],
          ],
        },
      },
      {
        heading: 'How should you structure a standardized UTM naming taxonomy that matches GA4 channel rules?',
        directAnswer:
          'Lock one lowercase naming sheet across your entire team and match utm_medium values directly to Google Analytics 4 Default Channel Group patterns—otherwise GA4 routes valid campaign clicks into the vague "Unassigned" bucket.',
        paragraphs: [
          'The most frustrating analytics failure happens when teams invent creative utm_medium labels like "nl", "mailblast", "ig_story", or "flyer". Even though those labels look clear to a human, GA4 relies on strict rule matching inside its Default Channel Group documentation to classify traffic into Email, Organic Social, Paid Social, Paid Search, or Referral.',
          'Case sensitivity compounds the issue. In GA4 reports, "LinkedIn", "linkedin", and "LINKEDIN" split into three separate rows unless you normalize every value before sharing links. Picking a single consistent delimiter—either underscores (summer_launch) or hyphens (summer-launch)—and enforcing lowercase stops report fragmentation before it starts.',
          'Note an important distinction between established technical standards and team policy: lowercase formatting and strict parameter matching reflect GA4’s documented behavior, whereas choosing exact campaign names like "q4_promo_2026" versus "2026_12_promo" is purely an internal convention that should be documented once and reused consistently.',
        ],
        tableData: {
          caption: 'Recommended utm_medium Values Aligned with GA4 Default Channel Grouping',
          headers: ['Marketing Channel', 'Recommended utm_medium', 'Example utm_source', 'Medium Values That Often Break Classification'],
          rows: [
            ['Email newsletters & sequences', 'email', 'newsletter, mailchimp, brevo', 'e-mail, nl, mailblast, digest'],
            ['Paid search campaigns', 'cpc (or ppc / paidsearch)', 'google, bing', 'search_ads, sem_test, paid'],
            ['Paid social ads', 'paid_social (or cpc with social source)', 'linkedin, meta, tiktok', 'sponsored, boost, ad_social'],
            ['Organic social profile links', 'social (with recognized social source)', 'linkedin, x, instagram, youtube', 'profile, bio, post, org_social'],
            ['Affiliate or partner mentions', 'affiliate or referral', 'partner_site, directory_name', 'collab, mention, backlink'],
            ['Printed flyers & offline QR codes', 'qr_code (custom channel) or referral', 'brochure_paris, event_badge', 'offline_misc (falls into Unassigned unless custom group added)'],
          ],
        },
        checklist: [
          'Document approved utm_source and utm_medium pairs in a single shared sheet before launching campaigns',
          'Use lowercase values exclusively so reports never split "Email" and "email"',
          'Include a date or quarter in utm_campaign (for example, audit_checklist_2026_q4) for easy year-over-year comparisons',
          'Reserve utm_content for placement differences inside the same campaign (header_cta vs sidebar_link)',
          'Verify custom offline mediums (such as qr_code) by creating a custom GA4 channel group if you want them separated from Unassigned',
        ],
      },
      {
        heading: 'How does the naviseo.org UTM URL Builder work under the hood (and what are its real limits)?',
        directAnswer:
          'The naviseo.org UTM URL Builder runs 100% locally in your browser using the native WHATWG URL and URLSearchParams APIs, automatically prefixes https:// if omitted, normalizes every tag to lowercase with underscores replacing spaces, and transmits zero campaign URLs to any server.',
        paragraphs: [
          'Transparency matters when evaluating any SEO or analytics tool. Looking directly at the live implementation inside /en/tools/utm-url-builder, the builder performs four deterministic steps inside browser memory on every keystroke:',
          'First, it trims whitespace and prepends https:// automatically if you paste a bare domain path like example.com/pricing. Second, it passes each non-empty UTM field through trim().toLowerCase().replace(/\\s+/g, "_") so accidental capital letters and spaces become clean lowercase_snake_case tokens. Third, it calls u.searchParams.set(...) on a native JavaScript URL object, which safely preserves any existing query parameters using "&" instead of creating a broken second "?". Fourth, u.toString() serializes special characters cleanly per standard browser URL encoding.',
          'Because execution is completely client-side, unreleased campaign names, partner promo codes, and staging destination paths never leave your computer. However, you should also know the tool’s real boundaries before relying on it for enterprise reporting:',
        ],
        checklist: [
          'Supported fields: destination URL, utm_source, utm_medium, utm_campaign, utm_term, and utm_content',
          'Built-in limitation: newer optional GA4 parameters (utm_id, utm_source_platform, utm_creative_format, utm_marketing_tactic) must be appended manually if required',
          'Formatting limitation: spaces automatically convert to underscores (_); teams using hyphen-only conventions should type hyphens directly',
          'Verification boundary: the builder runs offline, so it does not check whether your destination URL returns HTTP 200 or strips UTMs in its canonical tag—always verify live pages separately',
          'No built-in URL shortener or QR image export: pair finished clean URLs with your preferred shortener or a permanent QR code generator such as 2QRCode (https://2qrcode.com)',
        ],
      },
      {
        heading: 'Which real-world UTM mistakes corrupt analytics attribution or create SEO issues?',
        directAnswer:
          'The five most damaging mistakes are placing UTM tags on internal site links, sharing HTTP or redirecting URLs with parameters attached, failing to strip ?utm_* parameters from rel="canonical", blocking ?utm_* inside robots.txt, and pasting unencoded special characters manually.',
        paragraphs: [
          'Internal-link tagging is the single costliest attribution bug in marketing teams. When someone adds ?utm_source=homepage&utm_medium=banner onto a navigation button or blog CTA pointing to another page on the same domain, clicking that link starts a fresh campaign attribution signal that overwrites how the visitor actually found your website (for example, erasing their original Google Organic or Paid Search visit). Use UTM tags exclusively on external inbound links pointing into your site.',
          'From a technical SEO standpoint, UTM parameters do not directly incur a "duplicate content penalty," because Google expects tracking parameters on the modern web. Trouble starts when your CMS echoes the raw request URL—including ?utm_source=...—back inside <link rel="canonical"> or internal navigation links. That creates multiple competing URLs for the exact same page content.',
          'Similarly, avoid blocking ?utm_* URLs with Disallow directives in robots.txt. If Googlebot is blocked from crawling a tagged URL shared on an external website, it cannot fetch the page to read its canonical tag pointing back to the clean URL—occasionally leaving the raw tagged link indexed as a stub without a snippet. Self-referencing canonical tags pointing to the clean parameter-free URL are the reliable fix.',
        ],
        codeExample: `<!-- ❌ Broken: internal link overwrites real acquisition + manual typo ("??") + uppercase -->
<a href="https://example.com/pricing??utm_source=Homepage&utm_medium=Banner">View Plans</a>

<!-- ❌ Broken: page echoes ?utm_* query string back into rel="canonical" -->
<link rel="canonical" href="https://example.com/pricing?utm_source=newsletter&amp;utm_medium=email" />

<!-- ✅ Clean: external inbound campaign URL built with native URLSearchParams -->
https://example.com/pricing?utm_source=newsletter&utm_medium=email&utm_campaign=winter_launch_2026

<!-- ✅ Clean: destination page strips ?utm_* from its self-referencing canonical tag -->
<link rel="canonical" href="https://example.com/pricing" />`,
      },
      {
        heading: 'How do you test and deploy UTM-tagged links across email, social, QR codes, and paid campaigns?',
        directAnswer:
          'Follow a repeatable six-step workflow: clean your base slug first, confirm the destination returns HTTP 200 with zero redirect hops, generate normalized lowercase UTM tags locally, verify the tagged URL returns a parameter-free canonical tag, test once in GA4 DebugView or Realtime, and store the final link in your campaign log.',
        paragraphs: [
          'Before building any UTM link, make sure the destination page itself is ready to receive campaign traffic. Sending paid ads or newsletter clicks through an HTTP-to-HTTPS or old-slug 301 redirect chain slows down initial load time—and poorly configured server redirects occasionally drop query strings altogether, turning valuable paid visits into "Direct / (none)".',
          'For print flyers, event banners, packaging, or location posters where a long UTM URL looks unreadable, encode the verified UTM destination inside a permanent QR code (for example via 2QRCode at https://2qrcode.com). That lets users scan straight into the tracked landing page while keeping your physical materials clean—just confirm your destination URL won’t change unexpectedly after printing.',
        ],
        checklist: [
          'Step 1 — Prepare a short, lowercase destination slug with /en/tools/slug-generator before launching a new landing page',
          'Step 2 — Check the bare destination URL inside /en/tools/redirect-checker to verify HTTP 200 OK with zero unnecessary 301/302 hops',
          'Step 3 — Assemble lowercase utm_source, utm_medium, and utm_campaign parameters locally in /en/tools/utm-url-builder',
          'Step 4 — Paste the generated ?utm_source=... URL into /en/tools/canonical-checker and confirm the Declared Canonical strips all UTM parameters',
          'Step 5 — Open the tagged URL in a fresh browser window and verify Session source / medium / campaign populate properly in GA4 Realtime or DebugView (where applicable)',
          'Step 6 — Record the exact live URL, owner, launch date, and channel in a central spreadsheet so teammates reuse consistent naming next quarter',
        ],
      },
      {
        heading: 'Which authoritative documentation and verification standards govern UTM tagging?',
        directAnswer:
          'Reliable UTM governance combines Google Analytics 4 campaign and channel-group documentation, Google Search Central canonicalization rules, the WHATWG URL/URLSearchParams browser specification, and IETF RFC 3986 URI syntax rules.',
        paragraphs: [
          'Every technical behavior described in this guide comes directly from official specifications or verified first-party inspection of the naviseo.org UTM URL Builder code. We intentionally exclude invented conversion-rate lifts, fabricated traffic benchmarks, or search-volume estimates—because actual campaign performance depends on your audience, offer, landing page speed, and channel mix.',
          'Note that clean UTM links and valid canonical tags improve measurement accuracy and URL hygiene, not guaranteed Google rankings, indexing speed, or AI search visibility. Pair accurate tracking with genuinely helpful landing pages, clear metadata, and regular Search Console monitoring to evaluate what actually works for your readers.',
        ],
      },
    ],
    plusPoint: {
      title: 'Check Your GA4 "Unassigned" Channel Row After Every Major Campaign',
      insight:
        'A single typo in utm_medium (like "e-mail" or "ig_bio") silently dumps real conversions into GA4’s Unassigned channel bucket—hiding ROI from stakeholders even when the link technically loads.',
      actionTip:
        'Test every new utm_medium value against GA4’s Default Channel Group table before sending large email broadcasts or paid traffic, and verify the live destination strips ?utm_* in /en/tools/canonical-checker.',
    },
    externalSources: [
      { label: 'Google Analytics 4 Help: URL builders — Collect campaign data with custom URLs', url: 'https://support.google.com/analytics/answer/10917952' },
      { label: 'Google Analytics 4 Help: Default channel group rules', url: 'https://support.google.com/analytics/answer/9756891' },
      { label: 'Google Search Central: Consolidate duplicate URLs (Canonicalization)', url: 'https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls' },
      { label: 'MDN Web Docs: URLSearchParams Web API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams' },
      { label: 'IETF RFC 3986: Uniform Resource Identifier (URI) Generic Syntax', url: 'https://www.rfc-editor.org/rfc/rfc3986' },
    ],
    faqs: [
      {
        question: 'Should I ever put UTM parameters on links inside my own website navigation or blog posts?',
        answer: 'No. Internal UTM links overwrite the visitor’s true external acquisition source (like Google Organic or email), corrupting attribution data inside GA4. Reserve UTM parameters strictly for external inbound links.',
      },
      {
        question: 'Why are my UTM-tagged links showing up under "Unassigned" in GA4?',
        answer: 'GA4 classifies traffic into Default Channel Groups using strict rules on utm_medium and utm_source. Custom labels such as "nl", "mailblast", or "qr_flyer" do not match built-in defaults unless mapped to standard values like "email" or added to a custom channel group.',
      },
      {
        question: 'Do UTM parameters hurt SEO rankings or cause duplicate content penalties?',
        answer: 'No direct penalty applies, provided your destination page outputs a self-referencing <link rel="canonical"> pointing to the clean, parameter-free URL and you avoid linking internally to UTM URLs or echoing them into your XML sitemap.',
      },
      {
        question: 'Should I use robots.txt Disallow to block ?utm_* query parameters?',
        answer: 'Usually no. Blocking tagged URLs in robots.txt prevents search engines from fetching the page and seeing its canonical tag pointing back to the clean URL. Self-referencing canonical tags are the recommended way to consolidate parameter variants.',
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
