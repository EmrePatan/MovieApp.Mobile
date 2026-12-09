import { Tabs } from 'expo-router';
import { PrimaryTabBar } from '@/features/navigation/PrimaryTabBar';
import { DESKTOP_CONTENT_MAX_WIDTH, useIsDesktopWeb } from '@/features/navigation/desktop-layout';
import { useSyncWatchPlatformRegion } from '@/features/watch-platforms/watch-platforms';
import { colors } from '@/theme/colors';

const hiddenTabScreenOptions = { href: null } as const;

export default function TabsLayout() {
  useSyncWatchPlatformRegion();
  const isDesktop = useIsDesktopWeb();

  return (
    <Tabs
      tabBar={(props) => <PrimaryTabBar insets={props.insets} />}
      screenOptions={{
        headerShown: false,
        tabBarPosition: isDesktop ? 'top' : 'bottom',
        sceneStyle: [
          { backgroundColor: colors.background },
          isDesktop && { width: '100%', maxWidth: DESKTOP_CONTENT_MAX_WIDTH, alignSelf: 'center' },
        ],
      }}
    >
      <Tabs.Screen name="(app-shell)" options={{ headerShown: false }} />
      <Tabs.Screen name="profile" options={hiddenTabScreenOptions} />
    </Tabs>
  );
}
