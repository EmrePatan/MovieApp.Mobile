import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { ProviderLogoImage } from '@/components/common/ProviderLogoImage';
import { Screen } from '@/components/common/Screen';
import { DetailBackButton } from '@/features/details/shared/components/DetailScreenScaffold';
import { useDiscoveryWatchProviders } from '@/features/discovery/hooks/useDiscoveryWatchProviders';
import { formatLeavingLastDay } from '@/features/leaving-soon/leaving-soon-items';
import { getRegionLabel } from '@/features/regions/region-options';
import { useRegionalPreference } from '@/features/regions/hooks/useRegionalPreference';
import { describeFreshness } from '@/features/watch-platforms/platform-coverage';
import { freshnessText } from '@/features/watch-platforms/PlatformCoverageScreen';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { spacing } from '@/theme/spacing';
import { auditHeadline, recentLine, verdictLabel, verdictReason } from './audit-copy';
import {
  buildAuditRows,
  useSubscriptionAudit,
  type AuditRow,
  type AuditVerdict,
  type SubscriptionAudit,
} from './subscription-audit';
import { SubscriptionAuditShareSheet } from './SubscriptionAuditShareSheet';

const VERDICT_TONE: Record<AuditVerdict, object> = {
  keep: { backgroundColor: 'rgba(120, 200, 140, 0.16)', borderColor: 'rgba(120, 200, 140, 0.5)' },
  useBeforePause: { backgroundColor: 'rgba(236, 210, 150, 0.16)', borderColor: 'rgba(236, 210, 150, 0.5)' },
  pauseCandidate: { backgroundColor: 'rgba(230, 120, 110, 0.16)', borderColor: 'rgba(230, 120, 110, 0.5)' },
  unclear: { backgroundColor: glass.panel, borderColor: glass.hairline },
};

/** Each saved platform: recent watching, list, leaving titles, and a keep or pause verdict. */
export function SubscriptionAuditScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { region: localRegion, isHydrated } = useRegionalPreference();
  const audit = useSubscriptionAudit();
  const [shareOpen, setShareOpen] = useState(false);

  const data = audit.data;
  const region = data?.region ?? localRegion;
  const movieCatalog = useDiscoveryWatchProviders('movie', region, isHydrated);
  const tvCatalog = useDiscoveryWatchProviders('tv', region, isHydrated);

  const rows = useMemo(
    () =>
      data
        ? buildAuditRows(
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
        {t('subscriptionAudit.title')}
      </AppText>
      {data?.region ? (
        <AppText variant="bodySmall" muted>
          {t('subscriptionAudit.region', { region: getRegionLabel(data.region) })}
        </AppText>
      ) : null}
    </View>
  );

  if (audit.isError) {
    return (
      <Screen scrollable>
        {header}
        <View style={styles.center}>
          <AppText variant="bodySmall" muted>
            {t('platformCoverage.loadError')}
          </AppText>
          <Pressable onPress={() => void audit.refetch()} accessibilityRole="button">
            <AppText style={styles.link}>{t('common.retry')}</AppText>
          </Pressable>
        </View>
      </Screen>
    );
  }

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
      ? t('subscriptionAudit.noPlatforms')
      : !data.region
        ? t('subscriptionAudit.noRegion')
        : data.recentWatchedTitles === 0 && data.watchlistTitles === 0
          ? t('subscriptionAudit.nothingYet')
          : data.recentCheckedTitles === 0 && data.watchlistCheckedTitles === 0
            ? t('platformCoverage.notCheckedYet')
            : null;

  if (emptyMessage) {
    return (
      <Screen scrollable>
        {header}
        <View style={styles.center} testID="subscription-audit-empty">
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

  const freshnessLine = freshnessText(t, describeFreshness(data));
  const headline = auditHeadline(t, rows);
  const uncheckedRecent = data.recentWatchedTitles - data.recentCheckedTitles;

  return (
    <Screen scrollable>
      {header}

      <View style={styles.summary}>
        {headline ? (
          <AppText variant="subtitle" testID="subscription-audit-headline">
            {headline}
          </AppText>
        ) : null}
        <AppText variant="bodySmall" muted>
          {t('subscriptionAudit.basis', { days: data.windowDays })}
        </AppText>
        <AppText
          variant="caption"
          style={data.isStale ? styles.stale : styles.muted}
          testID="subscription-audit-freshness"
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
          <AuditCard key={row.providerId} row={row} audit={data} />
        ))}
      </View>

      <View style={styles.notes}>
        {data.recentWatchedTitles === 0 ? (
          <AppText variant="caption" muted testID="subscription-audit-no-recent">
            {t('subscriptionAudit.noRecent', { days: data.windowDays })}
          </AppText>
        ) : null}
        {uncheckedRecent > 0 ? (
          <AppText variant="caption" muted testID="subscription-audit-unchecked">
            {t('subscriptionAudit.uncheckedRecent', { count: uncheckedRecent })}
          </AppText>
        ) : null}
        {!data.hasLeavingData ? (
          <AppText variant="caption" muted testID="subscription-audit-no-leaving">
            {t('subscriptionAudit.noLeavingData')}
          </AppText>
        ) : null}
        <AppText variant="caption" muted>
          {t('subscriptionAudit.historyNote')}
        </AppText>
        <AppText variant="caption" muted>
          {t('platformCoverage.estimateNote')}
        </AppText>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => setShareOpen(true)}
        style={({ pressed }) => [styles.shareButton, pressed && styles.pressed]}
        testID="subscription-audit-share"
      >
        <Ionicons name="share-outline" size={18} color={colors.background} />
        <AppText style={styles.shareText}>{t('platformCoverage.share')}</AppText>
      </Pressable>

      <SubscriptionAuditShareSheet
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
        audit={data}
        rows={rows}
        headline={headline}
        freshnessLine={freshnessLine}
      />
    </Screen>
  );
}

function AuditCard({ row, audit }: { row: AuditRow; audit: SubscriptionAudit }) {
  const { t } = useTranslation();
  const recent = recentLine(t, audit, row);
  return (
    <View style={styles.card} testID={`subscription-audit-row-${row.providerId}`}>
      <View style={styles.cardTop}>
        <ProviderLogoImage name={row.name} logoPath={row.logoPath} size={36} />
        <AppText style={styles.rowName} numberOfLines={1}>
          {row.name}
        </AppText>
        <View style={[styles.chip, VERDICT_TONE[row.verdict]]}>
          <AppText variant="caption" style={styles.chipText} testID={`subscription-audit-verdict-${row.providerId}`}>
            {verdictLabel(t, row.verdict)}
          </AppText>
        </View>
      </View>

      {recent ? <AppText variant="bodySmall">{recent}</AppText> : null}
      <AppText variant="caption" muted>
        {t('subscriptionAudit.list', { count: row.watchlistTitleCount })}
        {row.exclusiveTitleCount > 0
          ? ` · ${t('subscriptionAudit.listExclusive', { count: row.exclusiveTitleCount })}`
          : ''}
      </AppText>

      {audit.hasLeavingData && row.leavingSoonCount > 0 ? (
        <View style={styles.leaving}>
          <AppText variant="caption" style={styles.leavingTitle}>
            {t('subscriptionAudit.leaving', { count: row.leavingSoonCount })}
          </AppText>
          {row.leavingSoon.map((title) => (
            <AppText key={`${title.mediaType}-${title.id}`} variant="caption" muted numberOfLines={1}>
              {`${title.title} · ${formatLeavingLastDay(title.leavesAtUtc, 'short')}`}
            </AppText>
          ))}
        </View>
      ) : null}

      <AppText variant="caption" style={styles.reason}>
        {verdictReason(t, row.verdict)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.md, marginBottom: spacing.lg },
  summary: { gap: spacing.sm, marginBottom: spacing.lg },
  muted: { color: colors.textMuted },
  stale: { color: colors.accent },
  list: { gap: spacing.sm },
  card: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: 20,
    backgroundColor: glass.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xs },
  rowName: { flex: 1, color: colors.textPrimary, fontWeight: '600' },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipText: { color: colors.textPrimary, fontWeight: '700' },
  leaving: { gap: 2, marginTop: spacing.xs },
  leavingTitle: { color: colors.accent, fontWeight: '600' },
  reason: { color: colors.textSecondary, marginTop: spacing.xs },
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
