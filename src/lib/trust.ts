import { parse } from 'tldts';
import { splitHost } from './domain';
import { isNonTrustableDomain, isShortener } from './hostLists';

export const MAX_TRUSTED_DOMAINS = 200;

export type NormalizeTrustedDomainResult =
  | { ok: true; domain: string }
  | { ok: false; reason: string };

export type AddTrustedDomainResult =
  | { ok: true; domains: string[]; domain: string }
  | { ok: false; reason: string };

function extractHostname(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || /\s/.test(trimmed)) {
    return null;
  }

  if (trimmed.includes('://')) {
    try {
      const parsedUrl = new URL(trimmed);
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        return null;
      }
      return parsedUrl.hostname;
    } catch {
      return null;
    }
  }

  try {
    return new URL(`https://${trimmed}`).hostname;
  } catch {
    return null;
  }
}

/**
 * Normalises a domain or URL to its lowercase registrable domain and validates
 * that it can be added to `trustedDomains`.
 */
export function normalizeTrustedDomain(input: string): NormalizeTrustedDomainResult {
  const hostname = extractHostname(input);
  if (!hostname) {
    return { ok: false, reason: 'Enter a valid website domain (for example, example.com).' };
  }

  const parsed = parse(hostname);
  if (parsed.isIp) {
    return { ok: false, reason: 'IP addresses cannot be added to trusted sites.' };
  }

  if (!parsed.domain || !parsed.isIcann) {
    return { ok: false, reason: 'Enter a valid website domain (for example, example.com).' };
  }

  const registrable = parsed.domain.toLowerCase();
  if (isShortener(registrable)) {
    return {
      ok: false,
      reason: 'Link shorteners cannot be trusted because they hide the final site.',
    };
  }

  if (isNonTrustableDomain(registrable)) {
    return {
      ok: false,
      reason: 'Shared-hosting sites cannot be trusted because anyone can host pages there.',
    };
  }

  return { ok: true, domain: registrable };
}

export function normalizeTrustedDomainsList(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') {
      continue;
    }
    const normalized = normalizeTrustedDomain(item);
    if (!normalized.ok || seen.has(normalized.domain)) {
      continue;
    }
    seen.add(normalized.domain);
    result.push(normalized.domain);
    if (result.length >= MAX_TRUSTED_DOMAINS) {
      break;
    }
  }
  return result;
}

export function addTrustedDomain(
  currentList: readonly string[],
  rawInput: string,
): AddTrustedDomainResult {
  const normalized = normalizeTrustedDomain(rawInput);
  if (!normalized.ok) {
    return normalized;
  }

  if (currentList.includes(normalized.domain)) {
    return { ok: true, domains: [...currentList], domain: normalized.domain };
  }

  if (currentList.length >= MAX_TRUSTED_DOMAINS) {
    return { ok: false, reason: `You can save up to ${MAX_TRUSTED_DOMAINS} trusted sites.` };
  }

  return {
    ok: true,
    domains: [...currentList, normalized.domain],
    domain: normalized.domain,
  };
}

export function removeTrustedDomain(currentList: readonly string[], domain: string): string[] {
  const target = domain.trim().toLowerCase();
  return currentList.filter((item) => item !== target);
}

export function isUrlTrusted(url: string, trustedDomains: readonly string[]): boolean {
  if (trustedDomains.length === 0) {
    return false;
  }
  const registrable = splitHost(url).registrable.toLowerCase();
  if (!registrable) {
    return false;
  }
  return trustedDomains.includes(registrable);
}

export function canOfferTrustCheckbox(registrable: string, hasWarnFlag = false): boolean {
  if (hasWarnFlag || !registrable) {
    return false;
  }
  const parsed = parse(registrable);
  if (parsed.isIp || !parsed.domain) {
    return false;
  }
  return !isNonTrustableDomain(parsed.domain.toLowerCase());
}
