import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { WatchlistMembersScreenContent } from '@/features/watchlists/components/WatchlistMembersScreenContent';
import { colors } from '@/theme/colors';

export default function WatchlistMembersScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const watchlistId = typeof id === 'string' ? id : '';

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      {watchlistId ? <WatchlistMembersScreenContent watchlistId={watchlistId} /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
});
