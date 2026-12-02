import { useRef, useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { AppBottomSheet } from '@/components/layout/AppBottomSheet';
import { authTypography } from '@/features/auth/auth-typography';
import { useAuthFonts } from '@/features/auth/useAuthFonts';
import { REMOTE_IMAGE_CACHE_POLICY } from '@/utils/cached-image';
import { resolveImageUri } from '@/utils/image-url';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { buildWatchResultMessage, joinNames } from '../build-watch-result-message';
import type { WatchRoomCandidate } from '../types';

/** More posters than this would be too small to recognise; the rest are counted. */
const MAX_CARD_FILMS = 3;

interface WatchResultShareSheetProps {
  visible: boolean;
  onClose: () => void;
  names: string[];
  films: WatchRoomCandidate[];
}

/**
 * A "tonight's plan" card for the matched films. The card on screen is what gets captured to a PNG.
 * An image cannot carry links, so the same news can also be sent as text.
 */
export function WatchResultShareSheet({ visible, onClose, names, films }: WatchResultShareSheetProps) {
  useAuthFonts();
  const { t } = useTranslation();
  const cardRef = useRef<View>(null);
  const [busy, setBusy] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  /** The message to copy by hand, where there is no share sheet. */
  const [unsharedText, setUnsharedText] = useState<string | null>(null);

  const who = joinNames(names, t('watchTogether.listAnd'));
  const headline = t('watchTogether.shareHeadline', { names: who, count: films.length });
  const shown = films.slice(0, MAX_CARD_FILMS);
  const hidden = films.length - shown.length;
  const backdropUri = resolveImageUri(films[0]?.posterUrl, 'w500');

  const shareText = async () => {
    const message = buildWatchResultMessage(headline, films, t('watchTogether.shareFooter'));
    await Share.share({ message }).catch((error: { name?: string } | null) => {
      // Closing the browser's share sheet also rejects; that is not a failure.
      if (error?.name !== 'AbortError') {
        setUnsharedText(message);
      }
    });
  };

  const shareImage = async () => {
    if (busy) {
      return;
    }
    setBusy(true);
    setImageFailed(false);
    try {
      // Optional native modules: absent in a dev client built before they were added.
      /* eslint-disable @typescript-eslint/no-require-imports */
      const { captureRef } = require('react-native-view-shot');
      const Sharing = require('expo-sharing');
      /* eslint-enable @typescript-eslint/no-require-imports */
      const uri: string = await captureRef(cardRef, { format: 'png', quality: 1 });
      if (!(await Sharing.isAvailableAsync())) {
        throw new Error('Sharing is unavailable.');
      }
      await Sharing.shareAsync(uri, { mimeType: 'image/png' });
    } catch (error) {
      if (__DEV__) {
        console.warn('Watch result image could not be shared', error);
      }
      setImageFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={t('watchTogether.shareResult')}
      testID="watch-result-share-sheet"
    >
      <View style={styles.body}>
        <View ref={cardRef} collapsable={false} style={styles.card}>
          {backdropUri ? (
            <Image
              source={{ uri: backdropUri }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              blurRadius={24}
              cachePolicy={REMOTE_IMAGE_CACHE_POLICY}
            />
          ) : null}
          <LinearGradient
            colors={['rgba(10,10,15,0.66)', 'rgba(10,10,15,0.84)', 'rgba(10,10,15,0.97)']}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.top}>
            <AppText variant="caption" style={styles.brand}>
              MOVIE CAVE
            </AppText>
            <View style={styles.rule} />
          </View>

          <View style={styles.headline}>
            <AppText variant="caption" style={styles.kicker}>
              {t('watchTogether.shareKicker')}
            </AppText>
            <AppText style={styles.names} numberOfLines={3}>
              {who}
            </AppText>
            <AppText variant="bodySmall" style={styles.wants}>
              {t('watchTogether.shareWants', { count: films.length })}
            </AppText>
          </View>

          <View style={styles.films}>
            {shown.map((film) => {
              const posterUri = resolveImageUri(film.posterUrl, 'w500');
              return (
                <View key={film.position} style={shown.length === 1 ? styles.soloFilm : styles.film}>
                  <View style={styles.posterFrame}>
                    {posterUri ? (
                      <Image
                        source={{ uri: posterUri }}
                        style={StyleSheet.absoluteFill}
                        contentFit="cover"
                        cachePolicy={REMOTE_IMAGE_CACHE_POLICY}
                      />
                    ) : null}
                  </View>
                  <AppText variant="caption" style={styles.filmTitle} numberOfLines={2}>
                    {film.title}
                  </AppText>
                </View>
              );
            })}
          </View>

          <View style={styles.bottom}>
            {hidden > 0 ? (
              <AppText variant="caption" style={styles.more}>
                {t('watchTogether.shareMore', { count: hidden })}
              </AppText>
            ) : null}
            <View style={styles.rule} />
            <AppText variant="caption" style={styles.footer}>
              {t('watchTogether.shareFooter')}
            </AppText>
          </View>
        </View>

        <AppButton
          title={t('watchTogether.shareImage')}
          disabled={busy}
          onPress={() => void shareImage()}
          style={styles.button}
        />
        {busy ? <ActivityIndicator color={colors.accent} /> : null}
        <AppButton
          title={t('watchTogether.shareLinks')}
          variant="secondary"
          onPress={() => void shareText()}
          style={styles.button}
        />
        {unsharedText ? (
          <View accessibilityRole="alert" style={styles.fallback}>
            <AppText variant="caption" muted>
              {t('watchTogether.inviteFallback')}
            </AppText>
            <AppText variant="caption" selectable>
              {unsharedText}
            </AppText>
          </View>
        ) : null}
        {imageFailed ? (
          <AppText variant="caption" muted accessibilityRole="alert">
            {t('watchTogether.shareImageFailed')}
          </AppText>
        ) : null}
      </View>
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.sm, alignItems: 'center', paddingBottom: spacing.md },
  card: {
    width: '100%',
    maxWidth: 300,
    aspectRatio: 4 / 5,
    borderRadius: 28,
    overflow: 'hidden',
    padding: spacing.lg,
    justifyContent: 'space-between',
    backgroundColor: '#120E16',
    borderWidth: 1,
    borderColor: 'rgba(236, 210, 150, 0.45)',
  },
  top: { gap: spacing.sm },
  brand: { color: colors.accentStrong, letterSpacing: 2.4, fontWeight: '700', textAlign: 'center' },
  rule: { height: 1, backgroundColor: 'rgba(236, 210, 150, 0.35)' },
  headline: { gap: spacing.xs, alignItems: 'center' },
  kicker: { color: colors.textSecondary, letterSpacing: 1.8, textTransform: 'uppercase' },
  names: {
    color: colors.accentStrong,
    fontFamily: authTypography.wordmarkSemibold,
    fontSize: 26,
    lineHeight: 32,
    textAlign: 'center',
  },
  wants: { color: colors.textPrimary, textAlign: 'center' },
  films: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
  film: { flex: 1, maxWidth: '36%', gap: spacing.xs },
  soloFilm: { width: '44%', gap: spacing.xs },
  posterFrame: {
    aspectRatio: 2 / 3,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: 'rgba(236, 210, 150, 0.5)',
  },
  filmTitle: { color: colors.textPrimary, textAlign: 'center', fontWeight: '600' },
  bottom: { gap: spacing.sm },
  more: { color: colors.accentStrong, textAlign: 'center', fontWeight: '700' },
  footer: { color: colors.textSecondary, textAlign: 'center' },
  button: { alignSelf: 'stretch' },
  fallback: { alignSelf: 'stretch', gap: spacing.xs },
});
