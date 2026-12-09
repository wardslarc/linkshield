export interface WeeklyStats {
  weekStart: string;
  count: number;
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

function isValidStats(raw: unknown): raw is WeeklyStats {
  if (typeof raw !== 'object' || raw === null) {
    return false;
  }
  const candidate = raw as Record<string, unknown>;
  return (
    typeof candidate.weekStart === 'string' &&
    typeof candidate.count === 'number' &&
    Number.isFinite(candidate.count) &&
    candidate.count >= 0
  );
}

/**
 * Returns valid stats for the current week, resetting count to 0 if missing,
 * malformed, or from a different week.
 */
export function normalizeStats(raw: unknown, now: Date = new Date()): WeeklyStats {
  const currentWeekStart = getWeekStart(now);
  if (isValidStats(raw) && raw.weekStart === currentWeekStart) {
    return {
      weekStart: currentWeekStart,
      count: Math.floor(raw.count),
    };
  }
  return {
    weekStart: currentWeekStart,
    count: 0,
  };
}

/**
 * Increments the weekly counter by 1, resetting first if a new week has started.
 */
export function incrementStats(raw: unknown, now: Date = new Date()): WeeklyStats {
  const current = normalizeStats(raw, now);
  return {
    weekStart: current.weekStart,
    count: current.count + 1,
  };
}
