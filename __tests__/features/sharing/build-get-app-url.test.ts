import { buildGetAppUrl } from '@/features/sharing/build-get-app-url';

jest.mock('@/config/app-web-url', () => ({
  getAppWebBaseUrl: () => 'https://moviecaveapp.com',
}));

describe('buildGetAppUrl', () => {
  it('points soft CTAs at the public /app landing', () => {
    expect(buildGetAppUrl()).toBe('https://moviecaveapp.com/app');
  });
});
