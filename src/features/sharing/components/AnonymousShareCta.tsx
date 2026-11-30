import { Linking, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { buildGetAppUrl } from '@/features/sharing/build-get-app-url';
import { spacing } from '@/theme/spacing';

/**
 * Soft CTA for shared content viewed without a session.
 * Primary opens login; secondary opens the public /app/ landing.
 */
export function AnonymousShareCta() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <View style={styles.wrap} accessibilityRole="summary">
      <AppText variant="bodySmall" muted>
        {t('watchlistShare.anonymousCtaMessage')}
      </AppText>
      <AppButton
        title={t('watchlistShare.openInMovieCave')}
        onPress={() => router.push('/(auth)/login')}
      />
      <AppButton
        title={t('watchlistShare.getTheApp')}
        variant="secondary"
        onPress={() => {
          void Linking.openURL(buildGetAppUrl());
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
    paddingTop: spacing.md,
  },
});
