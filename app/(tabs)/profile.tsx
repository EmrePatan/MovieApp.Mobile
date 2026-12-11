import { useCallback } from 'react';
import { Alert, ScrollView, Share, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import { createIosRefreshControl } from '@/components/refresh/createIosRefreshControl';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/api/errors';
import { useAuth } from '@/auth/useAuth';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { ErrorView } from '@/components/common/ErrorView';
import { Screen } from '@/components/common/Screen';
import { DetailBackButton } from '@/features/details/shared/components/DetailScreenScaffold';
import {
  buildPublicProfileShareMessage,
  buildPublicProfileUrl,
} from '@/features/public-profile/build-public-profile-share';
import { usePublicProfileSettings } from '@/features/public-profile/usePublicProfileSettings';
import { ProfileHero } from '@/features/profile/components/ProfileHero';
import { ProfileMenuRow, ProfileSection } from '@/features/profile/components/ProfileSection';
import { useLocalePreference } from '@/features/locale/hooks/useLocalePreference';
import { useRegionalPreference } from '@/features/regions/hooks/useRegionalPreference';
import { getRegionLabel } from '@/features/regions/region-options';
import { getLanguageLabel } from '@/i18n/locale-tags';
import { useCurrentProfile } from '@/features/profile/hooks/useCurrentProfile';
import { useInviteShare } from '@/features/invite-codes/useInviteShare';
import { layout } from '@/theme/layout';
import { spacing } from '@/theme/spacing';

export default function ProfileScreen() {
  const router = useRouter();
  const followMe = useInviteShare('profile');
  const { t } = useTranslation();
  const { logout } = useAuth();
  const profileQuery = useCurrentProfile();
  const { region: userRegion } = useRegionalPreference();
  const { language } = useLocalePreference();

  const profile = profileQuery.data;
  const isRefreshing = profileQuery.isRefetching && !profileQuery.isLoading;

  const handleRefresh = useCallback(() => {
    void profileQuery.refetch();
  }, [profileQuery]);

  const handleLogout = useCallback(() => {
    void logout();
  }, [logout]);

  // The share row exists only while the member's public web page is switched on.
  const publicProfile = usePublicProfileSettings().data;
  const publicProfileHandle = publicProfile?.enabled ? publicProfile.handle : null;
  const handleSharePublicProfile = useCallback(() => {
    if (!publicProfileHandle) return;
    const url = buildPublicProfileUrl(publicProfileHandle);
    Share.share({ message: buildPublicProfileShareMessage(url, t), title: t('publicProfile.title') }).catch(
      () => undefined,
    );
  }, [publicProfileHandle, t]);

  const goBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    }
  }, [router]);

  // Right swipe anywhere on the settings hub returns to the previous screen.
  const swipeBackGesture = Gesture.Pan()
    .activeOffsetX(24)
    .failOffsetY([-16, 16])
    .onEnd((event) => {
      if (event.translationX > 90 && event.velocityX > 300) {
        runOnJS(goBack)();
      }
    });

  if (profileQuery.isLoading && !profile) {
    return (
      <Screen>
        <View style={styles.loadingContainer}>
          <AppText variant="bodySmall" muted>
            {t('profile.loadingProfile')}
          </AppText>
        </View>
      </Screen>
    );
  }

  if (profileQuery.isError && !profile) {
    const message = isApiError(profileQuery.error)
      ? profileQuery.error.userMessage
      : t('profile.loadProfileError');

    return (
      <Screen>
        <View style={styles.errorContainer}>
          <ErrorView message={message} onRetry={() => void profileQuery.refetch()} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen padded={false}>
      <GestureDetector gesture={swipeBackGesture}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={createIosRefreshControl({
          refreshing: isRefreshing,
          onRefresh: handleRefresh,
        })}
      >
        <DetailBackButton />
        {profile ? <ProfileHero profile={profile} /> : null}

        <ProfileSection title={t('profile.preferences')}>
          <ProfileMenuRow
            label={t('extras.languageRegion')}
            subtitle={t('extras.languageRegionSubtitle', {
              language: getLanguageLabel(language, language),
              region: getRegionLabel(userRegion),
            })}
            onPress={() => router.push('/profile/language')}
          />
          <ProfileMenuRow
            label={t('extras.myPlatformsTitle')}
            subtitle={t('extras.myPlatformsSubtitle')}
            onPress={() => router.push('/profile/platforms')}
          />
          <ProfileMenuRow
            label={t('extras.notificationPrefsTitle')}
            subtitle={t('extras.notificationPrefsSubtitle')}
            onPress={() => router.push('/profile/notifications')}
          />
          <ProfileMenuRow
            label={t('extras.connectionsTitle')}
            subtitle={t('extras.connectionsSubtitle')}
            onPress={() => router.push('/profile/connections')}
          />
        </ProfileSection>

        <ProfileSection title={t('extras.libraryActivity')}>
          <ProfileMenuRow
            label={t('libraryImport.title')}
            subtitle={t('libraryImport.menuSubtitle')}
            onPress={() => router.push('/profile/import')}
          />
          <ProfileMenuRow
            label={t('extras.watchHistoryTitle')}
            subtitle={t('extras.watchHistorySubtitle')}
            onPress={() => router.push('/profile/history')}
          />
          <ProfileMenuRow
            label={t('watchGoals.profileRow')}
            subtitle={t('watchGoals.profileRowSubtitle')}
            onPress={() => router.push('/profile/watch-goal')}
          />
        </ProfileSection>

        <ProfileSection title={t('inviteCodes.profileSection')}>
          <ProfileMenuRow
            label={t('inviteCodes.followMeTitle')}
            subtitle={t('inviteCodes.followMeSubtitle')}
            onPress={() =>
              void followMe.share({ target: null }).then((result) => {
                if (result.status === 'failed') {
                  Alert.alert(t('inviteCodes.shareFailed'));
                } else if (result.status === 'manual') {
                  Alert.alert(t('inviteCodes.manualHint'), `${result.link}\n${result.code}`);
                }
              })
            }
          />
          <ProfileMenuRow
            label={t('inviteCodes.haveCode')}
            subtitle={t('inviteCodes.haveCodeSubtitle')}
            onPress={() => router.push('/invite-code')}
          />
        </ProfileSection>

        <ProfileSection title={t('profile.app')}>
          <ProfileMenuRow
            label={t('profile.about')}
            subtitle={t('profile.aboutMenuSubtitle')}
            onPress={() => router.push('/profile/about')}
          />
        </ProfileSection>

        <ProfileSection title={t('profile.account')}>
          <ProfileMenuRow
            label={t('social.managePrivacy')}
            subtitle={t('social.privacyDescription')}
            onPress={() => router.push('/profile/privacy')}
          />
          {publicProfileHandle ? (
            <ProfileMenuRow
              label={t('publicProfile.shareLink')}
              subtitle={buildPublicProfileUrl(publicProfileHandle).replace(/^https?:\/\//, '')}
              onPress={handleSharePublicProfile}
            />
          ) : null}
          <ProfileMenuRow
            label={t('profile.signInSecurityTitle')}
            subtitle={t('profile.signInSecurityMenuSubtitle')}
            onPress={() => router.push('/profile/security')}
          />
        </ProfileSection>

        <ProfileSection>
          <ProfileMenuRow
            label={t('profile.deleteAccount')}
            destructive
            onPress={() => router.push('/profile/delete-account')}
          />
        </ProfileSection>

        <AppButton title={t('profile.signOut')} variant="ghost" onPress={handleLogout} />
      </ScrollView>
      </GestureDetector>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  scrollContent: {
    gap: spacing.lg,
    paddingHorizontal: layout.screenPaddingHorizontal,
    paddingTop: layout.screenPaddingVertical,
    paddingBottom: spacing.xxl,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
  },
});
