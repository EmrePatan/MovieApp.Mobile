import {
  extractInviteCodeFromReferrer,
  extractInviteCodeFromUrl,
  formatInviteCode,
  formatInviteCodeInput,
  normalizeInviteCode,
} from '@/features/invite-codes/invite-code';
import { buildInviteTargetRoute, buildJoinRoute } from '@/features/invite-codes/invite-routes';
import { buildRoomInviteUrl, roomTokenFromInviteUrl } from '@/features/invite-codes/invite-links';

const TOKEN = 'Ab3_-'.repeat(9).slice(0, 43);
const UUID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';

describe('invite code format', () => {
  it('normalizes typed codes the way the server does', () => {
    expect(normalizeInviteCode(' abcd-2345 ')).toBe('ABCD2345');
    expect(normalizeInviteCode('abcd 2345')).toBe('ABCD2345');
    expect(normalizeInviteCode('ABCD2345')).toBe('ABCD2345');
  });

  it('rejects codes with letters the alphabet leaves out, or the wrong length', () => {
    for (const bad of ['ABCD-234O', 'ABCD2341', 'ABCD2345X', 'ABC', '', null, undefined, 'A'.repeat(40)]) {
      expect(normalizeInviteCode(bad)).toBeNull();
    }
  });

  it('formats a code with a dash and keeps typing readable', () => {
    expect(formatInviteCode('ABCD2345')).toBe('ABCD-2345');
    expect(formatInviteCodeInput('abcd23')).toBe('ABCD-23');
    expect(formatInviteCodeInput('abc')).toBe('ABC');
    expect(formatInviteCodeInput('abcd-2345-extra')).toBe('ABCD-2345');
  });
});

describe('invite code links', () => {
  it('reads the code from the web link and the app scheme', () => {
    expect(extractInviteCodeFromUrl('https://moviecaveapp.com/join/ABCD2345')).toBe('ABCD2345');
    expect(extractInviteCodeFromUrl('https://moviecaveapp.com/join/abcd-2345?x=1')).toBe('ABCD2345');
    expect(extractInviteCodeFromUrl('movieapp://join/ABCD2345')).toBe('ABCD2345');
    expect(extractInviteCodeFromUrl('/join/ABCD2345')).toBe('ABCD2345');
  });

  it('ignores everything that is not an invite link', () => {
    for (const other of [
      'https://moviecaveapp.com/watch/' + TOKEN,
      'https://moviecaveapp.com/join/ABCD2345/extra',
      'https://moviecaveapp.com/join/short',
      'https://moviecaveapp.com/join/ABCD234O',
      'movieapp://login',
      '',
      null,
    ]) {
      expect(extractInviteCodeFromUrl(other)).toBeNull();
    }
  });

  it('reads the invite out of the Play install referrer', () => {
    expect(
      extractInviteCodeFromReferrer('utm_source=moviecaveapp_web&utm_medium=web&utm_campaign=web_invite&invite=ABCD2345'),
    ).toBe('ABCD2345');
    expect(extractInviteCodeFromReferrer('utm_source=google-play&utm_medium=organic')).toBeNull();
    expect(extractInviteCodeFromReferrer('invite=%E0%A4%A')).toBeNull();
    expect(extractInviteCodeFromReferrer('invite=NOPE')).toBeNull();
    expect(extractInviteCodeFromReferrer(null)).toBeNull();
  });

  it('attaches a code to a room link and finds the room token again', () => {
    const roomUrl = `https://moviecaveapp.com/watch/${TOKEN}`;
    expect(buildRoomInviteUrl(roomUrl, 'ABCD2345')).toBe(`${roomUrl}?c=ABCD2345`);
    expect(roomTokenFromInviteUrl(roomUrl)).toBe(TOKEN);
    expect(roomTokenFromInviteUrl(`${roomUrl}?c=ABCD2345`)).toBe(TOKEN);
    expect(roomTokenFromInviteUrl('https://moviecaveapp.com/movie/' + UUID)).toBeNull();
  });
});

describe('where a claimed invite lands', () => {
  it('opens the room, the list or the inviter by kind', () => {
    expect(buildInviteTargetRoute({ kind: 'room', target: TOKEN })).toBe(`/watch/${TOKEN}`);
    expect(buildInviteTargetRoute({ kind: 'watchlist', target: UUID })).toBe(
      `/(tabs)/(app-shell)/watchlist/${UUID}`,
    );
    expect(buildInviteTargetRoute({ kind: 'profile', target: UUID })).toBe(
      `/(tabs)/(app-shell)/social-profile/${UUID}`,
    );
  });

  it('never turns a malformed target into a route', () => {
    expect(buildInviteTargetRoute({ kind: 'room', target: '../../auth/login' })).toBeNull();
    expect(buildInviteTargetRoute({ kind: 'watchlist', target: 'not-a-guid' })).toBeNull();
    expect(buildInviteTargetRoute({ kind: 'profile', target: '../x' })).toBeNull();
  });

  it('asks first only for a code the person did not type', () => {
    expect(buildJoinRoute('ABCD2345')).toBe('/join/ABCD2345');
    expect(buildJoinRoute('ABCD2345', { confirm: true })).toBe('/join/ABCD2345?confirm=1');
  });
});
