import { useCallback, useEffect, useRef } from 'react';
import { ActivityIndicator, Keyboard, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DesktopColumn } from '@/components/layout/DesktopColumn';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { ErrorView } from '@/components/common/ErrorView';
import { DetailBackButton } from '@/features/details/shared/components/DetailScreenScaffold';
import { DailyGuessClueCard } from '@/features/daily-guess/components/DailyGuessClueCard';
import { DailyGuessGuessBox } from '@/features/daily-guess/components/DailyGuessGuessBox';
import { DailyGuessResultCard } from '@/features/daily-guess/components/DailyGuessResultCard';
import { describeDailyGuessError } from '@/features/daily-guess/daily-guess-errors';
import { useDailyGuess } from '@/features/daily-guess/hooks/useDailyGuess';
import { colors } from '@/theme/colors';
import { borderRadius, spacing } from '@/theme/spacing';
import { glass } from '@/theme/glass';

const SLOT_COLORS = {
  wrong: '#e5484d',
  skipped: '#8b8b99',
  correct: '#30a46c',
} as const;

export default function DailyGuessScreen() {
  const { t } = useTranslation();
  const game = useDailyGuess();
  const { state, reload, refreshDate } = game;
  const finished = state !== null && state.status !== 'inProgress';
  const scrollRef = useRef<ScrollView>(null);

  // The field sits below the clues, so bring it (and its suggestions) above the keyboard.
  const scrollToGuessBox = useCallback(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
  }, []);

  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', scrollToGuessBox);
    return () => subscription.remove();
  }, [scrollToGuessBox]);

  // The device's own midnight passed with the screen open: switch to the new date label.
  const handleNewDay = refreshDate;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <DesktopColumn>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View style={styles.header}>
          <DetailBackButton />
          <AppText variant="title" accessibilityRole="header">
            {t('dailyGuess.title')}
          </AppText>
          <AppText variant="bodySmall" muted>
            {state ? t('dailyGuess.number', { n: state.number }) : t('dailyGuess.subtitle')}
          </AppText>
        </View>

        {game.isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.accent} />
          </View>
        ) : null}

        {!game.isLoading && !state ? (
          <View style={styles.center}>
            <ErrorView
              message={describeDailyGuessError(game.loadError, t)}
              onRetry={reload}
              retryLabel={t('common.tryAgain')}
            />
          </View>
        ) : null}

        {state ? (
          <View style={styles.body}>
            <View style={styles.slots} accessibilityLabel={`${state.guesses.length} / ${state.maxGuesses}`}>
              {Array.from({ length: state.maxGuesses }, (_, index) => {
                const entry = state.guesses[index];
                const current = !entry && !finished && index === state.guesses.length;
                return (
                  <View
                    key={index}
                    style={[
                      styles.slot,
                      entry && { backgroundColor: SLOT_COLORS[entry.result] },
                      current && styles.slotCurrent,
                    ]}
                  />
                );
              })}
            </View>

            {state.clues.map((clue, index) => (
              <DailyGuessClueCard
                key={clue.stage}
                clue={clue}
                newest={!finished && index === state.clues.length - 1}
              />
            ))}

            {game.actionError ? (
              <AppText variant="bodySmall" style={styles.error} accessibilityRole="alert">
                {describeDailyGuessError(game.actionError, t)}
              </AppText>
            ) : null}

            {finished ? (
              <DailyGuessResultCard state={state} stats={game.stats} onNewDay={handleNewDay} />
            ) : (
              <DailyGuessGuessBox
                guesses={state.guesses}
                disabled={game.isSubmitting}
                onNeedsSpace={scrollToGuessBox}
                lastClue={state.guesses.length >= state.maxGuesses - 1}
                onGuess={(movieId) => {
                  game.clearActionError();
                  game.submitGuess(movieId);
                }}
                onSkip={() => {
                  game.clearActionError();
                  game.skip();
                }}
              />
            )}

            {state.guesses.length > 0 ? (
              <View style={styles.past}>
                {state.guesses.map((entry, index) => (
                  <AppText key={index} variant="bodySmall" muted={entry.result === 'skipped'}>
                    {entry.result === 'skipped'
                      ? `— ${t('dailyGuess.skip')}`
                      : `${entry.result === 'correct' ? '✓' : '✕'} ${entry.title ?? ''}${
                          entry.year ? ` (${entry.year})` : ''
                        }`}
                  </AppText>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
      </DesktopColumn>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  header: {
    paddingHorizontal: spacing.lg,
    gap: spacing.xs,
  },
  center: {
    paddingHorizontal: spacing.lg,
    minHeight: 240,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  slots: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  slot: {
    flex: 1,
    height: 10,
    borderRadius: borderRadius.full,
    backgroundColor: glass.panelElevated,
  },
  slotCurrent: {
    borderWidth: 1,
    borderColor: colors.accent,
  },
  error: {
    color: colors.error,
  },
  past: {
    gap: spacing.xs,
  },
});
