import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { shareInviteMessage } from '../share-invite';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { borderRadius, spacing } from '@/theme/spacing';

/**
 * Sends the invite link. Many desktop browsers have no share sheet, so when sharing fails the link
 * is shown to be copied by hand instead of the button doing nothing.
 */
export function InviteButton({ url }: { url: string }) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);

  const invite = async () => {
    setFailed(!(await shareInviteMessage(t('watchTogether.shareMessage', { url }))));
  };

  return (
    <View style={styles.wrap}>
      <AppButton
        title={t('watchTogether.invite')}
        variant="secondary"
        onPress={() => void invite()}
      />
      {failed ? (
        <View style={styles.fallback} accessibilityRole="alert">
          <AppText variant="caption" muted>
            {t('watchTogether.inviteFallback')}
          </AppText>
          <AppText variant="bodySmall" selectable style={styles.link}>
            {url}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  fallback: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: glass.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
  },
  link: { color: colors.accentStrong },
});
