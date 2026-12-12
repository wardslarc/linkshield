export const SHORTENERS: ReadonlySet<string> = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'rebrand.ly',
  'cutt.ly',
  'shorturl.at',
  'rb.gy',
  'tiny.cc',
  's.id',
  'lnkd.in',
  'bit.do',
  't.ly',
]);

export const NON_TRUSTABLE_DOMAINS: ReadonlySet<string> = new Set([
  'google.com',
  'microsoft.com',
  'live.com',
  'sharepoint.com',
  'office.com',
  'dropbox.com',
  'box.com',
  'notion.site',
  'wixsite.com',
  'weebly.com',
  'squarespace.com',
  'canva.site',
  'typeform.com',
  'jotform.com',
  'forms.app',
  ...SHORTENERS,
]);

export function isShortener(registrable: string): boolean {
  return SHORTENERS.has(registrable.trim().toLowerCase());
}

export function isNonTrustableDomain(registrable: string): boolean {
  return NON_TRUSTABLE_DOMAINS.has(registrable.trim().toLowerCase());
}
