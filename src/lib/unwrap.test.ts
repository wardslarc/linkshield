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
});
