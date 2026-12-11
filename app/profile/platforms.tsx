import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { Screen } from '@/components/common/Screen';
import { DetailBackButton } from '@/features/details/shared/components/DetailScreenScaffold';
import { getRegionLabel } from '@/features/regions/region-options';
import { useRegionalPreference } from '@/features/regions/hooks/useRegionalPreference';
import { useWatchPlatforms } from '@/features/watch-platforms/watch-platforms';
import { WatchPlatformPicker } from '@/features/watch-platforms/WatchPlatformPicker';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

/** Streaming subscriptions, stored per account on the server. */
export default function WatchPlatformsScreen() {
  const { t } = useTranslation();
  const { region } = useRegionalPreference();
  const saved = useWatchPlatforms();
  const router = useRouter();
  const selectedCount = saved.data?.providerIds.length ?? 0;

  return (
    <Screen scrollable>
      <View style={styles.header}>
        <DetailBackButton />
        <AppText variant="title" accessibilityRole="header">
          {t('extras.myPlatformsTitle')}
        </AppText>
        <AppText variant="bodySmall" muted>
          {t('extras.myPlatformsDescription', { region: getRegionLabel(region) })}
        </AppText>
        {selectedCount > 0 ? (
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push('/profile/platform-coverage')}
            testID="watch-platforms-coverage-link"
          >
            <AppText style={styles.link}>{t('platformCoverage.entry')}</AppText>
          </Pressable>
        ) : null}
        {selectedCount > 0 ? (
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push('/profile/subscription-audit')}
            testID="watch-platforms-audit-link"
          >
            <AppText style={styles.link}>{t('subscriptionAudit.entry')}</AppText>
          </Pressable>
        ) : null}
      </View>

      <WatchPlatformPicker />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.md, marginBottom: spacing.xl },
  link: { color: colors.accent, fontWeight: '600' },
});
