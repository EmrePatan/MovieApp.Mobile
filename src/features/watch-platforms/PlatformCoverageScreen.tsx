import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { ProviderLogoImage } from '@/components/common/ProviderLogoImage';
import { Screen } from '@/components/common/Screen';
import { DetailBackButton } from '@/features/details/shared/components/DetailScreenScaffold';
import { useDiscoveryWatchProviders } from '@/features/discovery/hooks/useDiscoveryWatchProviders';
import { getRegionLabel } from '@/features/regions/region-options';
import { useRegionalPreference } from '@/features/regions/hooks/useRegionalPreference';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { spacing } from '@/theme/spacing';
import {
  buildCoverageRows,
  describeFreshness,
  pickCheapestPause,
  usePlatformCoverage,
  type CoverageFreshness,
} from './platform-coverage';
import { PlatformCoverageShareSheet } from './PlatformCoverageShareSheet';

export function freshnessText(t: TFunction, freshness: CoverageFreshness): string {
  switch (freshness.unit) {
    case 'none':
      return '';
    case 'justNow':
      return t('platformCoverage.checkedJustNow');
    case 'hours':
      return t('platformCoverage.checkedHours', { count: freshness.count });
    case 'days':
      return t('platformCoverage.checkedDays', { count: freshness.count });
  }
}

/** The watchlist per saved platform, and what pausing one of them would cost. */
export function PlatformCoverageScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { region: localRegion, isHydrated } = useRegionalPreference();
  const coverage = usePlatformCoverage();
  const [shareOpen, setShareOpen] = useState(false);

  const data = coverage.data;
  const region = data?.region ?? localRegion;
  const movieCatalog = useDiscoveryWatchProviders('movie', region, isHydrated);
  const tvCatalog = useDiscoveryWatchProviders('tv', region, isHydrated);

  const rows = useMemo(
    () =>
      data
        ? buildCoverageRows(
            data,
            [...(movieCatalog.data?.providers ?? []), ...(tvCatalog.data?.providers ?? [])],
            (providerId) => `#${providerId}`,
          )
        : [],
    [data, movieCatalog.data, tvCatalog.data],
  );

  const header = (
    <View style={styles.header}>
      <DetailBackButton />
      <AppText variant="title" accessibilityRole="header">
        {t('platformCoverage.title')}
      </AppText>
      {data?.region ? (
        <AppText variant="bodySmall" muted>
          {t('platformCoverage.region', { region: getRegionLabel(data.region) })}
        </AppText>
      ) : null}
    </View>
  );

  if (coverage.isError) {
    return (
      <Screen scrollable>
        {header}
        <View style={styles.center}>
          <AppText variant="bodySmall" muted>
            {t('platformCoverage.loadError')}
          </AppText>
          <Pressable onPress={() => void coverage.refetch()} accessibilityRole="button">
            <AppText style={styles.link}>{t('common.retry')}</AppText>
          </Pressable>
        </View>
      </Screen>
    );
  }

  // Names and logos come from the catalog; wait for it rather than flash bare ids.
  const namesLoading = movieCatalog.isLoading || tvCatalog.isLoading;
  if (!data || namesLoading) {
    return (
      <Screen scrollable>
        {header}
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      </Screen>
    );
  }

  const emptyMessage =
    data.providers.length === 0
      ? t('platformCoverage.noPlatforms')
      : !data.region
        ? t('platformCoverage.noRegion')
        : data.totalTitles === 0
          ? t('platformCoverage.emptyList')
          : data.checkedTitles === 0
            ? t('platformCoverage.notCheckedYet')
            : null;

  if (emptyMessage) {
    return (
      <Screen scrollable>
        {header}
        <View style={styles.center} testID="platform-coverage-empty">
          <AppText variant="bodySmall" muted style={styles.centerText}>
            {emptyMessage}
          </AppText>
          {data.providers.length === 0 || !data.region ? (
            <Pressable onPress={() => router.push('/profile/platforms')} accessibilityRole="button">
              <AppText style={styles.link}>{t('platformCoverage.choosePlatforms')}</AppText>
            </Pressable>
          ) : null}
        </View>
      </Screen>
    );
  }

  const freshness = describeFreshness(data);
  const freshnessLine = freshnessText(t, freshness);
  const unchecked = data.totalTitles - data.checkedTitles;
  const top = rows[0];
  const headline =
    top && top.titleCount > 0
      ? t(unchecked > 0 ? 'platformCoverage.headlineChecked' : 'platformCoverage.headline', {
          count: top.titleCount,
          total: data.checkedTitles,
          name: top.name,
        })
      : null;
  const cheapest = pickCheapestPause(rows);
  const pauseLine = cheapest
    ? cheapest.exclusiveTitleCount === 0
      ? t('platformCoverage.pauseLosesNothing', { name: cheapest.name })
      : t('platformCoverage.pauseLoses', { name: cheapest.name, count: cheapest.exclusiveTitleCount })
    : null;

  return (
    <Screen scrollable>
      {header}

      <View style={styles.summary}>
        {headline ? (
          <AppText variant="subtitle" testID="platform-coverage-headline">
            {headline}
          </AppText>
        ) : null}
        {pauseLine ? (
          <AppText variant="bodySmall" testID="platform-coverage-pause">
            {pauseLine}
          </AppText>
        ) : null}
        <AppText
          variant="caption"
          style={data.isStale ? styles.stale : styles.muted}
          testID="platform-coverage-freshness"
        >
          {freshnessLine}
        </AppText>
        {data.isStale ? (
          <AppText variant="caption" style={styles.stale} accessibilityRole="alert">
            {t('platformCoverage.staleWarning')}
          </AppText>
        ) : null}
      </View>

      <View style={styles.list}>
        {rows.map((row) => (
          <View key={row.providerId} style={styles.row} testID={`platform-coverage-row-${row.providerId}`}>
            <ProviderLogoImage name={row.name} logoPath={row.logoPath} size={36} />
            <View style={styles.rowMain}>
              <AppText style={styles.rowName} numberOfLines={1}>
                {row.name}
              </AppText>
              <AppText variant="caption" muted>
                {t('platformCoverage.rowCount', { count: row.titleCount })}
                {row.exclusiveTitleCount > 0
                  ? ` · ${t('platformCoverage.rowExclusive', { count: row.exclusiveTitleCount })}`
                  : ''}
              </AppText>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    { width: `${Math.round((row.titleCount / data.checkedTitles) * 100)}%` },
                  ]}
                />
              </View>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.notes}>
        {data.onOtherPlatformsOnlyTitles > 0 ? (
          <AppText variant="caption" muted>
            {t('platformCoverage.otherOnly', { count: data.onOtherPlatformsOnlyTitles })}
          </AppText>
        ) : null}
        {data.notStreamingTitles > 0 ? (
          <AppText variant="caption" muted>
            {t('platformCoverage.notStreaming', { count: data.notStreamingTitles })}
          </AppText>
        ) : null}
        {unchecked > 0 ? (
          <AppText variant="caption" muted testID="platform-coverage-unchecked">
            {t('platformCoverage.unchecked', { count: unchecked })}
          </AppText>
        ) : null}
        <AppText variant="caption" muted>
          {t('platformCoverage.estimateNote')}
        </AppText>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => setShareOpen(true)}
        style={({ pressed }) => [styles.shareButton, pressed && styles.pressed]}
        testID="platform-coverage-share"
      >
        <Ionicons name="share-outline" size={18} color={colors.background} />
        <AppText style={styles.shareText}>{t('platformCoverage.share')}</AppText>
      </Pressable>

      <PlatformCoverageShareSheet
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
        coverage={data}
        rows={rows}
        pauseLine={pauseLine}
        freshnessLine={freshnessLine}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.md, marginBottom: spacing.lg },
  summary: { gap: spacing.sm, marginBottom: spacing.lg },
  muted: { color: colors.textMuted },
  stale: { color: colors.accent },
  list: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 20,
    backgroundColor: glass.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
  },
  rowMain: { flex: 1, gap: 4 },
  rowName: { color: colors.textPrimary, fontWeight: '600' },
  track: { height: 5, borderRadius: 3, backgroundColor: glass.hairline, overflow: 'hidden' },
  fill: { height: 5, borderRadius: 3, backgroundColor: colors.accent },
  notes: { gap: spacing.xs, marginTop: spacing.lg },
  center: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
  centerText: { textAlign: 'center' },
  link: { color: colors.accent, fontWeight: '600' },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 48,
    borderRadius: 24,
    marginTop: spacing.xl,
    backgroundColor: colors.accentStrong,
  },
  shareText: { color: colors.background, fontWeight: '700' },
  pressed: { opacity: 0.88 },
});
