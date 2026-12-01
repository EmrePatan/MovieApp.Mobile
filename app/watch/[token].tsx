import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/auth/useAuth';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { ErrorView } from '@/components/common/ErrorView';
import { PosterImage } from '@/components/common/PosterImage';
import { DetailBackButton } from '@/features/details/shared/components/DetailBackButton';
import { openCatalogDetailFromTab } from '@/features/details/shared/navigation/open-catalog-detail-from-tab';
import { SocialConfirmActionSheet } from '@/features/social/components/SocialConfirmActionSheet';
import { getRegionLabel } from '@/features/regions/region-options';
import { AnonymousShareCta } from '@/features/sharing/components/AnonymousShareCta';
import { buildPlatformOptions, MAX_WATCH_PLATFORMS } from '@/features/watch-platforms/watch-platforms';
import { InviteButton } from '@/features/watch-together/components/InviteButton';
import { RoomHero } from '@/features/watch-together/components/RoomHero';
import { RoomPeople } from '@/features/watch-together/components/RoomPeople';
import { SwipeDeckCard } from '@/features/watch-together/components/SwipeDeckCard';
import { RoomFeedShare } from '@/features/watch-together/components/RoomFeedShare';
import { WatchResultShareSheet } from '@/features/watch-together/components/WatchResultShareSheet';
import { WatchRoomProgress } from '@/features/watch-together/components/WatchRoomProgress';
import type { WatchRoom, WatchRoomCandidate } from '@/features/watch-together/types';
import { useWatchRoom } from '@/features/watch-together/useWatchRoom';
import {
  nextCandidate,
  resolveWatchRoomView,
  watchRoomErrorKey,
} from '@/features/watch-together/watch-room-logic';
import { watchTogetherApi } from '@/features/watch-together/watch-together-api';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { layout } from '@/theme/layout';
import { borderRadius, spacing } from '@/theme/spacing';
import { formatRating } from '@/utils/format';

/** Enough for the big services; the rest would push the join button far down. */
const COLLAPSED_PLATFORMS = 10;
const MAX_PLATFORM_CHIPS = 24;

type RoomController = ReturnType<typeof useWatchRoom>;

/** A "pick together" room. Guests without an account can join and vote here. */
export default function WatchRoomScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const controller = useWatchRoom(token ?? '');
  const { query, room } = controller;
  const errorKey = query.error ? watchRoomErrorKey(query.error) : null;

  const renderContent = () => {
    // A closed or expired room stays gone even if an older copy is still cached.
    if (errorKey === 'gone') {
      return <AppText variant="subtitle">{t('watchTogether.errors.gone')}</AppText>;
    }

    if (!room) {
      return errorKey ? (
        <ErrorView
          message={t(`watchTogether.errors.${errorKey}`)}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <ActivityIndicator color={colors.accent} accessibilityLabel={t('common.loading')} />
      );
    }

    return (
      <>
        {errorKey ? <Notice message={t(`watchTogether.errors.${errorKey}`)} /> : null}
        {controller.voteError ? (
          <Notice message={t(`watchTogether.errors.${watchRoomErrorKey(controller.voteError)}`)} />
        ) : null}
        <RoomBody room={room} controller={controller} isAuthenticated={isAuthenticated} />
      </>
    );
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <DetailBackButton contentInset={false} />
        {renderContent()}
      </ScrollView>
    </SafeAreaView>
  );
}

function Notice({ message }: { message: string }) {
  return (
    <AppText variant="bodySmall" style={styles.notice} accessibilityRole="alert">
      {message}
    </AppText>
  );
}

function RoomBody({
  room,
  controller,
  isAuthenticated,
}: {
  room: WatchRoom;
  controller: RoomController;
  isAuthenticated: boolean;
}) {
  const { t } = useTranslation();
  const { height } = useWindowDimensions();
  const view = resolveWatchRoomView(room, controller.pending);

  if (view === 'full' || view === 'closed') {
    return <AppText variant="subtitle">{t(`watchTogether.${view}`)}</AppText>;
  }

  if (view === 'join') {
    return <JoinForm room={room} controller={controller} isAuthenticated={isAuthenticated} />;
  }

  if (view === 'lobby') {
    return <Lobby room={room} controller={controller} />;
  }

  if (view === 'vote') {
    const candidate = nextCandidate(room, controller.pending)!;
    const done = room.candidates.findIndex((item) => item.position === candidate.position);
    return (
      <>
        <WatchRoomProgress current={done + 1} total={room.candidates.length} />
        <SwipeDeckCard
          key={candidate.position}
          candidate={candidate}
          posterHeight={Math.round(height * 0.38)}
          onSwipe={(liked) => controller.castVote(candidate.position, liked)}
        />
        <View style={styles.actions}>
          <AppButton
            title={t('watchTogether.skip')}
            variant="secondary"
            style={styles.action}
            onPress={() => controller.castVote(candidate.position, false)}
          />
          <AppButton
            title={t('watchTogether.like')}
            style={styles.action}
            onPress={() => controller.castVote(candidate.position, true)}
          />
        </View>
      </>
    );
  }

  return (
    <>
      {view === 'results' && room.matches.length > 0 ? (
        <RoomHero
          kicker={t('watchTogether.matchKicker')}
          title={t('watchTogether.matchHeadline', { count: room.matches.length })}
          backdropPath={filmsAt(room, room.matches)[0]?.posterUrl}
        />
      ) : (
        <AppText variant="title" accessibilityRole="header">
          {t(view === 'results' ? 'watchTogether.results' : 'watchTogether.waiting')}
        </AppText>
      )}
      {view === 'results' ? (
        <FilmList room={room} positions={room.matches} title={t('watchTogether.matches')} />
      ) : null}
      {view === 'results' && room.matches.length === 0 ? (
        <>
          <AppText variant="body">{t('watchTogether.noMatch')}</AppText>
          <FilmList
            room={room}
            positions={room.nearMatches.map((near) => near.position)}
            title={t('watchTogether.closest')}
            describe={(position) =>
              t('watchTogether.likedBy', {
                likes: room.nearMatches.find((near) => near.position === position)?.likes ?? 0,
                total: room.participantCount,
              })
            }
          />
        </>
      ) : null}
      {view === 'results' && room.matches.length > 0 ? (
        <>
          <RoomFeedShare
            room={room}
            controller={controller}
            films={filmsAt(room, room.matches)}
          />
          <ShareResult room={room} />
        </>
      ) : null}
      {view === 'waiting' ? <RoomPeople room={room} showProgress /> : null}
      {!isAuthenticated && view === 'results' ? <AnonymousShareCta /> : null}
    </>
  );
}

function filmsAt(room: WatchRoom, positions: number[]): WatchRoomCandidate[] {
  return positions
    .map((position) => room.candidates.find((candidate) => candidate.position === position))
    .filter((candidate): candidate is WatchRoomCandidate => candidate !== undefined);
}

function ShareResult({ room }: { room: WatchRoom }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <AppButton
        title={t('watchTogether.shareResult')}
        variant={room.post ? 'secondary' : 'primary'}
        onPress={() => setOpen(true)}
      />
      <WatchResultShareSheet
        visible={open}
        onClose={() => setOpen(false)}
        names={room.participants.map((person) => person.displayName)}
        films={filmsAt(room, room.matches)}
      />
    </>
  );
}

function FilmList({
  room,
  positions,
  title,
  describe,
}: {
  room: WatchRoom;
  positions: number[];
  title: string;
  describe?: (position: number) => string;
}) {
  const router = useRouter();
  const films = filmsAt(room, positions);

  if (films.length === 0) {
    return null;
  }

  return (
    <View style={styles.matches}>
      <AppText variant="subtitle" accessibilityRole="header">
        {title}
      </AppText>
      {films.map((film) => (
        <Pressable
          key={film.position}
          accessibilityRole="button"
          accessibilityLabel={film.title}
          onPress={() =>
            openCatalogDetailFromTab(router, film.movieId, 'movie', 'discover', {
              watchRegion: room.region,
            })
          }
          style={({ pressed }) => [styles.filmRow, pressed && styles.pressed]}
        >
          <PosterImage uri={film.posterUrl} width={56} height={84} size="w300" />
          <View style={styles.filmCopy}>
            <AppText variant="body">{film.title}</AppText>
            <AppText variant="caption" muted>
              {describe
                ? describe(film.position)
                : [film.year, `★ ${formatRating(film.voteAverage)}`].filter(Boolean).join(' · ')}
            </AppText>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>
      ))}
    </View>
  );
}

function Lobby({ room, controller }: { room: WatchRoom; controller: RoomController }) {
  const { t } = useTranslation();
  const hostRoomId = room.hostRoomId;
  const isHost = hostRoomId !== null;
  const { inviteUrl } = controller;
  // An in-app sheet: Alert.alert does nothing on the web.
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null);

  return (
    <>
      <RoomHero
        kicker={t('watchTogether.heroKicker')}
        title={t(isHost ? 'watchTogether.hostLobbyTitle' : 'watchTogether.guestLobbyTitle')}
        subtitle={t('watchTogether.peopleCount', { count: room.participantCount })}
      />
      <RoomPeople
        room={room}
        showEmptySeats
        onRemove={isHost ? (id, name) => setRemoving({ id, name }) : undefined}
      />
      {!room.hasPlatformFilter ? (
        <AppText variant="bodySmall" muted>
          {t('watchTogether.anyService', { region: getRegionLabel(room.region) })}
        </AppText>
      ) : null}
      {isHost ? (
        <>
          {inviteUrl ? <InviteButton url={inviteUrl} /> : null}
          <AppButton
            title={t('watchTogether.start')}
            loading={controller.start.isPending}
            disabled={room.participantCount < 2}
            onPress={() => controller.start.mutate(hostRoomId)}
          />
          {room.participantCount < 2 ? (
            <AppText variant="caption" muted>
              {t('watchTogether.errors.watch_room_needs_participants')}
            </AppText>
          ) : null}
          {controller.start.error ? (
            <Notice message={t(`watchTogether.errors.${watchRoomErrorKey(controller.start.error)}`)} />
          ) : null}
        </>
      ) : (
        <AppButton
          title={t('watchTogether.leave')}
          variant="ghost"
          loading={controller.leave.isPending}
          onPress={() => controller.leave.mutate()}
        />
      )}
      <SocialConfirmActionSheet
        visible={removing !== null}
        title={t('watchTogether.removeNamed', { name: removing?.name ?? '' })}
        message=""
        confirmLabel={t('watchTogether.remove')}
        destructive
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) {
            controller.removeParticipant.mutate({ roomId: hostRoomId!, participantId: removing.id });
          }
          setRemoving(null);
        }}
      />
    </>
  );
}

function InfoRow({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={18} color={colors.accentStrong} />
      <AppText variant="caption" style={styles.infoText}>
        {text}
      </AppText>
    </View>
  );
}

function JoinForm({
  room,
  controller,
  isAuthenticated,
}: {
  room: WatchRoom;
  controller: RoomController;
  isAuthenticated: boolean;
}) {
  const { t } = useTranslation();
  const { token } = useLocalSearchParams<{ token: string }>();
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<number[]>([]);
  const [allPlatforms, setAllPlatforms] = useState(false);

  // A signed-in user brings the platforms saved under "My platforms"; only guests pick here.
  const providers = useQuery({
    queryKey: ['watch-room-providers', token],
    enabled: !isAuthenticated,
    queryFn: ({ signal }) => watchTogetherApi.providers(token, signal),
  });
  const options = buildPlatformOptions([providers.data?.providers ?? []], room.region, selected);
  const trimmedName = name.trim();

  const toggle = (providerId: number) => {
    setSelected((current) =>
      current.includes(providerId)
        ? current.filter((id) => id !== providerId)
        : current.length < MAX_WATCH_PLATFORMS
          ? [...current, providerId]
          : current,
    );
  };

  return (
    <>
      <RoomHero
        kicker={t('watchTogether.heroKicker')}
        title={t('watchTogether.joinTitle')}
        subtitle={t('watchTogether.joinHint')}
      >
        <AppText variant="caption" style={styles.peopleChip}>
          {t('watchTogether.peopleCount', { count: room.participantCount })}
        </AppText>
      </RoomHero>

      {isAuthenticated ? (
        <InfoRow icon="tv-outline" text={t('watchTogether.savedPlatforms')} />
      ) : (
        <>
          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={20}
            placeholder={t('watchTogether.yourName')}
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={t('watchTogether.yourName')}
            style={styles.input}
            testID="watch-room-name"
          />
          {options.length > 0 ? (
            <>
              <AppText variant="bodySmall">{t('watchTogether.platforms')}</AppText>
              <View style={styles.chips}>
                {options.slice(0, allPlatforms ? MAX_PLATFORM_CHIPS : COLLAPSED_PLATFORMS).map((provider) => {
                  const checked = selected.includes(provider.providerId);
                  return (
                    <Pressable
                      key={provider.providerId}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked }}
                      accessibilityLabel={provider.name}
                      onPress={() => toggle(provider.providerId)}
                      style={[styles.chip, checked && styles.chipSelected]}
                    >
                      <AppText variant="caption">{provider.name}</AppText>
                    </Pressable>
                  );
                })}
              </View>
              {!allPlatforms && options.length > COLLAPSED_PLATFORMS ? (
                <AppButton
                  title={t('pickedTogether.showAll')}
                  variant="ghost"
                  onPress={() => setAllPlatforms(true)}
                />
              ) : null}
            </>
          ) : null}
        </>
      )}

      <InfoRow
        icon="lock-closed-outline"
        text={t(isAuthenticated ? 'watchTogether.privacyAccount' : 'watchTogether.privacy')}
      />
      <AppButton
        title={t('watchTogether.join')}
        loading={controller.join.isPending}
        disabled={!isAuthenticated && !trimmedName}
        onPress={() =>
          controller.join.mutate(
            isAuthenticated ? {} : { displayName: trimmedName, providerIds: selected },
          )
        }
      />
      {controller.join.error ? (
        <Notice message={t(`watchTogether.errors.${watchRoomErrorKey(controller.join.error)}`)} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    paddingHorizontal: layout.screenPaddingHorizontal,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  notice: { color: colors.accent },
  actions: { flexDirection: 'row', gap: spacing.md },
  action: { flex: 1 },
  matches: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.borderAccent,
    backgroundColor: glass.panel,
  },
  filmRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  filmCopy: { flex: 1, gap: spacing.xs },
  pressed: { opacity: 0.85 },
  peopleChip: {
    alignSelf: 'center',
    color: colors.accentStrong,
    fontWeight: '600',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    backgroundColor: colors.accentTint14,
  },
  infoRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: glass.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
  },
  infoText: { flex: 1, color: colors.textSecondary, lineHeight: 18 },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    color: colors.textPrimary,
    backgroundColor: glass.panel,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
    backgroundColor: glass.panel,
  },
  chipSelected: { borderWidth: 1, borderColor: colors.accent },
});
