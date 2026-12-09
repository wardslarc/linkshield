import { describe, expect, it } from 'vitest';
import { formatLinkLabel } from './linkText';

describe('formatLinkLabel', () => {
  it('trims and collapses internal whitespace', () => {
    expect(formatLinkLabel('  Verify   your\n  account  ')).toBe('Verify your account');
  });

  it('truncates text longer than 120 characters with an ellipsis', () => {
    const longText = 'a'.repeat(130);
    const result = formatLinkLabel(longText);
    expect(result.length).toBe(120);
    expect(result.endsWith('…')).toBe(true);
  });

  it('uses image alt text when visible text is empty', () => {
    expect(formatLinkLabel('   ', '  Sign in button  ')).toBe('Sign in button');
  });

  it('falls back to "Image or button" when both text and alt are empty', () => {
    expect(formatLinkLabel('', '')).toBe('Image or button');
    expect(formatLinkLabel(null, null)).toBe('Image or button');
  });
});
