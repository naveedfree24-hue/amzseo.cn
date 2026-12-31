import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ExternalLink, Search, X } from 'lucide-react';
import {
  BLOG_ARTICLES,
  BLOG_CATEGORIES,
  getArticleBySlug,
  getCategoryBySlug,
} from '../content/blogData.ts';
import { getToolById, SEO_TOOLS_CATALOG } from '../content/toolsCatalog.ts';
import { Breadcrumbs, buildBreadcrumbJsonLd } from '../components/layout/Breadcrumbs.tsx';
import { useI18n, usePageSeoMeta } from '../i18n/I18nContext.tsx';
import { MEDIA_ASSETS, resolveMediaUrl } from '../lib/mediaAssets.ts';

function getArticleCover(slug: string, coverImage?: string): string {
  return resolveMediaUrl(coverImage, slug);
}

function InlineRichText({ text }: { text: string }) {
  const { localePath } = useI18n();
  const tokenRegex = /\[([^\]]+)\]\(((?:\/|https?:\/\/)[^)\s]+)\)|`([^`]+)`|\*\*([^*]+)\*\*/g;
  const parts: Array<
    | string
    | { type: 'link'; label: string; href: string }
    | { type: 'code'; value: string }
    | { type: 'bold'; value: string }
  > = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    if (match[1] !== undefined && match[2] !== undefined) {
      parts.push({ type: 'link', label: match[1], href: match[2] });
    } else if (match[3] !== undefined) {
      parts.push({ type: 'code', value: match[3] });
    } else if (match[4] !== undefined) {
      parts.push({ type: 'bold', value: match[4] });
    }
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  if (parts.length === 1 && typeof parts[0] === 'string') {
    return <span>{text}</span>;
  }
  return (
    <span>
      {parts.map((part, i) => {
        if (typeof part === 'string') return <span key={i}>{part}</span>;
        if (part.type === 'bold') {
          return (
            <strong key={i} className="font-semibold text-slate-900 dark:text-slate-100">
              {part.value}
            </strong>
          );
        }
        if (part.type === 'code') {
          return (
            <code
              key={i}
              className="px-1 py-0.5 rounded bg-[#E8DEC5] dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-[0.9em]"
            >
              {part.value}
            </code>
          );
        }
        if (part.href.startsWith('http://') || part.href.startsWith('https://')) {
          return (
            <a
              key={i}
              href={part.href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#1D4ED8] dark:text-blue-400 underline decoration-slate-300 dark:decoration-slate-600 hover:text-slate-800 dark:hover:text-slate-200"
            >
              {part.label}
            </a>
          );
        }
        const localSub = part.href.replace(/^\/en(?=\/|$)/, '') || '/';
        return (
          <Link
            key={i}
            to={localePath(localSub)}
            className="font-semibold text-[#1D4ED8] dark:text-blue-400 underline decoration-slate-300 dark:decoration-slate-600 hover:text-slate-800 dark:hover:text-slate-200"
          >
            {part.label}
          </Link>
        );
      })}
    </span>
  );
}

function ChecklistItemText({ item }: { item: string }) {
  const { localePath } = useI18n();
  if (/\[[^\]]+\]\((?:\/|https?:\/\/)[^)\s]+\)/.test(item)) {
    return <InlineRichText text={item} />;
  }
  const match = item.match(/\/en\/tools\/([a-z0-9-]+)/);
  if (!match) return <span>{item}</span>;
  const fullToken = match[0];
  const toolSlug = match[1];
  const toolDef = getToolById(toolSlug);
  const parts = item.split(fullToken);
  return (
    <span>
      {parts[0]}
      <Link
        to={localePath(`/tools/${toolSlug}`)}
        className="font-semibold text-[#1D4ED8] dark:text-blue-400 underline decoration-slate-300 dark:decoration-slate-600 hover:text-slate-800 dark:hover:text-slate-200"
      >
        {toolDef ? toolDef.name : `/tools/${toolSlug}`}
      </Link>
      {parts.slice(1).join(fullToken)}
    </span>
  );
}

export function BlogHomePage() {
  const { locale, t, localePath } = useI18n();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<string | null>(null);
  const pageSize = 8;
  const totalGuides = BLOG_ARTICLES.length;

  const origin = typeof window !== 'undefined' ? window.location.origin.replace(/\/$/, '') : 'https://naviseo.org';
  const blogHomeJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: `${t.sections.blogTitle} | naviseo.org`,
          description: `${totalGuides} practical technical SEO tutorials covering metadata limits, sitemaps, canonical URLs, Open Graph previews, WordPress, and migrations on naviseo.org.`,
          url: `${origin}/${locale}/blog`,
        },
        buildBreadcrumbJsonLd(origin, [
          { name: t.nav.home, path: `/${locale}` },
          { name: t.nav.blog, path: `/${locale}/blog` },
        ]),
      ],
    }),
    [locale, origin, t.nav.blog, t.nav.home, t.sections.blogTitle, totalGuides]
  );

  usePageSeoMeta({
    title: 'SEO Blog & Technical Guides | naviseo.org',
    description: `${totalGuides} practical technical SEO tutorials covering metadata limits, sitemaps, canonical URLs, Open Graph previews, WordPress, and migrations on naviseo.org.`,
    jsonLd: blogHomeJsonLd,
  });

  const featured = BLOG_ARTICLES[0];
  const popular = BLOG_ARTICLES.filter((a) => a.popular).slice(0, 5);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return BLOG_ARTICLES;
    return BLOG_ARTICLES.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.frTitle.toLowerCase().includes(q) ||
        a.metaDescription.toLowerCase().includes(q) ||
        (a.primaryKeyword?.toLowerCase().includes(q) ?? false) ||
        (a.shortTailKeywords?.some((k) => k.toLowerCase().includes(q)) ?? false) ||
        (a.longTailKeywords?.some((k) => k.toLowerCase().includes(q)) ?? false) ||
        a.categorySlug.toLowerCase().includes(q)
    );
  }, [query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pagedArticles = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterStatus(null);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail, locale }),
      });
      const raw = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(raw);
      } catch {
        throw new Error(`Subscription service returned HTTP ${res.status}.`);
      }
      if (!res.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Subscription failed.');
      setNewsletterStatus(
        data.alreadySubscribed ? 'This email is already subscribed.' : 'Subscribed to monthly technical SEO guides.'
      );
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterStatus(err instanceof Error ? err.message : 'Unable to subscribe.');
    }
  };

  return (
    <div className="bg-[#F5EFE1] dark:bg-[#0B1120] min-h-screen py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <Breadcrumbs items={[{ label: t.nav.home, to: localePath('/') }, { label: t.nav.blog }]} />
        {/* Blog Hero + Search */}
        <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8 shadow-sm">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-blue-400">
              {totalGuides} Technical Guides · Author: Naveed Afzal · Updated {BLOG_ARTICLES[0]?.updatedAt || '2026-12-25'}
            </p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-slate-900 dark:text-slate-100 font-display tracking-tight [text-wrap:balance]">
              {t.sections.blogTitle}
            </h1>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
              {t.sections.blogSubtitle}
            </p>
          </div>
          <div className="w-full lg:w-80 relative">
            <Search className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute start-3.5 top-3.5" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={t.blogUi.searchPlaceholder}
              aria-label={t.blogUi.searchPlaceholder}
              className="w-full ps-10 pe-9 py-2.5 text-sm bg-[#FCF8EE] dark:bg-slate-950 border border-[#D0C0A0] dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setPage(1);
                }}
                aria-label="Clear blog search"
                className="absolute end-3 top-3 text-[#1D4ED8] dark:text-blue-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category Links */}
        <div className="flex flex-wrap gap-2">
          {BLOG_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              to={localePath(`/blog/category/${cat.slug}`)}
              className="px-3.5 py-2 rounded-lg bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 hover:border-[#C7B48E] dark:hover:border-slate-600 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              {locale === 'fr' ? cat.frName : cat.name}
            </Link>
          ))}
        </div>

        {/* Featured Article */}
        {!query && (
          <article className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-sm">
            <div className="lg:col-span-5 aspect-[4/3] lg:aspect-auto bg-[#E8DEC5] dark:bg-slate-800 border-b lg:border-b-0 lg:border-e border-[#DFD3B8] dark:border-slate-700">
              <img
                src={getArticleCover(featured.slug, featured.coverImage)}
                alt={locale === 'fr' ? featured.frTitle : featured.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
                {t.blogUi.featuredLabel} · {featured.updatedAt} · {featured.readingTimeMinutes} min · {featured.author.name}
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 font-display [text-wrap:balance]">
                <Link to={localePath(`/blog/${featured.slug}`)} className="hover:text-[#1D4ED8] dark:hover:text-blue-400 transition-colors">
                  {locale === 'fr' ? featured.frTitle : featured.title}
                </Link>
              </h2>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {locale === 'fr' ? featured.frMetaDescription : featured.metaDescription}
              </p>
              <div className="mt-6">
                <Link
                  to={localePath(`/blog/${featured.slug}`)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold transition-colors"
                >
                  <span>{t.sections.readMore}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </article>
        )}

        {/* Main Articles Grid + Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {pagedArticles.map((post) => {
                const title = locale === 'fr' ? post.frTitle : post.title;
                const desc = locale === 'fr' ? post.frMetaDescription : post.metaDescription;
                return (
                  <article
                    key={post.slug}
                    className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm"
                  >
                    <div>
                      <div className="aspect-[16/9] bg-[#E8DEC5] dark:bg-slate-800 border-b border-[#DFD3B8] dark:border-slate-700 overflow-hidden">
                        <img
                          src={getArticleCover(post.slug, post.coverImage)}
                          alt={title}
                          width={800}
                          height={450}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-5 sm:p-6">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {post.categorySlug.replace(/-/g, ' ')} · {post.updatedAt} · {post.readingTimeMinutes} min
                        </p>
                        <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-slate-100 font-display leading-snug">
                          <Link to={localePath(`/blog/${post.slug}`)} className="hover:text-[#1D4ED8] dark:hover:text-blue-400 transition-colors">
                            {title}
                          </Link>
                        </h3>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{desc}</p>
                      </div>
                    </div>
                    <div className="px-5 sm:px-6 pb-5">
                      <Link
                        to={localePath(`/blog/${post.slug}`)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:text-slate-800 dark:hover:text-slate-200"
                      >
                        <span>{t.sections.readMore}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>

            {pagedArticles.length === 0 && (
              <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-2xl p-8 text-center text-sm text-slate-600 dark:text-slate-300">
                {t.blogUi.noResults}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center gap-2 pt-2">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPage(p);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      page === p
                        ? 'bg-[#1D4ED8] text-white'
                        : 'bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#C7B48E] dark:hover:border-slate-600'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 space-y-6">
            {/* Popular Guides */}
            <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-2xl p-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">{t.blogUi.popularGuides}</h3>
              <ul className="mt-4 space-y-3 text-sm">
                {popular.map((p) => (
                  <li key={p.slug} className="border-b border-[#EAE0C9] dark:border-slate-800 pb-2.5 last:border-b-0 last:pb-0">
                    <Link to={localePath(`/blog/${p.slug}`)} className="font-medium text-slate-900 dark:text-slate-100 hover:text-[#1D4ED8] dark:hover:text-blue-400">
                      {locale === 'fr' ? p.frTitle : p.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Highlighted SEO Tools */}
            <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-2xl p-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">{t.blogUi.dedicatedTools}</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {SEO_TOOLS_CATALOG.slice(0, 8).map((tool) => (
                  <li key={tool.id}>
                    <Link to={localePath(`/tools/${tool.id}`)} className="text-[#1D4ED8] dark:text-blue-400 hover:text-slate-800 dark:hover:text-slate-200 hover:underline font-medium">
                      {tool.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Newsletter Signup */}
            <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-2xl p-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">{t.blogUi.newsletterTitle}</h3>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                {t.blogUi.newsletterDesc}
              </p>
              <form onSubmit={handleNewsletterSubmit} className="mt-4 space-y-2.5">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="you@company.com"
                  aria-label="Email address for newsletter"
                  className="w-full px-3.5 py-2 text-sm bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
                >
                  {t.blogUi.subscribeBtn}
                </button>
              </form>
              {newsletterStatus && <p className="mt-2.5 text-xs text-emerald-700">{newsletterStatus}</p>}
            </div>

            {/* Reserved AdSense Informational Container */}
            <div
              aria-label="Reserved informational placement"
              className="bg-[#E8DEC5] dark:bg-slate-800 border border-dashed border-[#DFD3B8] dark:border-slate-700 rounded-2xl p-5 text-center text-xs text-slate-500 dark:text-slate-400"
            >
              Informational placement area (AdSense scripts disabled until publisher approval &amp; consent configuration).
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export function BlogCategoryPage() {
  const { categorySlug } = useParams();
  const { locale, t, localePath } = useI18n();
  const category = getCategoryBySlug(categorySlug);
  const articles = BLOG_ARTICLES.filter((a) => a.categorySlug === categorySlug);
  const origin = typeof window !== 'undefined' ? window.location.origin.replace(/\/$/, '') : 'https://naviseo.org';

  const catJsonLd = useMemo(
    () =>
      category
        ? {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'CollectionPage',
                name: locale === 'fr' ? category.frName : category.name,
                description: category.description,
                url: `${origin}/${locale}/blog/category/${category.slug}`,
              },
              buildBreadcrumbJsonLd(origin, [
                { name: t.nav.home, path: `/${locale}` },
                { name: t.nav.blog, path: `/${locale}/blog` },
                { name: locale === 'fr' ? category.frName : category.name, path: `/${locale}/blog/category/${category.slug}` },
              ]),
            ],
          }
        : undefined,
    [category, locale, origin, t.nav.blog, t.nav.home]
  );

  usePageSeoMeta({
    title: category ? `${category.name} Guides | naviseo.org` : 'Blog Category | naviseo.org',
    description: category?.description || 'Browse naviseo.org technical SEO guides by category.',
    noindex: !category,
    jsonLd: catJsonLd,
  });

  if (!category) {
    return (
      <div className="bg-[#F5EFE1] dark:bg-[#0B1120] min-h-screen py-16">
        <div className="max-w-4xl mx-auto px-4">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-display">Category Not Found</h1>
          <Link to={localePath('/blog')} className="mt-4 inline-block text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 underline">
            Back to Blog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F5EFE1] dark:bg-[#0B1120] min-h-screen py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <Breadcrumbs
          items={[
            { label: t.nav.home, to: localePath('/') },
            { label: t.nav.blog, to: localePath('/blog') },
            { label: locale === 'fr' ? category.frName : category.name },
          ]}
        />

        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 font-display">
            {locale === 'fr' ? category.frName : category.name}
          </h1>
          <p className="mt-2 text-base text-slate-600 dark:text-slate-300">{category.description}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {articles.map((post) => (
            <article key={post.slug} className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-2xl overflow-hidden flex flex-col justify-between">
              <div>
                <div className="aspect-[16/9] bg-[#E8DEC5] dark:bg-slate-800 border-b border-[#DFD3B8] dark:border-slate-700">
                  <img
                    src={getArticleCover(post.slug, post.coverImage)}
                    alt={locale === 'fr' ? post.frTitle : post.title}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{post.updatedAt} · {post.readingTimeMinutes} min</p>
                  <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-slate-100 font-display">
                    <Link to={localePath(`/blog/${post.slug}`)} className="hover:text-[#1D4ED8] dark:hover:text-blue-400">
                      {locale === 'fr' ? post.frTitle : post.title}
                    </Link>
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                    {locale === 'fr' ? post.frMetaDescription : post.metaDescription}
                  </p>
                </div>
              </div>
              <div className="px-6 pb-6">
                <Link to={localePath(`/blog/${post.slug}`)} className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
                  <span>{t.sections.readMore}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BlogArticlePage() {
  const { slug } = useParams();
  const { locale, t, localePath } = useI18n();
  const article = getArticleBySlug(slug);
  const category = article ? getCategoryBySlug(article.categorySlug) : undefined;

  const displayTitle = article ? (locale === 'fr' ? article.frTitle : article.title) : 'Article Not Found';
  const displayDesc = article ? (locale === 'fr' ? article.frMetaDescription : article.metaDescription) : '';
  const seoTitle = article ? (locale === 'fr' ? article.frTitle : article.metaTitle || article.title) : 'Article Not Found';

  const origin = typeof window !== 'undefined' ? window.location.origin.replace(/\/$/, '') : 'https://naviseo.org';
  const articleJsonLd = useMemo(() => {
    if (!article) return undefined;
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Article',
          headline: displayTitle,
          description: displayDesc,
          datePublished: article.publishedAt,
          dateModified: article.updatedAt,
          mainEntityOfPage: `${origin}/${locale}/blog/${article.slug}`,
          author: { '@type': 'Person', name: article.author.name, url: `${origin}/${locale}/about` },
          publisher: {
            '@type': 'Organization',
            name: 'naviseo.org',
            logo: {
              '@type': 'ImageObject',
              url: `${origin}/assets/aistudio/Logo_naviseo.org_bleu_et_orange_14167458.png`,
            },
          },
        },
        buildBreadcrumbJsonLd(origin, [
          { name: t.nav.home, path: `/${locale}` },
          { name: t.nav.blog, path: `/${locale}/blog` },
          { name: displayTitle, path: `/${locale}/blog/${article.slug}` },
        ]),
        ...(article.faqs.length > 0
          ? [
              {
                '@type': 'FAQPage',
                mainEntity: article.faqs.map((faq) => ({
                  '@type': 'Question',
                  name: faq.question,
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: faq.answer,
                  },
                })),
              },
            ]
          : []),
      ],
    };
  }, [article, displayDesc, displayTitle, locale, origin, t.nav.blog, t.nav.home]);

  usePageSeoMeta({
    title: seoTitle,
    description: displayDesc,
    noindex: !article,
    jsonLd: articleJsonLd,
  });

  if (!article) {
    return (
      <div className="bg-[#F5EFE1] dark:bg-[#0B1120] min-h-screen py-16">
        <div className="max-w-4xl mx-auto px-4">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-display">Article Not Found</h1>
          <Link to={localePath('/blog')} className="mt-4 inline-block text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 underline">
            Return to Blog
          </Link>
        </div>
      </div>
    );
  }

  const relatedTools = article.relatedToolIds
    .map((id) => SEO_TOOLS_CATALOG.find((tool) => tool.id === id))
    .filter((tool): tool is NonNullable<typeof tool> => Boolean(tool));
  const relatedPosts = article.relatedArticleSlugs
    .map((slug) => BLOG_ARTICLES.find((p) => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  return (
    <div className="bg-[#F5EFE1] dark:bg-[#0B1120] min-h-screen py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2 mb-6">
          <Link to={localePath('/')} className="hover:text-slate-900 dark:hover:text-slate-100">{t.nav.home}</Link>
          <span>/</span>
          <Link to={localePath('/blog')} className="hover:text-slate-900 dark:hover:text-slate-100">{t.nav.blog}</Link>
          {category && (
            <>
              <span>/</span>
              <Link to={localePath(`/blog/category/${category.slug}`)} className="hover:text-slate-900 dark:hover:text-slate-100">
                {locale === 'fr' ? category.frName : category.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-slate-900 dark:text-slate-100 font-medium truncate">{displayTitle}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <article className="lg:col-span-8 bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6 sm:p-10 space-y-8 shadow-sm">
            <header className="space-y-4 border-b border-[#EAE0C9] dark:border-slate-800 pb-6">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {category ? (locale === 'fr' ? category.frName : category.name) : article.categorySlug} · Published {article.publishedAt} · Updated {article.updatedAt} · {article.readingTimeMinutes} min read
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-slate-100 font-display leading-tight [text-wrap:balance]">
                {displayTitle}
              </h1>
              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">{displayDesc}</p>
              <div className="flex items-center gap-3 pt-2">
                <img
                  src={article.author.avatar}
                  alt={article.author.name}
                  onError={(e) => {
                    e.currentTarget.src = MEDIA_ASSETS.authorLeadEngineer;
                  }}
                  className="w-11 h-11 rounded-full object-cover border border-[#D0C0A0] dark:border-slate-700"
                />
                <div className="text-xs">
                  <Link to={localePath('/about')} className="font-semibold text-slate-900 dark:text-slate-100 hover:text-[#1D4ED8] dark:hover:text-blue-400 underline decoration-slate-300 dark:decoration-slate-600">
                    {article.author.name}
                  </Link>
                  <p className="text-slate-500 dark:text-slate-400">{article.author.role}</p>
                </div>
              </div>
            </header>

            <div className="aspect-[16/9] rounded-xl overflow-hidden border border-[#D0C0A0] dark:border-slate-700 bg-[#E8DEC5] dark:bg-slate-800">
              <img
                src={getArticleCover(article.slug, article.coverImage)}
                alt={displayTitle}
                className="w-full h-full object-cover"
              />
            </div>

            {relatedTools[0] && (
              <div className="p-4 sm:p-5 rounded-xl bg-[#E8DEC5] dark:bg-slate-800/80 border border-[#DFD3B8] dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
                  {relatedTools[0].id === 'utm-url-builder'
                    ? 'Need to create a clean campaign URL? Use our free UTM URL Builder to generate encoded tracking links.'
                    : /-generator$|-builder$/.test(relatedTools[0].id)
                      ? `Ready to generate clean markup? Open our free ${relatedTools[0].name} to build your output in the browser.`
                      : `Want to apply this guide right away? Open our free ${relatedTools[0].name} to inspect your page.`}
                </p>
                <Link
                  to={localePath(`/tools/${relatedTools[0].id}`)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  <span>Open {relatedTools[0].name}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            )}

            {/* Table of Contents */}
            <nav aria-label="Table of contents" className="p-5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wide mb-2">{t.blogUi.tableOfContents}</p>
              <ul className="space-y-1.5 text-sm">
                {article.sections.map((sec, idx) => (
                  <li key={idx}>
                    <a href={`#sec-${idx}`} className="text-[#1D4ED8] dark:text-blue-400 hover:text-slate-800 dark:hover:text-slate-200 hover:underline font-medium">
                      {sec.heading}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            {locale === 'fr' && (
              <div className="p-4 rounded-xl bg-[#E8DEC5] dark:bg-slate-800 border border-[#DFD3B8] dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
                {article.frIntro}
              </div>
            )}

            {/* Sections */}
            <div className="space-y-8">
              {article.sections.map((sec, idx) => (
                <section key={idx} id={`sec-${idx}`} className="space-y-3.5">
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 font-display [text-wrap:balance]">
                    {sec.heading}
                  </h2>

                  {sec.directAnswer && (
                    <p className="p-3.5 rounded-lg bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-800 text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                      <InlineRichText text={sec.directAnswer} />
                    </p>
                  )}

                  {sec.paragraphs.map((p, pIdx) => (
                    <p key={pIdx} className="text-base text-slate-800 dark:text-slate-200 leading-relaxed">
                      <InlineRichText text={p} />
                    </p>
                  ))}

                  {sec.image && (
                    <figure className="my-5 rounded-xl overflow-hidden border border-[#D0C0A0] dark:border-slate-700 bg-[#E8DEC5] dark:bg-slate-800">
                      <img
                        src={sec.image.src}
                        alt={sec.image.alt}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-auto object-cover"
                      />
                      {sec.image.caption && (
                        <figcaption className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300 bg-[#F5EFE1] dark:bg-[#0B1120] border-t border-[#DFD3B8] dark:border-slate-800">
                          {sec.image.caption}
                        </figcaption>
                      )}
                    </figure>
                  )}

                  {sec.tableData && (
                    <div className="overflow-x-auto pt-1">
                      <table className="w-full text-left text-xs font-mono border border-[#D0C0A0] dark:border-slate-700">
                        <caption className="text-start text-xs font-sans font-semibold text-slate-600 dark:text-slate-300 mb-2">
                          {sec.tableData.caption}
                        </caption>
                        <thead className="bg-[#1D4ED8] text-white">
                          <tr>
                            {sec.tableData.headers.map((h) => (
                              <th key={h} className="px-3 py-2.5 border-b border-[#D0C0A0] dark:border-slate-700 font-semibold">
                                <InlineRichText text={h} />
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#DFD3B8] dark:divide-slate-800 bg-[#FCF8EE] dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                          {sec.tableData.rows.map((row, rIdx) => (
                            <tr key={rIdx} className="hover:bg-[#EFE6D2] dark:hover:bg-slate-800/60">
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className={`px-3 py-2.5 ${cIdx === 0 ? 'font-semibold' : ''}`}>
                                  <InlineRichText text={cell} />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {sec.checklist && (
                    <ul className="space-y-2 pt-2">
                      {sec.checklist.map((item, cIdx) => (
                        <li key={cIdx} className="flex items-start gap-2.5 text-sm text-slate-800 dark:text-slate-200">
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
                          <ChecklistItemText item={item} />
                        </li>
                      ))}
                    </ul>
                  )}

                  {sec.codeExample && (
                    <pre className="p-4 rounded-xl bg-slate-900 text-white text-xs font-mono overflow-x-auto border border-[#D0C0A0] dark:border-slate-700">
                      {sec.codeExample}
                    </pre>
                  )}
                </section>
              ))}
            </div>

            {article.plusPoint && (
              <aside className="p-6 rounded-2xl bg-[#E8DEC5] dark:bg-slate-800 border border-[#DFD3B8] dark:border-slate-800 space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-blue-400">
                  Reader Plus Point · {article.plusPoint.title}
                </p>
                <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed font-medium">
                  {article.plusPoint.insight}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>Action Tip:</strong> {article.plusPoint.actionTip}
                </p>
                {relatedTools[0] && (
                  <div className="pt-2">
                    <Link
                      to={localePath(`/tools/${relatedTools[0].id}`)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold transition-colors"
                    >
                      <span>Open {relatedTools[0].name}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </aside>
            )}

            {/* External Primary Sources */}
            {article.externalSources && article.externalSources.length > 0 && (
              <section className="pt-6 border-t border-[#EAE0C9] dark:border-slate-800 space-y-3">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">{t.blogUi.externalSourcesTitle}</h2>
                <ul className="space-y-2 text-xs">
                  {article.externalSources.map((src) => (
                    <li key={src.url}>
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#1D4ED8] dark:text-blue-400 hover:text-slate-800 dark:hover:text-slate-200 underline"
                      >
                        <span>{src.label}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Article FAQs */}
            {article.faqs.length > 0 && (
              <section className="pt-6 border-t border-[#EAE0C9] dark:border-slate-800 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">{t.blogUi.faqsTitle}</h2>
                {article.faqs.map((faq, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{faq.question}</h3>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{faq.answer}</p>
                  </div>
                ))}
              </section>
            )}

            {/* Author Biography & Social Sharing */}
            <footer className="pt-6 border-t border-[#EAE0C9] dark:border-slate-800 space-y-6">
              <div className="flex flex-col sm:flex-row items-start gap-4 p-5 rounded-xl bg-[#F5EFE1] dark:bg-[#0B1120] border border-[#DFD3B8] dark:border-slate-700">
                <img
                  src={article.author.avatar}
                  alt={article.author.name}
                  onError={(e) => {
                    e.currentTarget.src = MEDIA_ASSETS.authorLeadEngineer;
                  }}
                  className="w-16 h-16 rounded-xl object-cover border border-[#D0C0A0] dark:border-slate-700 shrink-0"
                />
                <div>
                  <Link to={localePath('/about')} className="text-sm font-bold text-slate-900 dark:text-slate-100 hover:text-[#1D4ED8] dark:hover:text-blue-400">
                    {article.author.name}
                  </Link>
                  <p className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400">{article.author.role}</p>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{article.author.bio}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-semibold text-slate-600 dark:text-slate-300">{t.blogUi.shareGuide}</span>
                <a
                  href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(displayTitle)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg border border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-[#EFE6D2] dark:hover:bg-slate-800/60"
                >
                  Share on X
                </a>
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg border border-[#DFD3B8] dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-[#EFE6D2] dark:hover:bg-slate-800/60"
                >
                  Share on LinkedIn
                </a>
              </div>
            </footer>
          </article>

          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#DFD3B8] dark:border-slate-800 rounded-2xl p-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">{t.blogUi.runLiveAuditTitle}</h3>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                {t.blogUi.runLiveAuditDesc}
              </p>
              <Link
                to={localePath('/checker')}
                className="mt-4 block text-center py-2.5 px-4 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold transition-colors"
              >
                {t.hero.runAudit}
              </Link>
            </div>

            <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-2xl p-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">{t.blogUi.dedicatedTools}</h3>
              <ul className="mt-3 space-y-2.5 text-sm">
                {relatedTools.map((tool) => (
                  <li key={tool.id}>
                    <Link
                      to={localePath(`/tools/${tool.id}`)}
                      className="text-[#1D4ED8] dark:text-blue-400 hover:text-slate-800 dark:hover:text-slate-200 hover:underline font-semibold flex items-center justify-between"
                    >
                      <span>{tool.name}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#FCF8EE] dark:bg-slate-900 border border-[#D0C0A0] dark:border-slate-700 rounded-2xl p-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">{t.blogUi.relatedArticlesTitle}</h3>
              <ul className="mt-3 space-y-3 text-sm">
                {relatedPosts.map((rp) => (
                  <li key={rp.slug}>
                    <Link to={localePath(`/blog/${rp.slug}`)} className="text-slate-900 dark:text-slate-100 hover:text-[#1D4ED8] dark:hover:text-blue-400 font-medium">
                      {locale === 'fr' ? rp.frTitle : rp.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
