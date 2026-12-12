import { isDialogHostTarget, showLinkPauseDialog } from '../src/lib/dialog';
import { splitHost } from '../src/lib/domain';
import { getFlags } from '../src/lib/flags';
import { evaluateSelectorHealth, normalizeHealth, shouldUpdateHealth } from '../src/lib/health';
import { getLinkDisplayText, getLinkFullText } from '../src/lib/linkText';
import {
  FIRST_TIME_SITE_MESSAGE,
  addSeenSiteHash,
  hashRegistrableDomain,
  normalizeSeenSites,
  shouldShowFirstTimeSiteNote,
} from '../src/lib/seenSites';
import { isProtectionActive, normalizeSnoozeUntil } from '../src/lib/snooze';
import {
  GMAIL_MAIN_SELECTOR,
  extractSenderFromAnchor,
  getMailBodySelectors,
  isGmailConversationHash,
} from '../src/lib/selectors';
import { incrementCancelledStats, incrementStats } from '../src/lib/stats';
import {
  addTrustedDomain,
  canOfferTrustCheckbox,
  isUrlTrusted,
  normalizeTrustedDomainsList,
} from '../src/lib/trust';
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
    let snoozeUntil = 0;
    let trustedDomains: string[] = [];
    let seenSites: string[] = [];
    let installedAt: number | undefined;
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
      .get({ enabled: true, snoozeUntil: 0, trustedDomains: [] })
      .then((result) => {
        enabled = typeof result.enabled === 'boolean' ? result.enabled : true;
        snoozeUntil = normalizeSnoozeUntil(result.snoozeUntil);
        trustedDomains = normalizeTrustedDomainsList(result.trustedDomains);
      })
      .catch(() => {
        enabled = true;
        snoozeUntil = 0;
        trustedDomains = [];
      });

    browser.storage.local
      .get({ seenSites: [], installedAt: undefined })
      .then((result) => {
        seenSites = normalizeSeenSites(result.seenSites);
        installedAt = typeof result.installedAt === 'number' ? result.installedAt : undefined;
      })
      .catch(() => {
        seenSites = [];
        installedAt = undefined;
      });

    browser.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'sync') {
        if (changes.enabled) {
          enabled =
            typeof changes.enabled.newValue === 'boolean' ? changes.enabled.newValue : true;
        }
        if (changes.snoozeUntil) {
          snoozeUntil = normalizeSnoozeUntil(changes.snoozeUntil.newValue);
        }
        if (changes.trustedDomains) {
          trustedDomains = normalizeTrustedDomainsList(changes.trustedDomains.newValue);
        }
      } else if (areaName === 'local') {
        if (changes.seenSites) {
          seenSites = normalizeSeenSites(changes.seenSites.newValue);
        }
        if (changes.installedAt) {
          installedAt =
            typeof changes.installedAt.newValue === 'number'
              ? changes.installedAt.newValue
              : undefined;
        }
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

    const recordDialogCancelled = async (): Promise<void> => {
      try {
        const result = await browser.storage.local.get('stats');
        const next = incrementCancelledStats(result.stats);
        await browser.storage.local.set({ stats: next });
      } catch {
        // Non-fatal: never block closing if local storage fails.
      }
    };

    const saveTrustedDomain = async (registrable: string): Promise<void> => {
      try {
        const result = addTrustedDomain(trustedDomains, registrable);
        if (result.ok) {
          trustedDomains = result.domains;
          await browser.storage.sync.set({ trustedDomains: result.domains });
        }
      } catch {
        // Non-fatal: never block opening the link if sync storage fails.
      }
    };

    const recordSeenSite = async (siteHash: string): Promise<void> => {
      try {
        const result = await browser.storage.local.get('seenSites');
        const current = normalizeSeenSites(result.seenSites);
        const next = addSeenSiteHash(current, siteHash);
        seenSites = next;
        await browser.storage.local.set({ seenSites: next });
      } catch {
        // Non-fatal: never block opening the link if local storage fails.
      }
    };

    const handleTrigger = async (
      event: MouseEvent | KeyboardEvent,
      active: boolean,
      newWindow = false,
    ) => {
      if (!isProtectionActive(enabled, snoozeUntil) || event.defaultPrevented) {
        return;
      }

      const match = findInterceptableBodyLink(event, selectors);
      if (!match) {
        return;
      }

      const unwrapped = unwrap(match.targetUrl);
      if (isUrlTrusted(unwrapped.url, trustedDomains)) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      const { subdomain, registrable } = splitHost(unwrapped.url);
      const displayText = getLinkDisplayText(match.anchor);
      const fullLinkText = getLinkFullText(match.anchor);
      const sender = extractSenderFromAnchor(match.anchor, window.location.hostname);
      const flags = getFlags({ url: unwrapped.url, linkText: fullLinkText, sender });
      let siteHash = '';
      if (registrable) {
        try {
          siteHash = await hashRegistrableDomain(registrable);
          if (shouldShowFirstTimeSiteNote(installedAt, seenSites, siteHash)) {
            flags.push({
              id: 'first-time',
              severity: 'info',
              message: FIRST_TIME_SITE_MESSAGE,
            });
          }
        } catch {
          siteHash = '';
        }
      }
      const hasWarn = flags.some((flag) => flag.severity === 'warn');
      const contextInvalidated = isExtensionContextInvalidated();

      showLinkPauseDialog({
        subdomain,
        registrable,
        fullUrl: unwrapped.url,
        displayText,
        wrapped: unwrapped.wrapped,
        flags,
        sender,
        contextInvalidated,
        showTrustCheckbox: canOfferTrustCheckbox(registrable, hasWarn),
        onCancel: () => {
          void recordDialogCancelled();
        },
        onOpen: (trustDomain) => {
          if (trustDomain && registrable) {
            void saveTrustedDomain(registrable);
          }
          if (siteHash) {
            void recordSeenSite(siteHash);
          }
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
        if (!isProtectionActive(enabled, snoozeUntil) || event.defaultPrevented) {
          return;
        }
        const match = findInterceptableBodyLink(event, selectors);
        if (match && !isUrlTrusted(unwrap(match.targetUrl).url, trustedDomains)) {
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
