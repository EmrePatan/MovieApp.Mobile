import {
  buildProfileShareRouterPath,
  parseProfileShareDeepLink,
  resolveProfileShareDeepLinkRouterPath,
} from '@/auth/profile-share-deep-link';
import { resolveAnonymousShareRouterPath } from '@/auth/pending-anonymous-share-deep-link';
import { redirectSystemPath } from '../../app/+native-intent';

describe('profile share deep link', () => {
  it('reads the handle from https links on any share host', () => {
    expect(parseProfileShareDeepLink('https://moviecaveapp.com/u/ayse_d')).toBe('ayse_d');
    expect(parseProfileShareDeepLink('https://open.moviecaveapp.com/u/Ayse_D/')).toBe('ayse_d');
    expect(parseProfileShareDeepLink('https://moviecaveapp.com/u/ayse_d?utm=x#top')).toBe('ayse_d');
  });

  it('reads in-app and custom-scheme paths', () => {
    expect(parseProfileShareDeepLink('/u/ayse_d')).toBe('ayse_d');
    expect(parseProfileShareDeepLink('movieapp://u/ayse_d')).toBe('ayse_d');
  });

  it('ignores everything that is not a plain handle', () => {
    expect(parseProfileShareDeepLink('')).toBeNull();
    expect(parseProfileShareDeepLink('https://moviecaveapp.com/u/')).toBeNull();
    expect(parseProfileShareDeepLink('https://moviecaveapp.com/u/a/b')).toBeNull();
    expect(parseProfileShareDeepLink('https://moviecaveapp.com/u/has.dot')).toBeNull();
    expect(parseProfileShareDeepLink('https://moviecaveapp.com/uber/ayse_d')).toBeNull();
    expect(parseProfileShareDeepLink('https://moviecaveapp.com/movie/3fa85f64')).toBeNull();
    expect(parseProfileShareDeepLink('not a url')).toBeNull();
  });

  it('builds the in-app route', () => {
    expect(buildProfileShareRouterPath('ayse_d')).toBe('/u/ayse_d');
    expect(resolveProfileShareDeepLinkRouterPath('https://moviecaveapp.com/u/AYSE_D')).toBe('/u/ayse_d');
  });

  it('is part of the pending share link capture and the native intent redirect', () => {
    expect(resolveAnonymousShareRouterPath('https://moviecaveapp.com/u/ayse_d')).toBe('/u/ayse_d');
    expect(redirectSystemPath({ path: 'https://moviecaveapp.com/u/ayse_d', initial: true })).toBe('/u/ayse_d');
  });
});
