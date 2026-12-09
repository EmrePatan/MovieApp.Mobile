import type { ViewStyle } from 'react-native';
import { useIsDesktopWeb } from '@/features/navigation/desktop-layout';
import { premiumSheet } from '@/theme/premium-sheet';

const DESKTOP_SHEET_MAX_WIDTH = 560;

/**
 * Bottom sheets stretch across a 1440px window on desktop web. This turns one into a
 * centred modal window instead: pinned to the middle of the overlay, capped in width, rounded
 * on every corner. The backdrop behind it still closes the sheet. Phones get null.
 */
const desktopSheetStyle: ViewStyle = {
  position: 'absolute',
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
  margin: 'auto',
  width: '100%',
  maxWidth: DESKTOP_SHEET_MAX_WIDTH,
  // Shrinks the pinned box to its content so the auto margins can centre it vertically.
  height: 'fit-content' as unknown as ViewStyle['height'],
  borderBottomLeftRadius: premiumSheet.cornerRadius,
  borderBottomRightRadius: premiumSheet.cornerRadius,
  borderBottomWidth: 1,
};

export function useDesktopSheetStyle(): ViewStyle | null {
  return useIsDesktopWeb() ? desktopSheetStyle : null;
}
