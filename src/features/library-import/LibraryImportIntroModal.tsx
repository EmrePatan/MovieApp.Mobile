import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppButton } from '@/components/buttons/AppButton';
import { AppBottomSheet } from '@/components/layout/AppBottomSheet';
import { useAuth } from '@/auth/useAuth';
import { useOnboardingState } from '@/features/onboarding/onboarding-api';
import { spacing } from '@/theme/spacing';
import {
  markLibraryImportIntroSeen,
  shouldShowLibraryImportIntro,
} from './library-import-intro-storage';

/**
 * One-time welcome for brand-new accounts after membership. Existing users
 * and later logins stay quiet once dismissed or Import is opened.
 * Waits for the onboarding answer and stays away while that flow is due: it offers Import itself.
 * Also stays away once the account went through onboarding: that is stored on the server,
 * while "seen" is stored on the device and is lost on reinstall.
 */
export function LibraryImportIntroModal() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user, isAuthenticated, isSessionRestored } = useAuth();
  const onboarding = useOnboardingState();
  const [visible, setVisible] = useState(false);
  // Accounts set as finished by the migration have no start time and keep the old behavior.
  const onboardingSettled =
    onboarding.isError ||
    (onboarding.isSuccess && !onboarding.data.eligible && !onboarding.data.startedAtUtc);
  const canPrompt = isSessionRestored && isAuthenticated && !!user && onboardingSettled;

  useEffect(() => {
    if (!canPrompt || !user) {
      return;
    }

    let cancelled = false;
    void shouldShowLibraryImportIntro(user.id, user.createdAt).then((allowed) => {
      if (!cancelled && allowed) {
        setVisible(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [canPrompt, user]);

  const dismiss = () => {
    setVisible(false);
    if (user?.id) {
      void markLibraryImportIntroSeen(user.id);
    }
  };

  if (!canPrompt) {
    return null;
  }

  return (
    <AppBottomSheet
      visible={visible}
      onClose={dismiss}
      title={t('libraryImport.welcomeTitle')}
      subtitle={t('libraryImport.welcomeBody')}
      testID="library-import-intro-modal"
    >
      <View style={styles.actions}>
        <AppButton
          title={t('libraryImport.welcomeImport')}
          onPress={() => {
            dismiss();
            router.push('/profile/import');
          }}
        />
        <AppButton
          title={t('libraryImport.welcomeLater')}
          variant="secondary"
          onPress={dismiss}
        />
      </View>
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
});
