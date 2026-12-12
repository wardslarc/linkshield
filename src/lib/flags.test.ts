import { describe, expect, it } from 'vitest';
import { getFlags } from './flags';

describe('getFlags', () => {
  it('flags text-mismatch when link text shows a different domain', () => {
    const flags = getFlags({
      url: 'https://evil.xyz/login',
      linkText: 'paypal.com',
    });
    expect(flags.map((f) => f.id)).toContain('text-mismatch');
    const mismatch = flags.find((f) => f.id === 'text-mismatch');
    expect(mismatch?.severity).toBe('warn');
    expect(mismatch?.message).toBe('The email shows paypal.com but this link goes to evil.xyz.');
  });

  it('ignores email addresses in link text for text-mismatch', () => {
    const flags = getFlags({
      url: 'https://evil.xyz/support',
      linkText: 'support@paypal.com',
    });
    expect(flags.map((f) => f.id)).not.toContain('text-mismatch');
  });

  it('does not flag text-mismatch when registrable domains match', () => {
    const flags = getFlags({
      url: 'https://online.bpi.com.ph/x',
      linkText: 'www.bpi.com.ph',
    });
    expect(flags).toEqual([]);
  });

  it('returns empty array for benign link text and https URL', () => {
    expect(
      getFlags({
        url: 'https://example.com',
        linkText: 'Click here',
      }),
    ).toEqual([]);
  });

  it('flags userinfo (@) in URL', () => {
    const flags = getFlags({
      url: 'https://paypal.com@evil.xyz/',
      linkText: 'Sign in',
    });
    expect(flags).toEqual([
      {
        id: 'userinfo',
        severity: 'warn',
        message: 'This address uses an @ sign to disguise the real site.',
      },
    ]);
  });

  it('flags punycode hosts', () => {
    const flags = getFlags({
      url: 'https://xn--pypal-4ve.com',
      linkText: 'Sign in',
    });
    expect(flags).toContainEqual({
      id: 'punycode',
      severity: 'warn',
      message: 'This site name uses special characters that can look like normal letters.',
    });
  });

  it('flags IP-address hosts and unencrypted http', () => {
    const flags = getFlags({
      url: 'http://192.168.1.10/login',
      linkText: 'Login',
    });
    expect(flags.map((f) => [f.id, f.severity])).toEqual([
      ['ip-host', 'warn'],
      ['http', 'info'],
    ]);
  });

  it('flags shortener as info', () => {
    const flags = getFlags({
      url: 'https://bit.ly/abc',
      linkText: 'See document',
    });
    expect(flags).toEqual([
      {
        id: 'shortener',
        severity: 'info',
        message: 'This is a short link. The final website is hidden until it opens.',
      },
    ]);
  });

  it('flags tracking hosts as info', () => {
    const flags = getFlags({
      url: 'https://us1.list-manage.com/track/click?u=x',
      linkText: 'Read more',
    });
    expect(flags).toEqual([
      {
        id: 'tracking',
        severity: 'info',
        message:
          "This is a tracking or security-scanner link. It forwards you to a site that isn't shown here.",
      },
    ]);
  });

  it('flags lookalike brand with exact spec wording', () => {
    const flags = getFlags({
      url: 'https://paypa1.com/login',
      linkText: 'Sign in',
    });
    expect(flags).toEqual([
      {
        id: 'lookalike',
        severity: 'warn',
        message: "This looks like PayPal, but it isn't PayPal's website.",
        segments: [
          { text: 'This looks like ' },
          { text: 'PayPal', bold: true },
          { text: ", but it isn't PayPal's website." },
        ],
      },
    ]);
  });

  it('orders warn flags before info flags', () => {
    const flags = getFlags({
      url: 'http://bit.ly/abc',
      linkText: 'paypal.com',
    });
    expect(flags.map((f) => f.severity)).toEqual(['warn', 'info', 'info']);
    expect(flags.map((f) => f.id)).toEqual(['text-mismatch', 'shortener', 'http']);
  });

  it('flags sender-brand when display name mentions a brand from an unofficial domain', () => {
    const cases = [
      {
        sender: { name: 'PayPal Support', email: 'help@gmail.com' },
        brand: 'PayPal',
        domain: 'gmail.com',
      },
      {
        sender: { name: 'BDO Unibank', email: 'alerts@bdo-secure.net' },
        brand: 'BDO',
        domain: 'bdo-secure.net',
      },
      {
        sender: { name: 'GCash', email: 'noreply@yahoo.com' },
        brand: 'GCash',
        domain: 'yahoo.com',
      },
      {
        sender: { name: 'Microsoft Account Team', email: 'security@outlook-verify.com' },
        brand: 'Microsoft',
        domain: 'outlook-verify.com',
      },
      {
        sender: { name: 'Netflix Billing', email: 'billing@netflix-account.com' },
        brand: 'Netflix',
        domain: 'netflix-account.com',
      },
      {
        sender: { name: 'Maya Wallet Support', email: 'support@maya-wallet.com' },
        brand: 'Maya',
        domain: 'maya-wallet.com',
      },
      {
        sender: { name: 'Apple Support', email: 'id@apple-verify.com' },
        brand: 'Apple',
        domain: 'apple-verify.com',
      },
    ];

    for (const testCase of cases) {
      const flags = getFlags({
        url: 'https://example.com/notice',
        linkText: 'View details',
        sender: testCase.sender,
      });
      const senderFlag = flags.find((f) => f.id === 'sender-brand');
      expect(senderFlag, testCase.sender.name).toBeDefined();
      expect(senderFlag?.severity).toBe('warn');
      expect(senderFlag?.message).toBe(
        `The sender's name says ${testCase.brand}, but the email came from ${testCase.domain}.`,
      );
    }
  });

  it('does not flag sender-brand for official domains, partial words, or personal/unrelated names', () => {
    const cases = [
      { name: 'Google Calendar', email: 'calendar-notification@google.com' },
      { name: 'Amazon Web Services', email: 'no-reply@amazonaws.com' },
      { name: 'PayPal', email: 'service@paypal.com.ph' },
      { name: "Applebee's", email: 'news@applebees.com' },
      { name: 'Grab Food', email: 'no-reply@grab.com' },
      { name: 'Steam Support', email: 'noreply@steampowered.com' },
      { name: 'Maya Santos', email: 'maya.santos@gmail.com' },
      { name: 'Apple Cruz', email: 'apple.cruz@gmail.com' },
      { name: 'Chase Miller', email: 'chase.miller@gmail.com' },
      { name: 'Amazon Rivera', email: 'amazon.rivera@gmail.com' },
      { name: 'Maya', email: 'maya@gmail.com' },
      { name: 'Grab your discount', email: 'promo@shop-example.com' },
      { name: 'Ups and Downs Newsletter', email: 'news@upsanddowns.org' },
      { name: 'Steam Cleaning PH', email: 'info@steamcleaning.ph' },
      { name: 'Adobe Construction', email: 'sales@adobeconstruction.com' },
    ];

    for (const sender of cases) {
      const flags = getFlags({
        url: 'https://example.com',
        linkText: 'Click here',
        sender,
      });
      expect(flags.map((f) => f.id), sender.name).not.toContain('sender-brand');
    }
  });
});
