import { describe, expect, it } from 'vitest';
import {
  MAX_TRUSTED_DOMAINS,
  addTrustedDomain,
  canOfferTrustCheckbox,
  isUrlTrusted,
  normalizeTrustedDomain,
  normalizeTrustedDomainsList,
  removeTrustedDomain,
} from './trust';

describe('normalizeTrustedDomain', () => {
  it('normalises URLs and subdomains to lowercase registrable domain', () => {
    expect(normalizeTrustedDomain('https://Shop.Example.co.uk/x')).toEqual({
      ok: true,
      domain: 'example.co.uk',
    });
    expect(normalizeTrustedDomain('docs.example.com')).toEqual({
      ok: true,
      domain: 'example.com',
    });
  });

  it('rejects non-trustable domains, shorteners, IPs, and invalid domains', () => {
    expect(normalizeTrustedDomain('google.com').ok).toBe(false);
    expect(normalizeTrustedDomain('docs.google.com').ok).toBe(false);
    expect(normalizeTrustedDomain('bit.ly').ok).toBe(false);
    expect(normalizeTrustedDomain('192.168.1.1').ok).toBe(false);
    expect(normalizeTrustedDomain('not a domain').ok).toBe(false);
    expect(normalizeTrustedDomain('').ok).toBe(false);
  });
});

describe('trusted domain list helpers', () => {
  it('deduplicates, removes invalid entries, and caps at MAX_TRUSTED_DOMAINS', () => {
    const many = Array.from({ length: MAX_TRUSTED_DOMAINS + 5 }, (_, i) => `site${i}.com`);
    const list = normalizeTrustedDomainsList([
      'https://sub.example.com/a',
      'example.com',
      'google.com',
      ...many,
    ]);
    expect(list.length).toBe(MAX_TRUSTED_DOMAINS);
    expect(list[0]).toBe('example.com');
    expect(list.includes('google.com')).toBe(false);
  });

  it('adds and removes domains cleanly', () => {
    const added = addTrustedDomain([], 'https://www.example.com/path');
    expect(added).toEqual({ ok: true, domains: ['example.com'], domain: 'example.com' });
    if (added.ok) {
      expect(removeTrustedDomain(added.domains, 'example.com')).toEqual([]);
    }
  });

  it('matches URLs by registrable domain', () => {
    expect(isUrlTrusted('https://sub.example.com/page', ['example.com'])).toBe(true);
    expect(isUrlTrusted('https://evil.xyz/page', ['example.com'])).toBe(false);
  });

  it('gates the dialog trust checkbox for IPs, warn flags, and non-trustable domains', () => {
    expect(canOfferTrustCheckbox('example.com', false)).toBe(true);
    expect(canOfferTrustCheckbox('example.com', true)).toBe(false);
    expect(canOfferTrustCheckbox('192.168.1.1', false)).toBe(false);
    expect(canOfferTrustCheckbox('google.com', false)).toBe(false);
    expect(canOfferTrustCheckbox('bit.ly', false)).toBe(false);
  });
});
