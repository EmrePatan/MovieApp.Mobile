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
import type { AuditRow, SubscriptionAudit } from './subscription-audit';
import { verdictLabel } from './audit-copy';

const CARD_ROWS = 4;

interface SubscriptionAuditShareSheetProps {
  visible: boolean;
  onClose: () => void;
  audit: SubscriptionAudit;
  rows: AuditRow[];
  headline: string;
  freshnessLine: string;
}

/**
 * A card of the platforms with their verdicts, shown first and then captured to a PNG, like the
 * coverage card. No prices. The freshness line and the estimate note are part of the image.
 */
export function SubscriptionAuditShareSheet({
  visible,
  onClose,
  audit,
  rows,
  headline,
  freshnessLine,
}: SubscriptionAuditShareSheetProps) {
  const { t } = useTranslation();
  const cardRef = useRef<View>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const shown = rows.slice(0, CARD_ROWS);
  const inUse = rows.filter((row) => row.verdict === 'keep').length;

  const shareText = useCallback(async () => {
    await Share.share({ message: t('subscriptionAudit.shareMessage') });
  }, [t]);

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
      testID="subscription-audit-share-sheet"
    >
      <View style={styles.body}>
        <View ref={cardRef} collapsable={false} style={styles.card} testID="subscription-audit-card">
          <LinearGradient
            colors={['#1B1424', '#120E16', '#0A0A0F']}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.brandRow}>
            <AppText variant="caption" style={styles.brand}>
              MOVIE CAVE
            </AppText>
            {audit.region ? (
              <AppText variant="caption" style={styles.brand}>
                {audit.region}
              </AppText>
            ) : null}
          </View>

          <View style={styles.hero}>
            <AppText style={styles.heroValue}>
              {inUse}/{rows.length}
            </AppText>
            <AppText variant="bodySmall" style={styles.heroLabel}>
              {t('subscriptionAudit.cardHero', { count: inUse, total: rows.length })}
            </AppText>
          </View>

          <View style={styles.rows}>
            {shown.map((row) => (
              <View key={row.providerId} style={styles.row}>
                <ProviderLogoImage name={row.name} logoPath={row.logoPath} size={26} />
                <View style={styles.rowMain}>
                  <AppText variant="caption" style={styles.rowName} numberOfLines={1}>
                    {row.name}
                  </AppText>
                  {audit.recentCheckedTitles > 0 ? (
                    <AppText variant="caption" style={styles.rowDetail} numberOfLines={1}>
                      {t('subscriptionAudit.cardRecent', { count: row.recentWatchedCount })}
                    </AppText>
                  ) : null}
                </View>
                <AppText variant="caption" style={styles.verdict}>
                  {verdictLabel(t, row.verdict)}
                </AppText>
              </View>
            ))}
          </View>

          {headline ? (
            <AppText variant="caption" style={styles.headline}>
              {headline}
            </AppText>
          ) : null}

          <View style={styles.footer}>
            <AppText variant="caption" style={[styles.footnote, audit.isStale && styles.stale]}>
              {freshnessLine}
            </AppText>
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
          testID="subscription-audit-share-cta"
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
  rowMain: { flex: 1 },
  rowName: { color: colors.textPrimary, fontWeight: '600' },
  rowDetail: { color: colors.textSecondary },
  verdict: { color: colors.accentStrong, fontWeight: '700' },
  headline: { color: colors.textSecondary },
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
