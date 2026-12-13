import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { isApiError } from '@/api/errors';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { ErrorView } from '@/components/common/ErrorView';
import { PosterImage } from '@/components/common/PosterImage';
import { AddToWatchlistButton } from '@/features/watchlists/components/AddToWatchlistButton';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { layout } from '@/theme/layout';
import { borderRadius, spacing } from '@/theme/spacing';
import type { ResolveLinkResponse, ResolvedLinkCandidate } from '../types';

interface ShareIntakeContentProps {
  hasText: boolean;
  isLoading: boolean;
  error: unknown;
  data: ResolveLinkResponse | undefined;
  onRetry: () => void;
  onOpen: (candidate: ResolvedLinkCandidate) => void;
  onSearch: (query: string | null) => void;
  onClose: () => void;
}

export function ShareIntakeContent({
  hasText,
  isLoading,
  error,
  data,
  onRetry,
  onOpen,
  onSearch,
  onClose,
}: ShareIntakeContentProps) {
  const { t } = useTranslation();

  if (!hasText) {
    return (
      <Message
        title={t('shareIntake.nothingShared')}
        message={t('shareIntake.nothingSharedMessage')}
        testID="share-intake-empty"
      >
        <AppButton title={t('shareIntake.close')} onPress={onClose} />
      </Message>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.center} testID="share-intake-loading" accessibilityRole="progressbar">
        <ActivityIndicator color={colors.accent} />
        <AppText variant="bodySmall" muted center>
          {t('shareIntake.loading')}
        </AppText>
      </View>
    );
  }

  if (error || !data) {
    const message =
      isApiError(error) && error.kind === 'rate_limited'
        ? t('shareIntake.rateLimited')
        : t('shareIntake.errorMessage');
    return (
      <View style={styles.center} testID="share-intake-error">
        <ErrorView
          title={t('shareIntake.error')}
          message={message}
          onRetry={onRetry}
          retryLabel={t('common.tryAgain')}
        />
      </View>
    );
  }

  if (data.candidates.length === 0) {
    const unsupported = data.status === 'unsupported';
    const query = data.query;
    return (
      <Message
        title={unsupported ? t('shareIntake.unsupportedTitle') : t('shareIntake.notFoundTitle')}
        message={unsupported ? t('shareIntake.unsupportedMessage') : t('shareIntake.notFoundMessage')}
        testID={unsupported ? 'share-intake-unsupported' : 'share-intake-not-found'}
      >
        <AppButton
          title={query ? t('shareIntake.searchNamed', { query }) : t('shareIntake.searchTitle')}
          onPress={() => onSearch(query)}
        />
        <AppButton title={t('shareIntake.close')} variant="ghost" onPress={onClose} />
      </Message>
    );
  }

  const several = data.candidates.length > 1;
  return (
    <ScrollView contentContainerStyle={styles.list} testID="share-intake-candidates">
      <AppText variant="subtitle">
        {several ? t('shareIntake.candidatesTitle') : t('shareIntake.matchedHint')}
      </AppText>
      {several ? (
        <AppText variant="bodySmall" muted>
          {t('shareIntake.candidatesHint')}
        </AppText>
      ) : null}
      {data.candidates.map((candidate) => (
        <CandidateCard key={`${candidate.kind}:${candidate.id}`} candidate={candidate} onOpen={onOpen} />
      ))}
      {data.status === 'candidates' && data.query ? (
        <AppButton
          title={t('shareIntake.searchNamed', { query: data.query })}
          variant="ghost"
          onPress={() => onSearch(data.query)}
        />
      ) : null}
    </ScrollView>
  );
}

function CandidateCard({
  candidate,
  onOpen,
}: {
  candidate: ResolvedLinkCandidate;
  onOpen: (candidate: ResolvedLinkCandidate) => void;
}) {
  const { t } = useTranslation();
  const type = candidate.kind === 'tv' ? t('shareIntake.typeTv') : t('shareIntake.typeMovie');
  const meta = candidate.year ? `${type} · ${candidate.year}` : type;

  return (
    <View style={styles.card} testID={`share-intake-candidate-${candidate.id}`}>
      <View style={styles.cardTop}>
        <PosterImage
          uri={candidate.posterPath}
          width={layout.posterCatalogRow.width}
          height={layout.posterCatalogRow.height}
          accessibilityLabel={t('common.posterAccessibility', { title: candidate.title })}
        />
        <View style={styles.cardBody}>
          <AppText variant="body" numberOfLines={3}>
            {candidate.title}
          </AppText>
          <AppText variant="caption" muted>
            {meta}
          </AppText>
        </View>
      </View>
      <View style={styles.actions}>
        <AddToWatchlistButton contentType={candidate.kind} contentId={candidate.id} />
        <AppButton
          title={t('shareIntake.open')}
          variant="ghost"
          onPress={() => onOpen(candidate)}
          style={styles.openButton}
        />
      </View>
    </View>
  );
}

function Message({
  title,
  message,
  children,
  testID,
}: {
  title: string;
  message: string;
  children: React.ReactNode;
  testID: string;
}) {
  return (
    <View style={styles.center} testID={testID}>
      <AppText variant="subtitle" center>
        {title}
      </AppText>
      <AppText variant="bodySmall" muted center>
        {message}
      </AppText>
      <View style={styles.messageActions}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  messageActions: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  list: {
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: glass.panelElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  cardTop: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  cardBody: {
    flex: 1,
    gap: spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  openButton: {
    flex: 1,
  },
});
