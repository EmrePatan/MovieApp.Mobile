import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { spacing } from '@/theme/spacing';
import { formatInviteCode } from '../invite-code';
import { clearPendingInvite, usePendingInvite } from '../pending-invite-store';

/** On the sign-in screens: the code that is waiting, so nobody wonders if the invite got lost. */
export function PendingInviteBanner() {
  const { t } = useTranslation();
  const pending = usePendingInvite();
  if (!pending) {
    return null;
  }

  return (
    <View style={styles.banner} testID="pending-invite-banner" accessibilityRole="summary">
      <View style={styles.copy}>
        <AppText style={styles.title}>{t('inviteCodes.bannerTitle')}</AppText>
        <AppText style={styles.body}>
          {t('inviteCodes.bannerBody', { code: formatInviteCode(pending.code) })}
        </AppText>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('inviteCodes.bannerRemove')}
        onPress={() => void clearPendingInvite()}
        hitSlop={8}
      >
        <AppText style={styles.remove}>{t('inviteCodes.bannerRemove')}</AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 16,
    backgroundColor: glass.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.accent,
  },
  copy: { flex: 1, gap: 2 },
  title: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  body: { fontSize: 12, lineHeight: 17, color: colors.textSecondary },
  remove: { fontSize: 12, fontWeight: '600', color: colors.accent },
});
