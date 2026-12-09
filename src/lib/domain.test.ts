import { describe, expect, it } from 'vitest';
import { splitHost } from './domain';

describe('splitHost', () => {
  it('splits deceptive multi-label subdomain before registrable domain', () => {
    expect(splitHost('https://login.bpi.com.ph.evil.xyz/x')).toEqual({
      subdomain: 'login.bpi.com.ph',
      registrable: 'evil.xyz',
    });
  });

  it('handles multi-part public suffix .com.ph', () => {
    expect(splitHost('https://www.bpi.com.ph')).toEqual({
      subdomain: 'www',
      registrable: 'bpi.com.ph',
    });
  });

  it('handles multi-part public suffix .co.uk', () => {
    expect(splitHost('https://shop.example.co.uk')).toEqual({
      subdomain: 'shop',
      registrable: 'example.co.uk',
    });
  });

  it('returns IPv4 address as registrable with empty subdomain', () => {
    expect(splitHost('http://192.168.1.10/login')).toEqual({
      subdomain: '',
      registrable: '192.168.1.10',
    });
  });

  it('keeps punycode as punycode instead of converting to unicode', () => {
    expect(splitHost('https://xn--pypal-4ve.com')).toEqual({
      subdomain: '',
      registrable: 'xn--pypal-4ve.com',
    });
  });
});
