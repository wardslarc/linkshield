import './style.css';
import { PRIVACY_POLICY_URL } from '../../src/lib/config';
import { normalizeStats } from '../../src/lib/stats';

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function initPopup(): Promise<void> {
  const toggle = document.getElementById('enabled-toggle') as HTMLInputElement | null;
  const countEl = document.getElementById('weekly-count');
  const versionEl = document.getElementById('version');
  const privacyLink = document.getElementById('privacy-link') as HTMLAnchorElement | null;

  if (versionEl) {
    const { version } = browser.runtime.getManifest();
    versionEl.textContent = `v${version}`;
  }

  if (privacyLink && isSafeHttpUrl(PRIVACY_POLICY_URL)) {
    privacyLink.href = PRIVACY_POLICY_URL;
  }

  const renderCount = (rawStats: unknown) => {
    if (!countEl) {
      return;
    }
    const stats = normalizeStats(rawStats);
    countEl.textContent = String(stats.count);
  };

  try {
    const [syncResult, localResult] = await Promise.all([
      browser.storage.sync.get({ enabled: true }),
      browser.storage.local.get('stats'),
    ]);

    if (toggle) {
      toggle.checked = typeof syncResult.enabled === 'boolean' ? syncResult.enabled : true;
    }
    renderCount(localResult.stats);
  } catch {
    if (toggle) {
      toggle.checked = true;
    }
    renderCount(undefined);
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
  });
}

void initPopup();
