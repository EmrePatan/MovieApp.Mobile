import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { AppInput } from '@/components/inputs/AppInput';
import { AppBottomSheet } from '@/components/layout/AppBottomSheet';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { spacing } from '@/theme/spacing';
import type { ImportMatchCandidate } from './import-api';

interface ImportRematchSheetProps {
  visible: boolean;
  title: string;
  initialQuery: string;
  busy: boolean;
  onClose: () => void;
  onSearch: (query: string) => Promise<ImportMatchCandidate[]>;
  onPick: (candidate: ImportMatchCandidate) => void;
}

interface ImportRematchBodyProps {
  initialQuery: string;
  busy: boolean;
  onSearch: (query: string) => Promise<ImportMatchCandidate[]>;
  onPick: (candidate: ImportMatchCandidate) => void;
}

/** Fresh mount per open/seed so state resets without setState-in-effect. */
function ImportRematchBody({
  initialQuery,
  busy,
  onSearch,
  onPick,
}: ImportRematchBodyProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState(initialQuery);
  const [candidates, setCandidates] = useState<ImportMatchCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // Seed search on mount only — remount when initialQuery changes via parent key.
    void onSearch(initialQuery)
      .then((hits) => {
        if (!cancelled) {
          setCandidates(hits);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount/seed only
  }, [initialQuery]);

  const runSearch = () => {
    setLoading(true);
    setFailed(false);
    void onSearch(query)
      .then(setCandidates)
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  };

  return (
    <View style={styles.body}>
      <AppInput
        label={t('libraryImport.rematchSearch')}
        value={query}
        onChangeText={setQuery}
        placeholder={t('libraryImport.rematchSearch')}
        autoCapitalize="none"
        returnKeyType="search"
        onSubmitEditing={runSearch}
      />
      <AppButton
        title={t('libraryImport.rematchSearch')}
        variant="secondary"
        loading={loading}
        disabled={busy}
        onPress={runSearch}
      />
      {loading ? <ActivityIndicator color={colors.accent} /> : null}
      {failed ? (
        <AppText variant="bodySmall" style={styles.error}>
          {t('libraryImport.error_generic')}
        </AppText>
      ) : null}
      {!loading && !failed && candidates.length === 0 ? (
        <AppText variant="bodySmall" muted>
          {t('libraryImport.rematchEmpty')}
        </AppText>
      ) : null}
      {candidates.map((candidate) => (
        <Pressable
          key={`${candidate.kind}-${candidate.externalId}`}
          style={styles.hit}
          disabled={busy}
          onPress={() => onPick(candidate)}
          accessibilityRole="button"
        >
          <AppText style={styles.hitTitle}>
            {candidate.year ? `${candidate.title} (${candidate.year})` : candidate.title}
          </AppText>
          <AppText variant="caption" muted>
            {candidate.kind}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}

/** Lets the user replace an automatic match (or fix a miss) before confirming. */
export function ImportRematchSheet({
  visible,
  title,
  initialQuery,
  busy,
  onClose,
  onSearch,
  onPick,
}: ImportRematchSheetProps) {
  const { t } = useTranslation();

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={t('libraryImport.rematchTitle')}
      subtitle={title}
      avoidKeyboard
    >
      {visible ? (
        <ImportRematchBody
          key={initialQuery}
          initialQuery={initialQuery}
          busy={busy}
          onSearch={onSearch}
          onPick={onPick}
        />
      ) : null}
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.sm },
  hit: {
    gap: 2,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: glass.hairline,
  },
  hitTitle: { color: colors.textPrimary, fontWeight: '600' },
  error: { color: colors.error },
});
