import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/auth/useAuth';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { isApiError } from '@/api/errors';
import { previewInviteCode } from '@/features/invite-codes/api/invite-codes-api';
import { formatInviteCode, normalizeInviteCode } from '@/features/invite-codes/invite-code';
import { trackInviteInstalledOnce } from '@/features/invite-codes/invite-metrics';
import { savePendingInvite } from '@/features/invite-codes/pending-invite-store';
import { useClaimInvite } from '@/features/invite-codes/useClaimInvite';
import { colors } from '@/theme/colors';
import { layout } from '@/theme/layout';
import { spacing } from '@/theme/spacing';

/**
 * The page behind an invite code (a link, a typed code, or the Play referrer).
 * Guests see who invited them and are sent to sign in; the code is remembered and brought back after.
 * Members land on the room, list or profile. A code that came from the install referrer asks first.
 */
export default function JoinInviteScreen() {
  const params = useLocalSearchParams<{ code: string; src?: string; confirm?: string }>();
  const code = normalizeInviteCode(decodeURIComponent(params.code ?? ''));
  const confirmFirst = params.confirm === '1';
  const router = useRouter();
  const { t } = useTranslation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { claim, claiming, failure } = useClaimInvite();

  const preview = useQuery({
    queryKey: ['invite-code', 'preview', code],
    queryFn: ({ signal }) => previewInviteCode(code!, signal),
    enabled: code !== null,
    retry: false,
    staleTime: 60_000,
  });
  const data = preview.data;

  // A guest keeps the code across sign-up, an app restart and the e-mail verification round trip.
  useEffect(() => {
    if (!code || !data || authLoading || isAuthenticated) {
      return;
    }

    void savePendingInvite(code, params.src === 'typed' ? 'typed' : 'link');
    void trackInviteInstalledOnce(code, data.kind);
  }, [authLoading, code, data, isAuthenticated, params.src]);

  const claimNow = () => {
    if (code) {
      void claim(code);
    }
  };

  // Signed in and opened on purpose (link or typed): no second question.
  useEffect(() => {
    if (code && data && isAuthenticated && !confirmFirst) {
      void claim(code);
    }
  }, [claim, code, confirmFirst, data, isAuthenticated]);

  const goHome = () => router.replace('/(tabs)/home');
  const name = data?.inviterDisplayName?.trim();

  let body: React.ReactNode;
  if (!code) {
    body = <Message title={t('inviteCodes.invalidTitle')} body={t('inviteCodes.invalid')} onHome={goHome} />;
  } else if (authLoading || preview.isLoading || (isAuthenticated && data && !confirmFirst && !failure)) {
    body = <ActivityIndicator color={colors.accent} accessibilityLabel={t('common.loading')} />;
  } else if (preview.isError) {
    const gone = isApiError(preview.error) && preview.error.kind === 'not_found';
    body = (
      <Message
        title={t(gone ? 'inviteCodes.goneTitle' : 'inviteCodes.checkFailedTitle')}
        body={t(gone ? 'inviteCodes.gone' : 'inviteCodes.checkFailed')}
        onHome={goHome}
        onRetry={gone ? undefined : () => void preview.refetch()}
      />
    );
  } else if (data) {
    const failureText = failure ? t(`inviteCodes.claim.${failure}`) : null;
    body = (
      <>
        <AppText style={styles.title} accessibilityRole="header">
          {name ? t('inviteCodes.invitedBy', { name }) : t('inviteCodes.invitedGeneric')}
        </AppText>
        <AppText style={styles.body}>{t(`inviteCodes.about.${data.kind}`)}</AppText>
        <AppText style={styles.code} selectable>
          {formatInviteCode(data.code)}
        </AppText>
        {isAuthenticated ? (
          <AppButton title={t(`inviteCodes.action.${data.kind}`)} onPress={claimNow} loading={claiming} />
        ) : (
          <>
            <AppText style={styles.body}>{t('inviteCodes.signInFirst')}</AppText>
            <AppButton title={t('inviteCodes.signIn')} onPress={() => router.push('/(auth)/login')} />
            <AppButton
              title={t('inviteCodes.createAccount')}
              variant="secondary"
              onPress={() => router.push('/(auth)/register')}
            />
          </>
        )}
        {failureText ? (
          <AppText style={styles.error} accessibilityRole="alert">
            {failureText}
          </AppText>
        ) : null}
      </>
    );
  } else {
    body = <ActivityIndicator color={colors.accent} accessibilityLabel={t('common.loading')} />;
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.center}>{body}</View>
    </SafeAreaView>
  );
}

function Message({
  title,
  body,
  onHome,
  onRetry,
}: {
  title: string;
  body: string;
  onHome: () => void;
  onRetry?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <AppText style={styles.title} accessibilityRole="header">
        {title}
      </AppText>
      <AppText style={styles.body}>{body}</AppText>
      {onRetry ? <AppButton title={t('inviteCodes.retry')} onPress={onRetry} /> : null}
      <AppButton title={t('inviteCodes.goHome')} variant="secondary" onPress={onHome} />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: {
    flex: 1,
    alignItems: 'stretch',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: layout.screenPaddingHorizontal,
  },
  title: { fontSize: 22, fontWeight: '700', color: colors.textPrimary, textAlign: 'center' },
  body: { fontSize: 14, lineHeight: 20, color: colors.textMuted, textAlign: 'center' },
  code: {
    alignSelf: 'center',
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 3,
    color: colors.textPrimary,
  },
  error: { fontSize: 13, lineHeight: 18, color: colors.error, textAlign: 'center' },
});
