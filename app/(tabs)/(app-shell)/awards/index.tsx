import { useCallback } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/auth/useAuth';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { ErrorView } from '@/components/common/ErrorView';
import { DetailBackButton } from '@/features/details/shared/components/DetailScreenScaffold';
import { describeAwardError } from '@/features/award-league/award-league-logic';
import { AwardEventCard } from '@/features/award-league/components/AwardEventCard';
import { useAwardEvents } from '@/features/award-league/hooks/useAwardEvents';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

export default function AwardEventsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const query = useAwardEvents(isAuthenticated);

  const openEvent = useCallback(
    (slug: string) => router.push({ pathname: '/awards/[slug]', params: { slug } }),
    [router],
  );

  const header = (
    <View style={styles.header}>
      <DetailBackButton />
      <AppText variant="title" accessibilityRole="header">
        {t('awardLeague.title')}
      </AppText>
      <AppText variant="bodySmall" muted>
        {t('awardLeague.subtitle')}
      </AppText>
    </View>
  );

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        {header}
        <View style={styles.center}>
          <AppText variant="bodySmall" muted center>
            {t('awardLeague.signInMessage')}
          </AppText>
          <AppButton
            title={t('common.signInTitleCase')}
            variant="secondary"
            onPress={() => router.push('/(auth)/login')}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <FlatList
        data={query.data ?? []}
        keyExtractor={(event) => event.slug}
        renderItem={({ item }) => <AwardEventCard event={item} onPress={openEvent} />}
        ListHeaderComponent={header}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={styles.content}
        refreshing={query.isRefetching}
        onRefresh={() => void query.refetch()}
        ListEmptyComponent={
          query.isLoading ? (
            <ActivityIndicator color={colors.accent} size="large" style={styles.loading} />
          ) : query.error ? (
            <ErrorView
              message={describeAwardError(query.error, t)}
              onRetry={() => void query.refetch()}
              retryLabel={t('common.tryAgain')}
            />
          ) : (
            <AppText variant="bodySmall" muted center style={styles.empty}>
              {t('awardLeague.noEvents')}
            </AppText>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  header: {
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  center: {
    padding: spacing.lg,
    gap: spacing.md,
    alignItems: 'center',
  },
  separator: {
    height: spacing.md - 4,
  },
  loading: {
    marginTop: spacing.xl,
  },
  empty: {
    marginTop: spacing.xl,
  },
});
