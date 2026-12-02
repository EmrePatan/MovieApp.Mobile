import AsyncStorage from '@react-native-async-storage/async-storage';
import { uuid } from 'expo-modules-core';

const STORAGE_KEY = 'watch-together.rooms.v1';
/** Rooms live 24 hours; nothing older is worth keeping. */
const KEEP_MS = 25 * 60 * 60 * 1000;

export interface StoredWatchRoom {
  token: string;
  participantKey: string;
  savedAt: number;
  /** Host only. The server keeps a hash of the invite token, so the link lives here. */
  roomId?: string;
  inviteUrl?: string;
}

/**
 * The secret that stands for this device in one room. Two native version 4 UUIDs come from the
 * platform's secure random source and carry about 244 random bits.
 */
export function createParticipantKey(): string {
  return `${uuid.v4()}${uuid.v4()}`.replace(/-/g, '');
}

async function readAll(now: number): Promise<StoredWatchRoom[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? (parsed as StoredWatchRoom[]).filter((room) => now - room.savedAt < KEEP_MS)
      : [];
  } catch {
    return [];
  }
}

// Writes are chained: two read-modify-write cycles at once would drop one of the keys.
let queue: Promise<unknown> = Promise.resolve();

function serialised<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task, task);
  queue = result.catch(() => undefined);
  return result;
}

export function listStoredWatchRooms(): Promise<StoredWatchRoom[]> {
  return serialised(() => readAll(Date.now()));
}

export function saveWatchRoom(room: Omit<StoredWatchRoom, 'savedAt'>): Promise<void> {
  return serialised(async () => {
    const now = Date.now();
    const others = (await readAll(now)).filter((item) => item.token !== room.token);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([...others, { ...room, savedAt: now }]));
  });
}

/** The same key every time, so a retried join keeps the same seat. */
export function getOrCreateWatchRoom(token: string): Promise<StoredWatchRoom> {
  return serialised(async () => {
    const now = Date.now();
    const rooms = await readAll(now);
    const existing = rooms.find((room) => room.token === token);
    if (existing) {
      return existing;
    }

    const created = { token, participantKey: createParticipantKey(), savedAt: now };
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([...rooms, created]));
    return created;
  });
}
