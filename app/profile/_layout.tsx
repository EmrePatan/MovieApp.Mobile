import { Stack, useSegments } from 'expo-router';
import { View } from 'react-native';
import { DesktopColumn } from '@/components/layout/DesktopColumn';
import { detailChildStackScreenOptions } from '@/features/details/shared/navigation/detail-child-stack-options';
import { PrimaryTabBar } from '@/features/navigation/PrimaryTabBar';
import { useIsDesktopWeb } from '@/features/navigation/desktop-layout';
import { colors } from '@/theme/colors';

/** Poster grids already fill the desktop width, so they skip the centred column. */
const FULL_WIDTH_SCREENS = new Set(['history']);

export default function ProfileLayout() {
  const isDesktop = useIsDesktopWeb();
  const segments = useSegments() as string[];

  const stack = (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        ...detailChildStackScreenOptions,
      }}
    />
  );

  if (!isDesktop) {
    return stack;
  }

  const fullWidth = FULL_WIDTH_SCREENS.has(segments[segments.length - 1] ?? '');

  // /profile/* lives outside the (tabs) shell, so desktop web brings its own top menu.
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PrimaryTabBar />
      {fullWidth ? stack : <DesktopColumn>{stack}</DesktopColumn>}
    </View>
  );
}
