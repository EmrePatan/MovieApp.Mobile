/** `textTransform: 'uppercase'` can turn the Turkish "i" into a dotless "I". */
export function toUpperForLocale(value: string, localeTag: string): string {
  return (localeTag.startsWith('tr') ? value.replace(/i/g, 'İ') : value).toUpperCase();
}

/**
 * Uppercases the text content of an element made only of strings and numbers.
 * Returns null when it also holds elements, which keep their own text styling.
 */
export function toUpperTextContent(content: unknown, localeTag: string): string | null {
  const parts = Array.isArray(content) ? content : [content];
  let text = '';
  for (const part of parts) {
    if (part == null || typeof part === 'boolean') continue;
    if (typeof part !== 'string' && typeof part !== 'number') return null;
    text += String(part);
  }
  return toUpperForLocale(text, localeTag);
}
