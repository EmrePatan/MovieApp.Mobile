// Hermes on some devices ships without Intl.DisplayNames, which left clues reading "US · en".
// These cover the countries and languages most catalog films come from; anything else falls back to the code.
const COUNTRIES: Record<string, { en: string; tr: string }> = {
  US: { en: 'United States', tr: 'ABD' },
  GB: { en: 'United Kingdom', tr: 'Birleşik Krallık' },
  FR: { en: 'France', tr: 'Fransa' },
  DE: { en: 'Germany', tr: 'Almanya' },
  IT: { en: 'Italy', tr: 'İtalya' },
  ES: { en: 'Spain', tr: 'İspanya' },
  JP: { en: 'Japan', tr: 'Japonya' },
  KR: { en: 'South Korea', tr: 'Güney Kore' },
  CN: { en: 'China', tr: 'Çin' },
  HK: { en: 'Hong Kong', tr: 'Hong Kong' },
  IN: { en: 'India', tr: 'Hindistan' },
  TR: { en: 'Türkiye', tr: 'Türkiye' },
  CA: { en: 'Canada', tr: 'Kanada' },
  AU: { en: 'Australia', tr: 'Avustralya' },
  NZ: { en: 'New Zealand', tr: 'Yeni Zelanda' },
  MX: { en: 'Mexico', tr: 'Meksika' },
  BR: { en: 'Brazil', tr: 'Brezilya' },
  AR: { en: 'Argentina', tr: 'Arjantin' },
  RU: { en: 'Russia', tr: 'Rusya' },
  SE: { en: 'Sweden', tr: 'İsveç' },
  DK: { en: 'Denmark', tr: 'Danimarka' },
  NO: { en: 'Norway', tr: 'Norveç' },
  FI: { en: 'Finland', tr: 'Finlandiya' },
  PL: { en: 'Poland', tr: 'Polonya' },
  NL: { en: 'Netherlands', tr: 'Hollanda' },
  BE: { en: 'Belgium', tr: 'Belçika' },
  IE: { en: 'Ireland', tr: 'İrlanda' },
  IR: { en: 'Iran', tr: 'İran' },
  TH: { en: 'Thailand', tr: 'Tayland' },
  ZA: { en: 'South Africa', tr: 'Güney Afrika' },
};

const LANGUAGES: Record<string, { en: string; tr: string }> = {
  en: { en: 'English', tr: 'İngilizce' },
  fr: { en: 'French', tr: 'Fransızca' },
  de: { en: 'German', tr: 'Almanca' },
  it: { en: 'Italian', tr: 'İtalyanca' },
  es: { en: 'Spanish', tr: 'İspanyolca' },
  pt: { en: 'Portuguese', tr: 'Portekizce' },
  ja: { en: 'Japanese', tr: 'Japonca' },
  ko: { en: 'Korean', tr: 'Korece' },
  zh: { en: 'Mandarin', tr: 'Çince' },
  cn: { en: 'Cantonese', tr: 'Kantonca' },
  hi: { en: 'Hindi', tr: 'Hintçe' },
  tr: { en: 'Turkish', tr: 'Türkçe' },
  ru: { en: 'Russian', tr: 'Rusça' },
  sv: { en: 'Swedish', tr: 'İsveççe' },
  da: { en: 'Danish', tr: 'Danca' },
  no: { en: 'Norwegian', tr: 'Norveççe' },
  fi: { en: 'Finnish', tr: 'Fince' },
  pl: { en: 'Polish', tr: 'Lehçe' },
  nl: { en: 'Dutch', tr: 'Felemenkçe' },
  fa: { en: 'Persian', tr: 'Farsça' },
  th: { en: 'Thai', tr: 'Tayca' },
  ar: { en: 'Arabic', tr: 'Arapça' },
};

function pick(entry: { en: string; tr: string } | undefined, uiLanguage: string): string | null {
  if (!entry) {
    return null;
  }

  return uiLanguage.toLowerCase().startsWith('tr') ? entry.tr : entry.en;
}

export function countryName(code: string, uiLanguage: string): string {
  return pick(COUNTRIES[code.toUpperCase()], uiLanguage) ?? code.toUpperCase();
}

export function languageName(code: string, uiLanguage: string): string {
  return pick(LANGUAGES[code.toLowerCase()], uiLanguage) ?? code;
}
