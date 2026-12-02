import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { UserAvatar } from '@/components/common/UserAvatar';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { borderRadius, spacing } from '@/theme/spacing';
import type { WatchRoom } from '../types';

/** A room never holds more people than this. */
const MAX_SEATS = 4;
const AVATAR = 40;

interface RoomPeopleProps {
  room: WatchRoom;
  /** How far each person is through the deck. */
  showProgress?: boolean;
  /** Draws the seats still free, so a lobby shows there is room for more. */
  showEmptySeats?: boolean;
  onRemove?: (participantId: string, name: string) => void;
}

export function RoomPeople({ room, showProgress, showEmptySeats, onRemove }: RoomPeopleProps) {
  const { t } = useTranslation();
  const total = room.candidates.length;
  const emptySeats = showEmptySeats ? Math.max(0, MAX_SEATS - room.participants.length) : 0;

  return (
    <View style={styles.list}>
      {room.participants.map((person, index) => {
        const tags = [
          person.isHost ? t('watchTogether.host') : null,
          person.isYou ? t('watchTogether.you') : null,
        ].filter((tag): tag is string => tag !== null);

        return (
          <View
            key={person.id ?? `${index}-${person.displayName}`}
            style={[styles.seat, person.isYou && styles.mySeat]}
          >
            <UserAvatar displayName={person.displayName} size={AVATAR} textVariant="caption" />
            <View style={styles.copy}>
              <View style={styles.nameRow}>
                <AppText variant="body" style={styles.name} numberOfLines={1}>
                  {person.displayName}
                </AppText>
                {tags.map((tag) => (
                  <AppText key={tag} style={styles.tag}>
                    {tag}
                  </AppText>
                ))}
              </View>
              {showProgress && total > 0 ? (
                <View style={styles.progressRow}>
                  <View style={styles.track}>
                    <View
                      style={[styles.fill, { width: `${(person.votedCount / total) * 100}%` }]}
                    />
                  </View>
                  <AppText variant="caption" muted>
                    {t('watchTogether.progress', { done: person.votedCount, total })}
                  </AppText>
                </View>
              ) : null}
            </View>
            {onRemove && person.id && !person.isHost ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('watchTogether.removeNamed', { name: person.displayName })}
                onPress={() => onRemove(person.id!, person.displayName)}
                hitSlop={12}
              >
                <AppText variant="caption" style={styles.remove}>
                  {t('watchTogether.remove')}
                </AppText>
              </Pressable>
            ) : null}
          </View>
        );
      })}
      {Array.from({ length: emptySeats }, (_, index) => (
        <View key={`empty-${index}`} style={[styles.seat, styles.emptySeat]}>
          <View style={styles.emptyAvatar}>
            <Ionicons name="person-add-outline" size={18} color={colors.textMuted} />
          </View>
          <AppText variant="bodySmall" muted>
            {t('watchTogether.emptySeat')}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  seat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 64,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.lg,
    backgroundColor: glass.panel,
    borderWidth: 1,
    borderColor: glass.hairline,
  },
  mySeat: { borderColor: colors.borderAccent },
  emptySeat: { backgroundColor: 'transparent', borderStyle: 'dashed' },
  emptyAvatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: glass.panel,
  },
  copy: { flex: 1, minWidth: 0, gap: spacing.xs },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { flexShrink: 1, fontWeight: '600' },
  tag: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
    color: colors.accentStrong,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    backgroundColor: colors.accentTint14,
  },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  track: {
    flex: 1,
    height: 4,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    backgroundColor: colors.progressTrack,
  },
  fill: { height: '100%', backgroundColor: colors.accentStrong },
  remove: { color: colors.accent, fontWeight: '600' },
});
