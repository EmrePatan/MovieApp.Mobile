import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/common/AppText';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { spacing } from '@/theme/spacing';
import { importProgressPercent } from './import-job-state';
import { useLibraryImport } from './useLibraryImport';

/** Keeps a background import visible, also for users who did not allow notifications. */
export function LibraryImportBanner() {
  const router = useRouter();
  const { t } = useTranslation();
  const { job, remove, isBusy } = useLibraryImport();

  if (!job) {
    return null;
  }

  const message = t(`libraryImport.banner_${job.status}`, {
    percent: importProgressPercent(job),
    total: job.status === 'completed' ? job.imported : job.ready,
  });

  return (
    <View style={styles.banner}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={message}
        onPress={() => router.push('/profile/import')}
        style={styles.open}
        testID="library-import-banner"
      >
        <AppText variant="bodySmall" style={styles.text}>
          {message}
        </AppText>
        <AppText variant="bodySmall" style={styles.chevron}>
          ›
        </AppText>
      </Pressable>
      {/* Only a finished job: deleting any other one would cancel the import. */}
      {job.status === 'completed' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.dismissMessage')}
          accessibilityState={{ disabled: isBusy }}
          disabled={isBusy}
          onPress={() => remove(job.id)}
          style={styles.close}
          testID="library-import-banner-close"
        >
          <Ionicons name="close" size={20} color={colors.textSecondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    borderRadius: 16,
    backgroundColor: glass.panel,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  open: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  close: { width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, color: colors.textPrimary },
  chevron: { color: colors.accent, fontSize: 20 },
});
