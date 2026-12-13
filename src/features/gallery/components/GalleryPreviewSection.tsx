import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { openGalleryDetail } from '@/features/details/shared/navigation/gallery-detail-navigation';
import { SkeletonBlock } from '@/components/loading/SkeletonBlock';
import { HomeSectionHeader } from '@/features/home/components/HomeSectionHeader';
import { resolveThumbnailImageUri } from '@/utils/image-url';
import type { GalleryImage } from '../types';
import { galleryImageKey, getGalleryPreviewImages } from '../utils/gallery-images';
import { ImageViewerModal } from './ImageViewerModal';
import { colors } from '@/theme/colors';
import { layout } from '@/theme/layout';
import { spacing } from '@/theme/spacing';
import { RailScrollView } from '@/features/navigation/RailList';
import { useIsDesktopWeb } from '@/features/navigation/desktop-layout';

const PREVIEW_WIDTH = 112;
const DESKTOP_PREVIEW_WIDTH = 220;
const PREVIEW_ASPECT = 0.67;

interface GalleryPreviewSectionProps {
  title: string;
  images: GalleryImage[];
  isLoading?: boolean;
  seeAllRoute?: string;
}

export function GalleryPreviewSection({
  title,
  images,
  isLoading = false,
  seeAllRoute,
}: GalleryPreviewSectionProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const isDesktop = useIsDesktopWeb();
  const previewWidth = isDesktop ? DESKTOP_PREVIEW_WIDTH : PREVIEW_WIDTH;
  const previewHeight = Math.round(previewWidth * PREVIEW_ASPECT);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const previewImages = useMemo(() => getGalleryPreviewImages(images), [images]);

  const handleSeeAllPress = useCallback(() => {
    if (!seeAllRoute) {
      return;
    }

    openGalleryDetail(router, seeAllRoute);
  }, [router, seeAllRoute]);

  const handleImagePress = useCallback((index: number) => {
    setViewerIndex(index);
  }, []);

  const handleCloseViewer = useCallback(() => {
    setViewerIndex(null);
  }, []);

  if (isLoading) {
    return (
      <View style={styles.container} testID="gallery-preview-loading">
        <HomeSectionHeader title={title} />
        <RailScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        >
          {Array.from({ length: 4 }, (_, index) => (
            <SkeletonBlock
              key={`gallery-preview-skeleton-${index}`}
              width={previewWidth}
              height={previewHeight}
              style={styles.previewItem}
            />
          ))}
        </RailScrollView>
      </View>
    );
  }

  if (previewImages.length === 0) {
    return null;
  }

  return (
    <View style={styles.container} testID="gallery-preview">
      <HomeSectionHeader
        title={title}
        onSeeAllPress={seeAllRoute ? handleSeeAllPress : undefined}
      />
      <RailScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      >
        {previewImages.map((item, index) => {
          const uri = resolveThumbnailImageUri(item.filePath);

          return (
            <Pressable
              key={galleryImageKey(item, index)}
              accessibilityRole="button"
              accessibilityLabel={t('gallery.previewImageAccessibility', { index: index + 1 })}
              onPress={() => handleImagePress(index)}
              style={[
                styles.previewItem,
                styles.previewFrame,
                { width: previewWidth, height: previewHeight },
              ]}
              testID={`gallery-preview-item-${index}`}
            >
              {uri ? (
                <Image source={{ uri }} style={styles.image} resizeMode="cover" />
              ) : (
                <View style={styles.placeholder} />
              )}
            </Pressable>
          );
        })}
      </RailScrollView>

      {viewerIndex !== null ? (
        <ImageViewerModal
          visible
          images={images}
          initialIndex={viewerIndex}
          onClose={handleCloseViewer}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.lg,
  },
  listContent: {
    paddingHorizontal: layout.screenPaddingHorizontal,
    gap: spacing.sm,
  },
  previewItem: {
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  previewFrame: {
    width: PREVIEW_WIDTH,
    height: Math.round(PREVIEW_WIDTH * PREVIEW_ASPECT),
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    backgroundColor: colors.surface,
  },
});
