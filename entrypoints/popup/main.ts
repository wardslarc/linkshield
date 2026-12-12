import './style.css';
import { CONTACT_EMAIL, PRIVACY_POLICY_URL } from '../../src/lib/config';
import { normalizeHealth } from '../../src/lib/health';
import { normalizeStats } from '../../src/lib/stats';

const GMAIL_URL_PREFIX = 'https://mail.google.com/';
const PING_TIMEOUT_MS = 500;

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function getTargetTab(): Promise<{ id: number; url?: string } | null> {
  const rawTabId = new URLSearchParams(window.location.search).get('tabId');
  if (rawTabId !== null) {
    const parsedId = Number(rawTabId);
    if (Number.isInteger(parsedId) && parsedId > 0) {
      try {
        const tab = await browser.tabs.get(parsedId);
        return tab.id !== undefined ? { id: tab.id, url: tab.url } : null;
      } catch {
        return null;
      }
    }
  }
  const [activeTab] = await browser.tabs.query({ active: true, currentWindow: true });
  return activeTab?.id !== undefined ? { id: activeTab.id, url: activeTab.url } : null;
}

async function pingTab(tabId: number): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(false), PING_TIMEOUT_MS);
    try {
      void browser.tabs
        .sendMessage(tabId, { type: 'PING' })
        .then((response) => {
          window.clearTimeout(timer);
          resolve(Boolean(response && (response as { ok?: boolean }).ok));
        })
        .catch(() => {
          window.clearTimeout(timer);
          resolve(false);
        });
    } catch {
      window.clearTimeout(timer);
      resolve(false);
    }
  });
}

async function initPopup(): Promise<void> {
  const toggle = document.getElementById('enabled-toggle') as HTMLInputElement | null;
  const countEl = document.getElementById('weekly-count');
  const versionEl = document.getElementById('version');
  const privacyLink = document.getElementById('privacy-link') as HTMLAnchorElement | null;
  const refreshWarning = document.getElementById('refresh-warning');
  const refreshBtn = document.getElementById('refresh-gmail-btn') as HTMLButtonElement | null;
  const healthWarning = document.getElementById('health-warning');
  const reportLink = document.getElementById('report-link') as HTMLAnchorElement | null;

  if (versionEl) {
    const { version } = browser.runtime.getManifest();
    versionEl.textContent = `v${version}`;
  }

  if (privacyLink && isSafeHttpUrl(PRIVACY_POLICY_URL)) {
    privacyLink.href = PRIVACY_POLICY_URL;
  }

  if (reportLink) {
    reportLink.href = `mailto:${CONTACT_EMAIL}`;
  }

  let refreshNoteShown = false;

  const checkRefreshStatus = async (): Promise<void> => {
    if (!refreshWarning) {
      return;
    }
    try {
      const tab = await getTargetTab();
      if (!tab?.url?.startsWith(GMAIL_URL_PREFIX)) {
        refreshNoteShown = false;
        refreshWarning.hidden = true;
        return;
      }
      const alive = await pingTab(tab.id);
      if (alive) {
        refreshNoteShown = false;
        refreshWarning.hidden = true;
        return;
      }
      refreshNoteShown = true;
      refreshWarning.hidden = false;
      if (healthWarning) {
        healthWarning.hidden = true;
      }
      refreshBtn?.addEventListener('click', () => {
        void browser.tabs.reload(tab.id).finally(() => {
          window.close();
        });
      });
    } catch {
      refreshNoteShown = false;
      refreshWarning.hidden = true;
    }
  };

  const renderCount = (rawStats: unknown) => {
    if (!countEl) {
      return;
    }
    const stats = normalizeStats(rawStats);
    countEl.textContent = String(stats.count);
  };

  const renderHealth = (rawHealth: unknown) => {
    if (!healthWarning) {
      return;
    }
    if (refreshNoteShown) {
      healthWarning.hidden = true;
      return;
    }
    const health = normalizeHealth(rawHealth);
    healthWarning.hidden = health?.status !== 'broken';
  };

  await checkRefreshStatus();

  try {
    const [syncResult, localResult] = await Promise.all([
      browser.storage.sync.get({ enabled: true }),
      browser.storage.local.get(['stats', 'health']),
    ]);

    if (toggle) {
      toggle.checked = typeof syncResult.enabled === 'boolean' ? syncResult.enabled : true;
    }
    renderCount(localResult.stats);
    renderHealth(localResult.health);
  } catch {
    if (toggle) {
      toggle.checked = true;
    }
    renderCount(undefined);
    renderHealth(undefined);
  }

  toggle?.addEventListener('change', () => {
    void browser.storage.sync.set({ enabled: toggle.checked });
  });

  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'sync' && changes.enabled && toggle) {
      toggle.checked =
        typeof changes.enabled.newValue === 'boolean' ? changes.enabled.newValue : true;
    }
    if (areaName === 'local' && changes.stats) {
      renderCount(changes.stats.newValue);
    }
    if (areaName === 'local' && changes.health) {
      renderHealth(changes.health.newValue);
    }
  });
}

void initPopup();
