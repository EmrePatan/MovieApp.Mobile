import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LibraryHubContent } from '@/features/library/components/LibraryHubContent';
import { LibraryImportBanner } from '@/features/library-import/LibraryImportBanner';
import { LibraryHubSearchProvider } from '@/features/library/context/LibraryHubSearchContext';
import { OwnProfileTabHeader } from '@/features/profile/components/OwnProfileTabHeader';
import { PRODUCT_METRICS } from '@/features/metrics/product-metric-types';
import { useTrackProductMetricOnFocus } from '@/features/metrics/use-track-product-metric-on-focus';
import { colors } from '@/theme/colors';

export default function LibraryTabScreen() {
  useTrackProductMetricOnFocus(PRODUCT_METRICS.libraryOpened);

  return (
    <SafeAreaView style={styles.screen} edges={['left', 'right']}>
      <LibraryHubSearchProvider>
        <View style={styles.content}>
          <LibraryHubContent banner={
              <>
                <OwnProfileTabHeader />
                <LibraryImportBanner />
              </>
            } quickActionsEnabled={false} />
        </View>
      </LibraryHubSearchProvider>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
});
