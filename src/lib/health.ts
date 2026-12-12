export type HealthStatus = 'ok' | 'broken';

export interface HealthRecord {
  status: HealthStatus;
  checkedAt: number;
}

export interface HealthCheckInput {
  isConversationOpen: boolean;
  hasBodyElement: boolean;
}

/**
 * Evaluates whether the mail-body selectors are healthy on the current page.
 * Returns `null` when no conversation is open so callers do nothing (avoiding false alarms).
 */
export function evaluateSelectorHealth(input: HealthCheckInput): HealthStatus | null {
  if (!input.isConversationOpen) {
    return null;
  }
  return input.hasBodyElement ? 'ok' : 'broken';
}

/**
 * Normalizes a stored `health` object from `storage.local`, returning `null` if invalid.
 */
export function normalizeHealth(raw: unknown): HealthRecord | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }
  const candidate = raw as Partial<HealthRecord>;
  if (candidate.status !== 'ok' && candidate.status !== 'broken') {
    return null;
  }
  if (typeof candidate.checkedAt !== 'number' || !Number.isFinite(candidate.checkedAt)) {
    return null;
  }
  return {
    status: candidate.status,
    checkedAt: candidate.checkedAt,
  };
}

/**
 * Returns true only when the health status has changed (or no status was recorded yet).
 */
export function shouldUpdateHealth(previous: HealthRecord | null, nextStatus: HealthStatus): boolean {
  return previous?.status !== nextStatus;
}
