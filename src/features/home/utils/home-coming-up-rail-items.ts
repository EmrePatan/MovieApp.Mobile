import type { HomeItem } from '../types';

/** Visible cards in the home Coming Up horizontal rail. */
export const HOME_COMING_UP_RAIL_SIZE = 10;

/** Catalog fetch size; extra rows cover titles dropped when poster art is missing. */
export const HOME_COMING_UP_CATALOG_FETCH_SIZE = 40;

export function hasHomeComingUpPoster(item: HomeItem): boolean {
  return Boolean(item.posterUrl?.trim());
}

export function selectHomeComingUpRailItems(
  items: readonly HomeItem[],
  limit = HOME_COMING_UP_RAIL_SIZE,
): HomeItem[] {
  const selected: HomeItem[] = [];

  for (const item of items) {
    if (!hasHomeComingUpPoster(item)) {
      continue;
    }

    selected.push(item);
    if (selected.length >= limit) {
      break;
    }
  }

  return selected;
}

/**
 * The catalog fallback (used when the member follows nothing) is ordered only by date. In a
 * thin catalog that reached titles years away, such as a 2031 sequel. Followed titles keep
 * no limit: the member asked to track them.
 */
export const HOME_CATALOG_COMING_UP_MAX_DAYS = 365;

const DAY_MS = 24 * 60 * 60 * 1000;

export function isWithinHomeCatalogComingUpWindow(item: HomeItem, nowMs: number): boolean {
  const releaseMs = item.releaseDate ? Date.parse(item.releaseDate) : Number.NaN;
  if (!Number.isFinite(releaseMs)) {
    return false;
  }

  return releaseMs - nowMs <= HOME_CATALOG_COMING_UP_MAX_DAYS * DAY_MS;
}

export function selectHomeCatalogComingUpRailItems(
  items: readonly HomeItem[],
  nowMs: number = Date.now(),
): HomeItem[] {
  return selectHomeComingUpRailItems(
    items.filter((item) => isWithinHomeCatalogComingUpWindow(item, nowMs)),
  );
}
