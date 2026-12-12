import { parse } from 'tldts';

export interface BrandEntry {
  name: string;
  key: string;
  domains: string[];
  countryDomains?: boolean;
  ambiguousName?: boolean;
}

export const BRANDS: readonly BrandEntry[] = [
  // Global
  {
    name: 'PayPal',
    key: 'paypal',
    domains: ['paypal.com', 'paypal.me', 'paypalobjects.com', 'paypal-community.com'],
    countryDomains: true,
  },
  {
    name: 'Apple',
    key: 'apple',
    domains: ['apple.com', 'icloud.com', 'me.com', 'mzstatic.com', 'apple.news', 'cdn-apple.com', 'mac.com', 'apple.co', 'itunes.com'],
    countryDomains: true,
    ambiguousName: true,
  },
  {
    name: 'iCloud',
    key: 'icloud',
    domains: ['icloud.com', 'apple.com', 'me.com', 'mac.com'],
  },
  {
    name: 'Microsoft',
    key: 'microsoft',
    domains: [
      'microsoft.com',
      'live.com',
      'outlook.com',
      'office.com',
      'office365.com',
      'microsoftonline.com',
      'sharepoint.com',
      'azure.com',
      'msn.com',
      'msft.net',
      'aka.ms',
      '1drv.ms',
      'xbox.com',
      'skype.com',
      'bing.com',
      'onedrive.com',
      'hotmail.com',
      'windows.com',
    ],
    countryDomains: true,
  },
  {
    name: 'Outlook',
    key: 'outlook',
    domains: ['outlook.com', 'live.com', 'microsoft.com', 'office.com', 'office365.com', 'hotmail.com', 'msn.com'],
  },
  {
    name: 'Office',
    key: 'office',
    domains: ['office.com', 'office365.com', 'microsoft.com', 'live.com', 'sharepoint.com', 'onedrive.com'],
  },
  {
    name: 'Google',
    key: 'google',
    domains: [
      'google.com',
      'gmail.com',
      'googlemail.com',
      'googleapis.com',
      'googleusercontent.com',
      'gstatic.com',
      'goo.gl',
      'youtube.com',
      'youtu.be',
      'g.co',
      'withgoogle.com',
      'ggpht.com',
    ],
    countryDomains: true,
  },
  {
    name: 'Gmail',
    key: 'gmail',
    domains: ['gmail.com', 'google.com', 'googlemail.com'],
  },
  {
    name: 'Amazon',
    key: 'amazon',
    domains: [
      'amazon.com',
      'amazonaws.com',
      'amzn.to',
      'amzn.com',
      'a.co',
      'amazonvideo.com',
      'primevideo.com',
      'media-amazon.com',
      'images-amazon.com',
    ],
    countryDomains: true,
    ambiguousName: true,
  },
  {
    name: 'Netflix',
    key: 'netflix',
    domains: ['netflix.com', 'nflxso.net', 'nflximg.net', 'netflixtechblog.com', 'nflxext.com', 'nflxvideo.net', 'fast.com'],
    countryDomains: true,
  },
  {
    name: 'Facebook',
    key: 'facebook',
    domains: [
      'facebook.com',
      'facebookmail.com',
      'fb.com',
      'fb.me',
      'fbcdn.net',
      'messenger.com',
      'meta.com',
    ],
  },
  {
    name: 'Instagram',
    key: 'instagram',
    domains: ['instagram.com', 'cdninstagram.com', 'ig.me', 'instagr.am', 'facebook.com', 'meta.com'],
  },
  {
    name: 'WhatsApp',
    key: 'whatsapp',
    domains: ['whatsapp.com', 'whatsapp.net', 'wa.me'],
  },
  {
    name: 'LinkedIn',
    key: 'linkedin',
    domains: ['linkedin.com', 'licdn.com', 'lnkd.in'],
  },
  {
    name: 'Dropbox',
    key: 'dropbox',
    domains: ['dropbox.com', 'dropboxusercontent.com', 'dropboxstatic.com', 'db.tt'],
  },
  {
    name: 'DocuSign',
    key: 'docusign',
    domains: ['docusign.com', 'docusign.net'],
  },
  {
    name: 'Adobe',
    key: 'adobe',
    domains: ['adobe.com', 'adobelogin.com', 'acrobat.com', 'adobe.io', 'behance.net', 'typekit.net'],
    ambiguousName: true,
  },
  {
    name: 'Chase',
    key: 'chase',
    domains: ['chase.com', 'jpmorgan.com', 'jpmorganchase.com'],
    ambiguousName: true,
  },
  {
    name: 'Wells Fargo',
    key: 'wellsfargo',
    domains: ['wellsfargo.com', 'wf.com'],
  },
  {
    name: 'Bank of America',
    key: 'bankofamerica',
    domains: ['bankofamerica.com', 'bofa.com'],
  },
  {
    name: 'Citibank',
    key: 'citibank',
    domains: ['citibank.com', 'citi.com', 'citicards.com', 'citigroup.com'],
  },
  {
    name: 'HSBC',
    key: 'hsbc',
    domains: ['hsbc.com', 'hsbc.co.uk', 'hsbc.com.ph', 'hsbc.com.hk', 'hsbc.com.sg', 'hsbc.com.au', 'hsbc.ca'],
  },
  {
    name: 'DHL',
    key: 'dhl',
    domains: ['dhl.com', 'dhl.de'],
  },
  {
    name: 'FedEx',
    key: 'fedex',
    domains: ['fedex.com'],
  },
  {
    name: 'UPS',
    key: 'ups',
    domains: ['ups.com'],
    ambiguousName: true,
  },
  {
    name: 'USPS',
    key: 'usps',
    domains: ['usps.com'],
  },
  {
    name: 'Coinbase',
    key: 'coinbase',
    domains: ['coinbase.com'],
  },
  {
    name: 'Binance',
    key: 'binance',
    domains: ['binance.com', 'binance.us'],
  },
  {
    name: 'MetaMask',
    key: 'metamask',
    domains: ['metamask.io'],
  },
  {
    name: 'Steam',
    key: 'steam',
    domains: ['steampowered.com', 'steamcommunity.com', 'steamstatic.com', 's.team'],
    ambiguousName: true,
  },
  {
    name: 'Spotify',
    key: 'spotify',
    domains: ['spotify.com', 'scdn.co', 'spoti.fi', 'spotifycdn.com'],
    countryDomains: true,
  },
  {
    name: 'eBay',
    key: 'ebay',
    domains: ['ebay.com', 'ebayinc.com', 'ebaystatic.com', 'ebay.to', 'ebayimg.com'],
    countryDomains: true,
  },
  {
    name: 'Yahoo',
    key: 'yahoo',
    domains: ['yahoo.com', 'ymail.com', 'yimg.com', 'rocketmail.com'],
  },
  {
    name: 'Twitter',
    key: 'twitter',
    domains: ['twitter.com', 'x.com', 'twimg.com', 't.co'],
    ambiguousName: true,
  },
  {
    name: 'TikTok',
    key: 'tiktok',
    domains: ['tiktok.com', 'tiktokcdn.com', 'tiktokv.com'],
  },
  {
    name: 'Shopee',
    key: 'shopee',
    domains: ['shopee.com', 'shopeemobile.com', 'shp.ee'],
    countryDomains: true,
  },
  {
    name: 'Lazada',
    key: 'lazada',
    domains: ['lazada.com', 'lazcdn.com'],
    countryDomains: true,
  },
  {
    name: 'Grab',
    key: 'grab',
    domains: ['grab.com', 'grabpay.com'],
    ambiguousName: true,
  },
  {
    name: 'GitHub',
    key: 'github',
    domains: ['github.com', 'githubusercontent.com', 'github.io', 'github.blog', 'git.io', 'githubassets.com'],
  },
  {
    name: 'Stripe',
    key: 'stripe',
    domains: ['stripe.com', 'stripe.dev'],
  },
  {
    name: 'Zoom',
    key: 'zoom',
    domains: ['zoom.us', 'zoom.com', 'zoomgov.com'],
  },
  {
    name: 'Slack',
    key: 'slack',
    domains: ['slack.com', 'slack-edge.com', 'slackb.com', 'slack-imgs.com'],
  },
  {
    name: 'Notion',
    key: 'notion',
    domains: ['notion.so', 'notion.site', 'notion.com'],
  },
  {
    name: 'Atlassian',
    key: 'atlassian',
    domains: ['atlassian.com', 'atlassian.net', 'bitbucket.org', 'trello.com', 'jira.com'],
  },
  {
    name: 'Cloudflare',
    key: 'cloudflare',
    domains: ['cloudflare.com', 'cloudflareinsights.com', 'cf-ipfs.com'],
  },
  {
    name: 'American Express',
    key: 'americanexpress',
    domains: ['americanexpress.com', 'amex.com'],
  },
  {
    name: 'Capital One',
    key: 'capitalone',
    domains: ['capitalone.com'],
  },
  {
    name: 'Barclays',
    key: 'barclays',
    domains: ['barclays.co.uk', 'barclays.com', 'barclaycardus.com', 'barclaycard.co.uk'],
  },
  {
    name: 'Santander',
    key: 'santander',
    domains: ['santander.co.uk', 'santander.com', 'santanderbank.com'],
  },

  // Philippines
  { name: 'BPI', key: 'bpi', domains: ['bpi.com.ph', 'bpiexpressonline.com'] },
  { name: 'BDO', key: 'bdo', domains: ['bdo.com.ph'] },
  { name: 'Metrobank', key: 'metrobank', domains: ['metrobank.com.ph', 'metrobankcard.com'] },
  { name: 'Landbank', key: 'landbank', domains: ['landbank.com', 'lbpiaccess.com'] },
  { name: 'PNB', key: 'pnb', domains: ['pnb.com.ph'] },
  { name: 'Security Bank', key: 'securitybank', domains: ['securitybank.com', 'securitybank.com.ph'] },
  { name: 'UnionBank', key: 'unionbank', domains: ['unionbankph.com'] },
  { name: 'RCBC', key: 'rcbc', domains: ['rcbc.com', 'rcbconlinebanking.com'] },
  { name: 'China Bank', key: 'chinabank', domains: ['chinabank.ph'] },
  { name: 'GCash', key: 'gcash', domains: ['gcash.com', 'mynt.xyz'] },
  { name: 'Maya', key: 'maya', domains: ['maya.ph', 'paymaya.com'], ambiguousName: true },
];

const DICTIONARY_EXCEPTIONS: ReadonlySet<string> = new Set([
  'finance',
  'apply',
  'steal',
  'stream',
  'shoppe',
  'purchase',
  'pineapple',
  'snapple',
  'grapple',
  'applebee',
  'applebees',
  'appleinsider',
  'steamboat',
  'steampunk',
  'chaser',
  'phase',
  'abode',
  'stack',
  'black',
  'snack',
  'track',
]);

function isCountryCodeSuffix(publicSuffix: string): boolean {
  return /^[a-z]{2}$/.test(publicSuffix) || /^(?:com|co)\.[a-z]{2}$/.test(publicSuffix);
}

function isOfficialBrandDomain(
  brand: BrandEntry,
  registrable: string,
  domainWithoutSuffix: string,
  publicSuffix: string,
  isIcann: boolean,
): boolean {
  if (brand.domains.includes(registrable)) {
    return true;
  }
  if (
    brand.countryDomains &&
    isIcann &&
    domainWithoutSuffix === brand.key &&
    isCountryCodeSuffix(publicSuffix)
  ) {
    return true;
  }
  return false;
}

/**
 * Returns true when `domainOrHost` is an official domain for `brand`,
 * using the same explicit-domain and country-domain rules as look-alike detection.
 */
export function isOfficialDomainForBrand(brand: BrandEntry, domainOrHost: string): boolean {
  const parsed = parse(domainOrHost.trim().toLowerCase());
  if (parsed.isIp || !parsed.domain) {
    return false;
  }
  const registrable = parsed.domain.toLowerCase();
  const domainWithoutSuffix = parsed.domainWithoutSuffix?.toLowerCase() ?? '';
  const publicSuffix = parsed.publicSuffix?.toLowerCase() ?? '';
  const isIcann = Boolean(parsed.isIcann);
  return isOfficialBrandDomain(brand, registrable, domainWithoutSuffix, publicSuffix, isIcann);
}

/**
 * Normalises common visual confusables in a domain token.
 * Because `1` can imitate either `l` or `i`, returns both variants when `1` is present.
 */
export function normalizeConfusables(token: string): string[] {
  const base = token
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/rn/g, 'm')
    .replace(/vv/g, 'w');

  if (!base.includes('1')) {
    return [base];
  }

  return [base.replace(/1/g, 'l'), base.replace(/1/g, 'i')];
}

function isWithinEditDistance1(a: string, b: string): boolean {
  if (a === b) {
    return true;
  }
  const lenDiff = Math.abs(a.length - b.length);
  if (lenDiff > 1) {
    return false;
  }

  if (a.length === b.length) {
    let diffs = 0;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) {
        diffs++;
        if (diffs > 1) {
          return false;
        }
      }
    }
    return diffs === 1;
  }

  const longer = a.length > b.length ? a : b;
  const shorter = a.length > b.length ? b : a;
  let i = 0;
  let j = 0;
  let skipped = false;
  while (i < longer.length && j < shorter.length) {
    if (longer[i] === shorter[j]) {
      i++;
      j++;
    } else if (!skipped) {
      skipped = true;
      i++;
    } else {
      return false;
    }
  }
  return true;
}

function tokenize(label: string): string[] {
  return label
    .toLowerCase()
    .split(/[-.]+/)
    .filter((token) => token.length > 0);
}

/**
 * Checks if a destination URL looks like a known brand while not being on
 * that brand's official registrable domain.
 * Returns the matched `BrandEntry`, or `null` if none matched.
 */
export function findLookalikeBrand(url: string): BrandEntry | null {
  let hostname: string;
  try {
    hostname = new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }

  if (!hostname) {
    return null;
  }

  const parsed = parse(hostname);
  if (parsed.isIp || !parsed.domain) {
    return null;
  }

  const registrable = parsed.domain.toLowerCase();
  const domainWithoutSuffix = parsed.domainWithoutSuffix?.toLowerCase() ?? '';
  const publicSuffix = parsed.publicSuffix?.toLowerCase() ?? '';
  const isIcann = Boolean(parsed.isIcann);
  const registrableTokens = tokenize(domainWithoutSuffix);
  const subdomainTokens = parsed.subdomain ? tokenize(parsed.subdomain) : [];

  for (const brand of BRANDS) {
    if (isOfficialBrandDomain(brand, registrable, domainWithoutSuffix, publicSuffix, isIcann)) {
      continue;
    }

    for (const rawToken of registrableTokens) {
      const variants = normalizeConfusables(rawToken);
      for (const variant of variants) {
        if (variant === brand.key) {
          return brand;
        }
        if (DICTIONARY_EXCEPTIONS.has(rawToken) || DICTIONARY_EXCEPTIONS.has(variant)) {
          continue;
        }
        // Brand at the start or end of a longer token (appleid, securepaypal), not buried
        // inside a word. Real words that start/end with a brand are in DICTIONARY_EXCEPTIONS.
        if (
          brand.key.length >= 5 &&
          (variant.startsWith(brand.key) || variant.endsWith(brand.key))
        ) {
          return brand;
        }
        if (brand.key.length >= 5 && isWithinEditDistance1(variant, brand.key)) {
          return brand;
        }
      }
    }

    for (const rawToken of subdomainTokens) {
      const variants = normalizeConfusables(rawToken);
      if (variants.some((variant) => variant === brand.key)) {
        return brand;
      }
    }
  }

  return null;
}
