import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { isApiError } from '@/api/errors';
import { AppText } from '@/components/common/AppText';
import { FeedbackMessage } from '@/components/feedback/FeedbackMessage';
import { openCatalogDetailFromFilmography } from '@/features/details/shared/navigation/catalog-detail-navigation';
import { openPersonFilmography } from '@/features/details/shared/navigation/person-filmography-navigation';
import { buildPersonFilmographyRoute } from '@/features/details/shared/routes';
import { HomeSectionHeader } from '@/features/home/components/HomeSectionHeader';
import { layout } from '@/theme/layout';
import { spacing } from '@/theme/spacing';
import type { PersonFilmographyEntry } from '../types';
import { rankFilmographyForKnownForPreview } from '../utils/rank-filmography-for-known-for-preview';
import { PersonFilmographyPreviewCard } from './PersonFilmographyPreviewCard';
import { RailList } from '@/features/navigation/RailList';

export const FILMOGRAPHY_PREVIEW_LIMIT = 10;

interface PersonFilmographyPreviewSectionProps {
  tmdbPersonId: number;
  filmography: PersonFilmographyEntry[];
}

export function PersonFilmographyPreviewSection({
  tmdbPersonId,
  filmography,
}: PersonFilmographyPreviewSectionProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const resolvingKeyRef = useRef<string | null>(null);
  const [resolvingKey, setResolvingKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const previewItems = useMemo(
    () => rankFilmographyForKnownForPreview(filmography).slice(0, FILMOGRAPHY_PREVIEW_LIMIT),
    [filmography],
  );

  const handlePress = useCallback(
    async (entry: PersonFilmographyEntry) => {
      const entryKey = `${entry.mediaType}-${entry.tmdbId}`;
      if (resolvingKeyRef.current) {
        return;
      }

      setErrorMessage(null);
      resolvingKeyRef.current = entryKey;
      setResolvingKey(entryKey);

      try {
        await openCatalogDetailFromFilmography(router, entry, { queryClient });
      } catch (error) {
        setErrorMessage(
          isApiError(error)
            ? error.userMessage
            : t('details.sections.filmographyOpenError'),
        );
      } finally {
        resolvingKeyRef.current = null;
        setResolvingKey(null);
      }
    },
    [queryClient, router, t],
  );

  const handleSeeAllPress = useCallback(() => {
    openPersonFilmography(router, buildPersonFilmographyRoute(tmdbPersonId));
  }, [router, tmdbPersonId]);

  if (filmography.length === 0) {
    return (
      <View style={styles.container} testID="person-filmography-empty">
        <HomeSectionHeader title={t('details.sections.knownFor')} />
        <AppText variant="bodySmall" muted style={styles.empty}>
          {t('details.sections.knownForEmpty')}
        </AppText>
      </View>
    );
  }

  return (
    <View style={styles.container} testID="person-filmography-preview">
      <HomeSectionHeader
        title={t('details.sections.knownFor')}
        onSeeAllPress={filmography.length > FILMOGRAPHY_PREVIEW_LIMIT ? handleSeeAllPress : undefined}
      />
      <FeedbackMessage
        message={errorMessage}
        tone="error"
        onDismiss={() => setErrorMessage(null)}
      />
      <RailList
        horizontal
        data={previewItems}
        keyExtractor={(entry) => `${entry.mediaType}-${entry.tmdbId}`}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        initialNumToRender={FILMOGRAPHY_PREVIEW_LIMIT}
        maxToRenderPerBatch={layout.horizontalList.maxToRenderPerBatch}
        windowSize={layout.horizontalList.windowSize}
        renderItem={({ item }) => {
          const entryKey = `${item.mediaType}-${item.tmdbId}`;

          return (
            <PersonFilmographyPreviewCard
              entry={item}
              busy={resolvingKey === entryKey}
              onPress={handlePress}
            />
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
  listContent: {
    paddingHorizontal: layout.screenPaddingHorizontal,
    gap: spacing.md,
  },
  empty: {
    paddingHorizontal: spacing.lg,
  },
});
