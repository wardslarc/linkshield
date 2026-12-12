import { describe, expect, it } from 'vitest';
import {
  FIRST_TIME_SKIP_MS,
  MAX_SEEN_SITES,
  addSeenSiteHash,
  hashRegistrableDomain,
  normalizeSeenSites,
  shouldShowFirstTimeSiteNote,
} from './seenSites';

describe('seenSites', () => {
  it('hashes registrable domains deterministically in lowercase hex', async () => {
    const h1 = await hashRegistrableDomain('Example.COM');
    const h2 = await hashRegistrableDomain('example.com');
    expect(h1).toBe(h2);
    expect(h1).toMatch(/^[a-f0-9]{64}$/);
  });

  it('caps seenSites at 5000 by dropping oldest entries', () => {
    let list: string[] = [];
    for (let i = 0; i < MAX_SEEN_SITES + 5; i++) {
      list = addSeenSiteHash(list, `hash-${i}`);
    }
    expect(list.length).toBe(MAX_SEEN_SITES);
    expect(list[0]).toBe('hash-5');
    expect(list[list.length - 1]).toBe(`hash-${MAX_SEEN_SITES + 4}`);
  });

  it('normalizes invalid and duplicate entries', () => {
    expect(normalizeSeenSites(null)).toEqual([]);
    expect(normalizeSeenSites(['a', '', 123, 'a', 'b'])).toEqual(['a', 'b']);
  });

  it('skips first-time note during the first 7 days after install', () => {
    const now = 1_700_000_000_000;
    const recentInstall = now - (FIRST_TIME_SKIP_MS - 1000);
    expect(shouldShowFirstTimeSiteNote(recentInstall, [], 'abc', now)).toBe(false);
    expect(shouldShowFirstTimeSiteNote(undefined, [], 'abc', now)).toBe(false);
  });

  it('shows first-time note after 7 days only when hash is not seen', () => {
    const now = 1_700_000_000_000;
    const oldInstall = now - FIRST_TIME_SKIP_MS;
    expect(shouldShowFirstTimeSiteNote(oldInstall, [], 'abc', now)).toBe(true);
    expect(shouldShowFirstTimeSiteNote(oldInstall, ['abc'], 'abc', now)).toBe(false);
  });
});
