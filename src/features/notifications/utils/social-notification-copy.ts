import type { TFunction } from 'i18next';

export function socialNotificationText(
  type: string,
  t: TFunction,
  watchlistName?: string | null,
): string {
  const name = watchlistName?.trim();
  switch (type) {
    case 'FollowRequest':
      return t('social.notificationFollowRequest');
    case 'NewFollower':
      return t('social.notificationNewFollower');
    case 'FollowAccepted':
      return t('social.notificationFollowAccepted');
    case 'ActivityLike':
      return t('social.notificationActivityLike');
    case 'NewComment':
      return t('social.notificationNewComment');
    case 'CommentReply':
      return t('social.notificationCommentReply');
    case 'CommentLike':
      return t('social.notificationCommentLike');
    case 'DirectMessage':
      return t('social.notificationDirectMessage');
    case 'WatchlistInvite':
      return name
        ? t('sharedWatchlists.notificationInviteNamed', { name })
        : t('sharedWatchlists.notificationInvite');
    case 'WatchlistInviteAccepted':
      return name
        ? t('sharedWatchlists.notificationInviteAcceptedNamed', { name })
        : t('sharedWatchlists.notificationInviteAccepted');
    case 'WatchlistItemAdded':
      return name
        ? t('sharedWatchlists.notificationItemAddedNamed', { name })
        : t('sharedWatchlists.notificationItemAdded');
    case 'PickedTogetherNamed':
      return t('pickedTogether.notification');
    default:
      return t('social.notificationGeneric');
  }
}
