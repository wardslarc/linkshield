import { describe, expect, it } from 'vitest';
import { BRANDS, findLookalikeBrand } from './brands';

describe('brands look-alike detection', () => {
  it('has around 60 brand entries', () => {
    expect(BRANDS.length).toBeGreaterThanOrEqual(50);
  });

  it('flags required look-alike examples', () => {
    expect(findLookalikeBrand('https://paypa1.com/login')?.name).toBe('PayPal');
    expect(findLookalikeBrand('https://rnicrosoft.com/auth')?.name).toBe('Microsoft');
    expect(findLookalikeBrand('https://paypal-secure.xyz/verify')?.name).toBe('PayPal');
    expect(findLookalikeBrand('https://login.bpi.com.ph.evil.xyz/x')?.name).toBe('BPI');
    expect(findLookalikeBrand('https://gcash-promo.com/')?.name).toBe('GCash');
    expect(findLookalikeBrand('https://bdo-online.net/')?.name).toBe('BDO');
    expect(findLookalikeBrand('https://amaz0n-orders.com/')?.name).toBe('Amazon');
    expect(findLookalikeBrand('https://paypal.xyz/')?.name).toBe('PayPal');
    expect(findLookalikeBrand('https://google-login.ph/')?.name).toBe('Google');
    expect(findLookalikeBrand('https://bpi.ph/')?.name).toBe('BPI');
  });

  it('flags additional confusable and edit-distance-1 examples', () => {
    expect(findLookalikeBrand('https://m1crosoft.com')?.name).toBe('Microsoft');
    expect(findLookalikeBrand('https://vvhatsapp.com')?.name).toBe('WhatsApp');
    expect(findLookalikeBrand('https://amaz0n.com')?.name).toBe('Amazon');
    expect(findLookalikeBrand('https://netflx.com')?.name).toBe('Netflix');
    expect(findLookalikeBrand('https://paypal.login-secure.xyz')?.name).toBe('PayPal');
  });

  it('flags a brand at the start or end of a longer token', () => {
    expect(findLookalikeBrand('https://appleid-verify.com/')?.name).toBe('Apple');
    expect(findLookalikeBrand('https://securepaypal.com/')?.name).toBe('PayPal');
    expect(findLookalikeBrand('https://amazonprime-renew.com/')?.name).toBe('Amazon');
  });

  it('does not flag official domains, country versions, dictionary words, or unrelated domains', () => {
    expect(findLookalikeBrand('https://paypal.com/signin')).toBeNull();
    expect(findLookalikeBrand('https://www.bpi.com.ph/')).toBeNull();
    expect(findLookalikeBrand('https://bdoctors.com/')).toBeNull();
    expect(findLookalikeBrand('https://example.com/')).toBeNull();
    expect(findLookalikeBrand('https://upstream.io/')).toBeNull();
    expect(findLookalikeBrand('https://s3.amazonaws.com/bucket/file')).toBeNull();
    expect(findLookalikeBrand('https://storage.googleapis.com/bucket/file')).toBeNull();
    expect(findLookalikeBrand('https://www.google.com.ph/')).toBeNull();
    expect(findLookalikeBrand('https://outlook.office365.com/')).toBeNull();
    expect(findLookalikeBrand('https://www.ebay.ph/')).toBeNull();
    expect(findLookalikeBrand('https://www.facebookmail.com/')).toBeNull();
    expect(findLookalikeBrand('https://www.paypal-community.com/')).toBeNull();
    expect(findLookalikeBrand('https://netflixtechblog.com/')).toBeNull();
    expect(findLookalikeBrand('https://www.finance.com/')).toBeNull();
    expect(findLookalikeBrand('https://www.purchase.com/')).toBeNull();
    expect(findLookalikeBrand('https://amazon.co.jp/')).toBeNull();
    expect(findLookalikeBrand('https://google.co.uk/')).toBeNull();
    expect(findLookalikeBrand('https://ebay.com.au/')).toBeNull();
    expect(findLookalikeBrand('https://appleinsider.com/')).toBeNull();
    expect(findLookalikeBrand('https://www.applebees.com/')).toBeNull();
    expect(findLookalikeBrand('https://www.pineapple.com/')).toBeNull();
  });

  it('does not flag IP hosts or invalid URLs', () => {
    expect(findLookalikeBrand('http://192.168.1.10/login')).toBeNull();
    expect(findLookalikeBrand('not a url')).toBeNull();
  });
});
