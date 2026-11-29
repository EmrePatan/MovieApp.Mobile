import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { ImportSourceBrandIcon } from '@/features/library-import/components/ImportSourceBrandIcon';
import {
  IMPORT_SOURCES,
  IMPORT_SOURCE_BRANDS,
  type ImportSourceId,
} from '@/features/library-import/import-sources';
import { glass } from '@/theme/glass';
import { borderRadius, spacing } from '@/theme/spacing';

interface ImportSourceGuideProps {
  sources?: readonly ImportSourceId[];
}

/** Idle-state source list: brand plates + short export hints in one glass card. */
export function ImportSourceGuide({ sources = IMPORT_SOURCES }: ImportSourceGuideProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.card}>
      {sources.map((source, index) => {
        const brand = IMPORT_SOURCE_BRANDS[source];
        const isLast = index === sources.length - 1;

        return (
          <View
            key={source}
            style={[styles.row, !isLast && styles.rowDivider]}
            accessible
            accessibilityRole="text"
            accessibilityLabel={`${brand.name}. ${t(`libraryImport.${source}Help`)}`}
          >
            <ImportSourceBrandIcon source={source} size={40} />
            <View style={styles.copy}>
              <AppText style={styles.title}>{brand.name}</AppText>
              <AppText variant="caption" muted style={styles.help}>
                {t(`libraryImport.${source}Help`)}
              </AppText>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: glass.panel,
    borderRadius: borderRadius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: glass.hairline,
  },
  copy: {
    flex: 1,
    gap: spacing.xs,
    paddingTop: 1,
  },
  title: {
    fontWeight: '600',
  },
  help: {
    lineHeight: 18,
  },
});
