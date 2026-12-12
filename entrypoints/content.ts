import { isDialogHostTarget, showLinkPauseDialog } from '../src/lib/dialog';
import { splitHost } from '../src/lib/domain';
import { evaluateSelectorHealth, normalizeHealth, shouldUpdateHealth } from '../src/lib/health';
import { getLinkDisplayText } from '../src/lib/linkText';
import {
  GMAIL_MAIN_SELECTOR,
  getMailBodySelectors,
  isGmailConversationHash,
} from '../src/lib/selectors';
import { incrementStats } from '../src/lib/stats';
import { unwrap } from '../src/lib/unwrap';

const HEALTH_CHECK_DELAY_MS = 2000;

function findAnchorInPath(path: EventTarget[]): HTMLAnchorElement | null {
  for (const node of path) {
    if (node instanceof HTMLAnchorElement && node.hasAttribute('href')) {
      return node;
    }
  }
  return null;
}

function getInterceptableHttpUrl(anchor: HTMLAnchorElement): string | null {
  const rawHref = anchor.getAttribute('href')?.trim();
  if (!rawHref || rawHref.startsWith('#')) {
    return null;
  }

  try {
    const parsed = new URL(anchor.href);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

function isInsideMailBody(anchor: HTMLAnchorElement, selectors: readonly string[]): boolean {
  if (selectors.length === 0) {
    return false;
  }
  return anchor.closest(selectors.join(', ')) !== null;
}

function findInterceptableBodyLink(
  event: Event,
  selectors: readonly string[],
): { anchor: HTMLAnchorElement; targetUrl: string } | null {
  const path = event.composedPath();
  if (isDialogHostTarget(path)) {
    return null;
  }

  const anchor = findAnchorInPath(path);
  if (!anchor || !isInsideMailBody(anchor, selectors)) {
    return null;
  }

  const targetUrl = getInterceptableHttpUrl(anchor);
  if (!targetUrl) {
    return null;
  }

  return { anchor, targetUrl };
}

function isExtensionContextInvalidated(): boolean {
  try {
    return !browser.runtime?.id;
  } catch {
    return true;
  }
}

export default defineContentScript({
  matches: ['https://mail.google.com/*'],
  main() {
    let enabled = true;
    const selectors = getMailBodySelectors(window.location.hostname);

    browser.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (
        typeof message === 'object' &&
        message !== null &&
        (message as { type?: unknown }).type === 'PING'
      ) {
        sendResponse({ ok: true });
      }
    });

    try {
      void Promise.resolve(browser.runtime.sendMessage({ type: 'READY' })).catch(() => {});
    } catch {
      // Ignore if extension context is already invalidated.
    }

    browser.storage.sync
      .get({ enabled: true })
      .then((result) => {
        enabled = typeof result.enabled === 'boolean' ? result.enabled : true;
      })
      .catch(() => {
        enabled = true;
      });

    browser.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'sync' && changes.enabled) {
        enabled =
          typeof changes.enabled.newValue === 'boolean' ? changes.enabled.newValue : true;
      }
    });

    const recordDialogOpened = async (): Promise<void> => {
      try {
        const result = await browser.storage.local.get('stats');
        const next = incrementStats(result.stats);
        await browser.storage.local.set({ stats: next });
      } catch {
        // Non-fatal: never block link pausing if local storage fails.
      }
    };

    const handleTrigger = (
      event: MouseEvent | KeyboardEvent,
      active: boolean,
      newWindow = false,
    ) => {
      if (!enabled || event.defaultPrevented) {
        return;
      }

      const match = findInterceptableBodyLink(event, selectors);
      if (!match) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      const unwrapped = unwrap(match.targetUrl);
      const { subdomain, registrable } = splitHost(unwrapped.url);
      const displayText = getLinkDisplayText(match.anchor);
      const contextInvalidated = isExtensionContextInvalidated();

      showLinkPauseDialog({
        subdomain,
        registrable,
        fullUrl: unwrapped.url,
        displayText,
        wrapped: unwrapped.wrapped,
        contextInvalidated,
        onOpen: () => {
          if (isExtensionContextInvalidated()) {
            window.open(unwrapped.url, '_blank', 'noopener,noreferrer');
            return;
          }
          try {
            void Promise.resolve(
              browser.runtime.sendMessage({
                type: 'OPEN_TAB',
                url: unwrapped.url,
                active,
                ...(newWindow ? { newWindow: true } : {}),
              }),
            ).catch(() => {
              window.open(unwrapped.url, '_blank', 'noopener,noreferrer');
            });
          } catch {
            window.open(unwrapped.url, '_blank', 'noopener,noreferrer');
          }
        },
      });
      void recordDialogOpened();
    };

    window.addEventListener(
      'click',
      (event) => {
        if (event.button !== 0) {
          return;
        }
        const newWindow = event.shiftKey && !(event.ctrlKey || event.metaKey);
        const active = newWindow ? true : !(event.ctrlKey || event.metaKey);
        handleTrigger(event, active, newWindow);
      },
      { capture: true },
    );

    window.addEventListener(
      'auxclick',
      (event) => {
        if (event.button !== 1) {
          return;
        }
        handleTrigger(event, false);
      },
      { capture: true },
    );

    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Enter') {
          return;
        }
        handleTrigger(event, true);
      },
      { capture: true },
    );

    window.addEventListener(
      'contextmenu',
      (event) => {
        // Shift + right-click is the escape hatch for the native menu;
        // keyboard contextmenu (ContextMenu key / Shift+F10) has button === 0 and is intercepted.
        if (event.shiftKey && event.button === 2) {
          return;
        }
        handleTrigger(event, true);
      },
      { capture: true },
    );

    window.addEventListener(
      'dragstart',
      (event) => {
        if (!enabled || event.defaultPrevented) {
          return;
        }
        if (findInterceptableBodyLink(event, selectors)) {
          event.preventDefault();
        }
      },
      { capture: true },
    );

    let healthTimer: number | undefined;
    const runHealthCheck = async (): Promise<void> => {
      if (selectors.length === 0) {
        return;
      }
      const isConversationOpen =
        isGmailConversationHash(window.location.hash) &&
        document.querySelector(GMAIL_MAIN_SELECTOR) !== null;
      const hasBodyElement = document.querySelector(selectors.join(', ')) !== null;
      const status = evaluateSelectorHealth({ isConversationOpen, hasBodyElement });
      if (status === null) {
        return;
      }

      try {
        const result = await browser.storage.local.get('health');
        const previous = normalizeHealth(result.health);
        if (shouldUpdateHealth(previous, status)) {
          await browser.storage.local.set({
            health: { status, checkedAt: Date.now() },
          });
        }
        await browser.runtime.sendMessage({ type: 'HEALTH', status });
      } catch {
        // Non-fatal: never block link pausing if storage or messaging fails.
      }
    };

    const scheduleHealthCheck = (): void => {
      if (healthTimer !== undefined) {
        window.clearTimeout(healthTimer);
      }
      healthTimer = window.setTimeout(() => {
        healthTimer = undefined;
        void runHealthCheck();
      }, HEALTH_CHECK_DELAY_MS);
    };

    scheduleHealthCheck();
    window.addEventListener('hashchange', scheduleHealthCheck);
  },
});
