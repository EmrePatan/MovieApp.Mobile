import { Text, TextProps, StyleSheet } from 'react-native';
import { authTypography } from '@/features/auth/auth-typography';
import { getUiFormatLocaleTag } from '@/i18n';
import { colors } from '@/theme/colors';
import { typography } from '@/theme/typography';
import { toUpperTextContent } from '@/utils/uppercase';

type TextVariant = 'hero' | 'title' | 'subtitle' | 'body' | 'bodySmall' | 'caption';

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  muted?: boolean;
  center?: boolean;
  /** Brand names keep their own casing in every language ("Mubi" must not become "MUBİ"). */
  brandName?: boolean;
}

const maxFontSizeMultipliers: Record<TextVariant, number> = {
  hero: 1.2,
  title: 1.25,
  subtitle: 1.3,
  body: 1.35,
  bodySmall: 1.35,
  caption: 1.4,
};

export function AppText({
  variant = 'body',
  muted = false,
  center = false,
  style,
  maxFontSizeMultiplier,
  brandName = false,
  children,
  ...props
}: AppTextProps) {
  // iOS uppercases without a locale, so Turkish text is uppercased here instead.
  const turkishUpper =
    !brandName &&
    StyleSheet.flatten(style)?.textTransform === 'uppercase' &&
    getUiFormatLocaleTag().startsWith('tr')
      ? toUpperTextContent(children, 'tr')
      : null;

  return (
    <Text
      accessibilityRole="text"
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? maxFontSizeMultipliers[variant]}
      style={[
        typography[variant],
        variant === 'title' && styles.serifTitle,
        styles.base,
        muted && styles.muted,
        center && styles.center,
        style,
        turkishUpper !== null && styles.preUppercased,
      ]}
      {...props}
    >
      {turkishUpper ?? children}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    color: colors.textPrimary,
  },
  // Page titles use the editorial serif everywhere; the root layout loads the font.
  serifTitle: {
    fontFamily: authTypography.wordmarkSemibold,
    fontWeight: 'normal',
  },
  muted: {
    color: colors.textSecondary,
  },
  center: {
    textAlign: 'center',
  },
  preUppercased: {
    textTransform: 'none',
  },
});
