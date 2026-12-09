import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SkeletonBlock } from '@/components/loading/SkeletonBlock';
import { HomeSectionHeader } from '@/features/home/components/HomeSectionHeader';
import { openCreditsDetail } from '@/features/details/shared/navigation/credits-detail-navigation';
import { openPersonDetail } from '@/features/details/shared/navigation/person-detail-navigation';
import { buildCreditsRoute } from '@/features/details/shared/routes';
import { useMovieCredits, useTvShowCredits } from '../hooks/useCredits';
import type { CastMember } from '../types';
import { CastRailItem } from './CastRailItem';
import { spacing } from '@/theme/spacing';
import { RailScrollView } from '@/features/navigation/RailList';
import { useIsDesktopWeb } from '@/features/navigation/desktop-layout';

const MAX_CAST_ITEMS = 8;
const PORTRAIT_SIZE = 72;
// A wide screen has room for larger portraits and a longer row.
const DESKTOP_MAX_CAST_ITEMS = 12;
const DESKTOP_PORTRAIT_SIZE = 112;

interface CastRailProps {
  contentType: 'movie' | 'tv';
  contentId: string;
  title?: string;
}

export function CastRail({ contentType, contentId, title }: CastRailProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const isDesktop = useIsDesktopWeb();
  const portraitSize = isDesktop ? DESKTOP_PORTRAIT_SIZE : PORTRAIT_SIZE;
  const maxCastItems = isDesktop ? DESKTOP_MAX_CAST_ITEMS : MAX_CAST_ITEMS;
  const movieQuery = useMovieCredits(contentType === 'movie' ? contentId : '');
  const tvQuery = useTvShowCredits(contentType === 'tv' ? contentId : '');
  const query = contentType === 'movie' ? movieQuery : tvQuery;

  const handleCastPress = useCallback(
    (member: CastMember) => {
      if (member.providerPersonId == null) {
        return;
      }

      openPersonDetail(router, member.providerPersonId);
    },
    [contentId, contentType, router],
  );

  const handleSeeAllPress = useCallback(() => {
    openCreditsDetail(router, buildCreditsRoute(contentType, contentId, { title }));
  }, [contentId, contentType, router, title]);

  if (query.isLoading) {
    return (
      <View style={styles.container} testID="cast-rail-loading">
        <HomeSectionHeader title={t('details.credits.title')} />
        <RailScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        >
          {Array.from({ length: 6 }, (_, index) => (
            <View key={index} style={[styles.skeletonItem, { width: portraitSize }]}>
              <SkeletonBlock
                width={portraitSize}
                height={portraitSize}
                style={{ borderRadius: portraitSize / 2 }}
              />
              <SkeletonBlock width={portraitSize} height={12} />
              <SkeletonBlock width={portraitSize * 0.8} height={10} />
            </View>
          ))}
        </RailScrollView>
      </View>
    );
  }

  if (query.isError || !query.data) {
    return null;
  }

  const cast = query.data.cast ?? [];
  const crew = query.data.crew ?? [];
  const hasCast = cast.length > 0;
  const hasCrew = crew.length > 0;
  const showSeeAll = cast.length > maxCastItems || hasCrew;

  if (!hasCast && !hasCrew) {
    return null;
  }

  const previewCast = cast.slice(0, maxCastItems);

  return (
    <View
      style={styles.container}
      testID={hasCast ? 'cast-rail' : 'cast-rail-crew-only'}
    >
      <HomeSectionHeader
        title={t('details.credits.title')}
        onSeeAllPress={showSeeAll ? handleSeeAllPress : undefined}
      />
      {hasCast ? (
        <RailScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        >
          {previewCast.map((member, index) => (
            <CastRailItem
              key={`${member.providerPersonId ?? member.name}-${index}`}
              member={member}
              size={portraitSize}
              onPress={handleCastPress}
            />
          ))}
        </RailScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    flexDirection: 'row',
  },
  skeletonItem: {
    width: PORTRAIT_SIZE,
    alignItems: 'center',
    gap: spacing.xs,
  },
  skeletonPortrait: {
    borderRadius: PORTRAIT_SIZE / 2,
  },
});
