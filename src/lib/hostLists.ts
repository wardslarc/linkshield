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

export const TRACKING_HOSTS: readonly string[] = [
  'list-manage.com',
  'sendgrid.net',
  'mandrillapp.com',
  'hubspotlinks.com',
  'klclick.com',
  'klclick1.com',
  'click.mailchimp.com',
  'mlsend.com',
  'sparkpostmail.com',
  'exacttarget.com',
  'rs6.net',
];

export const SCANNER_HOSTS: readonly string[] = [
  'safelinks.protection.outlook.com',
  'urldefense.proofpoint.com',
  'urldefense.com',
];

function matchesHostSuffix(hostname: string, suffix: string): boolean {
  return hostname === suffix || hostname.endsWith(`.${suffix}`);
}

export function isShortener(registrable: string): boolean {
  return SHORTENERS.has(registrable.trim().toLowerCase());
}

export function isNonTrustableDomain(registrable: string): boolean {
  return NON_TRUSTABLE_DOMAINS.has(registrable.trim().toLowerCase());
}

export function isTrackingHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  if (!normalized) {
    return false;
  }
  return TRACKING_HOSTS.some((suffix) => matchesHostSuffix(normalized, suffix));
}

export function isScannerHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  if (!normalized) {
    return false;
  }
  if (normalized.endsWith('.mimecast.com') && normalized.startsWith('protect-')) {
    return true;
  }
  return SCANNER_HOSTS.some((suffix) => matchesHostSuffix(normalized, suffix));
}

export function isTrackingOrScannerHost(hostname: string): boolean {
  return isTrackingHost(hostname) || isScannerHost(hostname);
}
