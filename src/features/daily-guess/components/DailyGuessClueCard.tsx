import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { getCurrentUiLanguage } from '@/i18n';
import { countryName, languageName } from '../daily-guess-names';
import { colors } from '@/theme/colors';
import { borderRadius, spacing } from '@/theme/spacing';
import { glass } from '@/theme/glass';
import type { DailyGuessClue } from '../types';

const SCENE_URI_PREFIX = 'data:image/jpeg;base64,';

interface Props {
  clue: DailyGuessClue;
  newest: boolean;
}

export function DailyGuessClueCard({ clue, newest }: Props) {
  const { t } = useTranslation();

  return (
    <View
      style={[styles.card, newest && styles.newest]}
      accessibilityLabel={t('dailyGuess.clue', { n: clue.stage })}
    >
      <AppText variant="caption" muted>
        {t('dailyGuess.clue', { n: clue.stage })}
      </AppText>
      <ClueBody clue={clue} />
    </View>
  );
}

function ClueBody({ clue }: { clue: DailyGuessClue }) {
  const { t } = useTranslation();

  switch (clue.kind) {
    case 'scene':
      // Only the server-made picture is ever shown; anything else is treated as missing.
      return clue.imageDataUri?.startsWith(SCENE_URI_PREFIX) ? (
        <Image
          source={{ uri: clue.imageDataUri }}
          style={styles.scene}
          resizeMode="cover"
          accessibilityRole="image"
          accessibilityLabel={t('dailyGuess.sceneAlt')}
        />
      ) : (
        <AppText variant="bodySmall" muted center style={styles.missing}>
          {t('dailyGuess.sceneMissing')}
        </AppText>
      );
    case 'genres': {
      const parts = [...(clue.values ?? [])];
      if (clue.number) {
        parts.push(t('dailyGuess.decade', { decade: clue.number }));
      }

      return <AppText variant="body">{parts.join(' · ')}</AppText>;
    }
    case 'facts': {
      const facts: string[] = [];
      if (clue.countryCode) {
        facts.push(countryName(clue.countryCode, getCurrentUiLanguage()));
      }

      if (clue.languageCode) {
        facts.push(languageName(clue.languageCode, getCurrentUiLanguage()));
      }

      if (clue.number) {
        facts.push(t('dailyGuess.minutes', { n: clue.number }));
      }

      const directors = clue.values ?? [];

      return (
        <View style={styles.plot}>
          {directors.length > 0 ? (
            <AppText variant="body">
              {t('dailyGuess.directedBy', { names: directors.join(', ') })}
            </AppText>
          ) : null}
          <AppText variant={directors.length > 0 ? 'bodySmall' : 'body'} muted={directors.length > 0}>
            {facts.join(' · ')}
          </AppText>
        </View>
      );
    }
    case 'cast':
      return <AppText variant="body">{(clue.values ?? []).join(', ')}</AppText>;
    case 'plot':
      return (
        <View style={styles.plot}>
          {clue.text ? <AppText variant="body">{clue.text}</AppText> : null}
          {clue.number ? (
            <AppText variant="bodySmall" muted>
              {clue.number}
            </AppText>
          ) : null}
        </View>
      );
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: glass.panel,
    borderWidth: 1,
    borderColor: glass.hairline,
  },
  newest: {
    borderColor: colors.accent,
  },
  scene: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: borderRadius.md,
    backgroundColor: glass.panelElevated,
  },
  missing: {
    paddingVertical: spacing.xl,
  },
  plot: {
    gap: spacing.xs,
  },
});
