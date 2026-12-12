import { normalizeHealth } from '../src/lib/health';

interface OpenTabMessage {
  type: 'OPEN_TAB';
  url: string;
  active?: boolean;
  newWindow?: boolean;
}

interface HealthMessage {
  type: 'HEALTH';
  status: 'ok' | 'broken';
}

interface ReadyMessage {
  type: 'READY';
}

function isOpenTabMessage(message: unknown): message is OpenTabMessage {
  return (
    typeof message === 'object' &&
    message !== null &&
    (message as OpenTabMessage).type === 'OPEN_TAB' &&
    typeof (message as OpenTabMessage).url === 'string'
  );
}

function isHealthMessage(message: unknown): message is HealthMessage {
  if (typeof message !== 'object' || message === null) {
    return false;
  }
  const candidate = message as HealthMessage;
  return candidate.type === 'HEALTH' && (candidate.status === 'ok' || candidate.status === 'broken');
}

function isReadyMessage(message: unknown): message is ReadyMessage {
  return (
    typeof message === 'object' &&
    message !== null &&
    (message as ReadyMessage).type === 'READY'
  );
}

function isHttpOrHttps(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const BADGE_AMBER = '#d97706';
const DEFAULT_TITLE = 'LinkPause';
const REFRESH_TITLE = 'Refresh this Gmail tab to turn on LinkPause';
const GMAIL_URL_PATTERN = 'https://mail.google.com/*';

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(async (details) => {
    if (details.reason === 'install') {
      await browser.storage.local.set({ installedAt: Date.now() });
    } else if (details.reason === 'update') {
      const existing = await browser.storage.local.get('installedAt');
      if (typeof existing.installedAt !== 'number') {
        await browser.storage.local.set({ installedAt: Date.now() });
      }
    }

    if (details.reason !== 'install' && details.reason !== 'update') {
      return;
    }
    const tabs = await browser.tabs.query({ url: GMAIL_URL_PATTERN });
    await Promise.all(
      tabs
        .filter((tab): tab is typeof tab & { id: number } => tab.id !== undefined)
        .map((tab) =>
          Promise.all([
            browser.action.setBadgeText({ text: '!', tabId: tab.id }),
            browser.action.setBadgeBackgroundColor({ color: BADGE_AMBER, tabId: tab.id }),
            browser.action.setTitle({ title: REFRESH_TITLE, tabId: tab.id }),
          ]),
        ),
    );
  });

  browser.commands.onCommand.addListener(async (command) => {
    if (command !== 'toggle-protection') {
      return;
    }
    const result = await browser.storage.sync.get({ enabled: true });
    const current = typeof result.enabled === 'boolean' ? result.enabled : true;
    await browser.storage.sync.set({ enabled: !current });
  });

  browser.runtime.onMessage.addListener((message, sender) => {
    if (isReadyMessage(message)) {
      const tabId = sender.tab?.id;
      if (tabId === undefined) {
        return;
      }
      return browser.storage.local.get('health').then(async (result) => {
        const health = normalizeHealth(result.health);
        if (health?.status === 'broken') {
          await browser.action.setTitle({ title: DEFAULT_TITLE, tabId });
          return;
        }
        await Promise.all([
          browser.action.setBadgeText({ text: '', tabId }),
          browser.action.setTitle({ title: DEFAULT_TITLE, tabId }),
        ]);
      });
    }

    if (isHealthMessage(message)) {
      const tabId = sender.tab?.id;
      if (tabId === undefined) {
        return;
      }
      if (message.status === 'broken') {
        return Promise.all([
          browser.action.setBadgeText({ text: '!', tabId }),
          browser.action.setBadgeBackgroundColor({ color: BADGE_AMBER, tabId }),
        ]);
      }
      return browser.action.setBadgeText({ text: '', tabId });
    }

    if (!isOpenTabMessage(message) || !isHttpOrHttps(message.url)) {
      return;
    }

    if (message.newWindow) {
      return browser.windows.create({ url: message.url });
    }

    const index = sender.tab?.index !== undefined ? sender.tab.index + 1 : undefined;
    return browser.tabs.create({
      url: message.url,
      active: Boolean(message.active),
      ...(index !== undefined ? { index } : {}),
    });
  });
});
