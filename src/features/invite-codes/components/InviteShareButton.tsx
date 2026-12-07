import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { glass } from '@/theme/glass';
import { colors } from '@/theme/colors';
import { borderRadius, spacing } from '@/theme/spacing';
import type { InviteKind } from '../invite-code';
import { useInviteShare, type InviteShareResult } from '../useInviteShare';

interface InviteShareButtonProps {
  kind: InviteKind;
  /** Room token or watchlist id. */
  target: string | null;
  roomUrl?: string | null;
  label: string;
  variant?: 'primary' | 'secondary' | 'ghost';
  testID?: string;
}

/**
 * Makes the personal code of an invite and opens the share sheet. Without a share sheet (many desktop
 * browsers) the link and the code are shown to copy by hand; a failed code shows a plain error line.
 */
export function InviteShareButton({
  kind,
  target,
  roomUrl,
  label,
  variant = 'secondary',
  testID,
}: InviteShareButtonProps) {
  const { t } = useTranslation();
  const { share, busy } = useInviteShare(kind);
  const [result, setResult] = useState<InviteShareResult | null>(null);

  return (
    <View style={styles.wrap}>
      <AppButton
        title={label}
        variant={variant}
        loading={busy}
        testID={testID}
        onPress={() => void share({ target, roomUrl }).then(setResult)}
      />
      {result?.status === 'failed' ? (
        <AppText variant="caption" style={styles.error} accessibilityRole="alert">
          {t('inviteCodes.shareFailed')}
        </AppText>
      ) : null}
      {result?.status === 'manual' ? (
        <View style={styles.fallback} accessibilityRole="alert">
          <AppText variant="caption" muted>
            {t('inviteCodes.manualHint')}
          </AppText>
          <AppText variant="bodySmall" selectable style={styles.link}>
            {result.link}
          </AppText>
          {result.code ? (
            <AppText variant="bodySmall" selectable style={styles.link}>
              {result.code}
            </AppText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  error: { color: colors.error },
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
