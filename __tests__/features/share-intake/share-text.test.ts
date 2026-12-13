import {
  MAX_SHARE_TEXT_LENGTH,
  extractShareText,
  normalizeShareText,
} from '@/features/share-intake/share-text';

describe('share text', () => {
  it('joins text and url payloads and ignores files', () => {
    expect(
      extractShareText([
        { shareType: 'text', value: ' Heat (1995) ' },
        { shareType: 'url', value: 'https://www.imdb.com/title/tt0113277/' },
        { shareType: 'image', value: 'file:///cache/x.png' },
      ]),
    ).toBe('Heat (1995)\nhttps://www.imdb.com/title/tt0113277/');
  });

  it('returns null for nothing usable', () => {
    expect(extractShareText(undefined)).toBeNull();
    expect(extractShareText([])).toBeNull();
    expect(extractShareText([{ shareType: 'text', value: '   ' }])).toBeNull();
    expect(extractShareText([{ shareType: 'video', value: 'file:///a.mp4' }])).toBeNull();
    expect(normalizeShareText(null)).toBeNull();
  });

  it('caps very long text so the request stays inside the API body limit', () => {
    const text = normalizeShareText('ğ'.repeat(5000));
    expect(text?.length).toBe(MAX_SHARE_TEXT_LENGTH);
    expect(new TextEncoder().encode(JSON.stringify({ text })).length).toBeLessThan(2048);
  });
});
