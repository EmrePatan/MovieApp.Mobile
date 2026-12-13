import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { Screen } from '@/components/common/Screen';
import { DesktopColumn } from '@/components/layout/DesktopColumn';
import { DetailBackButton } from '@/features/details/shared/components/DetailScreenScaffold';
import { getRegionLabel } from '@/features/regions/region-options';
import { useRegionalPreference } from '@/features/regions/hooks/useRegionalPreference';
import type { WatchRoomSummary } from '@/features/watch-together/types';
import { RoomHero } from '@/features/watch-together/components/RoomHero';
import { watchRoomErrorKey } from '@/features/watch-together/watch-room-logic';
import {
  createParticipantKey,
  listStoredWatchRooms,
  saveWatchRoom,
} from '@/features/watch-together/watch-room-storage';
import { shareInviteMessage } from '@/features/watch-together/share-invite';
import { watchTogetherApi } from '@/features/watch-together/watch-together-api';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { borderRadius, spacing } from '@/theme/spacing';

const OPEN_ROOMS_KEY = ['watch-rooms', 'mine'] as const;

function roomHref(token: string): Href {
  return { pathname: '/watch/[token]', params: { token } };
}

/** Where a signed-in user opens a room, or returns to or closes one they opened. */
export default function WatchTogetherScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { region, isHydrated } = useRegionalPreference();
  // Kept across retries, so a retried create returns the same room instead of opening another.
  const pendingKey = useRef<string | null>(null);
  const [closingId, setClosingId] = useState<string | null>(null);

  const rooms = useQuery({ queryKey: OPEN_ROOMS_KEY, queryFn: watchTogetherApi.listMine, staleTime: 0 });
  const stored = useQuery({
    queryKey: ['watch-rooms', 'stored'],
    queryFn: listStoredWatchRooms,
    staleTime: 0,
    gcTime: 0,
  });

  const create = useMutation({
    mutationFn: async () => {
      pendingKey.current ??= createParticipantKey();
      const participantKey = pendingKey.current;
      const created = await watchTogetherApi.create(region, participantKey);
      await saveWatchRoom({
        token: created.inviteToken,
        participantKey,
        roomId: created.roomId,
        inviteUrl: created.inviteUrl,
      });
      // The room exists only from this tap, which is the host sending the invite. A failed share
      // sheet is not an error: the room screen shows the link to copy.
      await shareInviteMessage(t('watchTogether.shareMessage', { url: created.inviteUrl }));
      return created;
    },
    onSuccess: (created) => {
      pendingKey.current = null;
      void queryClient.invalidateQueries({ queryKey: ['watch-rooms'] });
      router.push(roomHref(created.inviteToken));
    },
  });

  const close = useMutation({
    mutationFn: (roomId: string) => watchTogetherApi.remove(roomId),
    onSettled: () => {
      setClosingId(null);
      void queryClient.invalidateQueries({ queryKey: OPEN_ROOMS_KEY });
    },
  });

  const tokenFor = (room: WatchRoomSummary) =>
    stored.data?.find((item) => item.roomId === room.roomId)?.token;

  return (
    <Screen scrollable>
      <DesktopColumn>
      <View style={styles.content}>
        <DetailBackButton />
        <RoomHero
          kicker={t('watchTogether.heroKicker')}
          title={t('watchTogether.title')}
          subtitle={t('watchTogether.entrySubtitle')}
        >
          <View style={styles.steps}>
            {(['stepInvite', 'stepSwipe', 'stepMatch'] as const).map((step, index) => (
              <View key={step} style={styles.step}>
                <AppText style={styles.stepNumber}>{index + 1}</AppText>
                <AppText variant="bodySmall" style={styles.stepText}>
                  {t(`watchTogether.${step}`)}
                </AppText>
              </View>
            ))}
          </View>
        </RoomHero>
        <AppButton
          title={t('watchTogether.invite')}
          loading={create.isPending}
          disabled={!isHydrated}
          onPress={() => create.mutate()}
        />
        {create.error ? (
          <AppText variant="bodySmall" style={styles.error} accessibilityRole="alert">
            {t(`watchTogether.errors.${watchRoomErrorKey(create.error)}`)}
          </AppText>
        ) : null}

        <AppText variant="caption" muted center>
          {t('watchTogether.intro', { region: getRegionLabel(region) })}
        </AppText>

        {rooms.data?.length ? (
          <>
            <AppText variant="subtitle" accessibilityRole="header">
              {t('watchTogether.openRooms')}
            </AppText>
            {rooms.data.map((room) => {
              const token = tokenFor(room);
              return (
                <View key={room.roomId} style={styles.room}>
                  <View style={styles.roomHeader}>
                    <Ionicons name="people" size={18} color={colors.accentStrong} />
                    <AppText variant="body" style={styles.roomPeople}>
                      {t('watchTogether.peopleCount', { count: room.participantCount })}
                    </AppText>
                  </View>
                  {token ? (
                    <AppButton
                      title={t('watchTogether.returnToRoom')}
                      variant="secondary"
                      onPress={() => router.push(roomHref(token))}
                    />
                  ) : null}
                  <AppButton
                    title={t('watchTogether.closeRoom')}
                    variant="ghostDestructive"
                    loading={closingId === room.roomId}
                    onPress={() => {
                      setClosingId(room.roomId);
                      close.mutate(room.roomId);
                    }}
                  />
                </View>
              );
            })}
          </>
        ) : null}
      </View>
      </DesktopColumn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  steps: { gap: spacing.sm, paddingTop: spacing.sm },
  step: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: 'hidden',
    textAlign: 'center',
    lineHeight: 28,
    fontSize: 13,
    fontWeight: '700',
    color: colors.accentStrong,
    backgroundColor: colors.accentTint18,
  },
  stepText: { flex: 1 },
  roomHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  roomPeople: { fontWeight: '600' },
  error: { color: colors.accent },
  room: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: glass.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
  },
});
