export * from './types.ts';
import { enBase } from './localeBuilder.ts';
import { coreLocaleDicts } from './dictCore.ts';
import { southAsiaMeDicts } from './dictSouthAsiaME.ts';
import { asiaNordicDicts } from './dictAsiaNordic.ts';
import type { LocaleCode, TranslationStrings } from './types.ts';

const translations: Record<LocaleCode, TranslationStrings> = {
  en: enBase,
  ...coreLocaleDicts,
  ...southAsiaMeDicts,
  ...asiaNordicDicts,
};

export function getTranslations(locale: LocaleCode): TranslationStrings {
  return translations[locale] ?? enBase;
}

export type ToolCategory =
  | 'Keyword Research'
  | 'On-Page SEO'
  | 'Technical SEO'
  | 'Backlink & Authority'
  | 'AI SEO & GEO'
  | 'Content & Writing';

export const TOOL_CATEGORY_ORDER: ToolCategory[] = [
  'Keyword Research',
  'On-Page SEO',
  'Technical SEO',
  'Backlink & Authority',
  'AI SEO & GEO',
  'Content & Writing',
];

export function translateToolCategory(category: ToolCategory, t: TranslationStrings): string {
  switch (category) {
    case 'Keyword Research':
      return t.toolsUi.catKeywordResearch;
    case 'On-Page SEO':
      return t.toolsUi.catOnPage;
    case 'Technical SEO':
      return t.toolsUi.catTechnical;
    case 'Backlink & Authority':
      return t.toolsUi.catBacklinkAuthority;
    case 'AI SEO & GEO':
      return t.toolsUi.catAiGeo;
    case 'Content & Writing':
      return t.toolsUi.catContentWriting;
  }
}
