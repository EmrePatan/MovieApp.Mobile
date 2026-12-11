import type { IncomingShareText } from './useIncomingShareText';

const NOOP = () => undefined;

/** Receiving shares is not supported on web; paste a link instead. */
export function useIncomingShareText(): IncomingShareText {
  return { text: null, clear: NOOP };
}
