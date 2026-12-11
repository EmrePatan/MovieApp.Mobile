import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/auth/useAuth';
import { AppText } from '@/components/common/AppText';
import { buildCatalogDetailRoute } from '@/features/details/shared/routes';
import { ShareIntakeContent } from '@/features/share-intake/components/ShareIntakeContent';
import { consumeShareIntakePending } from '@/features/share-intake/share-intake-route';
import { normalizeShareText } from '@/features/share-intake/share-text';
import { useIncomingShareText } from '@/features/share-intake/useIncomingShareText';
import { useResolveSharedLink } from '@/features/share-intake/useResolveSharedLink';
import type { ResolvedLinkCandidate } from '@/features/share-intake/types';
import { commonStyles } from '@/theme/theme';
import { spacing } from '@/theme/spacing';

/**
 * Landing screen for a film or show shared from another app (or pasted from search). The text is read
 * once into state and the native payload is cleared at once, so the same share is never handled twice.
 */
export default function ShareIntakeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { text: pastedText } = useLocalSearchParams<{ text?: string }>();
  const pasted = normalizeShareText(pastedText);
  const { text: sharedText, clear } = useIncomingShareText();
  const [text, setText] = useState<string | null>(pasted);
  const [lastPasted, setLastPasted] = useState<string | null>(pasted);
  const [lastShared, setLastShared] = useState<string | null>(null);

  // The newest source wins. Adjusted while rendering, as the search screen does, not in an effect.
  if (pasted !== lastPasted) {
    setLastPasted(pasted);
    if (pasted) {
      setText(pasted);
    }
  }
  if (sharedText !== lastShared) {
    setLastShared(sharedText);
    if (sharedText) {
      setText(sharedText);
    }
  }

  // The screen is open now: a share held for a login no longer needs the redirect after sign-in.
  useEffect(() => {
    consumeShareIntakePending();
  }, []);

  // The text is held in state above, so the native payload can go: it must not be handled twice.
  useEffect(() => {
    if (sharedText) {
      clear();
    }
  }, [clear, sharedText]);

  const query = useResolveSharedLink(text, isAuthenticated);

  const close = useCallback(() => {
    router.replace('/(tabs)/home');
  }, [router]);

  const open = useCallback(
    (candidate: ResolvedLinkCandidate) => {
      router.replace(buildCatalogDetailRoute(candidate.id, candidate.kind));
    },
    [router],
  );

  const search = useCallback(
    (searchText: string | null) => {
      router.replace(searchText ? { pathname: '/search', params: { q: searchText } } : '/search');
    },
    [router],
  );

  return (
    <SafeAreaView style={commonStyles.screen} edges={['top', 'left', 'right']} testID="share-intake-screen">
      <View style={styles.header}>
        <AppText variant="title">{t('shareIntake.title')}</AppText>
      </View>
      <ShareIntakeContent
        hasText={text !== null}
        isLoading={query.isLoading}
        error={query.error}
        data={query.data}
        onRetry={() => void query.refetch()}
        onOpen={open}
        onSearch={search}
        onClose={close}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
});
