import AsyncStorage from '@react-native-async-storage/async-storage';
import { PRODUCT_METRICS, type ProductMetricName } from '@/features/metrics/product-metric-types';
import { trackProductMetric } from '@/features/metrics/track-product-metric';
import type { InviteKind } from './invite-code';

const SENT: Record<InviteKind, ProductMetricName> = {
  room: PRODUCT_METRICS.inviteSentRoom,
  watchlist: PRODUCT_METRICS.inviteSentWatchlist,
  profile: PRODUCT_METRICS.inviteSentProfile,
};

const INSTALLED: Record<InviteKind, ProductMetricName> = {
  room: PRODUCT_METRICS.inviteInstalledRoom,
  watchlist: PRODUCT_METRICS.inviteInstalledWatchlist,
  profile: PRODUCT_METRICS.inviteInstalledProfile,
};

const INSTALLED_SEEN_KEY = 'invite-codes.installed-seen.v1';
const MAX_SEEN = 20;

/** The share sheet was opened for an invite. It cannot tell if the message was sent in the end. */
export function trackInviteSent(kind: InviteKind): void {
  trackProductMetric(SENT[kind]);
}

/**
 * A code reached a device that has no account yet (from the Play referrer, a link, or typed while signed
 * out). Counted once per code on this device, so opening the same invite again does not inflate it.
 */
export async function trackInviteInstalledOnce(code: string, kind: InviteKind): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(INSTALLED_SEEN_KEY);
    const seen: unknown = raw ? JSON.parse(raw) : [];
    const codes = Array.isArray(seen) ? seen.filter((item): item is string => typeof item === 'string') : [];
    if (codes.includes(code)) {
      return;
    }

    await AsyncStorage.setItem(INSTALLED_SEEN_KEY, JSON.stringify([...codes, code].slice(-MAX_SEEN)));
    trackProductMetric(INSTALLED[kind]);
  } catch {
    // Best-effort metrics must never affect the invite.
  }
}
