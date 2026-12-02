import { Share } from 'react-native';

/**
 * Opens the share sheet with the invite message. Returns false when sharing is not possible here
 * (many desktop browsers have no share sheet), so the caller can show the link to copy by hand.
 * Closing the sheet is not a failure.
 */
export async function shareInviteMessage(message: string): Promise<boolean> {
  try {
    await Share.share({ message });
    return true;
  } catch (error) {
    // Closing the browser's share sheet also rejects.
    return (error as { name?: string } | null)?.name === 'AbortError';
  }
}
