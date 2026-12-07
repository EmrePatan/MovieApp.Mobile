import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { InviteShareButton } from '@/features/invite-codes/components/InviteShareButton';
import { roomTokenFromInviteUrl } from '@/features/invite-codes/invite-links';
import { shareInviteMessage } from '../share-invite';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { borderRadius, spacing } from '@/theme/spacing';

/**
 * Sends the invite link with the room's personal code. Many desktop browsers have no share sheet, so
 * when sharing fails the link is shown to be copied by hand instead of the button doing nothing.
 * A link that is not a room link keeps the plain share of the link alone.
 */
export function InviteButton({ url }: { url: string }) {
  const { t } = useTranslation();
  const token = roomTokenFromInviteUrl(url);
  const [failed, setFailed] = useState(false);

  if (token) {
    return (
      <InviteShareButton
        kind="room"
        target={token}
        roomUrl={url}
        label={t('watchTogether.invite')}
        testID="room-invite-button"
      />
    );
  }

  const invite = async () => {
    setFailed(!(await shareInviteMessage(t('watchTogether.shareMessage', { url }))));
  };

  return (
    <View style={styles.wrap}>
      <AppButton title={t('watchTogether.invite')} variant="secondary" onPress={() => void invite()} />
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
