import './style.css';
import { CONTACT_EMAIL, PRIVACY_POLICY_URL } from '../../src/lib/config';
import { normalizeHealth } from '../../src/lib/health';
import {
  SNOOZE_DURATION_MS,
  isSnoozed,
  normalizeSnoozeUntil,
} from '../../src/lib/snooze';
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
  const snoozeRow = document.getElementById('snooze-row');
  const snoozeBtn = document.getElementById('snooze-btn') as HTMLButtonElement | null;
  const snoozeActive = document.getElementById('snooze-active');
  const snoozeStatus = document.getElementById('snooze-status');
  const resumeBtn = document.getElementById('resume-btn') as HTMLButtonElement | null;
  const countEl = document.getElementById('weekly-count');
  const cancelledEl = document.getElementById('weekly-cancelled');
  const versionEl = document.getElementById('version');
  const settingsBtn = document.getElementById('settings-link') as HTMLButtonElement | null;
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
    const stats = normalizeStats(rawStats);
    if (countEl) {
      countEl.textContent = String(stats.count);
    }
    if (cancelledEl) {
      cancelledEl.textContent = String(stats.cancelled);
    }
  };

  let currentEnabled = true;
  let currentSnoozeUntil = 0;

  const renderSnooze = () => {
    if (!snoozeRow || !snoozeBtn || !snoozeActive || !snoozeStatus) {
      return;
    }
    if (!currentEnabled) {
      snoozeRow.hidden = true;
      return;
    }
    snoozeRow.hidden = false;
    if (isSnoozed(currentSnoozeUntil)) {
      const localTime = new Date(currentSnoozeUntil).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      });
      snoozeStatus.textContent = `Paused until ${localTime}`;
      snoozeBtn.hidden = true;
      snoozeActive.hidden = false;
    } else {
      snoozeBtn.hidden = false;
      snoozeActive.hidden = true;
    }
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
      browser.storage.sync.get({ enabled: true, snoozeUntil: 0 }),
      browser.storage.local.get(['stats', 'health']),
    ]);

    currentEnabled = typeof syncResult.enabled === 'boolean' ? syncResult.enabled : true;
    currentSnoozeUntil = normalizeSnoozeUntil(syncResult.snoozeUntil);
    if (toggle) {
      toggle.checked = currentEnabled;
    }
    renderSnooze();
    renderCount(localResult.stats);
    renderHealth(localResult.health);
  } catch {
    currentEnabled = true;
    currentSnoozeUntil = 0;
    if (toggle) {
      toggle.checked = true;
    }
    renderSnooze();
    renderCount(undefined);
    renderHealth(undefined);
  }

  toggle?.addEventListener('change', () => {
    currentEnabled = toggle.checked;
    renderSnooze();
    void browser.storage.sync.set({ enabled: toggle.checked });
  });

  snoozeBtn?.addEventListener('click', () => {
    const next = Date.now() + SNOOZE_DURATION_MS;
    currentSnoozeUntil = next;
    renderSnooze();
    void browser.storage.sync.set({ snoozeUntil: next });
  });

  resumeBtn?.addEventListener('click', () => {
    currentSnoozeUntil = 0;
    renderSnooze();
    void browser.storage.sync.set({ snoozeUntil: 0 });
  });

  settingsBtn?.addEventListener('click', () => {
    void browser.runtime.openOptionsPage();
  });

  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'sync') {
      if (changes.enabled && toggle) {
        currentEnabled =
          typeof changes.enabled.newValue === 'boolean' ? changes.enabled.newValue : true;
        toggle.checked = currentEnabled;
        renderSnooze();
      }
      if (changes.snoozeUntil) {
        currentSnoozeUntil = normalizeSnoozeUntil(changes.snoozeUntil.newValue);
        renderSnooze();
      }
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
