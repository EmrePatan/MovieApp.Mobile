const FILE_NAME = 'movie-cave-daily.png';

/**
 * Web has no native share sheet for a local file: expo-sharing hands the picture to
 * navigator.share as a URL, which the browser rejects ("Invalid URL"). Share the image as
 * a File where the browser allows it, otherwise save it as a download.
 */
export async function shareImageOnWeb(uri: string, text: string): Promise<'shared' | 'downloaded'> {
  const blob = await (await fetch(uri)).blob();
  const file = new File([blob], FILE_NAME, { type: 'image/png' });

  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text });
      return 'shared';
    } catch (error) {
      // Closing the share dialog is not a failure.
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'shared';
      }
      throw error;
    }
  }

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = FILE_NAME;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
  return 'downloaded';
}

/** Plain-text share for web: the share dialog where it exists, the clipboard otherwise. */
export async function shareTextOnWeb(text: string): Promise<void> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
    }
  }

  await navigator.clipboard.writeText(text);
}
