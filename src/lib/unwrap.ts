const MAX_UNWRAP_DEPTH = 3;

export interface UnwrapResult {
  url: string;
  wrapped: boolean;
}

/**
 * Decodes a Proofpoint v2 `u` parameter: `-` -> `%`, `_` -> `/`, then percent-decode.
 * Returns `null` if decoding fails.
 */
function decodeProofpointV2(raw: string | null): string | null {
  if (!raw) {
    return null;
  }
  const normalized = raw.replace(/-/g, '%').replace(/_/g, '/');
  try {
    return decodeURIComponent(normalized);
  } catch {
    return null;
  }
}

/**
 * Extracts the target URL if `parsed` is a known mail/search redirect:
 * - Google redirect: `google.com` or `www.google.com` with path `/url` and `q` or `url` query param
 * - Outlook Safe Links: host ending in `.safelinks.protection.outlook.com` with `url` query param
 * - Proofpoint v2: `urldefense.proofpoint.com` with path `/v2/url` and `u` query param
 * - Barracuda: `linkprotect.cudasvc.com` with path `/url` and `a` query param
 * - Facebook: `l.facebook.com` or `lm.facebook.com` with path `/l.php` and `u` query param
 * - LinkedIn: `www.linkedin.com` with path `/redir/redirect` and `url` query param
 * - Slack: `slack-redir.net` with path `/link` and `url` query param
 * - YouTube: `www.youtube.com` with path `/redirect` and `q` query param
 */
function extractRedirectTarget(parsed: URL): string | null {
  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname;

  if ((host === 'www.google.com' || host === 'google.com') && path === '/url') {
    return parsed.searchParams.get('q') ?? parsed.searchParams.get('url');
  }

  if (host.endsWith('.safelinks.protection.outlook.com')) {
    return parsed.searchParams.get('url');
  }

  if (host === 'urldefense.proofpoint.com' && path === '/v2/url') {
    return decodeProofpointV2(parsed.searchParams.get('u'));
  }

  if (host === 'linkprotect.cudasvc.com' && path === '/url') {
    return parsed.searchParams.get('a');
  }

  if ((host === 'l.facebook.com' || host === 'lm.facebook.com') && path === '/l.php') {
    return parsed.searchParams.get('u');
  }

  if (host === 'www.linkedin.com' && path === '/redir/redirect') {
    return parsed.searchParams.get('url');
  }

  if (host === 'slack-redir.net' && path === '/link') {
    return parsed.searchParams.get('url');
  }

  if (host === 'www.youtube.com' && path === '/redirect') {
    return parsed.searchParams.get('q');
  }

  return null;
}

function isHttpOrHttps(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Unwraps Google `/url` redirects and Outlook Safe Links up to 3 levels deep.
 * Returns `{ url: originalUrl, wrapped: false }` if not wrapped or if any
 * unwrapped target is not a valid `http:` or `https:` URL.
 */
export function unwrap(url: string): UnwrapResult {
  let current = url;
  let wrapped = false;

  for (let i = 0; i < MAX_UNWRAP_DEPTH; i++) {
    let parsed: URL;
    try {
      parsed = new URL(current);
    } catch {
      return { url, wrapped: false };
    }

    const target = extractRedirectTarget(parsed)?.trim();
    if (!target) {
      break;
    }

    if (!isHttpOrHttps(target)) {
      return { url, wrapped: false };
    }

    current = target;
    wrapped = true;
  }

  return { url: current, wrapped };
}
