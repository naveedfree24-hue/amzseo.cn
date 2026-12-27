export type LocaleCode =
  | 'en'
  | 'fr'
  | 'it'
  | 'tr'
  | 'ur'
  | 'pa'
  | 'es'
  | 'de'
  | 'pt'
  | 'nl'
  | 'ar'
  | 'hi'
  | 'zh'
  | 'ja'
  | 'ko'
  | 'pl'
  | 'ru'
  | 'id'
  | 'vi'
  | 'th'
  | 'sv'
  | 'uk'
  | 'el'
  | 'bn';

export interface LocaleMeta {
  code: LocaleCode;
  countryCode: string;
  flag: string;
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_LOCALES: LocaleMeta[] = [
  { code: 'en', countryCode: 'GB', flag: '🇬🇧', name: 'English', nativeName: 'English', dir: 'ltr' },
  { code: 'fr', countryCode: 'FR', flag: '🇫🇷', name: 'French', nativeName: 'Français', dir: 'ltr' },
  { code: 'es', countryCode: 'ES', flag: '🇪🇸', name: 'Spanish', nativeName: 'Español', dir: 'ltr' },
  { code: 'de', countryCode: 'DE', flag: '🇩🇪', name: 'German', nativeName: 'Deutsch', dir: 'ltr' },
  { code: 'it', countryCode: 'IT', flag: '🇮🇹', name: 'Italian', nativeName: 'Italiano', dir: 'ltr' },
  { code: 'pt', countryCode: 'BR', flag: '🇧🇷', name: 'Portuguese', nativeName: 'Português', dir: 'ltr' },
  { code: 'nl', countryCode: 'NL', flag: '🇳🇱', name: 'Dutch', nativeName: 'Nederlands', dir: 'ltr' },
  { code: 'tr', countryCode: 'TR', flag: '🇹🇷', name: 'Turkish', nativeName: 'Türkçe', dir: 'ltr' },
  { code: 'ar', countryCode: 'SA', flag: '🇸🇦', name: 'Arabic', nativeName: 'العربية', dir: 'rtl' },
  { code: 'ur', countryCode: 'PK', flag: '🇵🇰', name: 'Urdu', nativeName: 'اردو', dir: 'rtl' },
  { code: 'pa', countryCode: 'IN', flag: '🇮🇳', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', dir: 'ltr' },
  { code: 'hi', countryCode: 'IN', flag: '🇮🇳', name: 'Hindi', nativeName: 'हिन्दी', dir: 'ltr' },
  { code: 'bn', countryCode: 'BD', flag: '🇧🇩', name: 'Bengali', nativeName: 'বাংলা', dir: 'ltr' },
  { code: 'zh', countryCode: 'CN', flag: '🇨🇳', name: 'Chinese', nativeName: '中文', dir: 'ltr' },
  { code: 'ja', countryCode: 'JP', flag: '🇯🇵', name: 'Japanese', nativeName: '日本語', dir: 'ltr' },
  { code: 'ko', countryCode: 'KR', flag: '🇰🇷', name: 'Korean', nativeName: '한국어', dir: 'ltr' },
  { code: 'pl', countryCode: 'PL', flag: '🇵🇱', name: 'Polish', nativeName: 'Polski', dir: 'ltr' },
  { code: 'ru', countryCode: 'RU', flag: '🇷🇺', name: 'Russian', nativeName: 'Русский', dir: 'ltr' },
  { code: 'uk', countryCode: 'UA', flag: '🇺🇦', name: 'Ukrainian', nativeName: 'Українська', dir: 'ltr' },
  { code: 'id', countryCode: 'ID', flag: '🇮🇩', name: 'Indonesian', nativeName: 'Bahasa Indonesia', dir: 'ltr' },
  { code: 'vi', countryCode: 'VN', flag: '🇻🇳', name: 'Vietnamese', nativeName: 'Tiếng Việt', dir: 'ltr' },
  { code: 'th', countryCode: 'TH', flag: '🇹🇭', name: 'Thai', nativeName: 'ไทย', dir: 'ltr' },
  { code: 'sv', countryCode: 'SE', flag: '🇸🇪', name: 'Swedish', nativeName: 'Svenska', dir: 'ltr' },
  { code: 'el', countryCode: 'GR', flag: '🇬🇷', name: 'Greek', nativeName: 'Ελληνικά', dir: 'ltr' },
];

export const LOCALE_CODES = SUPPORTED_LOCALES.map((l) => l.code);

export function isSupportedLocale(code: string | undefined): code is LocaleCode {
  return Boolean(code && LOCALE_CODES.includes(code as LocaleCode));
}

export function getLocaleMeta(code: LocaleCode): LocaleMeta {
  return SUPPORTED_LOCALES.find((l) => l.code === code) ?? SUPPORTED_LOCALES[0];
}

export interface TranslationStrings {
  brandName: string;
  tagline: string;
  nav: {
    home: string;
    checker: string;
    tools: string;
    blog: string;
    pricing: string;
    services: string;
    dashboard: string;
    about: string;
    contact: string;
    faq: string;
  };
  hero: {
    badge: string;
    headline: string;
    subheadline: string;
    urlPlaceholder: string;
    runAudit: string;
    runningAudit: string;
    exploreTools: string;
    meetArchitect: string;
    quickTestLabel: string;
    trust1: string;
    trust2: string;
    trust3: string;
    trust4: string;
  };
  sections: {
    highlightedBadge: string;
    featuresTitle: string;
    featuresSubtitle: string;
    howItWorksTitle: string;
    sampleTitle: string;
    sampleSubtitle: string;
    sampleLabel: string;
    toolsTitle: string;
    toolsSubtitle: string;
    blogTitle: string;
    blogSubtitle: string;
    servicesBannerTitle: string;
    servicesBannerText: string;
    servicesBannerCta: string;
    faqTitle: string;
    viewAllTools: string;
    viewAllArticles: string;
    readMore: string;
    openTool: string;
  };
  homeFeatures: Array<{ title: string; desc: string }>;
  homeSteps: Array<{ title: string; desc: string }>;
  homeFaqs: Array<{ q: string; a: string }>;
  toolsUi: {
    directoryTitle: string;
    directorySubtitle: string;
    searchPlaceholder: string;
    allCategories: string;
    catKeywordResearch: string;
    catOnPage: string;
    catTechnical: string;
    catBacklinkAuthority: string;
    catAiGeo: string;
    catContentWriting: string;
    browserLocalBadge: string;
    liveFetchBadge: string;
    bestWayToUseTitle: string;
    howItImprovesTitle: string;
    specsTitle: string;
    companionToolsTitle: string;
    relatedGuidesTitle: string;
    backToDirectory: string;
    launchTool: string;
    quickSampleLabel: string;
    prevTool: string;
    nextTool: string;
    noToolsMatch: string;
  };
  pricingUi: {
    title: string;
    subtitle: string;
    freeName: string;
    freeAudience: string;
    freeCadence: string;
    freeCta: string;
    proName: string;
    proAudience: string;
    proCadence: string;
    proCta: string;
    unlimitedName: string;
    unlimitedAudience: string;
    unlimitedCadence: string;
    unlimitedCta: string;
    auditName: string;
    auditAudience: string;
    auditCadence: string;
    auditCta: string;
    featuresFree: string[];
    featuresPro: string[];
    featuresUnlimited: string[];
    featuresAudit: string[];
  };
  audit: {
    overallScore: string;
    downloadPdf: string;
    runAnother: string;
    requestHelp: string;
    passed: string;
    warnings: string;
    critical: string;
    unverified: string;
    technical: string;
    onpage: string;
    indexability: string;
    imagesLinks: string;
    structuredSocial: string;
    whyItMatters: string;
    howToFix: string;
    evidence: string;
    retry: string;
    overviewTab: string;
    checksTab: string;
    metadataTab: string;
    headingsTab: string;
    imagesTab: string;
    linksTab: string;
    schemaTab: string;
    allFilter: string;
  };
  about: {
    title: string;
    subtitle: string;
    locationLabel: string;
    heroHeadline: string;
    heroRole: string;
    heroBio: string;
    experienceHeading: string;
    experienceDetail: string;
    educationHeading: string;
    educationDetail: string;
    skillsHeading: string;
    languagesHeading: string;
    platformsHeading: string;
    missionTitle: string;
    portfolioTitle: string;
    portfolioSubtitle: string;
    ctaTitle: string;
    ctaSubtitle: string;
    hireCta: string;
  };
  contactUi: {
    title: string;
    subtitle: string;
    channelsTitle: string;
    consultantLabel: string;
    supportLabel: string;
    responseLabel: string;
    responseValue: string;
  };
  servicesPage: {
    headline: string;
    subtitle: string;
    enquiryTitle: string;
    submitEnquiry: string;
    directNotes: string;
  };
  blogUi: {
    searchPlaceholder: string;
    featuredLabel: string;
    popularGuides: string;
    dedicatedTools: string;
    newsletterTitle: string;
    newsletterDesc: string;
    subscribeBtn: string;
    tableOfContents: string;
    directAnswerLabel: string;
    externalSourcesTitle: string;
    faqsTitle: string;
    shareGuide: string;
    runLiveAuditTitle: string;
    runLiveAuditDesc: string;
    relatedArticlesTitle: string;
    noResults: string;
  };
  checkerUi: {
    title: string;
    subtitle: string;
    recentAudits: string;
    localStorageNote: string;
    viewReport: string;
    noAuditYet: string;
  };
  dashboardUi: {
    title: string;
    subtitle: string;
    signIn: string;
    createAccount: string;
    signOut: string;
    anonHistoryTitle: string;
    anonHistoryDesc: string;
    newAudit: string;
    emptyHistory: string;
    accountHolder: string;
    workspaceTier: string;
    savedRecords: string;
    savedProjectsTitle: string;
    saveProjectBtn: string;
    savedHistoryTitle: string;
  };
  footer: {
    platform: string;
    resources: string;
    rights: string;
    legal: string;
    privacy: string;
    terms: string;
    cookies: string;
    disclaimer: string;
    language: string;
  };
}
