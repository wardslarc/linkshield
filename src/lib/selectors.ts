/**
 * DOM selectors for locating email message bodies on supported webmail hosts.
 *
 * Kept in one file so they are easy to update when Gmail or Outlook change their markup.
 *
 * Gmail notes (checked 2026-12-09):
 * - Primary: `div.a3s` (message body container; excludes header controls like Gmail's "Unsubscribe" link).
 * - Fallback: `div.ii.gt` (outer message body wrapper).
 * - Gmail class names are minified and may change over time.
 * - Expanded older thread messages are assumed to use `.a3s` (to be verified in manual test M14).
 */

export const MAIL_BODY_SELECTORS = {
  gmail: ['div.a3s', 'div.ii.gt'] as readonly string[],

  // Outlook web message body containers (moved to v1.1)
  outlook: [] as readonly string[],
} as const;

/**
 * Gmail "conversation open" selectors/rules (verified on live Gmail 2026-12-13).
 * Used by the selector health check (G4) to avoid false alarms on inbox/search lists.
 */
export const GMAIL_MAIN_SELECTOR = '[role="main"]';
export const GMAIL_CONVERSATION_SEGMENT_RE = /^[A-Za-z0-9]{16,}$/;

/**
 * Returns true when a Gmail URL hash looks like an open conversation view
 * (last path segment after `#` matches `GMAIL_CONVERSATION_SEGMENT_RE`).
 */
export function isGmailConversationHash(hash: string): boolean {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const withoutQuery = raw.split('?')[0] ?? '';
  const segments = withoutQuery.split('/').filter(Boolean);
  const last = segments.at(-1) ?? '';
  return GMAIL_CONVERSATION_SEGMENT_RE.test(last);
}

export function getMailBodySelectors(hostname: string): readonly string[] {
  const host = hostname.toLowerCase();
  if (host === 'mail.google.com') {
    return MAIL_BODY_SELECTORS.gmail;
  }
  if (
    host === 'outlook.live.com' ||
    host === 'outlook.office.com' ||
    host === 'outlook.office365.com'
  ) {
    return MAIL_BODY_SELECTORS.outlook;
  }
  return [];
}
