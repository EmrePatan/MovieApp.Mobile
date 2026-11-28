import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { Screen } from '@/components/common/Screen';
import { DetailBackButton } from '@/features/details/shared/components/DetailScreenScaffold';
import type { ImportJob } from '@/features/library-import/import-api';
import {
  describeUnmatchedRow,
  importProgressPercent,
  isImportRunning,
} from '@/features/library-import/import-job-state';
import { useLibraryImport } from '@/features/library-import/useLibraryImport';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { spacing } from '@/theme/spacing';

const SOURCES = ['imdb', 'letterboxd', 'netflix'] as const;
const SOURCE_NAMES = { imdb: 'IMDb', letterboxd: 'Letterboxd', netflix: 'Netflix' } as const;

/** Brings an existing library over from IMDb, Letterboxd or Netflix export files. */
export default function LibraryImportScreen() {
  const { t } = useTranslation();
  const { job, isLoading, isLoadError, reload, isBusy, error, chooseFiles, confirm, retry, remove } =
    useLibraryImport();

  return (
    <Screen scrollable>
      <View style={styles.content}>
        <DetailBackButton />
        <AppText variant="title" accessibilityRole="header">
          {t('libraryImport.title')}
        </AppText>

        {error ? (
          <AppText variant="bodySmall" style={styles.error} accessibilityRole="alert">
            {t(`libraryImport.error_${error}`)}
          </AppText>
        ) : null}

        {isLoading ? (
          <ActivityIndicator color={colors.accent} />
        ) : isLoadError ? (
          <>
            <AppText variant="bodySmall" muted>
              {t('libraryImport.error_generic')}
            </AppText>
            <AppButton title={t('common.retry')} variant="secondary" onPress={reload} />
          </>
        ) : !job ? (
          <>
            <AppText variant="bodySmall" muted>
              {t('libraryImport.intro')}
            </AppText>
            {SOURCES.map((source) => (
              <View key={source} style={styles.card}>
                <AppText style={styles.cardTitle}>{SOURCE_NAMES[source]}</AppText>
                <AppText variant="bodySmall" muted>
                  {t(`libraryImport.${source}Help`)}
                </AppText>
              </View>
            ))}
            <AppText variant="caption" muted>
              {t('libraryImport.rules')}
            </AppText>
            <AppButton
              title={t('libraryImport.chooseFile')}
              loading={isBusy}
              onPress={chooseFiles}
            />
          </>
        ) : isImportRunning(job.status) ? (
          <View style={styles.progress} accessibilityLiveRegion="polite">
            <ActivityIndicator color={colors.accent} />
            <AppText testID="import-progress">
              {t(`libraryImport.${job.status}`, { done: job.processed, total: job.total })}
            </AppText>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${importProgressPercent(job)}%` }]} />
            </View>
            <AppText variant="bodySmall" muted center>
              {t('libraryImport.backgroundNote')}
            </AppText>
            <AppButton
              title={t('libraryImport.stop')}
              variant="ghost"
              disabled={isBusy}
              onPress={() => remove(job.id)}
            />
          </View>
        ) : job.status === 'awaitingConfirmation' ? (
          <>
            <View style={styles.card}>
              <AppText style={styles.cardTitle} testID="import-preview-ready">
                {t('libraryImport.previewReady', { total: job.ready })}
              </AppText>
              {job.skipped > 0 ? (
                <AppText variant="bodySmall" muted>
                  {t('libraryImport.skipped', { total: job.skipped })}
                </AppText>
              ) : null}
              {job.failed > 0 ? (
                <AppText variant="bodySmall" muted>
                  {t('libraryImport.previewFailed', { total: job.failed })}
                </AppText>
              ) : null}
              <AppText variant="bodySmall" muted>
                {t('libraryImport.previewNothingWritten')}
              </AppText>
            </View>
            {job.ready > 0 ? (
              <AppButton
                title={t('libraryImport.confirm', { total: job.ready })}
                loading={isBusy}
                onPress={() => confirm(job.id)}
              />
            ) : null}
            <AppButton
              title={t('common.cancel')}
              variant="ghost"
              disabled={isBusy}
              onPress={() => remove(job.id)}
            />
            <NotFoundList job={job} />
          </>
        ) : (
          <>
            <View style={styles.card}>
              <AppText style={styles.cardTitle} testID="import-done">
                {t('libraryImport.doneTitle')}
              </AppText>
              <AppText>{t('libraryImport.doneWatched', { total: job.addedWatched })}</AppText>
              <AppText>{t('libraryImport.doneRatings', { total: job.addedRatings })}</AppText>
              <AppText>{t('libraryImport.doneWatchlist', { total: job.addedToWatchlist })}</AppText>
              <AppText variant="bodySmall" muted>
                {t('libraryImport.doneAlready', { total: job.alreadyInLibrary })}
              </AppText>
            </View>
            {job.failed > 0 ? (
              <AppButton
                title={t('libraryImport.retryFailed', { total: job.failed })}
                loading={isBusy}
                onPress={() => retry(job.id)}
              />
            ) : null}
            <AppButton
              title={t('libraryImport.another')}
              variant="secondary"
              disabled={isBusy}
              onPress={() => remove(job.id)}
            />
            <NotFoundList job={job} />
          </>
        )}
      </View>
    </Screen>
  );
}

function NotFoundList({ job }: { job: ImportJob }) {
  const { t } = useTranslation();
  if (job.notFound === 0) {
    return null;
  }

  const hidden = job.notFound - job.notFoundRows.length;

  return (
    <View style={styles.card}>
      <AppText style={styles.cardTitle}>
        {t('libraryImport.notFound', { total: job.notFound })}
      </AppText>
      {job.notFoundRows.map((row, index) => (
        <AppText key={index} variant="bodySmall" muted>
          {describeUnmatchedRow(row)}
        </AppText>
      ))}
      {hidden > 0 ? (
        <AppText variant="caption" muted>
          {t('libraryImport.more', { total: hidden })}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md, paddingBottom: spacing.xl },
  card: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: 20,
    backgroundColor: glass.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
  },
  cardTitle: { color: colors.textPrimary, fontWeight: '600' },
  progress: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xl },
  track: {
    alignSelf: 'stretch',
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: glass.hairline,
  },
  fill: { height: 6, backgroundColor: colors.accent },
  error: { color: colors.error },
});
