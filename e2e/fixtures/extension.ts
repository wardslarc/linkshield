import { test as base, chromium, type BrowserContext, type Page, type Worker } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXTENSION_DIR, LIVE_PROFILE_DIR } from './paths';

const GMAIL_FIXTURE = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'gmail.html'), 'utf8');

export async function launchWithExtension(options: {
  userDataDir: string;
  headless: boolean;
}): Promise<BrowserContext> {
  if (!fs.existsSync(path.join(EXTENSION_DIR, 'manifest.json'))) {
    throw new Error(`No built extension at ${EXTENSION_DIR}. Run "npm run build" first.`);
  }
  return chromium.launchPersistentContext(options.userDataDir, {
    // The bundled Chromium (not branded Chrome) still allows --load-extension.
    channel: 'chromium',
    headless: options.headless,
    acceptDownloads: false,
    viewport: { width: 1280, height: 800 },
    ignoreDefaultArgs: ['--enable-automation'],
    args: [
      `--disable-extensions-except=${EXTENSION_DIR}`,
      `--load-extension=${EXTENSION_DIR}`,
    ],
  });
}

export async function getServiceWorker(context: BrowserContext): Promise<Worker> {
  let [worker] = context.serviceWorkers();
  if (!worker) {
    worker = await context.waitForEvent('serviceworker');
  }
  return worker;
}

export async function getExtensionId(context: BrowserContext): Promise<string> {
  const worker = await getServiceWorker(context);
  return new URL(worker.url()).host;
}

export async function getTabIdByUrl(worker: Worker, url: string): Promise<number> {
  const tabId = await worker.evaluate(async (targetUrl) => {
    const tabs = await chrome.tabs.query({});
    const match = tabs.find((t) => t.url === targetUrl);
    return match?.id ?? null;
  }, url);
  if (tabId === null) {
    throw new Error(`No tab found with URL: ${url}`);
  }
  return tabId;
}

export async function getBadgeText(worker: Worker, tabId: number): Promise<string> {
  return worker.evaluate((id) => chrome.action.getBadgeText({ tabId: id }), tabId);
}


/** Hosts Gmail itself needs for scripts, styles, images and its own frames. */
const GOOGLE_SUFFIXES = ['google.com', 'gstatic.com', 'googleusercontent.com', 'googleapis.com', 'ggpht.com'];
/** The only sites a tab may load as its main page during live tests. */
const ALLOWED_PAGE_HOSTS = new Set(['mail.google.com', 'accounts.google.com']);

const hostMatches = (host: string, suffix: string) => host === suffix || host.endsWith(`.${suffix}`);

/**
 * Safety net for live Gmail: no tab may ever load a page outside Gmail, and nothing
 * outside Google's own hosts may load at all. If a test (or a broken extension) lets a
 * link click through, the destination, including a phishing page, is blocked before
 * any byte is fetched. Blocked URLs are recorded so tests can assert on them.
 */
export async function guardLiveContext(context: BrowserContext, blocked: string[]): Promise<void> {
  await context.route('**/*', (route) => {
    const request = route.request();
    let url: URL;
    try {
      url = new URL(request.url());
    } catch {
      return route.abort();
    }
    if (url.protocol === 'chrome-extension:' || url.protocol === 'data:' || url.protocol === 'blob:') {
      return route.continue();
    }
    let isMainFrame = false;
    try {
      isMainFrame = request.isNavigationRequest() && request.frame().parentFrame() === null;
    } catch {
      // Service-worker requests have no frame; treat them as subresources.
    }
    const host = url.hostname.toLowerCase();
    const allowed = isMainFrame
      ? ALLOWED_PAGE_HOSTS.has(host)
      : GOOGLE_SUFFIXES.some((suffix) => hostMatches(host, suffix));
    if (allowed) {
      return route.continue();
    }
    blocked.push(url.href);
    if (isMainFrame) {
      console.warn(`[live guard] blocked page load: ${url.origin}${url.pathname}`);
    }
    return route.abort('blockedbyclient');
  });
}

interface Fixtures {
  context: BrowserContext;
  extensionId: string;
  /** A fresh tab showing the fake Gmail page. */
  gmail: Page;
  /** Opens the popup page in a new tab, optionally targeting a specific tabId. */
  openPopup: (tabId?: number) => Promise<Page>;
}

/** Fake-Gmail fixture: fresh profile per test, mail.google.com served from gmail.html. */
export const test = base.extend<Fixtures>({
  context: async ({}, use) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'linkpause-e2e-'));
    const context = await launchWithExtension({
      userDataDir: dir,
      headless: !process.env.HEADED,
    });
    // Serve the fake Gmail page; block every other request so tests never hit the network.
    await context.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.protocol === 'chrome-extension:' || url.protocol === 'data:') {
        return route.continue();
      }
      if (url.hostname === 'mail.google.com') {
        return route.fulfill({ status: 200, contentType: 'text/html', body: GMAIL_FIXTURE });
      }
      return route.abort();
    });
    await use(context);
    await context.close();
    fs.rmSync(dir, { recursive: true, force: true });
  },
  extensionId: async ({ context }, use) => {
    await use(await getExtensionId(context));
  },
  gmail: async ({ context, extensionId }, use) => {
    void extensionId; // make sure the extension has started first
    const page = await context.newPage();
    await page.goto('https://mail.google.com/mail/u/0/#inbox/FMfcgzTestMessage0001');
    await use(page);
  },
  openPopup: async ({ context, extensionId }, use) => {
    await use(async (tabId?: number) => {
      const popup = await context.newPage();
      const query = tabId !== undefined ? `?tabId=${tabId}` : '';
      await popup.goto(`chrome-extension://${extensionId}/popup.html${query}`);
      return popup;
    });
  },
});

/** Live-Gmail fixture: reuses the logged-in test profile. Always headed, always guarded. */
export const liveTest = base.extend<Fixtures & { blockedRequests: string[] }>({
  blockedRequests: async ({}, use) => {
    await use([]);
  },
  context: async ({ blockedRequests }, use) => {
    if (!fs.existsSync(LIVE_PROFILE_DIR)) {
      throw new Error(`No test profile at ${LIVE_PROFILE_DIR}. Run "npm run e2e:login" first.`);
    }
    const context = await launchWithExtension({ userDataDir: LIVE_PROFILE_DIR, headless: false });
    await guardLiveContext(context, blockedRequests);
    await use(context);
    await context.close();
  },
  extensionId: async ({ context }, use) => {
    await use(await getExtensionId(context));
  },
  gmail: async ({ context, extensionId }, use) => {
    void extensionId;
    const page = await context.newPage();
    await page.goto('https://mail.google.com/mail/u/0/#inbox');
    await use(page);
  },
  openPopup: async ({ context, extensionId }, use) => {
    await use(async (tabId?: number) => {
      const popup = await context.newPage();
      const query = tabId !== undefined ? `?tabId=${tabId}` : '';
      await popup.goto(`chrome-extension://${extensionId}/popup.html${query}`);
      return popup;
    });
  },
});

/** The dialog lives in an open shadow root; Playwright CSS locators pierce it. */
export const dialog = (page: Page) => page.locator('#linkpause-dialog-host .lp-dialog');

export { expect } from '@playwright/test';
