import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, PixelRatio, Platform, Pressable, Share, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { AppBottomSheet } from '@/components/layout/AppBottomSheet';
import { buildAppDownloadUrl, formatAppDownloadAddress } from '@/features/sharing/app-download-link';
import { copyShareText } from '@/features/sharing/copy-share-text';
import { colors } from '@/theme/colors';
import { borderRadius, spacing } from '@/theme/spacing';
import { buildResultShareText, topPercent } from '../award-league-logic';
import type { AwardMyResult } from '../types';

/** 4:5 feed frame, in pixels. */
const CARD_PIXELS = { width: 1080, height: 1350 };
const CARD_WIDTH = 300;

/** view-shot reads the size as points on iOS and as pixels elsewhere. */
export function resultCaptureSize(os: string, density: number) {
  const divisor = os === 'ios' ? density : 1;
  return { width: CARD_PIXELS.width / divisor, height: CARD_PIXELS.height / divisor };
}

interface AwardResultShareSheetProps {
  visible: boolean;
  onClose: () => void;
  eventName: string;
  categoryCount: number;
  result: AwardMyResult;
}

export function AwardResultShareSheet({ visible, onClose, eventName, categoryCount, result }: AwardResultShareSheetProps) {
  const { t } = useTranslation();
  const cardRef = useRef<View>(null);
  const sharing = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const message = buildResultShareText(t, eventName, result, categoryCount, buildAppDownloadUrl('awards'));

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
    <AppBottomSheet visible={visible} onClose={onClose} title={t('awardLeague.share.title')} testID="award-share-sheet">
      <View style={styles.body}>
        <View ref={cardRef} collapsable={false} style={styles.card} testID="award-share-card">
          <Ionicons name="trophy" size={36} color={colors.accent} />
          <AppText variant="subtitle" center style={styles.event}>
            {eventName}
          </AppText>
          <AppText variant="hero" center style={styles.big}>
            {`${result.correctCount}/${categoryCount}`}
          </AppText>
          <AppText variant="bodySmall" center muted>
            {t('awardLeague.share.correctLabel')}
          </AppText>
          <View style={styles.stats}>
            <AppText variant="subtitle" style={styles.accent}>
              {t('awardLeague.top', { percent: topPercent(result) })}
            </AppText>
            <AppText variant="bodySmall" muted>
              {t('awardLeague.rankOf', { rank: result.rank, count: result.playerCount })}
            </AppText>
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
          testID="award-share-button"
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
          <AppText variant="caption" center style={styles.failure} testID="award-share-failure">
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
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.sm,
  },
  event: {
    color: colors.textPrimary,
  },
  big: {
    color: colors.accent,
    fontSize: 56,
    lineHeight: 64,
  },
  stats: {
    alignItems: 'center',
    gap: 2,
    marginTop: spacing.sm,
  },
  accent: {
    color: colors.accent,
  },
  footer: {
    marginTop: spacing.md,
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
