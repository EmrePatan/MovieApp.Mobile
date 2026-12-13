import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@/theme/colors';

interface DesktopArrowButtonProps {
  direction: 'previous' | 'next';
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

export function DesktopArrowButton({ direction, onPress, style }: DesktopArrowButtonProps) {
  const { t } = useTranslation();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(direction === 'previous' ? 'common.previous' : 'common.next')}
      onPress={onPress}
      style={[styles.button, direction === 'previous' ? styles.previous : styles.next, style]}
    >
      <Ionicons
        name={direction === 'previous' ? 'chevron-back' : 'chevron-forward'}
        size={22}
        color={colors.textPrimary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    top: '50%',
    marginTop: -22,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(12, 12, 16, 0.86)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    zIndex: 3,
  },
  previous: {
    left: 8,
  },
  next: {
    right: 8,
  },
});
