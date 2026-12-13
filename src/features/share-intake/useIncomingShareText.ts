import { useMemo } from 'react';
import { useIncomingShare } from 'expo-sharing';
import { extractShareText } from './share-text';

export interface IncomingShareText {
  text: string | null;
  /** Clears the native payloads so the same share is not handled twice. */
  clear: () => void;
}

/** Text or link shared into the app from another app (iOS share extension, Android SEND intent). */
export function useIncomingShareText(): IncomingShareText {
  const { sharedPayloads, clearSharedPayloads } = useIncomingShare();
  const text = useMemo(() => extractShareText(sharedPayloads), [sharedPayloads]);

  return { text, clear: clearSharedPayloads };
}
