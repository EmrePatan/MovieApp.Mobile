import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/auth/useAuth';
import { captureAnonymousShareDeepLink } from '@/auth/pending-anonymous-share-deep-link';
import { buildProfileShareRouterPath } from '@/auth/profile-share-deep-link';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { resolvePublicProfileHandle } from '@/features/public-profile/public-profile-api';
import { normalizePublicHandle } from '@/features/public-profile/public-profile-handle';
import { colors } from '@/theme/colors';
import { layout } from '@/theme/layout';
import { spacing } from '@/theme/spacing';

/**
 * Opens a member from a moviecaveapp.com/u/<handle> link. Guests are sent to sign in first and
 * come back here (the link is remembered); members land on the in-app profile.
 */
export default function PublicProfileLinkScreen() {
  const { handle: rawHandle } = useLocalSearchParams<{ handle: string }>();
  const handle = normalizePublicHandle(decodeURIComponent(rawHandle ?? ''));
  const router = useRouter();
  const { t } = useTranslation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const query = useQuery({
    queryKey: ['public-profile', 'resolve', handle],
    queryFn: ({ signal }) => resolvePublicProfileHandle(handle, signal),
    enabled: handle.length > 0 && isAuthenticated,
    retry: false,
    staleTime: 60_000,
  });

  const userId = query.data?.userId;
  useEffect(() => {
    if (isAuthenticated && userId) {
      router.replace(`/(tabs)/(app-shell)/social-profile/${userId}`);
    }
  }, [isAuthenticated, router, userId]);

  const signIn = () => {
    captureAnonymousShareDeepLink(buildProfileShareRouterPath(handle));
    router.push('/(auth)/login');
  };

  const goHome = () => router.replace('/(tabs)/home');

  let body: React.ReactNode;
  if (authLoading || (isAuthenticated && (query.isLoading || userId))) {
    body = <ActivityIndicator color={colors.accent} />;
  } else if (!isAuthenticated) {
    body = (
      <>
        <AppText style={styles.title}>{t('publicProfile.guestTitle')}</AppText>
        <AppText style={styles.body}>{t('publicProfile.guestBody')}</AppText>
        <AppButton title={t('publicProfile.signIn')} onPress={signIn} />
      </>
    );
  } else {
    body = (
      <>
        <AppText style={styles.title}>{t('publicProfile.notFoundTitle')}</AppText>
        <AppText style={styles.body}>{t('publicProfile.notFoundBody')}</AppText>
        <AppButton title={t('publicProfile.goHome')} variant="secondary" onPress={goHome} />
      </>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.center}>{body}</View>
    </SafeAreaView>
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
  title: { fontSize: 20, fontWeight: '700', color: colors.textPrimary, textAlign: 'center' },
  body: { fontSize: 14, lineHeight: 20, color: colors.textMuted, textAlign: 'center' },
});
