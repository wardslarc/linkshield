const MAX_UNWRAP_DEPTH = 3;

export interface UnwrapResult {
  url: string;
  wrapped: boolean;
}

/**
 * Extracts the target URL if `parsed` is a known Phase 1 mail/search redirect:
 * - Google redirect: `google.com` or `www.google.com` with path `/url` and `q` or `url` query param
 * - Outlook Safe Links: host ending in `.safelinks.protection.outlook.com` with `url` query param
 */
function extractRedirectTarget(parsed: URL): string | null {
  const host = parsed.hostname.toLowerCase();

  if ((host === 'www.google.com' || host === 'google.com') && parsed.pathname === '/url') {
    return parsed.searchParams.get('q') ?? parsed.searchParams.get('url');
  }

  if (host.endsWith('.safelinks.protection.outlook.com')) {
    return parsed.searchParams.get('url');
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
