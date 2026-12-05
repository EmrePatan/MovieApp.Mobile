import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WatchlistInvitationsScreenContent } from '@/features/watchlists/components/WatchlistInvitationsScreenContent';
import { colors } from '@/theme/colors';

export default function WatchlistInvitationsScreen() {
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <WatchlistInvitationsScreenContent />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
});
