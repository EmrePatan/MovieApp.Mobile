import { Tabs } from 'expo-router';
import { PrimaryTabBar } from '@/features/navigation/PrimaryTabBar';
import { useSyncWatchPlatformRegion } from '@/features/watch-platforms/watch-platforms';
import { colors } from '@/theme/colors';

const hiddenTabScreenOptions = { href: null } as const;

export default function TabsLayout() {
  useSyncWatchPlatformRegion();

  return (
    <Tabs
      tabBar={(props) => <PrimaryTabBar insets={props.insets} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="(app-shell)" options={{ headerShown: false }} />
      <Tabs.Screen name="profile" options={hiddenTabScreenOptions} />
    </Tabs>
  );
}
