export interface BlogCategory {
  slug: string;
  name: string;
  frName: string;
  description: string;
}

export interface BlogTableData {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface BlogExternalSource {
  label: string;
  url: string;
}

export interface BlogSection {
  heading: string;
  directAnswer?: string;
  paragraphs: string[];
  image?: { src: string; alt: string; caption?: string };
  codeExample?: string;
  tableData?: BlogTableData;
  checklist?: string[];
}

export interface BlogAuthor {
  name: string;
  role: string;
  bio: string;
  avatar: string;
}

export interface BlogArticle {
  slug: string;
  title: string;
  frTitle: string;
  metaTitle?: string;
  metaDescription: string;
  frMetaDescription: string;
  primaryKeyword?: string;
  shortTailKeywords?: string[];
  longTailKeywords?: string[];
  backlinkAnchorText?: string;
  categorySlug: string;
  publishedAt: string;
  updatedAt: string;
  readingTimeMinutes: number;
  featured?: boolean;
  popular?: boolean;
  coverImage?: string;
  author: BlogAuthor;
  sections: BlogSection[];
  frIntro: string;
  externalSources?: BlogExternalSource[];
  plusPoint?: { title: string; insight: string; actionTip: string };
  faqs: Array<{ question: string; answer: string }>;
  relatedToolIds: string[];
  relatedArticleSlugs: string[];
}

export const EDITORIAL_AUTHOR: BlogAuthor = {
  name: 'Naveed Afzal',
  role: 'Creator of naviseo.org · 15 Years Computer & Web Skills',
  bio: '15 years of hands-on computer and web experience (JavaScript, Python, HTML/CSS, React, WordPress, SEO & Analytics). Speaks French, English, Italian, Urdu, Punjabi, and Turkish.',
  avatar: '/assets/aistudio/Portfolio_professionnel_parisien_en_bureau_moderne_200a94c4.png',
};
