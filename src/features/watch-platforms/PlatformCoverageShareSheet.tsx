import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Share, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { ProviderLogoImage } from '@/components/common/ProviderLogoImage';
import { AppBottomSheet } from '@/components/layout/AppBottomSheet';
import { authTypography } from '@/features/auth/auth-typography';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import type { CoverageRow, PlatformCoverage } from './platform-coverage';

const CARD_ROWS = 4;

interface PlatformCoverageShareSheetProps {
  visible: boolean;
  onClose: () => void;
  coverage: PlatformCoverage;
  rows: CoverageRow[];
  pauseLine: string | null;
  freshnessLine: string;
}

/**
 * A square card of the watchlist per platform. It shows on screen first, then the same view is
 * captured to a PNG. The freshness line and the estimate note are part of the image, so a shared
 * card never reads as guaranteed availability.
 */
export function PlatformCoverageShareSheet({
  visible,
  onClose,
  coverage,
  rows,
  pauseLine,
  freshnessLine,
}: PlatformCoverageShareSheetProps) {
  const { t } = useTranslation();
  const cardRef = useRef<View>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const checked = Math.max(1, coverage.checkedTitles);
  const shown = rows.filter((row) => row.titleCount > 0).slice(0, CARD_ROWS);

  const shareText = useCallback(async () => {
    await Share.share({
      message: t('platformCoverage.shareMessage', {
        count: coverage.onYourPlatformsTitles,
        total: coverage.checkedTitles,
      }),
    });
  }, [coverage.checkedTitles, coverage.onYourPlatformsTitles, t]);

  const handleShare = useCallback(async () => {
    if (busy) {
      return;
    }
    setBusy(true);
    setFailure(null);
    try {
      // Optional native modules: absent in a dev client built before they were added.
      /* eslint-disable @typescript-eslint/no-require-imports */
      const { captureRef } = require('react-native-view-shot');
      const Sharing = require('expo-sharing');
      /* eslint-enable @typescript-eslint/no-require-imports */
      const uri: string = await captureRef(cardRef, { format: 'png', quality: 1 });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png' });
        return;
      }
      await shareText();
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      setFailure(t('extras.shareImageFailed', { reason: reason.slice(0, 140) }));
      try {
        await shareText();
      } catch {
        // User dismissed the sheet or sharing is unavailable.
      }
    } finally {
      setBusy(false);
    }
  }, [busy, shareText, t]);

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={t('platformCoverage.shareTitle')}
      testID="platform-coverage-share-sheet"
    >
      <View style={styles.body}>
        <View ref={cardRef} collapsable={false} style={styles.card} testID="platform-coverage-card">
          <LinearGradient
            colors={['#1B1424', '#120E16', '#0A0A0F']}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.brandRow}>
            <AppText variant="caption" style={styles.brand}>
              MOVIE CAVE
            </AppText>
            {coverage.region ? (
              <AppText variant="caption" style={styles.brand}>
                {coverage.region}
              </AppText>
            ) : null}
          </View>

          <View style={styles.hero}>
            <AppText style={styles.heroValue}>
              {coverage.onYourPlatformsTitles}/{coverage.checkedTitles}
            </AppText>
            <AppText variant="bodySmall" style={styles.heroLabel}>
              {t('platformCoverage.onYours', {
                count: coverage.onYourPlatformsTitles,
                total: coverage.checkedTitles,
              })}
            </AppText>
          </View>

          <View style={styles.rows}>
            {shown.map((row) => (
              <View key={row.providerId} style={styles.row}>
                <ProviderLogoImage name={row.name} logoPath={row.logoPath} size={26} />
                <View style={styles.rowMain}>
                  <View style={styles.rowText}>
                    <AppText variant="caption" style={styles.rowName} numberOfLines={1}>
                      {row.name}
                    </AppText>
                    <AppText variant="caption" style={styles.rowCount}>
                      {row.titleCount}
                    </AppText>
                  </View>
                  <View style={styles.track}>
                    <View
                      style={[styles.fill, { width: `${Math.round((row.titleCount / checked) * 100)}%` }]}
                    />
                  </View>
                </View>
              </View>
            ))}
          </View>

          {pauseLine ? (
            <AppText variant="caption" style={styles.pause}>
              {pauseLine}
            </AppText>
          ) : null}

          <View style={styles.footer}>
            <AppText variant="caption" style={[styles.footnote, coverage.isStale && styles.stale]}>
              {freshnessLine}
            </AppText>
            {coverage.totalTitles > coverage.checkedTitles ? (
              <AppText variant="caption" style={styles.footnote}>
                {t('platformCoverage.unchecked', {
                  count: coverage.totalTitles - coverage.checkedTitles,
                })}
              </AppText>
            ) : null}
            <AppText variant="caption" style={styles.footnote}>
              {t('platformCoverage.estimateNote')}
            </AppText>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('platformCoverage.share')}
          onPress={() => void handleShare()}
          disabled={busy}
          style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
          testID="platform-coverage-share-cta"
        >
          {busy ? (
            <ActivityIndicator color={colors.background} size="small" />
          ) : (
            <>
              <Ionicons name="share-outline" size={18} color={colors.background} />
              <AppText style={styles.ctaText}>{t('platformCoverage.share')}</AppText>
            </>
          )}
        </Pressable>
        {failure ? (
          <AppText variant="caption" style={styles.failure}>
            {failure}
          </AppText>
        ) : null}
      </View>
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md, alignItems: 'center', paddingBottom: spacing.md },
  card: {
    width: '100%',
    maxWidth: 320,
    aspectRatio: 4 / 5,
    borderRadius: 28,
    overflow: 'hidden',
    padding: spacing.lg,
    justifyContent: 'space-between',
    backgroundColor: '#120E16',
    borderWidth: 1,
    borderColor: 'rgba(236, 210, 150, 0.45)',
  },
  brandRow: { flexDirection: 'row', justifyContent: 'space-between' },
  brand: { color: colors.accentStrong, letterSpacing: 2.4, fontWeight: '700' },
  hero: { gap: 2 },
  heroValue: {
    color: colors.accentStrong,
    fontFamily: authTypography.wordmarkSemibold,
    fontSize: 44,
    lineHeight: 50,
  },
  heroLabel: { color: colors.textPrimary },
  rows: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rowMain: { flex: 1, gap: 4 },
  rowText: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  rowName: { color: colors.textPrimary, flexShrink: 1, fontWeight: '600' },
  rowCount: { color: colors.textSecondary, fontWeight: '700' },
  track: { height: 5, borderRadius: 3, backgroundColor: 'rgba(236, 210, 150, 0.16)', overflow: 'hidden' },
  fill: { height: 5, borderRadius: 3, backgroundColor: colors.accentStrong },
  pause: { color: colors.textSecondary },
  footer: { gap: 2 },
  footnote: { color: colors.textMuted, fontSize: 10, lineHeight: 13 },
  stale: { color: colors.accent },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    alignSelf: 'stretch',
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accentStrong,
  },
  ctaText: { color: colors.background, fontWeight: '700' },
  pressed: { opacity: 0.88 },
  failure: { color: colors.textMuted, textAlign: 'center' },
});
