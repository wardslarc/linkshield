import { describe, expect, it } from 'vitest';
import {
  NON_TRUSTABLE_DOMAINS,
  SHORTENERS,
  isNonTrustableDomain,
  isScannerHost,
  isShortener,
  isTrackingHost,
  isTrackingOrScannerHost,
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

  it('identifies tracking hosts by suffix', () => {
    expect(isTrackingHost('us1.list-manage.com')).toBe(true);
    expect(isTrackingHost('u12345.ct.sendgrid.net')).toBe(true);
    expect(isTrackingHost('click.mailchimp.com')).toBe(true);
    expect(isTrackingHost('mailchimp.com')).toBe(false);
    expect(isTrackingHost('example.com')).toBe(false);
  });

  it('identifies scanner hosts by suffix and Mimecast protect-* prefix', () => {
    expect(isScannerHost('protect-us.mimecast.com')).toBe(true);
    expect(isScannerHost('mimecast.com')).toBe(false);
    expect(isScannerHost('nam02.safelinks.protection.outlook.com')).toBe(true);
    expect(isScannerHost('urldefense.com')).toBe(true);
    expect(isTrackingOrScannerHost('protect-eu.mimecast.com')).toBe(true);
    expect(isTrackingOrScannerHost('example.com')).toBe(false);
  });
});
