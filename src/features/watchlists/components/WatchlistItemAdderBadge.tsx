import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { UserAvatar } from '@/components/common/UserAvatar';
import { colors } from '@/theme/colors';
import type { WatchlistItemAdder } from '../types';

const SIZE = 22;

/** Small avatar on a poster in a shared list: who added the title. */
export const WatchlistItemAdderBadge = memo(function WatchlistItemAdderBadge({
  adder,
}: {
  adder: WatchlistItemAdder;
}) {
  const { t } = useTranslation();
  const label = adder.isHidden || !adder.displayName
    ? t('sharedWatchlists.addedByHidden')
    : t('sharedWatchlists.addedBy', { name: adder.displayName });

  return (
    <View
      style={styles.badge}
      accessible
      accessibilityLabel={label}
      pointerEvents="none"
      testID="watchlist-item-adder-badge"
    >
      {adder.isHidden || !adder.displayName ? (
        <View style={styles.hidden}>
          <Ionicons name="person" size={12} color={colors.textMuted} />
        </View>
      ) : (
        <UserAvatar displayName={adder.displayName} effectiveAvatarUrl={adder.avatarUrl} size={SIZE} />
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    borderRadius: SIZE,
    borderWidth: 1.5,
    borderColor: colors.background,
  },
  hidden: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.overlay,
  },
});
