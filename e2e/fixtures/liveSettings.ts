import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { splitHost } from '../../src/lib/domain';
import { unwrap } from '../../src/lib/unwrap';

/**
 * Local, git-ignored settings for live tests: e2e/live-settings.json
 * {
 *   "sender": "the-address-you-send-test-emails-from@example.com",
 *   "safeDomains": ["example.com", "example.org", "example.net"]
 * }
 */
export interface LiveSettings {
  sender: string;
  safeDomains: string[];
}

const SETTINGS_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'live-settings.json');

export function loadLiveSettings(): LiveSettings {
  if (!fs.existsSync(SETTINGS_PATH)) {
    throw new Error(
      'Missing e2e/live-settings.json. Copy e2e/live-settings.example.json and fill in the sender.',
    );
  }
  const raw = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8')) as Partial<LiveSettings>;
  if (typeof raw.sender !== 'string' || !raw.sender.includes('@')) {
    throw new Error('e2e/live-settings.json: "sender" must be the email address test emails come from.');
  }
  const safeDomains = (raw.safeDomains ?? ['example.com', 'example.org', 'example.net']).map((d) =>
    d.toLowerCase(),
  );
  return { sender: raw.sender.toLowerCase(), safeDomains };
}

/** True when the link's real destination (after unwrapping) is on the safe list. */
export function isSafeTestLink(href: string, safeDomains: readonly string[]): boolean {
  const { url } = unwrap(href);
  const { registrable } = splitHost(url);
  return registrable !== '' && safeDomains.includes(registrable.toLowerCase());
}
