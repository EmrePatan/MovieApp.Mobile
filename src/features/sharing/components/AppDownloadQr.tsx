import { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { toQR } from 'toqr';

/** Light border around the code; the QR spec asks for four modules. */
const QUIET_ZONE = 4;

/** One SVG path for all dark modules, so a 29×29 code is one node instead of hundreds. */
export function buildQrPath(modules: Uint8Array): { size: number; path: string } {
  const size = Math.round(Math.sqrt(modules.length));
  let path = '';
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (modules[y * size + x]) {
        path += `M${x + QUIET_ZONE} ${y + QUIET_ZONE}h1v1h-1z`;
      }
    }
  }
  return { size, path };
}

interface AppDownloadQrProps {
  value: string;
  /** Rendered width and height, in points. */
  size: number;
  testID?: string;
}

/**
 * A QR code for the download link, dark on a light square so phone cameras read it on the dark
 * share cards. Drawn with SVG so the captured image stays sharp.
 */
export function AppDownloadQr({ value, size, testID }: AppDownloadQrProps) {
  const qr = useMemo(() => buildQrPath(toQR(value)), [value]);
  const total = qr.size + QUIET_ZONE * 2;

  return (
    <View
      testID={testID}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: size * 0.08, overflow: 'hidden' }}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${total} ${total}`}>
        <Rect x={0} y={0} width={total} height={total} fill="#F6EFDF" />
        <Path d={qr.path} fill="#120E16" />
      </Svg>
    </View>
  );
}
