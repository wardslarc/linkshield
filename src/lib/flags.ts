import { parse } from 'tldts';
import {
  BRANDS,
  type BrandEntry,
  findLookalikeBrand,
  isOfficialDomainForBrand,
} from './brands';
import { splitHost } from './domain';
import { isShortener, isTrackingOrScannerHost } from './hostLists';

export interface FlagSegment {
  text: string;
  bold?: boolean;
}

export interface Flag {
  id: string;
  severity: 'warn' | 'info';
  message: string;
  segments?: FlagSegment[];
}

export interface GetFlagsInput {
  url: string;
  linkText: string;
  sender?: { name: string; email: string };
}

function extractDomainFromText(linkText: string): string | null {
  const chunks = linkText.split(/\s+/);
  for (const rawChunk of chunks) {
    const chunk = rawChunk.replace(/^[("'[\]<]+|[)"'\]>,.!?;:]+$/g, '');
    if (!chunk) {
      continue;
    }

    // Ignore email addresses (e.g. support@paypal.com)
    if (chunk.includes('@') && !/^https?:\/\//i.test(chunk)) {
      continue;
    }

    if (/^https?:\/\//i.test(chunk)) {
      try {
        const parsedUrl = new URL(chunk);
        const parsedHost = parse(parsedUrl.hostname, { allowPrivateDomains: false });
        if (parsedHost.isIcann && !parsedHost.isIp && parsedHost.domain) {
          return parsedHost.domain.toLowerCase();
        }
      } catch {
        // Fall through to token matching
      }
    }

    const candidates = chunk.match(/[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+/g);
    if (!candidates) {
      continue;
    }

    for (const candidate of candidates) {
      const parsedHost = parse(candidate, { allowPrivateDomains: false });
      if (parsedHost.isIcann && !parsedHost.isIp && parsedHost.domain) {
        return parsedHost.domain.toLowerCase();
      }
    }
  }

  return null;
}

function isIpHostname(hostname: string): boolean {
  const bare = hostname.startsWith('[') && hostname.endsWith(']') ? hostname.slice(1, -1) : hostname;
  return Boolean(parse(bare).isIp);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholeWord(haystack: string, needle: string): boolean {
  if (!needle) {
    return false;
  }
  const pattern = new RegExp(`(?<![a-z0-9])${escapeRegExp(needle)}(?![a-z0-9])`, 'i');
  return pattern.test(haystack);
}

function extractSenderDomain(email: string): string | null {
  const trimmed = email.trim().toLowerCase();
  const atIndex = trimmed.lastIndexOf('@');
  if (atIndex === -1) {
    return null;
  }
  const hostPart = trimmed.slice(atIndex + 1).trim();
  if (!hostPart) {
    return null;
  }
  const parsed = parse(hostPart);
  if (parsed.isIp || !parsed.domain) {
    return null;
  }
  return parsed.domain.toLowerCase();
}

const SENDER_SERVICE_WORDS: ReadonlySet<string> = new Set([
  'support',
  'team',
  'account',
  'accounts',
  'security',
  'billing',
  'service',
  'services',
  'customer',
  'care',
  'help',
  'helpdesk',
  'desk',
  'notification',
  'notifications',
  'alert',
  'alerts',
  'verify',
  'verification',
  'official',
  'online',
  'bank',
  'banking',
  'unibank',
  'wallet',
  'pay',
  'payments',
  'store',
  'prime',
  'mail',
  'no-reply',
  'noreply',
  'admin',
  'center',
  'centre',
  'inc',
  'ltd',
  'corp',
  'ph',
  'philippines',
]);

function stripBrandWords(senderName: string, brand: BrandEntry): string {
  let result = senderName;
  for (const term of [brand.name, brand.key]) {
    if (!term) {
      continue;
    }
    const pattern = new RegExp(`(?<![a-z0-9])${escapeRegExp(term)}(?![a-z0-9])`, 'gi');
    result = result.replace(pattern, ' ');
  }
  return result;
}

function looksLikeCompanySender(senderName: string, brand: BrandEntry): boolean {
  const rest = stripBrandWords(senderName, brand);
  const tokens = rest
    .split(/\s+/)
    .map((token) => token.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, '').toLowerCase())
    .filter((token) => token.length > 0);

  if (tokens.length === 0) {
    return !brand.ambiguousName;
  }

  return tokens.every((token) => SENDER_SERVICE_WORDS.has(token));
}

function findSenderBrandMismatch(
  senderName: string,
  senderEmail: string,
): { brand: BrandEntry; senderDomain: string } | null {
  const senderDomain = extractSenderDomain(senderEmail);
  if (!senderDomain) {
    return null;
  }
  for (const brand of BRANDS) {
    const mentionsBrand =
      containsWholeWord(senderName, brand.name) || containsWholeWord(senderName, brand.key);
    if (
      mentionsBrand &&
      !isOfficialDomainForBrand(brand, senderDomain) &&
      looksLikeCompanySender(senderName, brand)
    ) {
      return { brand, senderDomain };
    }
  }
  return null;
}

/**
 * Computes offline red-flag hints for an unwrapped destination URL and its full link text.
 * Returns `warn` flags before `info` flags.
 */
export function getFlags(input: GetFlagsInput): Flag[] {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(input.url);
  } catch {
    return [];
  }

  const warnFlags: Flag[] = [];
  const infoFlags: Flag[] = [];

  const hostname = parsedUrl.hostname.toLowerCase();
  const { registrable } = splitHost(input.url);
  const destDomain = registrable.toLowerCase();

  const textDomain = extractDomainFromText(input.linkText);
  if (textDomain && destDomain && textDomain !== destDomain) {
    warnFlags.push({
      id: 'text-mismatch',
      severity: 'warn',
      message: `The email shows ${textDomain} but this link goes to ${destDomain}.`,
      segments: [
        { text: 'The email shows ' },
        { text: textDomain, bold: true },
        { text: ' but this link goes to ' },
        { text: destDomain, bold: true },
        { text: '.' },
      ],
    });
  }

  const lookalikeBrand = findLookalikeBrand(input.url);
  if (lookalikeBrand) {
    warnFlags.push({
      id: 'lookalike',
      severity: 'warn',
      message: `This looks like ${lookalikeBrand.name}, but it isn't ${lookalikeBrand.name}'s website.`,
      segments: [
        { text: 'This looks like ' },
        { text: lookalikeBrand.name, bold: true },
        { text: `, but it isn't ${lookalikeBrand.name}'s website.` },
      ],
    });
  }

  if (parsedUrl.username !== '' || parsedUrl.password !== '') {
    warnFlags.push({
      id: 'userinfo',
      severity: 'warn',
      message: 'This address uses an @ sign to disguise the real site.',
    });
  }

  if (hostname.split('.').some((label) => label.startsWith('xn--'))) {
    warnFlags.push({
      id: 'punycode',
      severity: 'warn',
      message: 'This site name uses special characters that can look like normal letters.',
    });
  }

  if (isIpHostname(hostname)) {
    warnFlags.push({
      id: 'ip-host',
      severity: 'warn',
      message: 'This link goes to a bare number address instead of a website name.',
    });
  }

  if (input.sender?.name && input.sender?.email) {
    const senderMismatch = findSenderBrandMismatch(input.sender.name, input.sender.email);
    if (senderMismatch) {
      warnFlags.push({
        id: 'sender-brand',
        severity: 'warn',
        message: `The sender's name says ${senderMismatch.brand.name}, but the email came from ${senderMismatch.senderDomain}.`,
        segments: [
          { text: "The sender's name says " },
          { text: senderMismatch.brand.name, bold: true },
          { text: ', but the email came from ' },
          { text: senderMismatch.senderDomain, bold: true },
          { text: '.' },
        ],
      });
    }
  }

  if (destDomain && isShortener(destDomain)) {
    infoFlags.push({
      id: 'shortener',
      severity: 'info',
      message: 'This is a short link. The final website is hidden until it opens.',
    });
  }

  if (isTrackingOrScannerHost(hostname)) {
    infoFlags.push({
      id: 'tracking',
      severity: 'info',
      message:
        "This is a tracking or security-scanner link. It forwards you to a site that isn't shown here.",
    });
  }

  if (parsedUrl.protocol === 'http:') {
    infoFlags.push({
      id: 'http',
      severity: 'info',
      message: "This link isn't encrypted (http).",
    });
  }

  return [...warnFlags, ...infoFlags];
}
