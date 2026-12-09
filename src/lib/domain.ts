import { parse } from 'tldts';

export interface SplitHostResult {
  subdomain: string;
  registrable: string;
}

/**
 * Splits a URL's hostname into its subdomain and registrable domain using `tldts`.
 * Preserves punycode (`xn--...`) as parsed by the browser's `URL` constructor.
 * For IP-address hosts (or hosts without a public suffix), returns the whole
 * host as `registrable` with an empty `subdomain`.
 */
export function splitHost(url: string): SplitHostResult {
  let hostname: string;
  try {
    hostname = new URL(url).hostname;
  } catch {
    return { subdomain: '', registrable: '' };
  }

  if (!hostname) {
    return { subdomain: '', registrable: '' };
  }

  const parsed = parse(hostname);

  if (parsed.isIp || !parsed.domain) {
    return { subdomain: '', registrable: hostname };
  }

  return {
    subdomain: parsed.subdomain ?? '',
    registrable: parsed.domain,
  };
}
