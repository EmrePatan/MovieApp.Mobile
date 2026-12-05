import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { AppText } from '@/components/common/AppText';
import { authTypography } from '@/features/auth/auth-typography';
import { useAuthFonts } from '@/features/auth/useAuthFonts';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { REMOTE_IMAGE_CACHE_POLICY } from '@/utils/cached-image';
import { resolveImageUri } from '@/utils/image-url';

interface RoomHeroProps {
  kicker: string;
  title: string;
  subtitle?: string;
  /** A film poster to blur behind the heading, once there is one to show. */
  backdropPath?: string | null;
  children?: ReactNode;
}

/** The gold-framed heading of the "pick together" screens, matching the shared result card. */
export function RoomHero({ kicker, title, subtitle, backdropPath, children }: RoomHeroProps) {
  useAuthFonts();
  const backdropUri = resolveImageUri(backdropPath, 'w300');

  return (
    <View style={styles.frame}>
      {backdropUri ? (
        <Image
          source={{ uri: backdropUri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          blurRadius={30}
          cachePolicy={REMOTE_IMAGE_CACHE_POLICY}
        />
      ) : null}
      <LinearGradient
        colors={
          backdropUri
            ? ['rgba(14,10,18,0.38)', 'rgba(12,10,16,0.66)', 'rgba(8,8,12,0.9)']
            : ['rgba(212,179,106,0.16)', 'rgba(60,34,52,0.18)', 'rgba(8,8,12,0)']
        }
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.kickerRow}>
        <View style={styles.rule} />
        <AppText style={styles.kicker}>{kicker}</AppText>
        <View style={styles.rule} />
      </View>
      <AppText style={styles.title} accessibilityRole="header">
        {title}
      </AppText>
      {subtitle ? <AppText style={styles.subtitle}>{subtitle}</AppText> : null}
      {children}
    </View>
  );
}

const GOLD_EDGE = 'rgba(236, 210, 150, 0.4)';

const styles = StyleSheet.create({
  frame: {
    alignSelf: 'stretch',
    overflow: 'hidden',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: GOLD_EDGE,
    backgroundColor: '#120E16',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.sm,
  },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: GOLD_EDGE },
  kicker: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
    color: colors.accentStrong,
  },
  title: {
    fontFamily: authTypography.wordmarkSemibold,
    fontSize: 26,
    lineHeight: 34,
    textAlign: 'center',
    color: colors.textPrimary,
  },
  subtitle: { fontSize: 14, lineHeight: 21, textAlign: 'center', color: colors.textSecondary },
});
