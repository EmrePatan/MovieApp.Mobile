import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { de } from './locales/de';
import { en } from './locales/en';
import { es } from './locales/es';
import { fr } from './locales/fr';
import { it } from './locales/it';
import { libraryImportStrings } from './locales/library-import';
import { sharedWatchlistStrings } from './locales/shared-watchlists';
import { pt } from './locales/pt';
import { tr } from './locales/tr';
import { normalizeUiLanguage, toFormatLocaleTag } from './locale-tags';
import { SUPPORTED_UI_LANGUAGES } from './types';
import type { UiLanguage } from './types';

let initialized = false;

export async function ensureI18nInitialized(language: UiLanguage = 'en'): Promise<void> {
  if (!initialized) {
    await i18n.use(initReactI18next).init({
      resources: {
        en: {
          translation: {
            ...en,
            libraryImport: libraryImportStrings.en,
            sharedWatchlists: sharedWatchlistStrings.en,
          },
        },
        tr: {
          translation: {
            ...tr,
            libraryImport: libraryImportStrings.tr,
            sharedWatchlists: sharedWatchlistStrings.tr,
          },
        },
        es: {
          translation: {
            ...es,
            libraryImport: libraryImportStrings.es,
            sharedWatchlists: sharedWatchlistStrings.es,
          },
        },
        de: {
          translation: {
            ...de,
            libraryImport: libraryImportStrings.de,
            sharedWatchlists: sharedWatchlistStrings.de,
          },
        },
        fr: {
          translation: {
            ...fr,
            libraryImport: libraryImportStrings.fr,
            sharedWatchlists: sharedWatchlistStrings.fr,
          },
        },
        it: {
          translation: {
            ...it,
            libraryImport: libraryImportStrings.it,
            sharedWatchlists: sharedWatchlistStrings.it,
          },
        },
        pt: {
          translation: {
            ...pt,
            libraryImport: libraryImportStrings.pt,
            sharedWatchlists: sharedWatchlistStrings.pt,
          },
        },
      },
      lng: language,
      fallbackLng: 'en',
      supportedLngs: [...SUPPORTED_UI_LANGUAGES],
      interpolation: { escapeValue: false },
      react: { useSuspense: false },
    });
    initialized = true;
    return;
  }

  if (i18n.language !== language) {
    await i18n.changeLanguage(language);
  }
}

export async function changeUiLanguage(language: UiLanguage): Promise<void> {
  await ensureI18nInitialized(language);
  await i18n.changeLanguage(language);
}

export function getCurrentUiLanguage(): UiLanguage {
  return normalizeUiLanguage(i18n.language);
}

export function getUiFormatLocaleTag(): string {
  return toFormatLocaleTag(getCurrentUiLanguage());
}

export { i18n };
