import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/common/AppText';
import { IconEmptyState } from '@/components/common/IconEmptyState';
import { useAuth } from '@/auth/useAuth';
import { InviteShareButton } from '@/features/invite-codes/components/InviteShareButton';
import { returnFromLibraryStackScreen } from '@/features/library/navigation/library-stack-navigation';
import { SocialSubscreenHeader } from '@/features/social/components/SocialSubscreenHeader';
import { SocialUserListRow } from '@/features/social/components/SocialUserListRow';
import { useSocialFollowers } from '@/features/social/hooks/useSocialQueries';
import type { SocialUserSummary } from '@/features/social/types';
import { colors } from '@/theme/colors';
import { layout } from '@/theme/layout';
import { spacing } from '@/theme/spacing';
import {
  useInviteWatchlistMember,
  useRemoveWatchlistMember,
  useWatchlistMembers,
} from '../hooks/useSharedWatchlist';
import { useWatchlists } from '../hooks/useWatchlists';
import type { WatchlistMember } from '../types';
import {
  confirmSharedWatchlistAction,
  showSharedWatchlistNotice,
} from '../utils/shared-watchlist-dialogs';
import { sharedWatchlistInviteErrorMessage } from '../utils/shared-watchlist-errors';

type Row =
  | { kind: 'owner'; key: string }
  | { kind: 'member'; key: string; member: WatchlistMember }
  | { kind: 'inviteHeader'; key: string }
  | { kind: 'follower'; key: string; follower: SocialUserSummary }
  | { kind: 'noFollowers'; key: string; allAdded: boolean };

interface WatchlistMembersScreenContentProps {
  watchlistId: string;
}

/** People on a shared list: the owner manages members and invites followers; a member can leave. */
export function WatchlistMembersScreenContent({ watchlistId }: WatchlistMembersScreenContentProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { user } = useAuth();
  const viewerId = user?.id ?? '';
  const membersQuery = useWatchlistMembers(watchlistId);
  const watchlistsQuery = useWatchlists();
  const data = membersQuery.data;
  const isOwner = data?.viewerRole === 'owner';
  const followersQuery = useSocialFollowers(data?.owner.userId ?? '', isOwner);
  const invite = useInviteWatchlistMember(watchlistId);
  const remove = useRemoveWatchlistMember(watchlistId);
  const listName = watchlistsQuery.data?.find((entry) => entry.id === watchlistId)?.name ?? '';

  const rows = useMemo<Row[]>(() => {
    if (!data) {
      return [];
    }

    const result: Row[] = [{ kind: 'owner', key: `owner-${data.owner.userId}` }];
    data.members.forEach((member, index) => {
      result.push({ kind: 'member', key: `member-${member.userId ?? `hidden-${index}`}`, member });
    });

    if (!isOwner) {
      return result;
    }

    const onList = new Set(data.members.map((member) => member.userId).filter(Boolean));
    const allFollowers = followersQuery.data?.pages.flatMap((page) => page) ?? [];
    const followers = allFollowers.filter((follower) => !onList.has(follower.id));
    result.push({ kind: 'inviteHeader', key: 'invite-header' });
    if (followers.length === 0 && !followersQuery.isLoading) {
      // Followers who are all members or invited already get their own line, not "nobody follows you".
      result.push({ kind: 'noFollowers', key: 'no-followers', allAdded: allFollowers.length > 0 });
    }

    for (const follower of followers) {
      result.push({ kind: 'follower', key: `follower-${follower.id}`, follower });
    }

    return result;
  }, [data, followersQuery.data?.pages, followersQuery.isLoading, isOwner]);

  const handleInvite = useCallback(
    (follower: SocialUserSummary) => {
      invite.mutate(follower.id, {
        onError: (error) => showSharedWatchlistNotice(sharedWatchlistInviteErrorMessage(error, t)),
      });
    },
    [invite, t],
  );

  const handleRemove = useCallback(
    (member: WatchlistMember) => {
      if (!member.userId) {
        return;
      }

      const userId = member.userId;
      const name = member.displayName ?? t('sharedWatchlists.hiddenMember');
      const isPending = member.status === 'pending';
      const confirmLabel = isPending
        ? t('sharedWatchlists.cancelInvite')
        : t('sharedWatchlists.remove');
      confirmSharedWatchlistAction({
        title: confirmLabel,
        // A pending invitee never joined, so "titles they added stay" does not apply.
        message: isPending
          ? t('sharedWatchlists.cancelInviteConfirm', { name })
          : t('sharedWatchlists.removeConfirm', { name }),
        confirmLabel,
        cancelLabel: t('common.cancel'),
        onConfirm: () =>
          remove.mutate(userId, {
            onError: () => showSharedWatchlistNotice(t('sharedWatchlists.errorGeneric')),
          }),
      });
    },
    [remove, t],
  );

  const handleLeave = useCallback(() => {
    confirmSharedWatchlistAction({
      title: t('sharedWatchlists.leaveConfirmTitle'),
      message: t('sharedWatchlists.leaveConfirmMessage', { name: listName }),
      confirmLabel: t('sharedWatchlists.leave'),
      cancelLabel: t('common.cancel'),
      onConfirm: () =>
        remove.mutate(viewerId, { onSuccess: () => returnFromLibraryStackScreen(router) }),
    });
  }, [listName, remove, router, t, viewerId]);

  const renderItem = useCallback(
    ({ item }: { item: Row }) => {
      if (!data) {
        return null;
      }

      switch (item.kind) {
        case 'owner':
          return (
            <SocialUserListRow
              userId={data.owner.userId}
              displayName={data.owner.displayName}
              userName={data.owner.userName}
              avatarUrl={data.owner.avatarUrl}
              meta={
                data.owner.userId === viewerId
                  ? `${t('sharedWatchlists.owner')} · ${t('sharedWatchlists.you')}`
                  : t('sharedWatchlists.owner')
              }
            />
          );
        case 'member': {
          const { member } = item;
          const isSelf = member.userId === viewerId;
          const meta = [
            member.status === 'pending' ? t('sharedWatchlists.pending') : null,
            isSelf ? t('sharedWatchlists.you') : null,
          ]
            .filter(Boolean)
            .join(' · ');
          const trailing =
            isOwner && member.userId ? (
              <ActionPill
                // A short pill label leaves room for the name; the screen reader still hears "Cancel invite".
                label={
                  member.status === 'pending' ? t('common.cancel') : t('sharedWatchlists.remove')
                }
                accessibilityLabel={
                  member.status === 'pending'
                    ? t('sharedWatchlists.cancelInvite')
                    : t('sharedWatchlists.remove')
                }
                onPress={() => handleRemove(member)}
                disabled={remove.isPending}
              />
            ) : isSelf ? (
              <ActionPill
                label={t('sharedWatchlists.leave')}
                onPress={handleLeave}
                disabled={remove.isPending}
              />
            ) : undefined;

          return (
            <SocialUserListRow
              userId={member.isHidden ? undefined : (member.userId ?? undefined)}
              displayName={
                member.isHidden ? t('sharedWatchlists.hiddenMember') : (member.displayName ?? '')
              }
              userName={member.isHidden ? '' : (member.userName ?? '')}
              avatarUrl={member.isHidden ? null : member.avatarUrl}
              meta={meta || undefined}
              trailing={trailing}
            />
          );
        }
        case 'inviteHeader':
          return (
            <View style={styles.sectionHeader}>
              <AppText variant="subtitle" style={styles.sectionTitle}>
                {t('sharedWatchlists.inviteTitle')}
              </AppText>
              <AppText variant="bodySmall" muted>
                {t('sharedWatchlists.inviteHint', { max: data.maxPeople })}
              </AppText>
              <InviteShareButton
                kind="watchlist"
                target={watchlistId}
                label={t('inviteCodes.inviteWithLink')}
                testID="watchlist-invite-link"
              />
            </View>
          );
        case 'noFollowers':
          return (
            <AppText variant="bodySmall" muted style={styles.noFollowers}>
              {item.allAdded
                ? t('sharedWatchlists.allFollowersAdded')
                : t('sharedWatchlists.noFollowers')}
            </AppText>
          );
        case 'follower':
          return (
            <SocialUserListRow
              userId={item.follower.id}
              displayName={item.follower.displayName}
              userName={item.follower.userName}
              avatarUrl={item.follower.avatarUrl}
              trailing={
                <ActionPill
                  label={t('sharedWatchlists.invite')}
                  primary
                  disabled={invite.isPending}
                  onPress={() => handleInvite(item.follower)}
                />
              }
            />
          );
        default:
          return null;
      }
    },
    [
      data,
      handleInvite,
      handleLeave,
      handleRemove,
      invite.isPending,
      isOwner,
      remove.isPending,
      t,
      viewerId,
      watchlistId,
    ],
  );

  const peopleCount = data
    ? 1 + data.members.filter((member) => member.status === 'active').length
    : 0;

  return (
    <View style={styles.screen}>
      <SocialSubscreenHeader
        title={t('sharedWatchlists.membersTitle')}
        subtitle={
          data
            ? `${listName} · ${t('sharedWatchlists.peopleCount', { count: peopleCount })}`
            : listName
        }
        onBack={() => router.back()}
      />
      {membersQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : membersQuery.isError || !data ? (
        <View style={styles.center}>
          <IconEmptyState icon="people-outline" title={t('sharedWatchlists.errorGeneric')} />
        </View>
      ) : (
        <FlatList
          testID="watchlist-members-list"
          data={rows}
          keyExtractor={(item) => item.key}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          onEndReached={() => {
            if (isOwner && followersQuery.hasNextPage && !followersQuery.isFetchingNextPage) {
              void followersQuery.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.5}
        />
      )}
    </View>
  );
}

function ActionPill({
  label,
  accessibilityLabel,
  onPress,
  disabled,
  primary = false,
}: {
  label: string;
  accessibilityLabel?: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        primary && styles.pillPrimary,
        pressed && styles.pressed,
      ]}
    >
      <AppText style={[styles.pillLabel, primary && styles.pillLabelPrimary]}>{label}</AppText>
    </Pressable>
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  sectionHeader: { paddingTop: spacing.lg, gap: spacing.xs },
  sectionTitle: { fontWeight: '700' },
  noFollowers: { paddingVertical: spacing.md },
  pill: {
    minHeight: 32,
    paddingHorizontal: spacing.md,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.textMuted,
  },
  pillPrimary: { backgroundColor: colors.accentStrong, borderColor: colors.accentStrong },
  pillLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  pillLabelPrimary: { fontWeight: '700', color: colors.background },
  pressed: { opacity: 0.88 },
});
