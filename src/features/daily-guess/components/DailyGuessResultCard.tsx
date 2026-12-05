import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { getAppWebBaseUrl } from '@/config/app-web-url';
import { buildCatalogDetailRoute } from '@/features/details/shared/routes';
import { resolveImageUri } from '@/utils/image-url';
import { borderRadius, spacing } from '@/theme/spacing';
import { glass } from '@/theme/glass';
import {
  buildShareText,
  formatCountdown,
  getShareScore,
  secondsUntilLocalMidnight,
} from '../daily-guess-logic';
import type { DailyGuessState, DailyGuessStats } from '../types';
import { DailyGuessShareSheet } from './DailyGuessShareSheet';

interface Props {
  state: DailyGuessState;
  stats: DailyGuessStats;
  /** Called when the player's own midnight passes and a new puzzle is due. */
  onNewDay: () => void;
}

export function DailyGuessResultCard({ state, stats, onNewDay }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const [seconds, setSeconds] = useState(() => secondsUntilLocalMidnight(new Date()));
  const [copied, setCopied] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    const handle = setInterval(() => {
      const left = secondsUntilLocalMidnight(new Date());
      setSeconds(left);
      if (left === 0) {
        onNewDay();
      }
    }, 1000);

    return () => clearInterval(handle);
  }, [onNewDay]);

  const won = state.status === 'won';
  const shareLink = `${getAppWebBaseUrl()}/daily`;
  const shareText = buildShareText(state, {
    headline: t('dailyGuess.shareHeadline', {
      number: state.number,
      score: getShareScore(state),
      max: state.maxGuesses,
    }),
    challenge: t(won ? 'dailyGuess.shareChallengeWon' : 'dailyGuess.shareChallengeLost'),
    url: shareLink,
  });
  const posterUri = resolveImageUri(state.answer?.posterPath);
  const winRate = stats.played ? Math.round((stats.wins / stats.played) * 100) : 0;

  // Avoid expo-clipboard: Dev Clients without a rebuild throw on ExpoClipboard native.
  const webClipboard = globalThis.navigator?.clipboard;
  const copy = async () => {
    await webClipboard?.writeText(shareText);
    setCopied(true);
  };

  return (
    <View style={styles.card} testID="daily-guess-result">
      <AppText variant="title" accessibilityRole="header">
        {won ? t('dailyGuess.won') : t('dailyGuess.lost')}
      </AppText>
      {won ? (
        <AppText variant="bodySmall" muted>
          {t('dailyGuess.wonIn', { n: state.guesses.length, max: state.maxGuesses })}
        </AppText>
      ) : null}

      {state.answer ? (
        <View style={styles.answer}>
          {posterUri ? <Image source={{ uri: posterUri }} style={styles.poster} /> : null}
          <View style={styles.answerCopy}>
            <AppText variant="caption" muted>
              {t('dailyGuess.answerWas')}
            </AppText>
            <AppText variant="body">
              {state.answer.year ? `${state.answer.title} (${state.answer.year})` : state.answer.title}
            </AppText>
            <AppButton
              title={t('dailyGuess.details')}
              variant="secondary"
              onPress={() => {
                const answer = state.answer;
                if (answer) {
                  router.push(buildCatalogDetailRoute(answer.movieId, 'movie'));
                }
              }}
            />
          </View>
        </View>
      ) : null}

      <AppText variant="body" style={styles.preview} selectable testID="daily-guess-share-preview">
        {shareText}
      </AppText>
      <AppButton title={t('dailyGuess.share')} onPress={() => setShareOpen(true)} />
      {webClipboard ? (
        <AppButton
          title={copied ? t('dailyGuess.copied') : t('dailyGuess.copy')}
          variant="secondary"
          onPress={() => void copy()}
        />
      ) : null}
      <DailyGuessShareSheet
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
        state={state}
        stats={stats}
        shareText={shareText}
        linkLabel={shareLink.replace(/^https?:\/\//, '')}
      />

      <View style={styles.stats}>
        {[
          [stats.played, t('dailyGuess.played')],
          [winRate, t('dailyGuess.winRate')],
          [stats.streak, t('dailyGuess.streak')],
          [stats.best, t('dailyGuess.best')],
        ].map(([value, label]) => (
          <View key={String(label)} style={styles.stat}>
            <AppText variant="title">{String(value)}</AppText>
            <AppText variant="caption" muted>
              {String(label)}
            </AppText>
          </View>
        ))}
      </View>

      <AppText variant="caption" muted center>
        {t('dailyGuess.nextIn', { time: formatCountdown(seconds) })}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: glass.panel,
    borderWidth: 1,
    borderColor: glass.hairline,
  },
  answer: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
  },
  poster: {
    width: 72,
    height: 108,
    borderRadius: borderRadius.md,
    backgroundColor: glass.panelElevated,
  },
  answerCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  preview: {
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: glass.hairline,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stat: {
    alignItems: 'center',
    flex: 1,
  },
});
