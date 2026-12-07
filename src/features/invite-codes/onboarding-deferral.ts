import { hydratePendingInvite, peekPendingInvite } from './pending-invite-store';

let deferredByInvite = false;

/**
 * Someone who arrived by an invite lands on the room, list or profile first. The first-run flow
 * waits for the next launch instead of opening on top of it ("leaving it half-way brings it back").
 */
export function deferOnboardingForInvite(): void {
  deferredByInvite = true;
}

/**
 * True while an invite is still waiting to be opened, or one was just opened this session.
 * Reads the saved invite first, so the answer is right even on the first frame after a restart.
 */
export async function shouldDeferOnboardingForInvite(): Promise<boolean> {
  await hydratePendingInvite();
  return deferredByInvite || peekPendingInvite() !== null;
}

export function resetOnboardingDeferralForTests(): void {
  deferredByInvite = false;
}
