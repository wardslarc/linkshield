import { describe, expect, it } from 'vitest';
import {
  NON_TRUSTABLE_DOMAINS,
  SHORTENERS,
  isNonTrustableDomain,
  isShortener,
} from './hostLists';

describe('hostLists', () => {
  it('identifies shorteners case-insensitively', () => {
    expect(isShortener('bit.ly')).toBe(true);
    expect(isShortener('T.CO')).toBe(true);
    expect(isShortener('shorturl.at')).toBe(true);
    expect(isShortener('example.com')).toBe(false);
  });

  it('includes all shorteners in NON_TRUSTABLE_DOMAINS', () => {
    for (const shortener of SHORTENERS) {
      expect(NON_TRUSTABLE_DOMAINS.has(shortener)).toBe(true);
      expect(isNonTrustableDomain(shortener)).toBe(true);
    }
  });

  it('identifies shared-hosting domains as non-trustable', () => {
    expect(isNonTrustableDomain('google.com')).toBe(true);
    expect(isNonTrustableDomain('SharePoint.com')).toBe(true);
    expect(isNonTrustableDomain('notion.site')).toBe(true);
    expect(isNonTrustableDomain('example.com')).toBe(false);
  });
});
