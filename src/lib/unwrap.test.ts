import { describe, expect, it } from 'vitest';
import { unwrap } from './unwrap';

describe('unwrap', () => {
  it('unwraps a Google /url redirect with q param', () => {
    expect(unwrap('https://www.google.com/url?q=https://example.com/a&sa=D')).toEqual({
      url: 'https://example.com/a',
      wrapped: true,
    });
  });

  it('unwraps a Google /url redirect on google.com with url param', () => {
    expect(unwrap('https://google.com/url?url=https%3A%2F%2Fexample.com%2Fc')).toEqual({
      url: 'https://example.com/c',
      wrapped: true,
    });
  });

  it('unwraps an Outlook Safe Links URL', () => {
    expect(
      unwrap('https://nam02.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.com%2Fb&data=x'),
    ).toEqual({
      url: 'https://example.com/b',
      wrapped: true,
    });
  });

  it('unwraps nested Google redirect wrapping a Safe Link', () => {
    const safeLink =
      'https://nam02.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.com&data=x';
    const googleWrapped = `https://www.google.com/url?q=${encodeURIComponent(safeLink)}&sa=D`;

    expect(unwrap(googleWrapped)).toEqual({
      url: 'https://example.com',
      wrapped: true,
    });
  });

  it('stops unwrapping after 3 levels', () => {
    const level4 = 'https://example.com/final';
    const level3 = `https://www.google.com/url?q=${encodeURIComponent(level4)}`;
    const level2 = `https://www.google.com/url?q=${encodeURIComponent(level3)}`;
    const level1 = `https://www.google.com/url?q=${encodeURIComponent(level2)}`;
    const level0 = `https://www.google.com/url?q=${encodeURIComponent(level1)}`;

    expect(unwrap(level0)).toEqual({
      url: level3,
      wrapped: true,
    });
  });

  it('returns original URL with wrapped=false when target is javascript:', () => {
    const input = 'https://www.google.com/url?q=javascript:alert(1)';
    expect(unwrap(input)).toEqual({
      url: input,
      wrapped: false,
    });
  });

  it('leaves link shorteners unchanged and not wrapped', () => {
    expect(unwrap('https://bit.ly/abc')).toEqual({
      url: 'https://bit.ly/abc',
      wrapped: false,
    });
  });

  it('returns invalid URLs unchanged and not wrapped', () => {
    expect(unwrap('not a url')).toEqual({
      url: 'not a url',
      wrapped: false,
    });
  });

  it('unwraps Proofpoint v2 URLs', () => {
    expect(
      unwrap('https://urldefense.proofpoint.com/v2/url?u=https-3A__example.com_a&d=x'),
    ).toEqual({
      url: 'https://example.com/a',
      wrapped: true,
    });
  });

  it('leaves malformed Proofpoint v2 URLs unchanged and not wrapped', () => {
    const input = 'https://urldefense.proofpoint.com/v2/url?u=https-ZZ__example.com&d=x';
    expect(unwrap(input)).toEqual({
      url: input,
      wrapped: false,
    });
  });

  it('leaves Proofpoint v3 URLs unchanged and not wrapped (v2 only)', () => {
    const input =
      'https://urldefense.com/v3/__https://example.com/a__;!!org!sig$';
    expect(unwrap(input)).toEqual({
      url: input,
      wrapped: false,
    });
  });

  it('unwraps Barracuda linkprotect URLs', () => {
    expect(unwrap('https://linkprotect.cudasvc.com/url?a=https%3A%2F%2Fexample.com&c=x')).toEqual({
      url: 'https://example.com',
      wrapped: true,
    });
  });

  it('unwraps Facebook l.facebook.com and lm.facebook.com URLs', () => {
    expect(unwrap('https://l.facebook.com/l.php?u=https%3A%2F%2Fexample.com%2F')).toEqual({
      url: 'https://example.com/',
      wrapped: true,
    });
    expect(unwrap('https://lm.facebook.com/l.php?u=https%3A%2F%2Fexample.com%2Fm')).toEqual({
      url: 'https://example.com/m',
      wrapped: true,
    });
  });

  it('unwraps LinkedIn redirect URLs', () => {
    expect(unwrap('https://www.linkedin.com/redir/redirect?url=https%3A%2F%2Fexample.com')).toEqual({
      url: 'https://example.com',
      wrapped: true,
    });
  });

  it('unwraps Slack redirect URLs', () => {
    expect(unwrap('https://slack-redir.net/link?url=https%3A%2F%2Fexample.com')).toEqual({
      url: 'https://example.com',
      wrapped: true,
    });
  });

  it('unwraps YouTube redirect URLs', () => {
    expect(unwrap('https://www.youtube.com/redirect?q=https%3A%2F%2Fexample.com')).toEqual({
      url: 'https://example.com',
      wrapped: true,
    });
  });
});
