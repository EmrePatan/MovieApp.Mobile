import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { awardFeedStrings } from './locales/award-feed';
import { awardLeagueStrings } from './locales/award-league';
import { dailyGuessStrings } from './locales/daily-guess';
import { de } from './locales/de';
import { en } from './locales/en';
import { es } from './locales/es';
import { fr } from './locales/fr';
import { it } from './locales/it';
import { libraryImportStrings } from './locales/library-import';
import { publicProfileStrings } from './locales/public-profile';
import { watchTogetherStrings } from './locales/watch-together';
import { pickedTogetherStrings } from './locales/picked-together';
import { sharedWatchlistStrings } from './locales/shared-watchlists';
import { inviteCodeStrings } from './locales/invite-codes';
import { platformCoverageStrings } from './locales/platform-coverage';
import { releaseAlertStrings } from './locales/release-alerts';
import { subscriptionAuditStrings } from './locales/subscription-audit';
import { weeklyDigestStrings } from './locales/weekly-digest';
import { watchGoalStrings } from './locales/watch-goals';
import { onboardingStrings } from './locales/onboarding';
import { shareIntakeStrings } from './locales/share-intake';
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
        en: { translation: { ...en, libraryImport: libraryImportStrings.en, watchTogether: watchTogetherStrings.en, pickedTogether: pickedTogetherStrings.en, publicProfile: publicProfileStrings.en, dailyGuess: dailyGuessStrings.en, sharedWatchlists: sharedWatchlistStrings.en, inviteCodes: inviteCodeStrings.en, platformCoverage: platformCoverageStrings.en, onboarding: onboardingStrings.en, weeklyDigest: weeklyDigestStrings.en, watchGoals: watchGoalStrings.en, awardLeague: awardLeagueStrings.en, awardFeed: awardFeedStrings.en, subscriptionAudit: subscriptionAuditStrings.en, shareIntake: shareIntakeStrings.en, releaseAlerts: releaseAlertStrings.en } },
        tr: { translation: { ...tr, libraryImport: libraryImportStrings.tr, watchTogether: watchTogetherStrings.tr, pickedTogether: pickedTogetherStrings.tr, publicProfile: publicProfileStrings.tr, dailyGuess: dailyGuessStrings.tr, sharedWatchlists: sharedWatchlistStrings.tr, inviteCodes: inviteCodeStrings.tr, platformCoverage: platformCoverageStrings.tr, onboarding: onboardingStrings.tr, weeklyDigest: weeklyDigestStrings.tr, watchGoals: watchGoalStrings.tr, awardLeague: awardLeagueStrings.tr, awardFeed: awardFeedStrings.tr, subscriptionAudit: subscriptionAuditStrings.tr, shareIntake: shareIntakeStrings.tr, releaseAlerts: releaseAlertStrings.tr } },
        es: { translation: { ...es, libraryImport: libraryImportStrings.es, watchTogether: watchTogetherStrings.es, pickedTogether: pickedTogetherStrings.es, publicProfile: publicProfileStrings.es, sharedWatchlists: sharedWatchlistStrings.es, inviteCodes: inviteCodeStrings.es, platformCoverage: platformCoverageStrings.es, onboarding: onboardingStrings.es, weeklyDigest: weeklyDigestStrings.es, watchGoals: watchGoalStrings.es, awardLeague: awardLeagueStrings.es, awardFeed: awardFeedStrings.es, subscriptionAudit: subscriptionAuditStrings.es, shareIntake: shareIntakeStrings.es, releaseAlerts: releaseAlertStrings.es } },
        de: { translation: { ...de, libraryImport: libraryImportStrings.de, watchTogether: watchTogetherStrings.de, pickedTogether: pickedTogetherStrings.de, publicProfile: publicProfileStrings.de, sharedWatchlists: sharedWatchlistStrings.de, inviteCodes: inviteCodeStrings.de, platformCoverage: platformCoverageStrings.de, onboarding: onboardingStrings.de, weeklyDigest: weeklyDigestStrings.de, watchGoals: watchGoalStrings.de, awardLeague: awardLeagueStrings.de, awardFeed: awardFeedStrings.de, subscriptionAudit: subscriptionAuditStrings.de, shareIntake: shareIntakeStrings.de, releaseAlerts: releaseAlertStrings.de } },
        fr: { translation: { ...fr, libraryImport: libraryImportStrings.fr, watchTogether: watchTogetherStrings.fr, pickedTogether: pickedTogetherStrings.fr, publicProfile: publicProfileStrings.fr, sharedWatchlists: sharedWatchlistStrings.fr, inviteCodes: inviteCodeStrings.fr, platformCoverage: platformCoverageStrings.fr, onboarding: onboardingStrings.fr, weeklyDigest: weeklyDigestStrings.fr, watchGoals: watchGoalStrings.fr, awardLeague: awardLeagueStrings.fr, awardFeed: awardFeedStrings.fr, subscriptionAudit: subscriptionAuditStrings.fr, shareIntake: shareIntakeStrings.fr, releaseAlerts: releaseAlertStrings.fr } },
        it: { translation: { ...it, libraryImport: libraryImportStrings.it, watchTogether: watchTogetherStrings.it, pickedTogether: pickedTogetherStrings.it, publicProfile: publicProfileStrings.it, sharedWatchlists: sharedWatchlistStrings.it, inviteCodes: inviteCodeStrings.it, platformCoverage: platformCoverageStrings.it, onboarding: onboardingStrings.it, weeklyDigest: weeklyDigestStrings.it, watchGoals: watchGoalStrings.it, awardLeague: awardLeagueStrings.it, awardFeed: awardFeedStrings.it, subscriptionAudit: subscriptionAuditStrings.it, shareIntake: shareIntakeStrings.it, releaseAlerts: releaseAlertStrings.it } },
        pt: { translation: { ...pt, libraryImport: libraryImportStrings.pt, watchTogether: watchTogetherStrings.pt, pickedTogether: pickedTogetherStrings.pt, publicProfile: publicProfileStrings.pt, sharedWatchlists: sharedWatchlistStrings.pt, inviteCodes: inviteCodeStrings.pt, platformCoverage: platformCoverageStrings.pt, onboarding: onboardingStrings.pt, weeklyDigest: weeklyDigestStrings.pt, watchGoals: watchGoalStrings.pt, awardLeague: awardLeagueStrings.pt, awardFeed: awardFeedStrings.pt, subscriptionAudit: subscriptionAuditStrings.pt, shareIntake: shareIntakeStrings.pt, releaseAlerts: releaseAlertStrings.pt } },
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
