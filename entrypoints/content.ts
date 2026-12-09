import { isDialogHostTarget, showLinkPauseDialog } from '../src/lib/dialog';
import { splitHost } from '../src/lib/domain';
import { getLinkDisplayText } from '../src/lib/linkText';
import { getMailBodySelectors } from '../src/lib/selectors';
import { incrementStats } from '../src/lib/stats';
import { unwrap } from '../src/lib/unwrap';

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

export default defineContentScript({
  matches: [
    'https://mail.google.com/*',
    'https://outlook.live.com/*',
    'https://outlook.office.com/*',
    'https://outlook.office365.com/*',
  ],
  main() {
    let enabled = true;
    const selectors = getMailBodySelectors(window.location.hostname);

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

    const handleTrigger = (event: MouseEvent | KeyboardEvent, active: boolean) => {
      if (!enabled || event.defaultPrevented) {
        return;
      }

      const path = event.composedPath();
      if (isDialogHostTarget(path)) {
        return;
      }

      const anchor = findAnchorInPath(path);
      if (!anchor || !isInsideMailBody(anchor, selectors)) {
        return;
      }

      const targetUrl = getInterceptableHttpUrl(anchor);
      if (!targetUrl) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      const unwrapped = unwrap(targetUrl);
      const { subdomain, registrable } = splitHost(unwrapped.url);
      const displayText = getLinkDisplayText(anchor);

      showLinkPauseDialog({
        subdomain,
        registrable,
        fullUrl: unwrapped.url,
        displayText,
        wrapped: unwrapped.wrapped,
        onOpen: () => {
          void browser.runtime.sendMessage({
            type: 'OPEN_TAB',
            url: unwrapped.url,
            active,
          });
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
        const active = !(event.ctrlKey || event.metaKey);
        handleTrigger(event, active);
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
  },
});
