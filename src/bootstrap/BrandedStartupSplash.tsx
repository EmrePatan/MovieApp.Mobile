import { Image, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useIsDesktopWeb } from '@/features/navigation/desktop-layout';
import { BRANDED_SPLASH_BACKGROUND } from './startup-splash-timing';

const MOVIE_CAVE_SPLASH_IMAGE = require('../../assets/splash/movie-cave-splash.png');
const MOVIE_CAVE_LOGO = require('../../assets/images/branding/movie-cave-horizontal-logo.png');
// The logo file is 2172x724, i.e. 3:1.
const DESKTOP_LOGO_WIDTH = 320;
const DESKTOP_LOGO_ASPECT = 3;

interface BrandedStartupSplashProps {
  onLayout?: (event: LayoutChangeEvent) => void;
}

export function BrandedStartupSplash({ onLayout }: BrandedStartupSplashProps) {
  // The splash picture is a portrait phone image; stretched over a wide window it is cropped and soft.
  const isDesktop = useIsDesktopWeb();

  return (
    <View style={styles.container} onLayout={onLayout} testID="branded-startup-splash">
      <StatusBar style="light" />
      {isDesktop ? (
        <View style={styles.desktopCenter}>
          <Image
            source={MOVIE_CAVE_LOGO}
            style={styles.desktopLogo}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
            accessible={false}
          />
        </View>
      ) : (
        <Image
          source={MOVIE_CAVE_SPLASH_IMAGE}
          style={styles.image}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
          accessible={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BRANDED_SPLASH_BACKGROUND,
  },
  image: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  desktopCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  desktopLogo: {
    width: DESKTOP_LOGO_WIDTH,
    height: Math.round(DESKTOP_LOGO_WIDTH / DESKTOP_LOGO_ASPECT),
  },
});
