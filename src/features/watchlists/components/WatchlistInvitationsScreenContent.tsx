import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { isApiError } from '@/api/errors';
import { AppText } from '@/components/common/AppText';
import { IconEmptyState } from '@/components/common/IconEmptyState';
import { UserAvatar } from '@/components/common/UserAvatar';
import { openLibraryStackScreen } from '@/features/library/navigation/library-stack-navigation';
import { SocialSubscreenHeader } from '@/features/social/components/SocialSubscreenHeader';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { layout } from '@/theme/layout';
import { spacing } from '@/theme/spacing';
import {
  useRespondToWatchlistInvitation,
  useWatchlistInvitations,
} from '../hooks/useSharedWatchlist';
import { showSharedWatchlistNotice } from '../utils/shared-watchlist-dialogs';
import type { WatchlistInvitation } from '../types';

/** Pending invitations to shared lists, with join / decline. */
export function WatchlistInvitationsScreenContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const invitations = useWatchlistInvitations();
  const respond = useRespondToWatchlistInvitation();

  const handleRespond = useCallback(
    (invitation: WatchlistInvitation, action: 'accept' | 'decline') => {
      respond.mutate(
        { watchlistId: invitation.watchlistId, action },
        {
          onSuccess: () => {
            if (action === 'accept') {
              openLibraryStackScreen(
                router,
                `/watchlist/${invitation.watchlistId}`,
                '/(tabs)/library',
              );
            }
          },
          onError: (error) => {
            showSharedWatchlistNotice(
              isApiError(error) && error.status === 404
                ? t('sharedWatchlists.invitationGone')
                : t('sharedWatchlists.errorGeneric'),
            );
            void invitations.refetch();
          },
        },
      );
    },
    [invitations, respond, router, t],
  );

  const renderItem = useCallback(
    ({ item }: { item: WatchlistInvitation }) => (
      // Own card instead of the social row: list names are long and must not truncate next to the buttons.
      <View style={styles.card} testID={`watchlist-invitation-${item.watchlistId}`}>
        <View style={styles.cardTop}>
          <UserAvatar
            displayName={item.owner.displayName}
            effectiveAvatarUrl={item.owner.avatarUrl}
            size={40}
          />
          <View style={styles.copy}>
            <AppText variant="body" numberOfLines={2} style={styles.listName}>
              {item.watchlistName}
            </AppText>
            <AppText variant="caption" muted numberOfLines={1}>
              {`${t('sharedWatchlists.sharedBy', { name: item.owner.displayName })} · ${t(
                'sharedWatchlists.itemCount',
                { count: item.itemCount },
              )}`}
            </AppText>
          </View>
        </View>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('sharedWatchlists.accept')} ${item.watchlistName}`}
            disabled={respond.isPending}
            onPress={() => handleRespond(item, 'accept')}
            style={({ pressed }) => [styles.accept, pressed && styles.pressed]}
            testID={`watchlist-invitation-accept-${item.watchlistId}`}
          >
            <AppText style={styles.acceptLabel}>{t('sharedWatchlists.accept')}</AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('sharedWatchlists.decline')} ${item.watchlistName}`}
            disabled={respond.isPending}
            onPress={() => handleRespond(item, 'decline')}
            style={({ pressed }) => [styles.reject, pressed && styles.pressed]}
          >
            <AppText style={styles.rejectLabel}>{t('sharedWatchlists.decline')}</AppText>
          </Pressable>
        </View>
      </View>
    ),
    [handleRespond, respond.isPending, t],
  );

  return (
    <View style={styles.screen}>
      <SocialSubscreenHeader
        title={t('sharedWatchlists.invitationsTitle')}
        onBack={() => router.back()}
      />
      {invitations.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <FlatList
          testID="watchlist-invitations-list"
          data={invitations.data ?? []}
          keyExtractor={(item) => item.watchlistId}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <IconEmptyState icon="mail-open-outline" title={t('sharedWatchlists.noInvitations')} />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: {
    paddingHorizontal: layout.screenPaddingHorizontal,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.sm,
  },
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 22,
    backgroundColor: glass.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  listName: { fontWeight: '700' },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.xs,
  },
  accept: {
    minHeight: 32,
    paddingHorizontal: spacing.md,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentStrong,
  },
  acceptLabel: { fontSize: 12, fontWeight: '700', color: colors.background },
  reject: {
    minHeight: 32,
    paddingHorizontal: spacing.sm,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  pressed: { opacity: 0.88 },
});
