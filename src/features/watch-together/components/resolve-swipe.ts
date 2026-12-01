const SWIPE_THRESHOLD = 90;

/** true: liked, false: skipped, null: not far enough to count. */
export function resolveSwipe(translationX: number): boolean | null {
  'worklet';
  return Math.abs(translationX) < SWIPE_THRESHOLD ? null : translationX > 0;
}
