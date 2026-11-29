import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/auth/useAuth';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { Screen } from '@/components/common/Screen';
import { DetailBackButton } from '@/features/details/shared/components/DetailScreenScaffold';
import type {
  ImportJob,
  ImportMatchCandidate,
  ImportReadyRow,
  ImportUnmatchedRow,
} from '@/features/library-import/import-api';
import { ImportRematchSheet } from '@/features/library-import/ImportRematchSheet';
import {
  countSelectedReady,
  describeReadyMatch,
  describeReadySource,
  describeUnmatchedRow,
  importProgressPercent,
  isImportRunning,
} from '@/features/library-import/import-job-state';
import { markLibraryImportIntroSeen } from '@/features/library-import/library-import-intro-storage';
import { useLibraryImport } from '@/features/library-import/useLibraryImport';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { spacing } from '@/theme/spacing';

const SOURCES = ['imdb', 'letterboxd', 'netflix', 'trakt'] as const;
const SOURCE_NAMES = {
  imdb: 'IMDb',
  letterboxd: 'Letterboxd',
  netflix: 'Netflix',
  trakt: 'Trakt',
} as const;

type RematchTarget = {
  rowId: string;
  title: string;
  query: string;
};

/** Brings an existing library over from IMDb, Letterboxd or Netflix export files. */
export default function LibraryImportScreen() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const {
    job,
    isLoading,
    isLoadError,
    reload,
    isBusy,
    error,
    chooseFiles,
    confirm,
    retry,
    rematch,
    searchMatches,
    remove,
  } = useLibraryImport();
  const selectionKey = `${job?.id ?? ''}:${job?.status ?? ''}`;
  const [excludedIds, setExcludedIds] = useState<Set<string>>(() => new Set());
  const [rematchTarget, setRematchTarget] = useState<RematchTarget | null>(null);
  const [selectionEpoch, setSelectionEpoch] = useState(selectionKey);
  if (selectionEpoch !== selectionKey) {
    setSelectionEpoch(selectionKey);
    setExcludedIds(new Set());
    setRematchTarget(null);
  }

  useEffect(() => {
    if (user?.id) {
      void markLibraryImportIntroSeen(user.id);
    }
  }, [user?.id]);

  const selectedCount = useMemo(
    () => countSelectedReady(job?.ready ?? 0, excludedIds),
    [job?.ready, excludedIds],
  );

  const toggleExcluded = useCallback((rowId: string) => {
    setExcludedIds((previous) => {
      const next = new Set(previous);
      if (next.has(rowId)) {
        next.delete(rowId);
      } else {
        next.add(rowId);
      }
      return next;
    });
  }, []);

  const searchForRow = useCallback(
    (query: string) => {
      if (!job || !rematchTarget) {
        return Promise.resolve([]);
      }

      return searchMatches(job.id, rematchTarget.rowId, query);
    },
    [job, rematchTarget, searchMatches],
  );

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
              {t('libraryImport.previewStats', {
                ready: job.ready,
                notFound: job.notFound,
                skipped: job.skipped,
              })}
            </AppText>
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
              <AppText variant="bodySmall" muted>
                {t('libraryImport.previewStats', {
                  ready: job.ready,
                  notFound: job.notFound,
                  skipped: job.skipped,
                })}
              </AppText>
              {job.failed > 0 ? (
                <AppText variant="bodySmall" muted>
                  {t('libraryImport.previewFailed', { total: job.failed })}
                </AppText>
              ) : null}
              <AppText variant="bodySmall" muted>
                {t('libraryImport.previewNothingWritten')}
              </AppText>
              {job.readyRows.length > 0 ? (
                <AppText variant="caption" muted>
                  {t('libraryImport.excludeHint')}
                </AppText>
              ) : null}
            </View>
            <ReadyRowsList
              job={job}
              excludedIds={excludedIds}
              disabled={isBusy}
              onToggle={toggleExcluded}
              onChangeMatch={(row) =>
                setRematchTarget({
                  rowId: row.id,
                  title: describeReadySource(row),
                  query: row.title,
                })
              }
            />
            {selectedCount > 0 ? (
              <AppButton
                title={t('libraryImport.confirm', { total: selectedCount })}
                loading={isBusy}
                onPress={() => confirm(job.id, [...excludedIds])}
              />
            ) : null}
            <AppButton
              title={t('common.cancel')}
              variant="ghost"
              disabled={isBusy}
              onPress={() => remove(job.id)}
            />
            <NotFoundList
              job={job}
              disabled={isBusy}
              onFix={(row) =>
                setRematchTarget({
                  rowId: row.id,
                  title: describeUnmatchedRow(row),
                  query: row.title,
                })
              }
            />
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
              {job.rejected > 0 ? (
                <AppText variant="bodySmall" muted>
                  {t('libraryImport.doneRejected', { total: job.rejected })}
                </AppText>
              ) : null}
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

      {job && rematchTarget ? (
        <ImportRematchSheet
          visible
          title={rematchTarget.title}
          initialQuery={rematchTarget.query}
          busy={isBusy}
          onClose={() => setRematchTarget(null)}
          onSearch={searchForRow}
          onPick={(candidate: ImportMatchCandidate) => {
            rematch(job.id, rematchTarget.rowId, candidate);
            setExcludedIds((previous) => {
              if (!previous.has(rematchTarget.rowId)) {
                return previous;
              }

              const next = new Set(previous);
              next.delete(rematchTarget.rowId);
              return next;
            });
            setRematchTarget(null);
          }}
        />
      ) : null}
    </Screen>
  );
}

function ReadyRowsList({
  job,
  excludedIds,
  disabled,
  onToggle,
  onChangeMatch,
}: {
  job: ImportJob;
  excludedIds: ReadonlySet<string>;
  disabled: boolean;
  onToggle: (rowId: string) => void;
  onChangeMatch: (row: ImportReadyRow) => void;
}) {
  const { t } = useTranslation();
  if (job.readyRows.length === 0) {
    return null;
  }

  const hidden = job.ready - job.readyRows.length;

  return (
    <View style={styles.card}>
      {job.readyRows.map((row) => {
        const excluded = excludedIds.has(row.id);
        return (
          <View key={row.id} style={[styles.row, excluded ? styles.rowExcluded : null]}>
            <Pressable
              style={styles.rowMain}
              disabled={disabled}
              onPress={() => onToggle(row.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: !excluded }}
            >
              <AppText variant="caption" muted>
                {excluded ? t('libraryImport.excluded') : t('libraryImport.included')}
              </AppText>
              <AppText style={styles.cardTitle}>{describeReadySource(row)}</AppText>
              <AppText variant="bodySmall" muted>
                → {describeReadyMatch(row)}
              </AppText>
              {row.yearMismatch ? (
                <AppText variant="caption" style={styles.warn}>
                  {t('libraryImport.yearMismatch')}
                </AppText>
              ) : null}
            </Pressable>
            <AppButton
              title={t('libraryImport.changeMatch')}
              variant="ghost"
              disabled={disabled}
              onPress={() => onChangeMatch(row)}
            />
          </View>
        );
      })}
      {hidden > 0 ? (
        <AppText variant="caption" muted>
          {t('libraryImport.more', { total: hidden })}
        </AppText>
      ) : null}
    </View>
  );
}

function NotFoundList({
  job,
  disabled = false,
  onFix,
}: {
  job: ImportJob;
  disabled?: boolean;
  onFix?: (row: ImportUnmatchedRow) => void;
}) {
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
      {job.notFoundRows.map((row) => (
        <View key={row.id} style={styles.row}>
          <AppText variant="bodySmall" muted>
            {describeUnmatchedRow(row)}
          </AppText>
          {onFix ? (
            <AppButton
              title={t('libraryImport.fixMatch')}
              variant="ghost"
              disabled={disabled}
              onPress={() => onFix(row)}
            />
          ) : null}
        </View>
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
  row: {
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: glass.hairline,
  },
  rowExcluded: { opacity: 0.55 },
  rowMain: { gap: 2 },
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
  warn: { color: colors.warning },
});
