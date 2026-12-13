import type { TFunction } from 'i18next';
import { isApiError } from '@/api/errors';
import type {
  AwardCategory,
  AwardEventDetail,
  AwardMyResult,
  AwardNominee,
  AwardPickOutcome,
} from './types';

/** App translation for a stable category key, else the server's own name. */
export function awardCategoryLabel(t: TFunction, category: Pick<AwardCategory, 'key' | 'name'>): string {
  const path = `awardLeague.categories.${category.key}`;
  const translated = t(path, { defaultValue: '' });
  return translated && translated !== path ? translated : category.name;
}

export function ballotProgress(categories: readonly AwardCategory[]) {
  const picked = categories.filter((category) => category.myNomineeId !== null).length;
  return { picked, total: categories.length, complete: categories.length > 0 && picked === categories.length };
}

/** How my pick in one category turned out. Only a scored event has winners. */
export function pickOutcome(category: AwardCategory, scored: boolean): AwardPickOutcome {
  if (!scored) {
    return 'pending';
  }

  if (!category.nominees.some((nominee) => nominee.isWinner)) {
    return 'noWinner';
  }

  if (!category.myNomineeId) {
    return 'noPick';
  }

  const mine = category.nominees.find((nominee) => nominee.id === category.myNomineeId);
  return mine?.isWinner ? 'correct' : 'incorrect';
}

/** Whole-number share of picks, or null while the split is hidden. */
export function pickShare(nominee: Pick<AwardNominee, 'pickCount'>, totalPicks: number | null): number | null {
  if (nominee.pickCount === null || totalPicks === null) {
    return null;
  }

  return totalPicks <= 0 ? 0 : Math.round((nominee.pickCount / totalPicks) * 100);
}

/** "Top 5%": rank against everyone scored, never below 1%. */
export function topPercent(result: Pick<AwardMyResult, 'rank' | 'playerCount'>): number {
  if (result.playerCount <= 0) {
    return 100;
  }

  return Math.min(100, Math.max(1, Math.ceil((result.rank / result.playerCount) * 100)));
}

/** The detail with one pick changed, for an optimistic update. */
export function withPick(detail: AwardEventDetail, categoryKey: string, nomineeId: string): AwardEventDetail {
  return {
    ...detail,
    categories: detail.categories.map((category) =>
      category.key === categoryKey ? { ...category, myNomineeId: nomineeId } : category,
    ),
  };
}

/** Picks are taken while the event is open and the lock time has not passed on this device's clock. */
export function canPick(detail: Pick<AwardEventDetail, 'status' | 'predictionsLockAtUtc'>, now: Date = new Date()): boolean {
  return detail.status === 'open' && Date.parse(detail.predictionsLockAtUtc) > now.getTime();
}

export function isLockedConflict(error: unknown): boolean {
  return isApiError(error) && error.status === 409;
}

export function describeAwardError(error: unknown, t: TFunction): string {
  if (isLockedConflict(error)) {
    return t('awardLeague.errors.locked');
  }

  if (isApiError(error)) {
    if (error.kind === 'rate_limited') {
      return t('awardLeague.errors.rateLimited');
    }

    if (error.kind === 'not_found') {
      return t('awardLeague.errors.notFound');
    }

    if (error.kind === 'network' || error.kind === 'timeout') {
      return t('awardLeague.errors.network');
    }
  }

  return t('awardLeague.errors.generic');
}

export function formatAwardDateTime(iso: string, localeTag: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return date.toLocaleString(localeTag, {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Text shared with the result card. Counts only; no names of other players. */
export interface AwardPickRow {
  key: string;
  label: string;
  pick: string;
  subtitle: string | null;
}

/** My picks as card rows: the first `limit` picked categories, plus how many did not fit. */
export function buildPickRows(
  t: TFunction,
  categories: readonly AwardCategory[],
  limit: number,
): { rows: AwardPickRow[]; extra: number; total: number } {
  const rows: AwardPickRow[] = [];
  for (const category of categories) {
    const mine = category.nominees.find((nominee) => nominee.id === category.myNomineeId);
    if (mine) {
      rows.push({
        key: category.key,
        label: awardCategoryLabel(t, category),
        pick: mine.displayName,
        subtitle: mine.subtitle,
      });
    }
  }

  return { rows: rows.slice(0, limit), extra: Math.max(0, rows.length - limit), total: rows.length };
}

export function buildPicksShareText(t: TFunction, eventName: string, url: string): string {
  return t('awardLeague.share.picksMessage', { event: eventName, url });
}

export function buildResultShareText(
  t: TFunction,
  eventName: string,
  result: AwardMyResult,
  categoryCount: number,
  url: string,
): string {
  return t('awardLeague.share.message', {
    event: eventName,
    correct: result.correctCount,
    total: categoryCount,
    top: topPercent(result),
    url,
  });
}

/** Picks the feed card names; the server uses the same number. */
export const FEED_PICK_LIMIT = 6;

/** What the feed post will show, built from the ballot on screen. */
export function buildFeedPreview(detail: AwardEventDetail) {
  const picks = detail.categories.flatMap((category) => {
    const nominee = category.nominees.find((item) => item.id === category.myNomineeId);
    return nominee
      ? [
          {
            categoryKey: category.key,
            categoryName: category.name,
            nomineeName: nominee.displayName,
            subtitle: nominee.subtitle,
            posterPath: nominee.posterPath,
            profilePath: nominee.profilePath,
          },
        ]
      : [];
  });
  return { eventName: detail.name, totalPicks: picks.length, picks: picks.slice(0, FEED_PICK_LIMIT) };
}
