import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { normalizeInviteCode } from './invite-code';

const STORAGE_KEY = 'invite-codes.pending.v1';
/** A code the server would still honour is at most this old; older ones are dropped unseen. */
const KEEP_MS = 14 * 24 * 60 * 60 * 1000;

/** `typed`: the person entered it. `link`: they opened an invite link. `install_referrer`: Play handed it over. */
export type PendingInviteSource = 'typed' | 'link' | 'install_referrer';

export interface PendingInvite {
  code: string;
  source: PendingInviteSource;
  savedAt: number;
}

let current: PendingInvite | null = null;
let hydrated: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function isFresh(invite: PendingInvite, now: number): boolean {
  return now - invite.savedAt < KEEP_MS;
}

function parse(raw: string | null, now: number): PendingInvite | null {
  if (!raw) {
    return null;
  }

  try {
    const value = JSON.parse(raw) as Partial<PendingInvite> | null;
    const code = normalizeInviteCode(value?.code);
    const source = value?.source;
    if (
      !code ||
      typeof value?.savedAt !== 'number' ||
      (source !== 'typed' && source !== 'link' && source !== 'install_referrer')
    ) {
      return null;
    }

    const invite = { code, source, savedAt: value.savedAt };
    return isFresh(invite, now) ? invite : null;
  } catch {
    return null;
  }
}

/** Reads the saved invite once. Safe to call from many places; they all wait for the same read. */
export function hydratePendingInvite(): Promise<void> {
  if (!hydrated) {
    hydrated = (async () => {
      try {
        const loaded = parse(await AsyncStorage.getItem(STORAGE_KEY), Date.now());
        // Something saved while the read was running is newer than what was on disk.
        if (!current) {
          current = loaded;
          emit();
        }
      } catch {
        // An unreadable store means no pending invite, never a crash at start-up.
      }
    })();
  }

  return hydrated;
}

export function peekPendingInvite(): PendingInvite | null {
  return current;
}

export async function savePendingInvite(code: string, source: PendingInviteSource): Promise<void> {
  const normalized = normalizeInviteCode(code);
  if (!normalized) {
    return;
  }

  current = { code: normalized, source, savedAt: Date.now() };
  emit();
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Still held in memory for this session.
  }
}

export async function clearPendingInvite(): Promise<void> {
  current = null;
  emit();
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing more to do.
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePendingInvite(): PendingInvite | null {
  return useSyncExternalStore(subscribe, peekPendingInvite, peekPendingInvite);
}

export function resetPendingInviteForTests(): void {
  current = null;
  hydrated = null;
  listeners.clear();
}
