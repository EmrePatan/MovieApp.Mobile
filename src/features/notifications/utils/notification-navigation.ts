import { buildCatalogDetailRoute } from '@/features/details/shared/routes';
import type { ContentType } from '@/models/api/pagination';

export function buildNotificationRoute(
  contentType: ContentType,
  contentId: string,
): string {
  return buildCatalogDetailRoute(contentId, contentType);
}

const GUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Where a tapped weekly-recap push opens. The server names the target: one title, or one of two
 * lists. A title id that is not a GUID, or an unknown target, falls back to the upcoming list
 * rather than a broken detail page.
 */
export function buildWeeklyDigestRoute(data: Record<string, unknown>): string {
  const target = typeof data.target === 'string' ? data.target : '';
  const targetId = typeof data.targetId === 'string' ? data.targetId.trim() : '';

  if ((target === 'movie' || target === 'tv') && GUID_PATTERN.test(targetId)) {
    return buildCatalogDetailRoute(targetId, target);
  }

  return target === 'leaving-soon' ? '/leaving-soon' : '/upcoming';
}
