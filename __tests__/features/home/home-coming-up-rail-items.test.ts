import {
  HOME_CATALOG_COMING_UP_MAX_DAYS,
  HOME_COMING_UP_RAIL_SIZE,
  selectHomeCatalogComingUpRailItems,
  selectHomeComingUpRailItems,
} from '@/features/home/utils/home-coming-up-rail-items';
import type { HomeItem } from '@/features/home/types';

function item(id: string, posterUrl: string | null): HomeItem {
  return {
    id,
    contentType: 'movie',
    title: id,
    originalTitle: null,
    posterUrl,
    backdropUrl: null,
    releaseDate: null,
    voteAverage: 0,
    voteCount: 0,
  };
}

describe('selectHomeComingUpRailItems', () => {
  it('keeps only items with a poster and caps at the rail size', () => {
    const items = [
      item('a', '/a.jpg'),
      item('b', null),
      item('c', ' '),
      item('d', '/d.jpg'),
      item('e', '/e.jpg'),
      item('f', '/f.jpg'),
      item('g', '/g.jpg'),
      item('h', '/h.jpg'),
      item('i', '/i.jpg'),
      item('j', '/j.jpg'),
      item('k', '/k.jpg'),
      item('l', '/l.jpg'),
      item('m', '/m.jpg'),
    ];

    expect(selectHomeComingUpRailItems(items)).toEqual([
      item('a', '/a.jpg'),
      item('d', '/d.jpg'),
      item('e', '/e.jpg'),
      item('f', '/f.jpg'),
      item('g', '/g.jpg'),
      item('h', '/h.jpg'),
      item('i', '/i.jpg'),
      item('j', '/j.jpg'),
      item('k', '/k.jpg'),
      item('l', '/l.jpg'),
    ]);
    expect(selectHomeComingUpRailItems(items)).toHaveLength(HOME_COMING_UP_RAIL_SIZE);
  });
});

describe('selectHomeCatalogComingUpRailItems', () => {
  const now = Date.parse('2026-12-06T00:00:00Z');
  const dated = (id: string, releaseDate: string | null): HomeItem => ({
    ...item(id, `/${id}.jpg`),
    releaseDate,
  });

  // Seen on a fresh account: the date-only catalog fallback reached a 2031 release.
  it('drops catalog titles more than a year away or without a date', () => {
    const items = [
      dated('soon', '2026-12-15'),
      dated('edge', '2027-12-06'),
      dated('next-year', '2027-12-15'),
      dated('far', '2031-12-17'),
      dated('undated', null),
      dated('broken', 'not-a-date'),
    ];

    expect(selectHomeCatalogComingUpRailItems(items, now).map((entry) => entry.id)).toEqual([
      'soon',
      'edge',
    ]);
    expect(HOME_CATALOG_COMING_UP_MAX_DAYS).toBe(365);
  });
});
