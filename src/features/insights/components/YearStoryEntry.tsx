import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { spacing } from '@/theme/spacing';

export function YearStoryEntry({ year, onPress }: { year: number; onPress: () => void }) {
  const { t } = useTranslation();
  const title = t('insights.story.entryTitle', { year });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [styles.entry, pressed && styles.pressed]}
      testID="year-story-entry"
    >
      <Ionicons name="albums-outline" size={22} color={colors.accentStrong} />
      <View style={styles.copy}>
        <AppText style={styles.title}>{title}</AppText>
        <AppText variant="caption" muted>
          {t('insights.story.entrySubtitle')}
        </AppText>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.accentStrong} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: glass.accentBorder,
    backgroundColor: glass.accentFill,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: colors.accentStrong,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
