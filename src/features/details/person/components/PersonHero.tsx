import { memo, useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useIsDesktopWeb, useLayoutWindow } from '@/features/navigation/desktop-layout';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/common/AppText';
import { ImageViewerModal } from '@/features/gallery/components/ImageViewerModal';
import { createGalleryImageFromPath } from '@/features/gallery/utils/gallery-images';
import { CatalogImage } from '@/features/details/shared/components/CatalogImage';
import { DetailBackButton } from '@/features/details/shared/components/DetailBackButton';
import { DetailDirectionalFrame } from '@/features/details/shared/components/DetailDirectionalFrame';
import { DetailScrim } from '@/features/details/shared/components/DetailScrim';
import { DETAIL_DIRECTIONAL_FRAME_BORDER } from '@/features/details/shared/detailDirectionalFrame';
import { formatIsoDate, formatKnownForDepartment } from '@/utils/format';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { borderRadius, spacing } from '@/theme/spacing';
import { interaction } from '@/theme/interaction';
import { i18n } from '@/i18n';

const DESKTOP_HERO_HEIGHT = 140;

interface PersonHeroProps {
  name: string;
  profileImagePath: string | null;
  knownForDepartment: string | null;
  birthday: string | null;
  deathday: string | null;
  placeOfBirth: string | null;
}

export const PersonHero = memo(function PersonHero({
  name,
  profileImagePath,
  knownForDepartment,
  birthday,
  deathday,
  placeOfBirth,
}: PersonHeroProps) {
  const { t } = useTranslation();
  const { width } = useLayoutWindow();
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktopWeb();
  // A portrait stretched across a desktop-wide banner crops to a few pixels of face,
  // so desktop gets a short plain banner and the portrait stays in the frame below.
  const showBackdropImage = Boolean(profileImagePath) && !isDesktop;
  const heroHeight = isDesktop
    ? DESKTOP_HERO_HEIGHT
    : Math.round(Math.min(360, Math.max(260, width * 0.62)));
  const portraitSize = Math.round(Math.min(148, width * 0.36));
  const portraitInnerSize = portraitSize - DETAIL_DIRECTIONAL_FRAME_BORDER * 2;

  const birthLine = formatLifeDates(birthday, deathday);
  const departmentLine = formatKnownForDepartment(knownForDepartment);
  const metaParts = [departmentLine, birthLine, placeOfBirth].filter(Boolean);
  const [isPortraitViewerOpen, setIsPortraitViewerOpen] = useState(false);

  const portraitImages = useMemo(
    () => (profileImagePath ? [createGalleryImageFromPath(profileImagePath, 'profile')] : []),
    [profileImagePath],
  );

  const openPortraitViewer = useCallback(() => {
    if (profileImagePath) {
      setIsPortraitViewerOpen(true);
    }
  }, [profileImagePath]);

  const closePortraitViewer = useCallback(() => {
    setIsPortraitViewerOpen(false);
  }, []);

  const portraitLabel = t('details.sections.personPortrait', { name });

  const portraitBody =
    profileImagePath ? (
      <Pressable
        onPress={openPortraitViewer}
        accessibilityRole="button"
        accessibilityLabel={portraitLabel}
        accessibilityHint={t('details.sections.opensPortraitFullscreen')}
        style={({ pressed }) => [pressed && styles.portraitPressed]}
        testID="person-hero-portrait"
      >
        <CatalogImage
          path={profileImagePath}
          width={portraitInnerSize}
          height={portraitInnerSize}
          rounded
          accessibilityLabel={portraitLabel}
        />
      </Pressable>
    ) : (
      <View style={[styles.portraitFallback, { width: portraitInnerSize, height: portraitInnerSize }]}>
        <Ionicons name="person-outline" size={48} color={colors.textMuted} />
      </View>
    );

  return (
    <View style={styles.container}>
      <View style={[styles.mediaContainer, { height: heroHeight }]}>
        {showBackdropImage ? (
          <CatalogImage
            path={profileImagePath}
            width={width}
            height={heroHeight}
            accessibilityLabel={t('details.sections.personPortraitBackdrop', { name })}
          />
        ) : (
          <View style={[styles.fallbackBackdrop, { height: heroHeight }]} />
        )}
        <DetailScrim />
        <DetailBackButton variant="overlay" topOffset={insets.top + spacing.sm} />
      </View>

      <View style={styles.content}>
        <DetailDirectionalFrame
          variant="gold"
          borderRadius={borderRadius.lg}
          style={{ width: portraitSize, height: portraitSize }}
        >
          {portraitBody}
        </DetailDirectionalFrame>

        <View style={styles.textBlock}>
          <AppText variant="title" numberOfLines={3}>
            {name}
          </AppText>
          {metaParts.length > 0 ? (
            <View style={styles.metaList}>
              {metaParts.map((part) => (
                <AppText key={part} variant="bodySmall" muted numberOfLines={2}>
                  {part}
                </AppText>
              ))}
            </View>
          ) : null}
        </View>
      </View>

      {isPortraitViewerOpen ? (
        <ImageViewerModal
          visible
          images={portraitImages}
          initialIndex={0}
          onClose={closePortraitViewer}
        />
      ) : null}
    </View>
  );
});

function formatLifeDates(birthday: string | null, deathday: string | null): string | null {
  const birth = formatIsoDate(birthday);
  if (!birth) {
    return null;
  }

  const death = formatIsoDate(deathday);
  return death
    ? i18n.t('common.lifeDates', { birth, death })
    : i18n.t('common.bornDate', { date: birth });
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  mediaContainer: {
    overflow: 'hidden',
    backgroundColor: glass.panelElevated,
  },
  fallbackBackdrop: {
    width: '100%',
    backgroundColor: glass.panelElevated,
  },
  content: {
    marginTop: -72,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.md,
  },
  portraitFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.lg,
    backgroundColor: glass.panelElevated,
  },
  textBlock: {
    flex: 1,
    paddingBottom: spacing.xs,
    gap: spacing.xs,
  },
  metaList: {
    gap: 2,
  },
  portraitPressed: {
    opacity: interaction.pressedOpacity,
  },
});
