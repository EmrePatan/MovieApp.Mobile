import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { AppText } from '@/components/common/AppText';
import { REMOTE_IMAGE_CACHE_POLICY } from '@/utils/cached-image';
import { formatRating } from '@/utils/format';
import { resolveImageUri } from '@/utils/image-url';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { typography } from '@/theme/typography';
import { borderRadius, spacing } from '@/theme/spacing';
import type { WatchRoomCandidate } from '../types';
import { resolveSwipe } from './resolve-swipe';

interface SwipeDeckCardProps {
  candidate: WatchRoomCandidate;
  posterHeight: number;
  onSwipe: (liked: boolean) => void;
}

/**
 * Drag right to like, left to skip. The two buttons under the card do the same for anyone who
 * cannot swipe. Give it a `key` per film so each card starts centred.
 */
export function SwipeDeckCard({ candidate, posterHeight, onSwipe }: SwipeDeckCardProps) {
  const offset = useSharedValue(0);
  const posterUri = resolveImageUri(candidate.posterUrl, 'w500');

  const gesture = Gesture.Pan()
    // Leaves vertical drags to the surrounding scroll view.
    .activeOffsetX([-12, 12])
    .failOffsetY([-16, 16])
    .onUpdate((event) => {
      offset.value = event.translationX;
    })
    .onEnd((event) => {
      const liked = resolveSwipe(event.translationX);
      if (liked === null) {
        offset.value = withSpring(0);
        return;
      }
      runOnJS(onSwipe)(liked);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }, { rotate: `${offset.value / 25}deg` }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[styles.card, animatedStyle]} testID="watch-room-card">
        {/* No pointer events: on web, dragging an <img> starts the browser's own drag and cancels the swipe. */}
        <View style={styles.posterWrap} testID="watch-room-poster">
          {posterUri ? (
            <Image
              source={{ uri: posterUri }}
              style={[styles.poster, { height: posterHeight }]}
              contentFit="contain"
              cachePolicy={REMOTE_IMAGE_CACHE_POLICY}
              accessible={false}
            />
          ) : (
            <View style={[styles.poster, styles.placeholder, { height: posterHeight }]} />
          )}
        </View>
        <AppText variant="subtitle" accessibilityRole="header" numberOfLines={2} style={styles.title}>
          {candidate.title}
        </AppText>
        <AppText variant="caption" muted>
          {[candidate.year, `★ ${formatRating(candidate.voteAverage)}`].filter(Boolean).join(' · ')}
        </AppText>
        <AppText variant="bodySmall" numberOfLines={3} style={styles.overview}>
          {candidate.overview ?? ''}
        </AppText>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: glass.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
  },
  posterWrap: { pointerEvents: 'none' },
  // Room for every line they may take, so the like and skip buttons do not move between films.
  title: { minHeight: typography.subtitle.lineHeight * 2 },
  overview: { minHeight: typography.bodySmall.lineHeight * 3 },
  poster: { width: '100%', borderRadius: borderRadius.md },
  placeholder: { backgroundColor: colors.surfaceElevated },
});
