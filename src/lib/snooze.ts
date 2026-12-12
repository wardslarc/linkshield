export const SNOOZE_DURATION_MS = 60 * 60 * 1000;

export function normalizeSnoozeUntil(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) {
    return 0;
  }
  return raw;
}

export function isSnoozed(snoozeUntil: number, now: number = Date.now()): boolean {
  return snoozeUntil > now;
}

export function isProtectionActive(
  enabled: boolean,
  snoozeUntil: number,
  now: number = Date.now(),
): boolean {
  return enabled && now >= snoozeUntil;
}
