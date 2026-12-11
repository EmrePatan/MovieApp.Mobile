import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  PixelRatio,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { AppBottomSheet } from '@/components/layout/AppBottomSheet';
import { useAuthFonts } from '@/features/auth/useAuthFonts';
import { PRODUCT_METRICS } from '@/features/metrics/product-metric-types';
import { trackProductMetric } from '@/features/metrics/track-product-metric';
import { buildAppDownloadUrl } from '@/features/sharing/app-download-link';
import { copyShareText } from '@/features/sharing/copy-share-text';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import type { InsightsV3Response } from '../types';
import type { YearStoryCardKind } from '../utils/year-story';
import type { WatchGoal } from '@/features/watch-goals/watch-goals';
import { YEAR_STORY_BASE_WIDTH, YearStoryCard } from './YearStoryCard';

/** Instagram story frame, in pixels. */
const STORY_PIXELS = { width: 1080, height: 1920 };
/** Sheet header, progress bar, controls, button, copy hint and safe areas around the card. */
const SHEET_CHROME_HEIGHT = 310;
const MIN_CARD_WIDTH = 200;

/**
 * view-shot reads width/height as points on iOS (it renders at the screen scale) but as raw
 * pixels on Android and web, so only iOS divides by the density.
 */
export function storyCaptureSize(os: string, density: number) {
  const divisor = os === 'ios' ? density : 1;
  return { width: STORY_PIXELS.width / divisor, height: STORY_PIXELS.height / divisor };
}

interface YearStorySheetProps {
  visible: boolean;
  onClose: () => void;
  insights: InsightsV3Response;
  year: number;
  cards: YearStoryCardKind[];
  coverPath?: string | null;
  goal?: WatchGoal | null;
}

export function YearStorySheet({ visible, onClose, year, ...rest }: YearStorySheetProps) {
  const { t } = useTranslation();

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={t('insights.story.sheetTitle', { year })}
      testID="year-story-sheet"
    >
      {/* Mounted with the sheet, so every opening starts on the first card. */}
      <YearStoryPager year={year} {...rest} />
    </AppBottomSheet>
  );
}

function YearStoryPager({
  insights,
  year,
  cards,
  coverPath,
  goal,
}: Omit<YearStorySheetProps, 'visible' | 'onClose'>) {
  useAuthFonts();
  const { t } = useTranslation();
  const window = useWindowDimensions();
  const cardRef = useRef<View>(null);
  const sharing = useRef(false);
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  // A refetch can shorten the list while the sheet is open.
  const current = Math.min(index, cards.length - 1);
  const kind = cards[current];
  const width = Math.max(
    MIN_CARD_WIDTH,
    Math.min(
      YEAR_STORY_BASE_WIDTH,
      window.width - spacing.xl * 2,
      Math.floor(((window.height - SHEET_CHROME_HEIGHT) * 9) / 16),
    ),
  );

  const goTo = useCallback(
    (next: number) => {
      if (sharing.current) {
        return;
      }
      setFailure(null);
      setIndex(Math.max(0, Math.min(cards.length - 1, next)));
    },
    [cards.length],
  );

  const shareMessage = t('insights.story.shareMessage', {
    year,
    url: buildAppDownloadUrl('year'),
  });

  const shareText = useCallback(async () => {
    const result = await Share.share({ message: shareMessage });
    if (result?.action !== Share.dismissedAction) {
      trackProductMetric(PRODUCT_METRICS.yearStoryShared);
    }
  }, [shareMessage]);

  const handleShare = useCallback(async () => {
    // State updates lag a double tap; the ref does not.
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
        ...storyCaptureSize(Platform.OS, PixelRatio.get()),
      });
      if (await Sharing.isAvailableAsync()) {
        // The image share carries no text; the caption waits on the clipboard.
        await copyShareText(shareMessage);
        await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png' });
        // The OS does not report whether the member went through with it, only that the
        // share sheet opened with the image.
        trackProductMetric(PRODUCT_METRICS.yearStoryShared);
        return;
      }
      await shareText();
    } catch (error) {
      if (__DEV__) {
        console.warn('Year story image failed, falling back to text', error);
      }
      const reason = error instanceof Error ? error.message : String(error);
      setFailure(t('extras.shareImageFailed', { reason: reason.slice(0, 140) }));
      try {
        await shareText();
      } catch {
        // User dismissed the sheet or sharing is unavailable.
      }
    } finally {
      sharing.current = false;
      setBusy(false);
    }
  }, [shareMessage, shareText, t]);

  if (!kind) {
    return null;
  }

  const isFirst = current === 0;
  const isLast = current === cards.length - 1;

  return (
    <View style={styles.body}>
      <View style={[styles.progress, { width }]} accessibilityElementsHidden>
        {cards.map((card, position) => (
          <View
            key={card}
            style={[styles.segment, position <= current && styles.segmentActive]}
          />
        ))}
      </View>

      <View style={styles.frame}>
        <View ref={cardRef} collapsable={false}>
          <YearStoryCard
            kind={kind}
            insights={insights}
            year={year}
            width={width}
            coverPath={coverPath}
            goal={goal}
          />
        </View>
        {/* Story-style tap zones, outside the captured view. */}
        <View style={styles.tapZones}>
          <Pressable style={styles.tapBack} onPress={() => goTo(current - 1)} accessible={false} />
          <Pressable style={styles.tapNext} onPress={() => goTo(current + 1)} accessible={false} />
        </View>
      </View>

      <View style={[styles.controls, { width }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('insights.story.previous')}
          accessibilityState={{ disabled: isFirst }}
          disabled={isFirst}
          onPress={() => goTo(current - 1)}
          hitSlop={8}
          style={[styles.arrow, isFirst && styles.disabled]}
          testID="year-story-previous"
        >
          <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
        </Pressable>
        <AppText variant="caption" muted testID="year-story-position">
          {t('insights.story.position', { current: current + 1, total: cards.length })}
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('insights.story.next')}
          accessibilityState={{ disabled: isLast }}
          disabled={isLast}
          onPress={() => goTo(current + 1)}
          hitSlop={8}
          style={[styles.arrow, isLast && styles.disabled]}
          testID="year-story-next"
        >
          <Ionicons name="chevron-forward" size={20} color={colors.textPrimary} />
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('insights.story.cta')}
        onPress={() => void handleShare()}
        disabled={busy}
        style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
        testID="year-story-share"
      >
        {busy ? (
          <ActivityIndicator color={colors.background} size="small" />
        ) : (
          <>
            <Ionicons name="share-outline" size={18} color={colors.background} />
            <AppText style={styles.ctaText}>{t('insights.story.cta')}</AppText>
          </>
        )}
      </Pressable>
      <AppText variant="caption" style={styles.failure} testID="year-story-copy-hint">
        {t('insights.share.copyHint')}
      </AppText>
      {failure ? (
        <AppText variant="caption" style={styles.failure} testID="year-story-failure">
          {failure}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: spacing.sm + 2,
    alignItems: 'center',
    paddingBottom: spacing.md,
  },
  progress: {
    flexDirection: 'row',
    gap: 4,
  },
  segment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(236, 210, 150, 0.25)',
  },
  segmentActive: {
    backgroundColor: colors.accentStrong,
  },
  // The rounded corners live here so the exported image keeps square ones.
  frame: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  tapZones: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
  },
  tapBack: {
    flex: 1,
  },
  tapNext: {
    flex: 2,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  arrow: {
    width: 40,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.3,
  },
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
  ctaText: {
    color: colors.background,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.88,
  },
  failure: {
    color: colors.textMuted,
    textAlign: 'center',
  },
});
