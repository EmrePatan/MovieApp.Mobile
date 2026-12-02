import { buildCatalogShareUrl } from '@/features/sharing/build-catalog-share-url';
import { formatRating } from '@/utils/format';
import type { WatchRoomCandidate } from './types';

/** "A", "A and B", "A, B and C". Hermes has no Intl.ListFormat. */
export function joinNames(names: string[], and: string): string {
  if (names.length < 2) {
    return names.join('');
  }
  return `${names.slice(0, -1).join(', ')} ${and} ${names[names.length - 1]}`;
}

/** How people voted stays in the room: only their names and the films they all liked leave it. */
export function buildWatchResultMessage(
  headline: string,
  films: WatchRoomCandidate[],
  footer: string,
): string {
  const blocks = films.map((film) => {
    const title = film.year ? `${film.title} (${film.year})` : film.title;
    const url = buildCatalogShareUrl({ contentType: 'movie', contentId: film.movieId });
    return `🎬 ${title} · ★ ${formatRating(film.voteAverage)}\n${url}`;
  });
  return [`🍿 ${headline}:`, ...blocks, `✨ ${footer}`].join('\n\n');
}
