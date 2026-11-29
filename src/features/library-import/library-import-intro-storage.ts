import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'movieapp.library-import-intro';

/** New accounts older than this do not get the one-time welcome modal. */
export const LIBRARY_IMPORT_INTRO_MAX_ACCOUNT_AGE_MS = 7 * 24 * 60 * 60 * 1000;

interface IntroState {
  /** User ids that already saw or dismissed the welcome modal. */
  seenUserIds: string[];
}

const INITIAL_STATE: IntroState = { seenUserIds: [] };

async function readState(): Promise<IntroState> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return INITIAL_STATE;
  }

  const parsed = JSON.parse(stored) as Partial<IntroState>;
  return {
    seenUserIds: Array.isArray(parsed.seenUserIds)
      ? parsed.seenUserIds.filter((id): id is string => typeof id === 'string')
      : [],
  };
}

function writeState(state: IntroState): Promise<void> {
  return AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function isLibraryImportIntroEligible(
  createdAtIso: string,
  nowMs: number = Date.now(),
): boolean {
  const createdAtMs = Date.parse(createdAtIso);
  if (!Number.isFinite(createdAtMs)) {
    return false;
  }

  return nowMs - createdAtMs <= LIBRARY_IMPORT_INTRO_MAX_ACCOUNT_AGE_MS;
}

export async function hasSeenLibraryImportIntro(userId: string): Promise<boolean> {
  if (!userId) {
    return true;
  }

  try {
    const state = await readState();
    return state.seenUserIds.includes(userId);
  } catch {
    return true;
  }
}

/** Call after dismiss, CTA, or when the user opens Import themselves. */
export async function markLibraryImportIntroSeen(userId: string): Promise<void> {
  if (!userId) {
    return;
  }

  try {
    const state = await readState();
    if (state.seenUserIds.includes(userId)) {
      return;
    }

    await writeState({ seenUserIds: [...state.seenUserIds, userId] });
  } catch {
    // Next launch may show the tip once; acceptable.
  }
}

export async function shouldShowLibraryImportIntro(
  userId: string,
  createdAtIso: string,
  nowMs: number = Date.now(),
): Promise<boolean> {
  if (!userId || !isLibraryImportIntroEligible(createdAtIso, nowMs)) {
    return false;
  }

  return !(await hasSeenLibraryImportIntro(userId));
}
