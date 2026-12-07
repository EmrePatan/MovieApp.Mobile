import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { layout } from '@/theme/layout';
import { spacing } from '@/theme/spacing';
import { formatInviteCodeInput, normalizeInviteCode } from '../invite-code';

/**
 * "I have an invite code": the person types the code from a message. It is never read from the
 * clipboard. A good-looking code opens the join screen, which asks the server what it is for.
 */
export function InviteCodeEntry() {
  const { t } = useTranslation();
  const router = useRouter();
  const [value, setValue] = useState('');
  const [invalid, setInvalid] = useState(false);

  const submit = () => {
    const code = normalizeInviteCode(value);
    if (!code) {
      setInvalid(true);
      return;
    }

    router.push({ pathname: '/join/[code]', params: { code, src: 'typed' } });
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.content}>
        <AppText style={styles.title} accessibilityRole="header">
          {t('inviteCodes.entryTitle')}
        </AppText>
        <AppText style={styles.body}>{t('inviteCodes.entryHint')}</AppText>
        <TextInput
          value={value}
          onChangeText={(text) => {
            setInvalid(false);
            setValue(formatInviteCodeInput(text));
          }}
          placeholder={t('inviteCodes.placeholder')}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={t('inviteCodes.entryTitle')}
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          maxLength={9}
          returnKeyType="go"
          onSubmitEditing={submit}
          style={[styles.input, invalid ? styles.inputError : null]}
          testID="invite-code-input"
        />
        {invalid ? (
          <AppText style={styles.error} accessibilityRole="alert">
            {t('inviteCodes.invalid')}
          </AppText>
        ) : null}
        <AppButton title={t('common.continue')} onPress={submit} disabled={value.length === 0} testID="invite-code-submit" />
        <AppButton title={t('common.cancel')} variant="ghost" onPress={() => router.back()} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: layout.screenPaddingHorizontal,
  },
  title: { fontSize: 22, fontWeight: '700', color: colors.textPrimary, textAlign: 'center' },
  body: { fontSize: 14, lineHeight: 20, color: colors.textMuted, textAlign: 'center' },
  input: {
    minHeight: 52,
    paddingHorizontal: spacing.md,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
    backgroundColor: glass.panel,
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 3,
    textAlign: 'center',
  },
  inputError: { borderColor: colors.error },
  error: { fontSize: 13, lineHeight: 18, color: colors.error, textAlign: 'center' },
});
