import type { TFunction } from 'i18next';
import { joinNames } from '@/features/watch-together/build-watch-result-message';

/**
 * "Emre, Büşra and 1 friend picked 3 films to watch together". The sharer is always named; whoever
 * has not agreed to be, guests included, is only counted.
 */
export function buildPickedTogetherHeadline(
  t: TFunction,
  {
    sharerName,
    memberNames,
    participantCount,
    filmCount,
  }: { sharerName: string; memberNames: string[]; participantCount: number; filmCount: number },
): string {
  const unnamed = Math.max(0, participantCount - 1 - memberNames.length);
  const names = [sharerName, ...memberNames];
  if (unnamed > 0) {
    names.push(t('pickedTogether.friends', { count: unnamed }));
  }
  return t('pickedTogether.headline', {
    names: joinNames(names, t('watchTogether.listAnd')),
    count: filmCount,
  });
}
