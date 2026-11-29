import {
  isLibraryImportIntroEligible,
  LIBRARY_IMPORT_INTRO_MAX_ACCOUNT_AGE_MS,
  markLibraryImportIntroSeen,
  shouldShowLibraryImportIntro,
} from '@/features/library-import/library-import-intro-storage';

jest.mock('@react-native-async-storage/async-storage', () => {
  const memory = new Map<string, string>();
  return {
    __memory: memory,
    getItem: jest.fn(async (key: string) => memory.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      memory.set(key, value);
    }),
    removeItem: jest.fn(async (key: string) => {
      memory.delete(key);
    }),
    clear: jest.fn(async () => {
      memory.clear();
    }),
  };
});

const asyncStorage = jest.requireMock('@react-native-async-storage/async-storage') as {
  __memory: Map<string, string>;
  setItem: jest.Mock;
};

describe('library import intro', () => {
  beforeEach(() => {
    asyncStorage.__memory.clear();
    jest.clearAllMocks();
  });

  it('allows only recent accounts', () => {
    const now = Date.parse('2026-11-29T00:00:00.000Z');
    expect(isLibraryImportIntroEligible(new Date(now).toISOString(), now)).toBe(true);
    expect(
      isLibraryImportIntroEligible(
        new Date(now - LIBRARY_IMPORT_INTRO_MAX_ACCOUNT_AGE_MS - 1).toISOString(),
        now,
      ),
    ).toBe(false);
  });

  it('shows until dismissed per user', async () => {
    const now = Date.parse('2026-11-29T00:00:00.000Z');
    const createdAt = new Date(now).toISOString();

    expect(await shouldShowLibraryImportIntro('user-a', createdAt, now)).toBe(true);
    expect(await shouldShowLibraryImportIntro('user-a', createdAt, now)).toBe(true);

    await markLibraryImportIntroSeen('user-a');
    expect(await shouldShowLibraryImportIntro('user-a', createdAt, now)).toBe(false);
    expect(await shouldShowLibraryImportIntro('user-b', createdAt, now)).toBe(true);
    expect(asyncStorage.setItem).toHaveBeenCalled();
  });

  it('skips after the user opens import themselves', async () => {
    const now = Date.parse('2026-11-29T00:00:00.000Z');
    const createdAt = new Date(now).toISOString();

    await markLibraryImportIntroSeen('user-a');
    expect(await shouldShowLibraryImportIntro('user-a', createdAt, now)).toBe(false);
  });
});
