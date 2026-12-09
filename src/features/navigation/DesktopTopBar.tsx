import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { MovieCaveLogo } from '@/features/branding/components/MovieCaveLogo';
import { getMovieCaveLogoHeight } from '@/features/branding/movie-cave-branding';
import { DESKTOP_CONTENT_MAX_WIDTH } from '@/features/navigation/desktop-layout';
import type { HighlightedPrimaryTab, PrimaryTabId } from '@/features/navigation/primary-tab-types';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const LOGO_WIDTH = 132;

export type DesktopTopBarTab = {
  id: PrimaryTabId;
  labelKey: 'tabs.home' | 'tabs.discover' | 'tabs.social' | 'tabs.profile' | 'tabs.insights';
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
};

interface DesktopTopBarProps {
  tabs: DesktopTopBarTab[];
  highlightedTab: HighlightedPrimaryTab;
  onTabPress: (tabId: PrimaryTabId) => void;
}

export function DesktopTopBar({ tabs, highlightedTab, onTabPress }: DesktopTopBarProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.bar}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home.brandMark')}
          onPress={() => onTabPress('home')}
        >
          <MovieCaveLogo width={LOGO_WIDTH} height={getMovieCaveLogoHeight(LOGO_WIDTH)} />
        </Pressable>
        <View style={styles.tabs}>
          {tabs.map((tab) => {
            const isActive = highlightedTab === tab.id;
            const color = isActive ? colors.accentStrong : colors.textSecondary;

            return (
              <Pressable
                key={tab.id}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={t(tab.labelKey)}
                onPress={() => onTabPress(tab.id)}
                style={[styles.tab, isActive && styles.tabActive]}
              >
                <Ionicons name={isActive ? tab.activeIcon : tab.icon} size={18} color={color} />
                <AppText variant="body" style={{ color }}>
                  {t(tab.labelKey)}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  row: {
    width: '100%',
    maxWidth: DESKTOP_CONTENT_MAX_WIDTH,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  tabs: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 999,
  },
  tabActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
});
