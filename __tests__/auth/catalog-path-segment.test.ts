import { parseCatalogDeepLink } from '@/auth/catalog-deep-link';
import { resolveCatalogDeepLinkRouterPath } from '@/auth/catalog-deep-link-route';
import { parseCatalogPathSegment } from '@/auth/catalog-path-segment';

// Same vector as the backend CatalogPathSegmentTests, so both sides agree on the byte order.
const GUID = '62c1356d-1111-4222-8333-444455556666';
const ENCODED = 'bTXBYhERIkKDM0REVVVmZg';

describe('catalog readable path segment', () => {
  it('decodes the 22-character id to the catalog GUID', () => {
    expect(parseCatalogPathSegment(ENCODED)).toBe(GUID);
  });

  it('reads the id from the end of a slug-year-id segment', () => {
    expect(parseCatalogPathSegment(`interstellar-2014-${ENCODED}`)).toBe(GUID);
    expect(parseCatalogPathSegment(`2014-${ENCODED}`)).toBe(GUID);
  });

  it('ignores a wrong slug and keeps old bare GUID links working', () => {
    expect(parseCatalogPathSegment(`totally-wrong-1999-${ENCODED}`)).toBe(GUID);
    expect(parseCatalogPathSegment(GUID)).toBe(GUID);
  });

  it('rejects garbage', () => {
    expect(parseCatalogPathSegment('')).toBeNull();
    expect(parseCatalogPathSegment('interstellar')).toBeNull();
    expect(parseCatalogPathSegment(`interstellar${ENCODED}`)).toBeNull();
    expect(parseCatalogPathSegment('bad!chars-in-the-id-here-0')).toBeNull();
    expect(parseCatalogPathSegment('AAAAAAAAAAAAAAAAAAAAAA')).toBeNull();
  });
});

describe('catalog deep links with readable segments', () => {
  it('opens readable https links and old GUID links on the same screen', () => {
    const readable = resolveCatalogDeepLinkRouterPath(`https://moviecaveapp.com/movie/interstellar-2014-${ENCODED}`);
    const legacy = resolveCatalogDeepLinkRouterPath(`https://moviecaveapp.com/movie/${GUID}`);

    expect(readable).not.toBeNull();
    expect(readable).toBe(legacy);
  });

  it('parses readable tv links with a query string and a custom scheme', () => {
    expect(parseCatalogDeepLink(`https://moviecaveapp.com/tv/breaking-bad-2008-${ENCODED}?utm_source=x`)).toEqual({
      kind: 'tv',
      catalogId: GUID,
    });
    expect(parseCatalogDeepLink(`movieapp://tv/breaking-bad-2008-${ENCODED}`)).toEqual({
      kind: 'tv',
      catalogId: GUID,
    });
  });

  it('still ignores malformed links', () => {
    expect(parseCatalogDeepLink('https://moviecaveapp.com/movie/interstellar-2014')).toBeNull();
    expect(parseCatalogDeepLink('https://moviecaveapp.com/person/interstellar-2014-' + ENCODED)).toBeNull();
  });
});
