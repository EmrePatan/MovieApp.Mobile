import type { TFunction } from 'i18next';
import {
  pickPauseSuggestion,
  type AuditRow,
  type AuditVerdict,
  type SubscriptionAudit,
} from './subscription-audit';

const VERDICT_KEYS: Record<AuditVerdict, { label: string; reason: string }> = {
  keep: { label: 'subscriptionAudit.verdictKeep', reason: 'subscriptionAudit.reasonKeep' },
  useBeforePause: {
    label: 'subscriptionAudit.verdictUseBeforePause',
    reason: 'subscriptionAudit.reasonUseBeforePause',
  },
  pauseCandidate: {
    label: 'subscriptionAudit.verdictPauseCandidate',
    reason: 'subscriptionAudit.reasonPauseCandidate',
  },
  unclear: { label: 'subscriptionAudit.verdictUnclear', reason: 'subscriptionAudit.reasonUnclear' },
};

export function verdictLabel(t: TFunction, verdict: AuditVerdict): string {
  return t(VERDICT_KEYS[verdict].label);
}

export function verdictReason(t: TFunction, verdict: AuditVerdict): string {
  return t(VERDICT_KEYS[verdict].reason);
}

/** "N of what you watched lately are on X now": never "you watched it on X". */
export function recentLine(t: TFunction, audit: SubscriptionAudit, row: AuditRow): string | null {
  if (audit.recentCheckedTitles === 0) {
    return null;
  }
  return row.recentWatchedCount === 0
    ? t('subscriptionAudit.recentNone', { total: audit.recentCheckedTitles, name: row.name })
    : t('subscriptionAudit.recent', {
        count: row.recentWatchedCount,
        total: audit.recentCheckedTitles,
        name: row.name,
      });
}

/** Names the pause suggestion when there is one; empty when no single line fits. */
export function auditHeadline(t: TFunction, rows: AuditRow[]): string {
  const pause = pickPauseSuggestion(rows);
  if (pause) {
    return t('subscriptionAudit.headlinePause', { name: pause.name });
  }
  if (rows.some((row) => row.verdict === 'unclear')) {
    return t('subscriptionAudit.headlineUnclear');
  }
  return rows.length > 0 && rows.every((row) => row.verdict === 'keep')
    ? t('subscriptionAudit.headlineKeepAll')
    : '';
}
