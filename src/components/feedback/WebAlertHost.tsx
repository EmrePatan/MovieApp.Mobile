import { Fragment, useEffect, useRef, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type AlertButton,
} from 'react-native';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { GlassSurface } from '@/components/common/GlassSurface';
import { colors } from '@/theme/colors';
import { interaction } from '@/theme/interaction';
import { premiumSheet, premiumSheetChrome } from '@/theme/premium-sheet';
import { borderRadius, spacing } from '@/theme/spacing';
import { webAlertQueue, type WebAlertRequest } from '@/utils/web-alert-polyfill';

/** Below this width the dialog is a bottom sheet; above it, a centered card. */
const COMPACT_MAX_WIDTH = 600;

interface WebAlertDialogProps {
  request: WebAlertRequest;
  onAnswer: (button: AlertButton) => void;
  onDismiss: () => void;
}

/**
 * One `Alert.alert` drawn in the app's own sheet style: title, message and every button at once.
 * Two or more actions are a menu of rows; one action is a confirm button. Destructive buttons are
 * red; the cancel button sits apart at the bottom.
 */
export function WebAlertDialog({ request, onAnswer, onDismiss }: WebAlertDialogProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const compact = width < COMPACT_MAX_WIDTH;
  const focusTarget = useRef<View>(null);

  const cancel = request.buttons.find((button) => button.style === 'cancel');
  const actions = request.buttons.filter((button) => button.style !== 'cancel');
  const isMenu = actions.length >= 2;
  const hasDestructive = actions.some((button) => button.style === 'destructive');
  // Keyboard focus starts on the safe choice: cancel when an action is destructive.
  const focusCancel = Boolean(cancel) && (hasDestructive || actions.length === 0);

  const titleId = `web-alert-title-${request.id}`;
  const messageId = `web-alert-message-${request.id}`;

  useEffect(() => {
    // On web the ref is the DOM node; the modal's focus trap returns focus to the opener on close.
    (focusTarget.current as unknown as { focus?: () => void } | null)?.focus?.();
  }, []);

  const label = (button: AlertButton) => button.text ?? t('common.ok');

  return (
    <View style={[styles.overlay, compact ? styles.overlayCompact : styles.overlayWide]}>
      <Pressable
        testID="web-alert-backdrop"
        accessibilityLabel={t('common.close')}
        focusable={false}
        style={StyleSheet.absoluteFill}
        onPress={onDismiss}
      />
      <View
        testID="web-alert-dialog"
        role="alertdialog"
        aria-modal
        aria-labelledby={titleId}
        aria-describedby={request.message ? messageId : undefined}
        style={[styles.panel, compact ? styles.panelCompact : styles.panelWide]}
      >
        <GlassSurface
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, compact ? styles.glassCompact : styles.glassWide]}
        />
        <View style={styles.header}>
          <AppText variant="subtitle" nativeID={titleId} role="heading" style={styles.title}>
            {request.title}
          </AppText>
          {request.message ? (
            <AppText variant="bodySmall" muted nativeID={messageId} style={styles.message}>
              {request.message}
            </AppText>
          ) : null}
        </View>

        {isMenu ? (
          <View style={styles.optionsGroup}>
            {actions.map((button, index) => {
              const destructive = button.style === 'destructive';
              return (
                <Fragment key={`${index}-${button.text ?? ''}`}>
                  {index > 0 ? <View style={styles.optionDivider} /> : null}
                  <Pressable
                    ref={index === 0 && !focusCancel ? focusTarget : undefined}
                    testID={`web-alert-button-${index}`}
                    accessibilityRole="button"
                    accessibilityLabel={label(button)}
                    onPress={() => onAnswer(button)}
                    style={({ pressed }) => [styles.optionRow, pressed && styles.optionRowPressed]}
                  >
                    <AppText
                      variant="body"
                      style={[styles.optionLabel, destructive && styles.optionLabelDestructive]}
                    >
                      {label(button)}
                    </AppText>
                  </Pressable>
                </Fragment>
              );
            })}
          </View>
        ) : (
          actions.map((button, index) => (
            <AppButton
              key={`${index}-${button.text ?? ''}`}
              ref={!focusCancel ? focusTarget : undefined}
              testID={`web-alert-button-${index}`}
              title={label(button)}
              variant={button.style === 'destructive' ? 'destructive' : 'primary'}
              onPress={() => onAnswer(button)}
            />
          ))
        )}

        {cancel ? (
          <AppButton
            ref={focusCancel ? focusTarget : undefined}
            testID="web-alert-cancel"
            title={cancel.text ?? t('common.cancel')}
            variant={actions.length > 0 ? 'ghost' : 'primary'}
            style={isMenu ? styles.menuCancel : undefined}
            onPress={() => onAnswer(cancel)}
          />
        ) : null}
      </View>
    </View>
  );
}

function WebAlertModal() {
  const current = useSyncExternalStore(
    webAlertQueue.subscribe,
    webAlertQueue.current,
    () => null,
  );

  // Registered after the first commit, so alerts raised earlier use the browser dialogs.
  useEffect(() => webAlertQueue.registerHost(), []);

  if (!current) {
    return null;
  }

  const dismiss = () => webAlertQueue.dismiss(current.id);

  return (
    // RN Web's Modal traps focus, closes on Esc through onRequestClose, and stacks above open sheets.
    <Modal visible transparent animationType="fade" onRequestClose={dismiss}>
      <WebAlertDialog
        key={current.id}
        request={current}
        onAnswer={(button) => webAlertQueue.answer(current.id, button)}
        onDismiss={dismiss}
      />
    </Modal>
  );
}

/**
 * Draws `Alert.alert` on web (see `installWebAlertPolyfill`). Mount once at the root. Renders
 * nothing on iOS and Android, where the native alert stays.
 */
export function WebAlertHost() {
  return Platform.OS === 'web' ? <WebAlertModal /> : null;
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  overlayCompact: {
    justifyContent: 'flex-end',
  },
  overlayWide: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  panel: {
    overflow: 'hidden',
    backgroundColor: premiumSheet.background,
    borderColor: premiumSheet.border,
    gap: spacing.md,
    paddingHorizontal: premiumSheet.contentPaddingH,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  panelCompact: {
    ...StyleSheet.flatten(premiumSheetChrome.sheet),
    backgroundColor: premiumSheet.background,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  panelWide: {
    width: '100%',
    maxWidth: 420,
    borderRadius: premiumSheet.cornerRadius,
    borderWidth: StyleSheet.hairlineWidth,
  },
  glassCompact: {
    borderTopLeftRadius: premiumSheet.cornerRadius,
    borderTopRightRadius: premiumSheet.cornerRadius,
  },
  glassWide: {
    borderRadius: premiumSheet.cornerRadius,
  },
  header: {
    gap: spacing.xs,
  },
  title: {
    color: premiumSheet.textPrimary,
    fontWeight: '700',
  },
  message: {
    color: premiumSheet.textSecondary,
  },
  optionsGroup: {
    backgroundColor: premiumSheet.secondary,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: premiumSheet.rowBorder,
    overflow: 'hidden',
  },
  optionRow: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    minHeight: interaction.touchTarget,
    justifyContent: 'center',
  },
  optionRowPressed: {
    opacity: interaction.pressedOpacity,
    backgroundColor: 'rgba(210, 164, 81, 0.12)',
  },
  optionLabel: {
    color: premiumSheet.textPrimary,
  },
  optionLabelDestructive: {
    color: colors.error,
  },
  optionDivider: {
    height: 1,
    backgroundColor: premiumSheet.border,
    marginHorizontal: spacing.md,
  },
  menuCancel: {
    marginTop: spacing.xs,
  },
});
