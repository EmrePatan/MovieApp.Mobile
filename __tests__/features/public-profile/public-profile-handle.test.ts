import {
  isValidPublicHandle,
  normalizePublicHandle,
  suggestPublicHandle,
} from '@/features/public-profile/public-profile-handle';

describe('public profile handle', () => {
  it('accepts 3-30 lower-case letters, digits and underscore', () => {
    expect(isValidPublicHandle('ayse_d')).toBe(true);
    expect(isValidPublicHandle('abc')).toBe(true);
    expect(isValidPublicHandle('a'.repeat(30))).toBe(true);
    expect(isValidPublicHandle('  Movie_Fan  ')).toBe(true);
  });

  it('rejects anything the backend would reject', () => {
    expect(isValidPublicHandle('')).toBe(false);
    expect(isValidPublicHandle('ab')).toBe(false);
    expect(isValidPublicHandle('a'.repeat(31))).toBe(false);
    expect(isValidPublicHandle('_leading')).toBe(false);
    expect(isValidPublicHandle('has space')).toBe(false);
    expect(isValidPublicHandle('dot.ted')).toBe(false);
    expect(isValidPublicHandle('someone@example.com')).toBe(false);
    expect(isValidPublicHandle('çok_güzel')).toBe(false);
  });

  it('normalizes by trimming and lower-casing', () => {
    expect(normalizePublicHandle('  Ayse_D ')).toBe('ayse_d');
  });

  it('suggests a handle from the display name, never from an email', () => {
    expect(suggestPublicHandle('Ayşe Demir')).toBe('ayse_demir');
    expect(suggestPublicHandle('İlker  Çelik')).toBe('ilker_celik');
    expect(suggestPublicHandle('  ')).toBe('');
    expect(suggestPublicHandle('Ab')).toBe('');
    expect(suggestPublicHandle(null)).toBe('');
    expect(isValidPublicHandle(suggestPublicHandle('Ayşe Demir'))).toBe(true);
    expect(suggestPublicHandle('x'.repeat(80))).toHaveLength(30);
  });
});
