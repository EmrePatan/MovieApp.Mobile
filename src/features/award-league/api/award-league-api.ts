import { api } from '@/api/client';
import type {
  AwardEventDetail,
  AwardEventSummary,
  AwardLeaderboard,
  AwardLeaderboardScope,
} from '../types';

const BASE_PATH = '/api/awards/events';

export function listAwardEvents(signal?: AbortSignal) {
  return api.get<AwardEventSummary[]>(BASE_PATH, { signal });
}

export function getAwardEvent(slug: string, signal?: AbortSignal) {
  return api.get<AwardEventDetail>(`${BASE_PATH}/${encodeURIComponent(slug)}`, { signal });
}

/** Saves or changes the pick. The server answers 409 once picks are locked. */
export function putAwardPrediction(slug: string, categoryKey: string, nomineeId: string) {
  return api.put<{ categoryKey: string; nomineeId: string }>(
    `${BASE_PATH}/${encodeURIComponent(slug)}/predictions/${encodeURIComponent(categoryKey)}`,
    { nomineeId },
  );
}

export function getAwardLeaderboard(slug: string, scope: AwardLeaderboardScope, signal?: AbortSignal) {
  return api.get<AwardLeaderboard>(
    `${BASE_PATH}/${encodeURIComponent(slug)}/leaderboard?scope=${scope}`,
    { signal },
  );
}

/** Posts my current picks to the feed, or refreshes that post. */
export function shareAwardPicksToFeed(slug: string) {
  return api.post<{ activityId: string }>(`${BASE_PATH}/${encodeURIComponent(slug)}/feed-post`);
}

export function deleteAwardFeedPost(activityId: string) {
  return api.delete<void>(`${BASE_PATH}/feed-posts/${encodeURIComponent(activityId)}`);
}
