export const MAX_SEEN_SITES = 5000;
export const FIRST_TIME_SKIP_MS = 7 * 24 * 60 * 60 * 1000;
export const FIRST_TIME_SITE_MESSAGE = "You haven't opened this site from an email before.";

export async function hashRegistrableDomain(registrable: string): Promise<string> {
  const normalized = registrable.trim().toLowerCase();
  const data = new TextEncoder().encode(normalized);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export function normalizeSeenSites(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string' || !item || seen.has(item)) {
      continue;
    }
    seen.add(item);
    result.push(item);
  }
  if (result.length > MAX_SEEN_SITES) {
    return result.slice(result.length - MAX_SEEN_SITES);
  }
  return result;
}

export function addSeenSiteHash(list: readonly string[], hash: string): string[] {
  if (!hash) {
    return [...list];
  }
  const filtered = list.filter((item) => item !== hash);
  filtered.push(hash);
  if (filtered.length > MAX_SEEN_SITES) {
    return filtered.slice(filtered.length - MAX_SEEN_SITES);
  }
  return filtered;
}

export function isPastFirstWeek(installedAt: unknown, now = Date.now()): boolean {
  if (typeof installedAt !== 'number' || !Number.isFinite(installedAt) || installedAt <= 0) {
    return false;
  }
  return now - installedAt >= FIRST_TIME_SKIP_MS;
}

export function shouldShowFirstTimeSiteNote(
  installedAt: unknown,
  seenSites: readonly string[],
  siteHash: string,
  now = Date.now(),
): boolean {
  if (!siteHash || !isPastFirstWeek(installedAt, now)) {
    return false;
  }
  return !seenSites.includes(siteHash);
}
