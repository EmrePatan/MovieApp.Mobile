import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, Share, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { AppBottomSheet } from '@/components/layout/AppBottomSheet';
import { authTypography } from '@/features/auth/auth-typography';
import { useAuthFonts } from '@/features/auth/useAuthFonts';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { getShareScore } from '../daily-guess-logic';
import { shareImageOnWeb, shareTextOnWeb } from '../share-image-web';
import type { DailyGuessState, DailyGuessStats } from '../types';

const SQUARE_COLORS = {
  wrong: '#e5484d',
  skipped: '#8b8b99',
  correct: '#30a46c',
  unused: 'rgba(255,255,255,0.14)',
} as const;

const SCENE_URI_PREFIX = 'data:image/jpeg;base64,';
const PLAIN_BACKGROUND = ['#1b1424', '#120e16', '#0a0a0f'] as const;
// See-through enough to show the scene, dark enough to keep the text readable over a bright one.
const BACKDROP_SHADE = [
  'rgba(27,20,36,0.72)',
  'rgba(18,14,22,0.55)',
  'rgba(10,10,15,0.85)',
] as const;

interface Props {
  visible: boolean;
  onClose: () => void;
  state: DailyGuessState;
  stats: DailyGuessStats;
  /** Plain text used when the picture cannot be made or shared. */
  shareText: string;
  /** Host and path printed on the card, e.g. "moviecaveapp.com/daily". */
  linkLabel: string;
}

/**
 * A poster-sized result card. It carries the score, the coloured squares and a challenge to friends,
 * but never the film's title, so it is safe to post. The only artwork is the heavily blurred opening
 * scene every player starts with. The visible view is captured to a PNG for the share sheet;
 * if the capture modules are missing (older dev client) the text result is shared instead.
 */
export function DailyGuessShareSheet({ visible, onClose, state, stats, shareText, linkLabel }: Props) {
  useAuthFonts();
  const { t } = useTranslation();
  const cardRef = useRef<View>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const won = state.status === 'won';
  const score = getShareScore(state);
  // Stage 1 only: the later, clearer scene could give the answer away to whoever sees the post.
  const scene = state.clues.find((clue) => clue.kind === 'scene' && clue.stage === 1)?.imageDataUri;
  const backdrop = scene?.startsWith(SCENE_URI_PREFIX) ? scene : null;

  const shareAsText = useCallback(async () => {
    if (Platform.OS === 'web') {
      await shareTextOnWeb(shareText);
      return;
    }

    await Share.share({ message: shareText });
  }, [shareText]);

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
      if (Platform.OS === 'web') {
        await shareImageOnWeb(uri, shareText);
        return;
      }

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png' });
        return;
      }

      await shareAsText();
    } catch (error) {
      if (__DEV__) {
        console.warn('Daily guess share image failed, falling back to text', error);
      }

      const reason = error instanceof Error ? error.message : String(error);
      setFailure(t('extras.shareImageFailed', { reason: reason.slice(0, 140) }));
      try {
        await shareAsText();
      } catch {
        // The player dismissed the sheet or sharing is unavailable.
      }
    } finally {
      setBusy(false);
    }
  }, [busy, shareAsText, shareText, t]);

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={t('dailyGuess.share')}
      testID="daily-guess-share-sheet"
    >
      <View style={styles.body}>
        <View ref={cardRef} collapsable={false} style={styles.card}>
          {backdrop ? (
            <Image
              source={{ uri: backdrop }}
              style={styles.backdrop}
              resizeMode="cover"
              fadeDuration={0}
              testID="daily-guess-share-backdrop"
            />
          ) : null}
          <LinearGradient
            colors={backdrop ? BACKDROP_SHADE : PLAIN_BACKGROUND}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.top}>
            <AppText variant="caption" style={styles.brand}>
              MOVIE CAVE
            </AppText>
            <View style={styles.rule} />
          </View>

          <View style={styles.middle}>
            <AppText variant="caption" style={styles.kicker}>
              {t('dailyGuess.title')} · {t('dailyGuess.number', { n: state.number })}
            </AppText>
            <AppText style={[styles.score, !won && styles.scoreLost]}>
              {won ? `${score}/${state.maxGuesses}` : `X/${state.maxGuesses}`}
            </AppText>
            <View style={styles.squares}>
              {Array.from({ length: state.maxGuesses }, (_, index) => {
                const entry = state.guesses[index];
                return (
                  <View
                    key={index}
                    style={[
                      styles.square,
                      { backgroundColor: entry ? SQUARE_COLORS[entry.result] : SQUARE_COLORS.unused },
                    ]}
                  />
                );
              })}
            </View>
            <AppText variant="bodySmall" style={styles.headline}>
              {won ? t('dailyGuess.shareChallengeWon') : t('dailyGuess.shareChallengeLost')}
            </AppText>
          </View>

          <View style={styles.bottom}>
            {stats.streak > 1 ? (
              <View style={styles.streakRow}>
                <Ionicons name="flame" size={16} color={colors.accentStrong} />
                <AppText style={styles.streak}>
                  {t('dailyGuess.streak')} {stats.streak}
                </AppText>
              </View>
            ) : null}
            <AppText variant="caption" style={styles.link}>
              {linkLabel}
            </AppText>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('dailyGuess.share')}
          onPress={() => void handleShare()}
          disabled={busy}
          style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
          testID="daily-guess-share-cta"
        >
          {busy ? (
            <ActivityIndicator color={colors.background} size="small" />
          ) : (
            <>
              <Ionicons name="share-outline" size={18} color={colors.background} />
              <AppText style={styles.ctaText}>{t('dailyGuess.share')}</AppText>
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
  body: {
    gap: spacing.md,
    alignItems: 'center',
    paddingBottom: spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 300,
    aspectRatio: 3 / 5,
    borderRadius: 28,
    overflow: 'hidden',
    padding: spacing.lg,
    justifyContent: 'space-between',
    backgroundColor: '#120E16',
    borderWidth: 1,
    borderColor: 'rgba(236, 210, 150, 0.45)',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  top: {
    gap: spacing.sm,
  },
  brand: {
    color: colors.accentStrong,
    letterSpacing: 2.4,
    fontWeight: '700',
  },
  rule: {
    height: 1,
    backgroundColor: 'rgba(236, 210, 150, 0.4)',
  },
  middle: {
    alignItems: 'center',
    gap: spacing.md,
  },
  kicker: {
    color: colors.textSecondary,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  score: {
    color: colors.accentStrong,
    fontFamily: authTypography.wordmarkSemibold,
    fontSize: 64,
    lineHeight: 72,
    textAlign: 'center',
  },
  scoreLost: {
    color: colors.textSecondary,
  },
  squares: {
    flexDirection: 'row',
    gap: 8,
  },
  square: {
    width: 30,
    height: 30,
    borderRadius: 7,
  },
  headline: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  bottom: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  streak: {
    color: colors.accentStrong,
    fontWeight: '700',
  },
  link: {
    color: colors.textMuted,
    letterSpacing: 1,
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
