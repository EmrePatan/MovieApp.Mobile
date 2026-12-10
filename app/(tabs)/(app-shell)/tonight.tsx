import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { Screen } from '@/components/common/Screen';
import { DesktopColumn } from '@/components/layout/DesktopColumn';
import { DetailBackButton } from '@/features/details/shared/components/DetailScreenScaffold';
import { DiscoverFeatureEntry } from '@/features/discover/components/DiscoverFeatureEntry';
import { discoverFeatureBackgrounds } from '@/features/discover/discover-feature-backgrounds';
import { spacing } from '@/theme/spacing';

/** "What should we watch tonight?": pick as a group, or have one pick made for you. */
export default function TonightScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Screen scrollable>
      <DesktopColumn>
      <View style={styles.content}>
        <DetailBackButton />
        <AppText variant="title" accessibilityRole="header">
          {t('discover.hub.pickSomething.title')}
        </AppText>
        <DiscoverFeatureEntry
          title={t('watchTogether.entry')}
          subtitle={t('watchTogether.entrySubtitle')}
          icon="people-outline"
          onPress={() => router.push('/watch-together')}
          backgroundSource={discoverFeatureBackgrounds.pickSomething}
        />
        <DiscoverFeatureEntry
          title={t('watchTogether.soloTitle')}
          subtitle={t('watchTogether.soloSubtitle')}
          icon="shuffle-outline"
          onPress={() => router.push('/pick-something')}
          backgroundSource={discoverFeatureBackgrounds.pickSomething}
        />
      </View>
      </DesktopColumn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
});
