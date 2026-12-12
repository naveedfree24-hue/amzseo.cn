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

export function translateToolCategory(
  category: 'Metadata' | 'Technical' | 'Content' | 'Generators',
  t: TranslationStrings
): string {
  switch (category) {
    case 'Metadata':
      return t.toolsUi.catMetadata;
    case 'Technical':
      return t.toolsUi.catTechnical;
    case 'Content':
      return t.toolsUi.catContent;
    case 'Generators':
      return t.toolsUi.catGenerators;
  }
}
