/**
 * Copies the share caption before an image share. The OS image share sheet carries no text, so the
 * member pastes it into their post. Resolves false when the clipboard is unavailable.
 */
export async function copyShareText(text: string): Promise<boolean> {
  try {
    // Optional native module: a dev client built without ExpoClipboard throws on load.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Clipboard = require('expo-clipboard') as {
      setStringAsync: (value: string) => Promise<boolean>;
    };
    await Clipboard.setStringAsync(text);
    return true;
  } catch {
    return false;
  }
}
