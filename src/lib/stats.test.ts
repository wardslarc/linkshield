import { describe, expect, it } from 'vitest';
import {
  getWeekStart,
  incrementCancelledStats,
  incrementStats,
  normalizeStats,
} from './stats';

describe('getWeekStart', () => {
  it('returns the same date when given a Monday', () => {
    // 2026-04-13 is a Monday
    expect(getWeekStart(new Date(2026, 3, 13, 12, 0, 0))).toBe('2026-04-13');
  });

  it('returns the Monday of the current week for mid-week days', () => {
    // 2026-04-15 is a Wednesday
    expect(getWeekStart(new Date(2026, 3, 15, 15, 30, 0))).toBe('2026-04-13');
  });

  it('returns the previous Monday for Sunday (Sunday is the end of the week)', () => {
    // 2026-04-19 is a Sunday
    expect(getWeekStart(new Date(2026, 3, 19, 18, 0, 0))).toBe('2026-04-13');
  });

  it('handles local-time edges right before and right after Monday midnight', () => {
    // Sunday 23:59:59.999 local time -> still belongs to the Monday 2026-04-13 week
    const lateSunday = new Date(2026, 3, 19, 23, 59, 59, 999);
    // Monday 00:00:00.000 local time -> starts the new Monday 2026-04-20 week
    const earlyMonday = new Date(2026, 3, 20, 0, 0, 0, 0);
    // Monday 00:05:00 local time -> stays on 2026-04-20 even if UTC is still Sunday
    const justAfterMidnightMonday = new Date(2026, 3, 20, 0, 5, 0, 0);

    expect(getWeekStart(lateSunday)).toBe('2026-04-13');
    expect(getWeekStart(earlyMonday)).toBe('2026-04-20');
    expect(getWeekStart(justAfterMidnightMonday)).toBe('2026-04-20');
  });

  it('handles month and year boundaries correctly', () => {
    // 2026-01-01 is a Thursday; Monday of that week is 2025-12-29
    expect(getWeekStart(new Date(2026, 0, 1, 9, 0, 0))).toBe('2025-12-29');
  });
});

describe('normalizeStats and incrementStats', () => {
  it('increments count within the same week', () => {
    const wednesday = new Date(2026, 3, 15, 10, 0, 0);
    const first = incrementStats(undefined, wednesday);
    expect(first).toEqual({ weekStart: '2026-04-13', count: 1, cancelled: 0 });

    const second = incrementStats(first, new Date(2026, 3, 19, 23, 59, 59));
    expect(second).toEqual({ weekStart: '2026-04-13', count: 2, cancelled: 0 });

    const cancelled = incrementCancelledStats(second, new Date(2026, 3, 19, 23, 59, 59));
    expect(cancelled).toEqual({ weekStart: '2026-04-13', count: 2, cancelled: 1 });
  });

  it('migrates old stats objects without cancelled', () => {
    const wednesday = new Date(2026, 3, 15, 10, 0, 0);
    expect(normalizeStats({ weekStart: '2026-04-13', count: 5 }, wednesday)).toEqual({
      weekStart: '2026-04-13',
      count: 5,
      cancelled: 0,
    });
  });

  it('resets count on Sunday-to-Monday rollover', () => {
    const sundayNight = new Date(2026, 3, 19, 23, 59, 59);
    const mondayMorning = new Date(2026, 3, 20, 0, 0, 1);

    const sundayStats = incrementStats({ weekStart: '2026-04-13', count: 7 }, sundayNight);
    expect(sundayStats).toEqual({ weekStart: '2026-04-13', count: 8, cancelled: 0 });

    expect(normalizeStats(sundayStats, mondayMorning)).toEqual({
      weekStart: '2026-04-20',
      count: 0,
      cancelled: 0,
    });

    expect(incrementStats(sundayStats, mondayMorning)).toEqual({
      weekStart: '2026-04-20',
      count: 1,
      cancelled: 0,
    });
  });

  it('resets when stored stats are missing or malformed', () => {
    const tuesday = new Date(2026, 3, 14, 8, 0, 0);

    expect(normalizeStats(null, tuesday)).toEqual({
      weekStart: '2026-04-13',
      count: 0,
      cancelled: 0,
    });
    expect(normalizeStats({ weekStart: '2026-04-13', count: -5 }, tuesday)).toEqual({
      weekStart: '2026-04-13',
      count: 0,
      cancelled: 0,
    });
    expect(normalizeStats({ weekStart: 123, count: 'abc' }, tuesday)).toEqual({
      weekStart: '2026-04-13',
      count: 0,
      cancelled: 0,
    });
  });
});
