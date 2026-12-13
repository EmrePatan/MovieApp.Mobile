import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { AppText } from '@/components/common/AppText';
import { DesktopArrowButton } from '@/features/navigation/DesktopArrowButton';
import { REMOTE_IMAGE_CACHE_POLICY } from '@/utils/cached-image';
import { borderRadius, spacing } from '@/theme/spacing';
import { colors } from '@/theme/colors';
import { resolveHomeHeroBackdropUri, resolveHomeHeroPosterUri } from '../utils/home-hero-image';
import type { HomeItem } from '../types';
import { HomeHeroMetadata } from './HomeHeroMetadata';
import { HomeHeroPaginationDots } from './HomeHeroPaginationDots';

const AUTO_ADVANCE_MS = 6000;
const HERO_HEIGHT = 440;

interface HomeDesktopHeroProps {
  items: HomeItem[];
  onItemPress: (item: HomeItem) => void;
  isScreenFocused: boolean;
}

/** Wide backdrop slideshow that replaces the phone poster carousel on desktop web. */
export function HomeDesktopHero({ items, onItemPress, isScreenFocused }: HomeDesktopHeroProps) {
  const [index, setIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const count = items.length;
  // The list can shrink while a later slide is showing.
  const activeIndex = index < count ? index : 0;
  const item = items[activeIndex];

  useEffect(() => {
    if (count <= 1 || isHovered || !isScreenFocused) {
      return undefined;
    }

    const timer = setTimeout(() => setIndex((activeIndex + 1) % count), AUTO_ADVANCE_MS);
    return () => clearTimeout(timer);
  }, [activeIndex, count, isHovered, isScreenFocused]);

  if (!item) {
    return null;
  }

  const imageUri =
    resolveHomeHeroBackdropUri(item.backdropUrl) ?? resolveHomeHeroPosterUri(item.posterUrl);

  return (
    <View
      style={styles.container}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
    >
      <Pressable
        testID="home-desktop-hero"
        accessibilityRole="button"
        accessibilityLabel={item.title}
        onPress={() => onItemPress(item)}
        style={styles.slide}
      >
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition="top"
            cachePolicy={REMOTE_IMAGE_CACHE_POLICY}
            transition={200}
          />
        ) : null}
        <LinearGradient
          colors={['rgba(5, 5, 8, 0)', 'rgba(5, 5, 8, 0.92)']}
          locations={[0.4, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.caption}>
          <AppText variant="title" numberOfLines={2}>
            {item.title}
          </AppText>
          <HomeHeroMetadata
            contentType={item.contentType}
            releaseDate={item.releaseDate}
            voteAverage={item.voteAverage}
          />
        </View>
      </Pressable>
      {count > 1 ? (
        <>
          <DesktopArrowButton
            direction="previous"
            onPress={() => setIndex((activeIndex - 1 + count) % count)}
            style={styles.previous}
          />
          <DesktopArrowButton
            direction="next"
            onPress={() => setIndex((activeIndex + 1) % count)}
            style={styles.next}
          />
          <View style={styles.dots}>
            <HomeHeroPaginationDots count={count} activeIndex={activeIndex} />
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
  slide: {
    height: HERO_HEIGHT,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: colors.surface,
  },
  caption: {
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.xl,
    maxWidth: 640,
  },
  previous: {
    left: spacing.md,
  },
  next: {
    right: spacing.md,
  },
  dots: {
    position: 'absolute',
    right: spacing.xl,
    bottom: spacing.lg,
  },
});
