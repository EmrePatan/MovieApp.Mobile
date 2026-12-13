import type { SocialFeedItem } from '../types';
import { resolveSocialActivityLabelKey } from './social-activity-label';

export function isPickedTogetherActivity(item: SocialFeedItem): boolean {
  return item.activityType === 'PickedTogether' && Boolean(item.watchTogether);
}

export function isAwardPicksActivity(item: SocialFeedItem): boolean {
  return item.activityType === 'AwardPicks' && Boolean(item.awardPicks);
}

/**
 * Social home feed surface: written reviews, shared award picks and shared room results
 * (watch / rate / favorite stay off the timeline).
 */
export function isSocialFeedSurfaceActivity(item: SocialFeedItem): boolean {
  if (isPickedTogetherActivity(item) || isAwardPicksActivity(item)) return true;
  const label = resolveSocialActivityLabelKey(item.activityType);
  return label === 'reviewed' && Boolean(item.reviewExcerpt?.trim());
}