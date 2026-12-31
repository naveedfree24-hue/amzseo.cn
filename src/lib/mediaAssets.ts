import authorLeadEngineer from '../assets/images/opt/author_lead_engineer_1797029965742.webp';
import blogCanonicalArch from '../assets/images/opt/blog_canonical_architecture_photo_1797088283485.webp';
import blogCrawlerRobots from '../assets/images/opt/blog_crawler_robots_photo_1797088283820.webp';
import blogOnpageSeo from '../assets/images/opt/blog_onpage_seo_1797029964536.webp';
import blogRedirectSpeed from '../assets/images/opt/blog_redirect_speed_photo_1797088283985.webp';
import blogSchemaJson from '../assets/images/opt/blog_schema_json_photo_1797088283402.webp';
import blogSerpSnippet from '../assets/images/opt/blog_serp_snippet_photo_1797088283179.webp';
import blogSocialOg from '../assets/images/opt/blog_social_opengraph_photo_1797088284663.webp';
import blogTechnicalSeo from '../assets/images/opt/blog_technical_seo_1797029964142.webp';
import blogWebPerformance from '../assets/images/opt/blog_web_performance_1797029965094.webp';
import heroSeoWorkspace from '../assets/images/opt/hero_seo_workspace_1797029964129.webp';
import portfolioEcommerceAudit from '../assets/images/opt/portfolio_ecommerce_audit_1797029964991.webp';

export const MEDIA_ASSETS = {
  authorLeadEngineer,
  blogCanonicalArch,
  blogCrawlerRobots,
  blogOnpageSeo,
  blogRedirectSpeed,
  blogSchemaJson,
  blogSerpSnippet,
  blogSocialOg,
  blogTechnicalSeo,
  blogWebPerformance,
  heroSeoWorkspace,
  portfolioEcommerceAudit,
} as const;

const PATH_TO_BUNDLED: Record<string, string> = {
  '/src/assets/images/author_lead_engineer_1797029965742.jpg': authorLeadEngineer,
  '/src/assets/images/blog_canonical_architecture_photo_1797088283485.jpg': blogCanonicalArch,
  '/src/assets/images/blog_crawler_robots_photo_1797088283820.jpg': blogCrawlerRobots,
  '/src/assets/images/blog_onpage_seo_1797029964536.jpg': blogOnpageSeo,
  '/src/assets/images/blog_redirect_speed_photo_1797088283985.jpg': blogRedirectSpeed,
  '/src/assets/images/blog_schema_json_photo_1797088283402.jpg': blogSchemaJson,
  '/src/assets/images/blog_serp_snippet_photo_1797088283179.jpg': blogSerpSnippet,
  '/src/assets/images/blog_social_opengraph_photo_1797088284663.jpg': blogSocialOg,
  '/src/assets/images/blog_technical_seo_1797029964142.jpg': blogTechnicalSeo,
  '/src/assets/images/blog_web_performance_1797029965094.jpg': blogWebPerformance,
  '/src/assets/images/hero_seo_workspace_1797029964129.jpg': heroSeoWorkspace,
  '/src/assets/images/portfolio_ecommerce_audit_1797029964991.jpg': portfolioEcommerceAudit,
};

const FALLBACK_BLOG_IMAGES = [
  blogTechnicalSeo,
  blogOnpageSeo,
  blogWebPerformance,
  blogSerpSnippet,
  blogCrawlerRobots,
  blogCanonicalArch,
  blogSchemaJson,
  blogRedirectSpeed,
  blogSocialOg,
];

export function resolveMediaUrl(rawPath?: string, slugSeed = ''): string {
  if (rawPath && PATH_TO_BUNDLED[rawPath]) {
    return PATH_TO_BUNDLED[rawPath];
  }
  if (rawPath && rawPath.startsWith('/assets/')) {
    return rawPath;
  }
  let hash = 0;
  for (let i = 0; i < slugSeed.length; i++) {
    hash = (hash * 31 + slugSeed.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_BLOG_IMAGES[hash % FALLBACK_BLOG_IMAGES.length];
}
