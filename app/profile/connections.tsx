import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { Screen } from '@/components/common/Screen';
import { DetailBackButton } from '@/features/details/shared/components/DetailScreenScaffold';
import { resolveWebhookUrl } from '@/features/media-connections/connections-api';
import {
  useConnectMediaProvider,
  useDisconnectMediaConnection,
  useMediaConnections,
  useRotateMediaConnection,
  type MediaConnectionCredentials,
} from '@/features/media-connections/useMediaConnections';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { spacing } from '@/theme/spacing';

const PLEX = 'plex' as const;

/** Settings → Connections: media-server webhook scrobble (Plex MVP). */
export default function ConnectionsScreen() {
  const { t } = useTranslation();
  const query = useMediaConnections();
  const connect = useConnectMediaProvider();
  const rotate = useRotateMediaConnection();
  const disconnect = useDisconnectMediaConnection();
  const [credentials, setCredentials] = useState<MediaConnectionCredentials | null>(null);
  const [copied, setCopied] = useState(false);

  const plexConnection = query.data?.items.find((item) => item.provider === PLEX);
  const webhookUrl = credentials ? resolveWebhookUrl(credentials.webhookUrl) : null;
  const busy = connect.isPending || rotate.isPending || disconnect.isPending;

  const showCredentials = useCallback((next: MediaConnectionCredentials) => {
    setCredentials(next);
    setCopied(false);
  }, []);

  const handleConnect = useCallback(() => {
    connect.mutate(PLEX, {
      onSuccess: showCredentials,
      onError: () => Alert.alert(t('extras.connectionsErrorTitle'), t('extras.connectionsConnectError')),
    });
  }, [connect, showCredentials, t]);

  const handleRotate = useCallback(() => {
    Alert.alert(t('extras.connectionsRotateTitle'), t('extras.connectionsRotateConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('extras.connectionsRotateAction'),
        style: 'destructive',
        onPress: () => {
          rotate.mutate(PLEX, {
            onSuccess: showCredentials,
            onError: () =>
              Alert.alert(t('extras.connectionsErrorTitle'), t('extras.connectionsRotateError')),
          });
        },
      },
    ]);
  }, [rotate, showCredentials, t]);

  const handleDisconnect = useCallback(() => {
    Alert.alert(t('extras.connectionsDisconnectTitle'), t('extras.connectionsDisconnectConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('extras.connectionsDisconnectAction'),
        style: 'destructive',
        onPress: () => {
          disconnect.mutate(PLEX, {
            onSuccess: () => setCredentials(null),
            onError: () =>
              Alert.alert(t('extras.connectionsErrorTitle'), t('extras.connectionsDisconnectError')),
          });
        },
      },
    ]);
  }, [disconnect, t]);

  const handleCopy = useCallback(async () => {
    if (!webhookUrl) return;
    // Avoid expo-clipboard: Dev Clients without a rebuild throw on ExpoClipboard native.
    const webClipboard = globalThis.navigator?.clipboard;
    if (webClipboard?.writeText) {
      await webClipboard.writeText(webhookUrl);
      setCopied(true);
      return;
    }
    await Share.share({ message: webhookUrl });
    setCopied(true);
  }, [webhookUrl]);

  return (
    <Screen scrollable>
      <View style={styles.header}>
        <DetailBackButton />
        <AppText variant="title" accessibilityRole="header">
          {t('extras.connectionsTitle')}
        </AppText>
        <AppText variant="bodySmall" muted>
          {t('extras.connectionsDescription')}
        </AppText>
      </View>

      <View style={styles.card}>
        <AppText style={styles.cardTitle}>{t('extras.connectionsPlexTitle')}</AppText>
        <AppText style={styles.cardDesc}>{t('extras.connectionsPlexDescription')}</AppText>
        <AppText style={styles.passNote}>{t('extras.connectionsPlexPassNote')}</AppText>

        {query.isLoading ? (
          <ActivityIndicator color={colors.accent} style={styles.loader} />
        ) : query.isError ? (
          <Pressable onPress={() => void query.refetch()} accessibilityRole="button">
            <AppText style={styles.retry}>{t('common.retry')}</AppText>
          </Pressable>
        ) : plexConnection ? (
          <View style={styles.actions}>
            <AppText style={styles.linked}>
              {t('extras.connectionsLinked', {
                date: new Date(plexConnection.linkedAtUtc).toLocaleDateString(),
              })}
            </AppText>
            {plexConnection.lastEventAtUtc ? (
              <AppText style={styles.meta}>
                {t('extras.connectionsLastEvent', {
                  date: new Date(plexConnection.lastEventAtUtc).toLocaleString(),
                })}
              </AppText>
            ) : (
              <AppText style={styles.meta}>{t('extras.connectionsWaitingEvent')}</AppText>
            )}
            {!webhookUrl ? (
              <AppButton
                title={t('extras.connectionsRotateAction')}
                onPress={handleRotate}
                disabled={busy}
                variant="secondary"
              />
            ) : null}
            <AppButton
              title={t('extras.connectionsDisconnectAction')}
              onPress={handleDisconnect}
              disabled={busy}
              variant="ghost"
            />
          </View>
        ) : (
          <AppButton
            title={t('extras.connectionsConnectPlex')}
            onPress={handleConnect}
            disabled={busy}
          />
        )}
      </View>

      {webhookUrl ? (
        <View style={styles.card}>
          <AppText style={styles.cardTitle}>{t('extras.connectionsWebhookTitle')}</AppText>
          <AppText style={styles.cardDesc}>{t('extras.connectionsWebhookHint')}</AppText>
          <Pressable
            onPress={() => void handleCopy()}
            style={styles.urlBox}
            accessibilityRole="button"
            accessibilityLabel={t('extras.connectionsCopyUrl')}
          >
            <AppText style={styles.urlText} selectable>
              {webhookUrl}
            </AppText>
          </Pressable>
          <AppButton
            title={copied ? t('extras.connectionsCopied') : t('extras.connectionsCopyUrl')}
            onPress={() => void handleCopy()}
            variant="secondary"
          />
          {plexConnection ? (
            <AppButton
              title={t('extras.connectionsRotateAction')}
              onPress={handleRotate}
              disabled={busy}
              variant="ghost"
            />
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.md, marginBottom: spacing.xl },
  card: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 20,
    backgroundColor: glass.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
    marginBottom: spacing.md,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  cardDesc: { fontSize: 13, lineHeight: 18, color: colors.textMuted },
  passNote: {
    fontSize: 12,
    lineHeight: 16,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  linked: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
  meta: { fontSize: 12, color: colors.textMuted },
  actions: { gap: spacing.sm, marginTop: spacing.sm },
  loader: { marginVertical: spacing.md },
  retry: { color: colors.accent, fontWeight: '600', marginTop: spacing.sm },
  urlBox: {
    padding: spacing.sm,
    borderRadius: 12,
    backgroundColor: colors.background,
    marginVertical: spacing.xs,
  },
  urlText: { fontSize: 12, lineHeight: 18, color: colors.textPrimary, fontFamily: 'monospace' },
});
