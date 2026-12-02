import {
  isAnonymousShareRoute,
  isAuthEntryScreen,
  isTokenAuthFlowScreen,
} from '@/auth/auth-route-policy';

describe('auth-route-policy', () => {
  it('treats verify-email and reset-password as token auth flows', () => {
    expect(isTokenAuthFlowScreen('verify-email')).toBe(true);
    expect(isTokenAuthFlowScreen('reset-password')).toBe(true);
  });

  it('does not treat token flows as auth entry screens', () => {
    expect(isAuthEntryScreen('verify-email')).toBe(false);
    expect(isAuthEntryScreen('reset-password')).toBe(false);
    expect(isAuthEntryScreen('login')).toBe(true);
  });

  it('treats shared watchlist and title routes as anonymous-readable', () => {
    expect(isAnonymousShareRoute(['public-watchlist', 'abc'])).toBe(true);
    expect(isAnonymousShareRoute(['(tabs)', '(app-shell)', 'movie', '[id]'])).toBe(true);
    expect(isAnonymousShareRoute(['(tabs)', '(app-shell)', 'tv', '[id]'])).toBe(true);
    expect(isAnonymousShareRoute(['u', '[handle]'])).toBe(true);
    expect(isAnonymousShareRoute(['(tabs)', '(app-shell)', 'home'])).toBe(false);
  });
});
