import { describe, expect, it } from 'vitest';
import { evaluateSelectorHealth, normalizeHealth, shouldUpdateHealth } from './health';
import { isGmailConversationHash } from './selectors';

describe('isGmailConversationHash', () => {
  it('returns true for open Gmail conversation hashes', () => {
    expect(isGmailConversationHash('#inbox/FMfcgzGtwWvXzabc12345')).toBe(true);
    expect(isGmailConversationHash('#search/LinkPause+test/FMfcgzTestMessage0001')).toBe(true);
    expect(isGmailConversationHash('#label/Receipts/FMfcgzGtwWvXzabc12345?compose=new')).toBe(true);
    expect(isGmailConversationHash('#inbox/FMfcgzTestMessage0001/')).toBe(true);
  });

  it('returns false for inbox, search list, and empty hashes', () => {
    expect(isGmailConversationHash('')).toBe(false);
    expect(isGmailConversationHash('#')).toBe(false);
    expect(isGmailConversationHash('#inbox')).toBe(false);
    expect(isGmailConversationHash('#sent')).toBe(false);
    expect(isGmailConversationHash('#search/from%3Aa%20subject%3A%22LinkPause%20test%22')).toBe(false);
    expect(isGmailConversationHash('#inbox/short123')).toBe(false);
  });
});

describe('evaluateSelectorHealth', () => {
  it('returns null when no conversation is open', () => {
    expect(evaluateSelectorHealth({ isConversationOpen: false, hasBodyElement: false })).toBeNull();
    expect(evaluateSelectorHealth({ isConversationOpen: false, hasBodyElement: true })).toBeNull();
  });

  it('returns ok when conversation is open and body element matches', () => {
    expect(evaluateSelectorHealth({ isConversationOpen: true, hasBodyElement: true })).toBe('ok');
  });

  it('returns broken when conversation is open and no body element matches', () => {
    expect(evaluateSelectorHealth({ isConversationOpen: true, hasBodyElement: false })).toBe('broken');
  });
});

describe('normalizeHealth', () => {
  it('returns a valid HealthRecord and rejects malformed values', () => {
    expect(normalizeHealth({ status: 'ok', checkedAt: 12345 })).toEqual({
      status: 'ok',
      checkedAt: 12345,
    });
    expect(normalizeHealth({ status: 'broken', checkedAt: 999 })).toEqual({
      status: 'broken',
      checkedAt: 999,
    });
    expect(normalizeHealth(null)).toBeNull();
    expect(normalizeHealth({})).toBeNull();
    expect(normalizeHealth({ status: 'unknown', checkedAt: 123 })).toBeNull();
    expect(normalizeHealth({ status: 'ok', checkedAt: Number.NaN })).toBeNull();
  });
});

describe('shouldUpdateHealth', () => {
  it('returns true only when status changes or no previous record exists', () => {
    expect(shouldUpdateHealth(null, 'ok')).toBe(true);
    expect(shouldUpdateHealth(null, 'broken')).toBe(true);
    expect(shouldUpdateHealth({ status: 'ok', checkedAt: 1 }, 'ok')).toBe(false);
    expect(shouldUpdateHealth({ status: 'broken', checkedAt: 1 }, 'broken')).toBe(false);
    expect(shouldUpdateHealth({ status: 'ok', checkedAt: 1 }, 'broken')).toBe(true);
    expect(shouldUpdateHealth({ status: 'broken', checkedAt: 1 }, 'ok')).toBe(true);
  });
});
