import { Image, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  IMPORT_SOURCE_BRANDS,
  type ImportSourceId,
} from '@/features/library-import/import-sources';
import { borderRadius } from '@/theme/spacing';

interface ImportSourceBrandIconProps {
  source: ImportSourceId;
  size?: number;
}

/** Brand mark in a rounded plate for the library-import guide. */
export function ImportSourceBrandIcon({ source, size = 40 }: ImportSourceBrandIconProps) {
  const brand = IMPORT_SOURCE_BRANDS[source];
  const markSize = size * brand.markScale;

  return (
    <View
      style={[
        styles.plate,
        {
          width: size,
          height: size,
          borderRadius: Math.max(borderRadius.sm, size * 0.22),
          backgroundColor: brand.plate,
        },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no"
      accessibilityLabel={brand.name}
    >
      {brand.mark === 'image' ? (
        <Image
          source={brand.source}
          style={{ width: markSize, height: markSize }}
          resizeMode="contain"
          fadeDuration={0}
        />
      ) : (
        <Svg width={markSize} height={markSize} viewBox="0 0 24 24">
          <Path d={brand.path} fill={brand.pathFill} />
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  plate: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
