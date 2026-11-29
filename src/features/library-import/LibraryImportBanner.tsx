import { Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { spacing } from '@/theme/spacing';
import { importProgressPercent } from './import-job-state';
import { useImportJob } from './useImportJob';

/** Keeps a background import visible, also for users who did not allow notifications. */
export function LibraryImportBanner() {
  const router = useRouter();
  const { t } = useTranslation();
  const job = useImportJob().data;

  if (!job) {
    return null;
  }

  const message = t(`libraryImport.banner_${job.status}`, {
    percent: importProgressPercent(job),
    total: job.status === 'completed' ? job.imported : job.ready,
  });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={message}
      onPress={() => router.push('/profile/import')}
      style={styles.banner}
      testID="library-import-banner"
    >
      <AppText variant="bodySmall" style={styles.text}>
        {message}
      </AppText>
      <AppText variant="bodySmall" style={styles.chevron}>
        ›
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 16,
    backgroundColor: glass.panel,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  text: { flex: 1, color: colors.textPrimary },
  chevron: { color: colors.accent, fontSize: 20 },
});
