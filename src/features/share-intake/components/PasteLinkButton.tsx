import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { FeedbackMessage } from '@/components/feedback/FeedbackMessage';
import { spacing } from '@/theme/spacing';
import { SHARE_INTAKE_ROUTE } from '../share-intake-route';
import { normalizeShareText } from '../share-text';

/** Reads the clipboard only when pressed, then opens the share intake screen with that text. */
export function PasteLinkButton() {
  const { t } = useTranslation();
  const router = useRouter();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handlePress = async () => {
    setFeedback(null);
    setBusy(true);
    try {
      // Optional native module: a dev client built without ExpoClipboard throws on load.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Clipboard = require('expo-clipboard') as { getStringAsync: () => Promise<string> };
      const text = normalizeShareText(await Clipboard.getStringAsync());
      if (!text) {
        setFeedback(t('shareIntake.pasteEmpty'));
        return;
      }

      router.push({ pathname: SHARE_INTAKE_ROUTE, params: { text } });
    } catch {
      setFeedback(t('shareIntake.pasteFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <AppText variant="caption" muted>
        {t('shareIntake.pasteHint')}
      </AppText>
      <AppButton
        title={t('shareIntake.pasteButton')}
        variant="secondary"
        loading={busy}
        onPress={() => void handlePress()}
        testID="paste-link-button"
      />
      <FeedbackMessage message={feedback} tone="info" onDismiss={() => setFeedback(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
});
