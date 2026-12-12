import authorLeadEngineer from '../assets/images/author_lead_engineer_1797029965742.jpg';
import blogCanonicalArch from '../assets/images/blog_canonical_architecture_photo_1797088283485.jpg';
import blogCrawlerRobots from '../assets/images/blog_crawler_robots_photo_1797088283820.jpg';
import blogOnpageSeo from '../assets/images/blog_onpage_seo_1797029964536.jpg';
import blogRedirectSpeed from '../assets/images/blog_redirect_speed_photo_1797088283985.jpg';
import blogSchemaJson from '../assets/images/blog_schema_json_photo_1797088283402.jpg';
import blogSerpSnippet from '../assets/images/blog_serp_snippet_photo_1797088283179.jpg';
import blogSocialOg from '../assets/images/blog_social_opengraph_photo_1797088284663.jpg';
import blogTechnicalSeo from '../assets/images/blog_technical_seo_1797029964142.jpg';
import blogWebPerformance from '../assets/images/blog_web_performance_1797029965094.jpg';
import heroSeoWorkspace from '../assets/images/hero_seo_workspace_1797029964129.jpg';
import portfolioEcommerceAudit from '../assets/images/portfolio_ecommerce_audit_1797029964991.jpg';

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
