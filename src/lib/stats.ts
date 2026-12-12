export interface WeeklyStats {
  weekStart: string;
  count: number;
  cancelled: number;
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns the Monday (YYYY-MM-DD, local time) of the ISO week containing `date`.
 */
export function getWeekStart(date: Date = new Date()): string {
  const localMidnight = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayOfWeek = localMidnight.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  localMidnight.setDate(localMidnight.getDate() + diffToMonday);
  return formatLocalDate(localMidnight);
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isValidStats(raw: unknown): raw is { weekStart: string; count: number; cancelled?: unknown } {
  if (typeof raw !== 'object' || raw === null) {
    return false;
  }
  const candidate = raw as Record<string, unknown>;
  return typeof candidate.weekStart === 'string' && isNonNegativeNumber(candidate.count);
}

/**
 * Returns valid stats for the current week, resetting counters to 0 if missing,
 * malformed, or from a different week. Migrates old stats without `cancelled`.
 */
export function normalizeStats(raw: unknown, now: Date = new Date()): WeeklyStats {
  const currentWeekStart = getWeekStart(now);
  if (isValidStats(raw) && raw.weekStart === currentWeekStart) {
    return {
      weekStart: currentWeekStart,
      count: Math.floor(raw.count),
      cancelled: isNonNegativeNumber(raw.cancelled) ? Math.floor(raw.cancelled) : 0,
    };
  }
  return {
    weekStart: currentWeekStart,
    count: 0,
    cancelled: 0,
  };
}

/**
 * Increments the weekly checked counter by 1, resetting first if a new week has started.
 */
export function incrementStats(raw: unknown, now: Date = new Date()): WeeklyStats {
  const current = normalizeStats(raw, now);
  return {
    weekStart: current.weekStart,
    count: current.count + 1,
    cancelled: current.cancelled,
  };
}

/**
 * Increments the weekly cancelled counter by 1, resetting first if a new week has started.
 */
export function incrementCancelledStats(raw: unknown, now: Date = new Date()): WeeklyStats {
  const current = normalizeStats(raw, now);
  return {
    weekStart: current.weekStart,
    count: current.count,
    cancelled: current.cancelled + 1,
  };
}
