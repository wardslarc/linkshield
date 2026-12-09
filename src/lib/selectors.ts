/**
 * DOM selectors for locating email message bodies on supported webmail hosts.
 *
 * Kept in one file so they are easy to update when Gmail or Outlook change their markup.
 * To be populated after inspecting live Gmail (Day 2-3) and Outlook (Day 5) pages,
 * and recorded in DECISIONS.md.
 */

export const MAIL_BODY_SELECTORS = {
  // Gmail message body containers (e.g. mail.google.com)
  gmail: [] as readonly string[],

  // Outlook web message body containers (outlook.live.com, outlook.office.com, outlook.office365.com)
  outlook: [] as readonly string[],
} as const;
