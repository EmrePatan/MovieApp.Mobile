import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { DetailActionBar } from '../../shared/components/DetailActionBar';
import { DetailHeaderStack } from '../../shared/components/DetailHeaderStack';
import { DetailHero } from '../../shared/components/DetailHero';
import { DetailKeywords, DetailOverview } from '../../shared/components/DetailSections';
import { DetailUltraThinRatingRail } from '../../shared/components/DetailUltraThinRatingRail';
import { CastRail } from '@/features/details/credits/components/CastRail';
import { WhereToWatchRail } from '@/features/details/watch-providers/components/WhereToWatchRail';
import { ReviewsLinkRow } from '@/features/reviews/components/ReviewsLinkRow';
import { SimilarContentSection } from '@/features/recommendations/components/SimilarContentSection';
import { CatalogGallerySection } from '@/features/gallery/components/CatalogGallerySection';
import { useTvShowGallery } from '@/features/gallery/hooks/useGallery';
import { buildTvGalleryRoute } from '@/features/details/shared/routes';
import { SeasonList } from './SeasonList';
import { TvShowStatusPosterBar } from './TvShowStatusPosterBar';
import { formatTvDetailMetadataLine } from '../../shared/utils/format-detail-metadata';
import type { TvShowDetailsResponse } from '../types';
import { DetailFacts } from '../../shared/components/DetailFacts';
import { useDetailCertification } from '../../shared/hooks/useDetailCertification';
import { DetailDesktopColumns } from '../../shared/components/DetailDesktopColumns';

interface TvShowDetailContentProps {
  show: TvShowDetailsResponse;
}

export function TvShowDetailContent({ show }: TvShowDetailContentProps) {
  const { t } = useTranslation();
  const galleryQuery = useTvShowGallery(show.id);
  const certification = useDetailCertification(show.extras);
  const metadataLine = formatTvDetailMetadataLine({
    firstAirDate: show.firstAirDate,
    seasonCount: show.seasons.length,
    certification,
  });

  return (
    <View>
      <DetailHeaderStack>
        <DetailHero
        title={show.title}
        originalTitle={show.originalTitle}
        posterPath={show.posterPath}
        backdropPath={show.backdropPath}
        metadataLine={metadataLine}
        genres={show.genres}
        posterFooter={<TvShowStatusPosterBar status={show.status} />}
        posterAccessibilityLabel={t('common.posterAccessibility', { title: show.title })}
        trailer={{ contentType: 'tv', contentId: show.id }}
        share={{
          contentType: 'tv',
          contentId: show.id,
          firstAirDate: show.firstAirDate,
        }}
      />
      <DetailUltraThinRatingRail
        contentType="tv"
        contentId={show.id}
        catalogTmdbVoteAverage={show.voteAverage}
        contentTitle={show.title}
      />
      <DetailActionBar
        contentType="tv"
        contentId={show.id}
        showWatched
        showFollow={show.canFollow}
        watchEligible
        showPersonalRatingRow
      />
      </DetailHeaderStack>
      <DetailDesktopColumns
        main={
          <>
            <DetailOverview
              overview={show.overview}
              tagline={show.extras?.tagline}
              compactTop
            />
            <SeasonList tvShowId={show.id} seasons={show.seasons} showTitle={show.title} />
            <ReviewsLinkRow
              contentType="tv"
              contentId={show.id}
              contentTitle={show.title}
            />
            <WhereToWatchRail contentType="tv" contentId={show.id} />
          </>
        }
        side={
          <>
            <DetailKeywords keywords={show.keywords} />
            <DetailFacts extras={show.extras} />
          </>
        }
        wide={
          <>
            <CatalogGallerySection
              query={galleryQuery}
              seeAllRoute={buildTvGalleryRoute(show.id)}
            />
            <CastRail contentType="tv" contentId={show.id} title={show.title} />
            <SimilarContentSection contentType="tv" contentId={show.id} />
          </>
        }
        phone={
          <>
                <DetailOverview
                  overview={show.overview}
                  tagline={show.extras?.tagline}
                  compactTop
                />
                          <SeasonList tvShowId={show.id} seasons={show.seasons} showTitle={show.title} />
                          <ReviewsLinkRow
                  contentType="tv"
                  contentId={show.id}
                  contentTitle={show.title}
                />
                          <WhereToWatchRail contentType="tv" contentId={show.id} />
                          <DetailKeywords keywords={show.keywords} />
                          <DetailFacts extras={show.extras} />
                          <CatalogGallerySection
                  query={galleryQuery}
                  seeAllRoute={buildTvGalleryRoute(show.id)}
                />
                          <CastRail contentType="tv" contentId={show.id} title={show.title} />
                          <SimilarContentSection contentType="tv" contentId={show.id} />
                    </>
        }
      />
    </View>
  );
}
