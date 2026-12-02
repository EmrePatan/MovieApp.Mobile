import { useEffect, useState } from 'react';
import { Pressable, Share, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/api/errors';
import { AppSwitch } from '@/components/common/AppSwitch';
import { AppText } from '@/components/common/AppText';
import { AppButton } from '@/components/buttons/AppButton';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { spacing } from '@/theme/spacing';
import {
  buildPublicProfileShareMessage,
  buildPublicProfileUrl,
} from '../build-public-profile-share';
import {
  isValidPublicHandle,
  normalizePublicHandle,
  PUBLIC_HANDLE_MAX_LENGTH,
  suggestPublicHandle,
} from '../public-profile-handle';
import { PUBLIC_PROFILE_SHELVES, type PublicProfileShelf } from '../types';
import {
  usePublicProfileSettings,
  useUpdatePublicProfileSettings,
} from '../usePublicProfileSettings';

interface PublicProfileSettingsSectionProps {
  /** Current "private profile" switch, so the section reacts the moment it changes. */
  isPrivate: boolean;
  displayName: string | null | undefined;
}

const SHELF_LABEL_KEYS: Record<PublicProfileShelf, string> = {
  liked: 'publicProfile.shelfLiked',
  watched: 'publicProfile.shelfWatched',
  watchlist: 'publicProfile.shelfWatchlist',
  watching: 'publicProfile.shelfWatching',
};

type SaveState = 'idle' | 'saved' | 'taken' | 'invalid' | 'failed';

/**
 * Opt-in public web profile. Off by default; nothing is published until the member picks a
 * handle and presses Publish. Turning it off takes the page down immediately.
 */
export function PublicProfileSettingsSection({ isPrivate, displayName }: PublicProfileSettingsSectionProps) {
  const { t } = useTranslation();
  const query = usePublicProfileSettings();
  const update = useUpdatePublicProfileSettings();
  const server = query.data;
  const [saveState, setSaveState] = useState<SaveState>('idle');

  const serverEnabled = server?.enabled ?? false;
  const blocked = isPrivate || (server?.accountIsPrivate ?? false);

  // What the member typed wins; until they type, the form shows what the server stores
  // (or a sensible starting point). Drafts are cleared once a save lands.
  const [openDraft, setOpenDraft] = useState<boolean | null>(null);
  const [handleDraft, setHandleDraft] = useState<string | null>(null);
  const [shelvesDraft, setShelvesDraft] = useState<PublicProfileShelf[] | null>(null);
  const open = !blocked && (openDraft ?? serverEnabled);
  const handle = handleDraft ?? server?.handle ?? suggestPublicHandle(displayName);
  const shelves: PublicProfileShelf[] =
    shelvesDraft ?? (server && server.shelves.length > 0 ? server.shelves : ['liked']);

  // Making the account private closes the page on the server; refresh what we show.
  const refetch = query.refetch;
  useEffect(() => {
    void refetch();
  }, [isPrivate, refetch]);

  const toggleShelf = (shelf: PublicProfileShelf) => {
    setSaveState('idle');
    setShelvesDraft(
      shelves.includes(shelf) ? shelves.filter((item) => item !== shelf) : [...shelves, shelf],
    );
  };

  const publish = () => {
    const normalized = normalizePublicHandle(handle);
    if (!isValidPublicHandle(normalized)) {
      setSaveState('invalid');
      return;
    }

    update.mutate(
      { enabled: true, handle: normalized, shelves },
      {
        onSuccess: () => {
          setOpenDraft(null);
          setHandleDraft(null);
          setShelvesDraft(null);
          setSaveState('saved');
        },
        onError: (error) => {
          if (isApiError(error) && error.kind === 'conflict') setSaveState('taken');
          else if (isApiError(error) && error.kind === 'validation') setSaveState('invalid');
          else setSaveState('failed');
        },
      },
    );
  };

  const onToggle = (value: boolean) => {
    setSaveState('idle');
    setOpenDraft(value);
    if (!value && serverEnabled) {
      update.mutate(
        { enabled: false, handle: server?.handle ?? null, shelves: server?.shelves ?? [] },
        {
          onSuccess: () => setOpenDraft(null),
          onError: () => {
            setOpenDraft(true);
            setSaveState('failed');
          },
        },
      );
    }
  };

  const shareLink = async () => {
    if (!server?.handle) return;
    const url = buildPublicProfileUrl(server.handle);
    try {
      await Share.share({ message: buildPublicProfileShareMessage(url, t), title: t('publicProfile.title') });
    } catch {
      // The share sheet is unavailable (for example on desktop web); nothing else to do.
    }
  };

  const feedback: Record<Exclude<SaveState, 'idle'>, string> = {
    saved: t('publicProfile.saved'),
    taken: t('publicProfile.handleTaken'),
    invalid: t('publicProfile.handleInvalid'),
    failed: t('publicProfile.saveFailed'),
  };

  return (
    <View style={styles.wrap} testID="public-profile-section">
      <AppText style={styles.sectionTitle}>{t('publicProfile.title')}</AppText>
      <View style={styles.row}>
        <View style={styles.copy}>
          <AppText style={styles.rowTitle}>{t('publicProfile.switchLabel')}</AppText>
          <AppText style={styles.rowDesc}>
            {blocked ? t('publicProfile.privateNote') : t('publicProfile.description')}
          </AppText>
        </View>
        <AppSwitch
          accessibilityLabel={t('publicProfile.switchLabel')}
          accessibilityHint={t('publicProfile.description')}
          value={open && !blocked}
          onValueChange={onToggle}
          disabled={blocked || update.isPending || query.isLoading}
          testID="public-profile-switch"
        />
      </View>

      {open && !blocked ? (
        <View style={styles.form}>
          <AppText style={styles.disclosure}>{t('publicProfile.disclosure')}</AppText>

          <AppText style={styles.label}>{t('publicProfile.handleLabel')}</AppText>
          <TextInput
            accessibilityLabel={t('publicProfile.handleLabel')}
            value={handle}
            onChangeText={(text) => {
              setSaveState('idle');
              setHandleDraft(text);
            }}
            placeholder={t('publicProfile.handlePlaceholder')}
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={PUBLIC_HANDLE_MAX_LENGTH}
            style={[styles.input, saveState === 'invalid' || saveState === 'taken' ? styles.inputError : null]}
            testID="public-profile-handle"
          />
          <AppText style={styles.hint}>
            {isValidPublicHandle(handle)
              ? buildPublicProfileUrl(normalizePublicHandle(handle)).replace(/^https?:\/\//, '')
              : t('publicProfile.handleHint')}
          </AppText>

          <AppText style={styles.label}>{t('publicProfile.shelvesTitle')}</AppText>
          <View style={styles.chips}>
            {PUBLIC_PROFILE_SHELVES.map((shelf) => {
              const selected = shelves.includes(shelf);
              return (
                <Pressable
                  key={shelf}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                  onPress={() => toggleShelf(shelf)}
                  style={[styles.chip, selected ? styles.chipOn : null]}
                  testID={`public-profile-shelf-${shelf}`}
                >
                  <AppText style={[styles.chipText, selected ? styles.chipTextOn : null]}>
                    {t(SHELF_LABEL_KEYS[shelf])}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
          <AppText style={styles.hint}>{t('publicProfile.shelvesHint')}</AppText>

          <AppButton
            title={serverEnabled ? t('publicProfile.save') : t('publicProfile.publish')}
            onPress={publish}
            loading={update.isPending}
            testID="public-profile-publish"
          />
          {saveState !== 'idle' ? (
            <AppText
              style={saveState === 'saved' ? styles.hint : styles.error}
              accessibilityLiveRegion="polite"
            >
              {feedback[saveState]}
            </AppText>
          ) : null}

          {serverEnabled && server?.handle ? (
            <AppButton
              title={t('publicProfile.shareLink')}
              variant="secondary"
              onPress={() => void shareLink()}
              testID="public-profile-share"
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: spacing.xl, gap: spacing.sm },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 20,
    backgroundColor: glass.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
  },
  copy: { flex: 1, gap: 4 },
  rowTitle: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  rowDesc: { fontSize: 12, lineHeight: 16, color: colors.textMuted },
  form: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 20,
    backgroundColor: glass.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
  },
  disclosure: { fontSize: 12, lineHeight: 17, color: colors.textSecondary },
  label: { marginTop: spacing.xs, fontSize: 13, fontWeight: '600', color: colors.textPrimary },
  input: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  inputError: { borderColor: colors.error },
  hint: { fontSize: 12, lineHeight: 16, color: colors.textMuted },
  error: { fontSize: 12, lineHeight: 16, color: colors.error },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
  },
  chipOn: { backgroundColor: colors.accentMuted, borderColor: colors.accent },
  chipText: { fontSize: 13, color: colors.textSecondary },
  chipTextOn: { color: colors.accent, fontWeight: '600' },
});
