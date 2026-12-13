import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, PixelRatio, Platform, Pressable, Share, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { AppBottomSheet } from '@/components/layout/AppBottomSheet';
import { buildAppDownloadUrl, formatAppDownloadAddress } from '@/features/sharing/app-download-link';
import { copyShareText } from '@/features/sharing/copy-share-text';
import { colors } from '@/theme/colors';
import { borderRadius, spacing } from '@/theme/spacing';
import { buildPickRows, buildPicksShareText } from '../award-league-logic';
import type { AwardCategory } from '../types';
import { resultCaptureSize } from './AwardResultShareSheet';

const CARD_PIXELS = { width: 1080, height: 1350 };
const CARD_WIDTH = 300;
/** Rows that fit on the 4:5 card without crowding. */
const MAX_ROWS = 6;

interface AwardPicksShareSheetProps {
  visible: boolean;
  onClose: () => void;
  eventName: string;
  categories: readonly AwardCategory[];
}

/** Shares my picks before the results exist: "these are mine, what are yours?". */
export function AwardPicksShareSheet({ visible, onClose, eventName, categories }: AwardPicksShareSheetProps) {
  const { t } = useTranslation();
  const cardRef = useRef<View>(null);
  const sharing = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const { rows, extra } = useMemo(() => buildPickRows(t, categories, MAX_ROWS), [t, categories]);
  const message = buildPicksShareText(t, eventName, buildAppDownloadUrl('awards'));

  const shareText = useCallback(async () => {
    await Share.share({ message });
  }, [message]);

  const handleShare = useCallback(async () => {
    if (sharing.current) {
      return;
    }
    sharing.current = true;
    setBusy(true);
    setFailure(null);
    try {
      // Optional native modules: absent in a dev client built before they were added.
      /* eslint-disable @typescript-eslint/no-require-imports */
      const { captureRef } = require('react-native-view-shot');
      const Sharing = require('expo-sharing');
      /* eslint-enable @typescript-eslint/no-require-imports */
      const uri: string = await captureRef(cardRef, {
        format: 'png',
        quality: 1,
        ...resultCaptureSize(Platform.OS, PixelRatio.get()),
      });
      if (await Sharing.isAvailableAsync()) {
        // The image share carries no text; the caption waits on the clipboard.
        await copyShareText(message);
        await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png' });
        return;
      }
      await shareText();
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      setFailure(t('extras.shareImageFailed', { reason: reason.slice(0, 140) }));
      try {
        await shareText();
      } catch {
        // Dismissed, or sharing is unavailable.
      }
    } finally {
      sharing.current = false;
      setBusy(false);
    }
  }, [message, shareText, t]);

  return (
    <AppBottomSheet visible={visible} onClose={onClose} title={t('awardLeague.share.picksTitle')} testID="award-picks-share-sheet">
      <View style={styles.body}>
        <View ref={cardRef} collapsable={false} style={styles.card} testID="award-picks-card">
          <LinearGradient colors={['#3A2A08', '#14100A', '#0A0A0F']} style={StyleSheet.absoluteFill} />
          <Ionicons name="trophy" size={230} color={colors.accent} style={styles.watermark} />
          <View style={styles.content}>
            <View style={styles.eventRow}>
              <Ionicons name="trophy" size={18} color={colors.accent} />
              <AppText variant="bodySmall" style={styles.event} numberOfLines={1}>
                {eventName}
              </AppText>
            </View>
            <AppText variant="title" style={styles.headline}>
              {t('awardLeague.share.picksHeadline')}
            </AppText>
            <AppText variant="bodySmall" style={styles.prompt}>
              {t('awardLeague.share.picksPrompt')}
            </AppText>
            <View style={styles.rows}>
              {rows.map((row) => (
                <View key={row.key} style={styles.row} testID={`award-picks-row-${row.key}`}>
                  <AppText variant="caption" style={styles.rowLabel} numberOfLines={1}>
                    {row.label}
                  </AppText>
                  <AppText variant="body" style={styles.rowPick} numberOfLines={1}>
                    {row.subtitle ? `${row.pick} · ${row.subtitle}` : row.pick}
                  </AppText>
                </View>
              ))}
            </View>
            {extra > 0 ? (
              <AppText variant="caption" style={styles.more}>
                {t('awardLeague.share.picksMore', { count: extra })}
              </AppText>
            ) : null}
          </View>
          <AppText variant="caption" muted center style={styles.footer}>
            {`Movie Cave · ${formatAppDownloadAddress()}`}
          </AppText>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('awardLeague.share.cta')}
          onPress={() => void handleShare()}
          disabled={busy}
          style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
          testID="award-picks-share-button"
        >
          {busy ? (
            <ActivityIndicator color={colors.background} size="small" />
          ) : (
            <>
              <Ionicons name="share-outline" size={18} color={colors.background} />
              <AppText style={styles.ctaText}>{t('awardLeague.share.cta')}</AppText>
            </>
          )}
        </Pressable>
        <AppText variant="caption" muted center>
          {t('insights.share.copyHint')}
        </AppText>
        {failure ? (
          <AppText variant="caption" center style={styles.failure} testID="award-picks-share-failure">
            {failure}
          </AppText>
        ) : null}
      </View>
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  body: {
    alignItems: 'center',
    gap: spacing.md - 4,
    paddingBottom: spacing.md,
  },
  card: {
    width: CARD_WIDTH,
    aspectRatio: CARD_PIXELS.width / CARD_PIXELS.height,
    borderRadius: borderRadius.lg,
    backgroundColor: '#0A0A0F',
    borderWidth: 1,
    borderColor: colors.borderAccent,
    overflow: 'hidden',
    padding: spacing.lg - 4,
    justifyContent: 'space-between',
  },
  watermark: {
    position: 'absolute',
    right: -50,
    top: 30,
    opacity: 0.1,
  },
  content: {
    gap: spacing.xs,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  event: {
    color: colors.accent,
    flexShrink: 1,
  },
  headline: {
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  prompt: {
    color: colors.textSecondary,
  },
  rows: {
    marginTop: spacing.sm,
    gap: spacing.sm - 2,
  },
  row: {
    gap: 1,
  },
  rowLabel: {
    color: colors.textSecondary,
  },
  rowPick: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  more: {
    color: colors.accent,
    marginTop: spacing.xs,
  },
  footer: {
    marginTop: spacing.sm,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 48,
    minWidth: CARD_WIDTH,
    borderRadius: borderRadius.full,
    backgroundColor: colors.accent,
  },
  pressed: {
    opacity: 0.85,
  },
  ctaText: {
    color: colors.background,
    fontWeight: '600',
  },
  failure: {
    color: colors.error,
  },
});
