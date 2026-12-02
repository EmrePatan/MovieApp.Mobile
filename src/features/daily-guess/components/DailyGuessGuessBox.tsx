import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { colors } from '@/theme/colors';
import { borderRadius, spacing } from '@/theme/spacing';
import { glass } from '@/theme/glass';
import { useDailyGuessSearch } from '../hooks/useDailyGuess';
import type { DailyGuessEntry, DailyGuessSearchItem } from '../types';

interface Props {
  guesses: DailyGuessEntry[];
  disabled: boolean;
  lastClue: boolean;
  onGuess: (movieId: string) => void;
  onSkip: () => void;
  /** Asked when the field or its suggestions need to be scrolled clear of the keyboard. */
  onNeedsSpace?: () => void;
}

export function DailyGuessGuessBox({ guesses, disabled, lastClue, onGuess, onSkip, onNeedsSpace }: Props) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [selected, setSelected] = useState<DailyGuessSearchItem | null>(null);
  const search = useDailyGuessSearch(selected ? '' : text);

  const taken = new Set(guesses.map((entry) => entry.movieId).filter(Boolean));
  const suggestions = (search.data ?? []).filter((item) => !taken.has(item.movieId));
  const trimmed = text.trim();
  const showSuggestions = !selected && trimmed.length >= 2 && search.data !== undefined;

  useEffect(() => {
    if (showSuggestions) {
      onNeedsSpace?.();
    }
  }, [showSuggestions, suggestions.length, onNeedsSpace]);

  const choose = (item: DailyGuessSearchItem) => {
    setSelected(item);
    setText(item.year ? `${item.title} (${item.year})` : item.title);
  };

  const submit = () => {
    if (!selected) {
      return;
    }

    onGuess(selected.movieId);
    setSelected(null);
    setText('');
  };

  return (
    <View style={styles.wrap}>
      <AppText variant="bodySmall" style={styles.label}>
        {t('dailyGuess.inputLabel')}
      </AppText>
      {showSuggestions ? (
        <View style={styles.suggestions} accessibilityRole="list">
          {suggestions.length === 0 ? (
            <AppText variant="bodySmall" muted style={styles.suggestionRow}>
              {t('dailyGuess.noResults')}
            </AppText>
          ) : (
            suggestions.map((item) => (
              <Pressable
                key={item.movieId}
                accessibilityRole="button"
                accessibilityLabel={item.year ? `${item.title} (${item.year})` : item.title}
                onPress={() => choose(item)}
                style={({ pressed }) => [styles.suggestionRow, pressed && styles.pressed]}
              >
                <AppText variant="bodySmall" style={styles.suggestionTitle} numberOfLines={1}>
                  {item.title}
                </AppText>
                {item.year ? (
                  <AppText variant="caption" muted>
                    {item.year}
                  </AppText>
                ) : null}
              </Pressable>
            ))
          )}
        </View>
      ) : null}

      <TextInput
        value={text}
        onChangeText={(next) => {
          setSelected(null);
          setText(next);
        }}
        placeholder={t('dailyGuess.inputHint')}
        placeholderTextColor={colors.textMuted}
        style={styles.input}
        autoCorrect={false}
        autoCapitalize="none"
        maxLength={80}
        returnKeyType="done"
        onFocus={onNeedsSpace}
        editable={!disabled}
        accessibilityLabel={t('dailyGuess.inputLabel')}
        testID="daily-guess-input"
      />

      <View style={styles.actions}>
        <AppButton
          title={t('dailyGuess.guess')}
          onPress={submit}
          disabled={disabled || !selected}
        />
        <AppButton
          title={lastClue ? t('dailyGuess.lastClue') : t('dailyGuess.skip')}
          variant="secondary"
          onPress={onSkip}
          disabled={disabled}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  label: {
    fontWeight: '600',
  },
  input: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: glass.hairline,
    backgroundColor: glass.panel,
    color: colors.textPrimary,
    fontSize: 16,
  },
  suggestions: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: glass.hairline,
    backgroundColor: glass.panelElevated,
    overflow: 'hidden',
  },
  suggestionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  suggestionTitle: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
  actions: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
