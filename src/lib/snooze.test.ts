import { describe, expect, it } from 'vitest';
import { isProtectionActive, isSnoozed, normalizeSnoozeUntil } from './snooze';

describe('snooze helpers', () => {
  it('normalises invalid snoozeUntil values to 0', () => {
    expect(normalizeSnoozeUntil(undefined)).toBe(0);
    expect(normalizeSnoozeUntil(-10)).toBe(0);
    expect(normalizeSnoozeUntil('123')).toBe(0);
    expect(normalizeSnoozeUntil(1000)).toBe(1000);
  });

  it('computes snoozed and active state from current time', () => {
    const now = 1_700_000_000_000;
    expect(isSnoozed(now + 1000, now)).toBe(true);
    expect(isSnoozed(now, now)).toBe(false);

    expect(isProtectionActive(true, 0, now)).toBe(true);
    expect(isProtectionActive(true, now + 1000, now)).toBe(false);
    expect(isProtectionActive(true, now, now)).toBe(true);
    expect(isProtectionActive(false, 0, now)).toBe(false);
  });
});
