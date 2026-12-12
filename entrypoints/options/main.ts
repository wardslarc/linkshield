import './style.css';
import {
  addTrustedDomain,
  normalizeTrustedDomainsList,
  removeTrustedDomain,
} from '../../src/lib/trust';

async function initOptions(): Promise<void> {
  const form = document.getElementById('add-form') as HTMLFormElement | null;
  const input = document.getElementById('domain-input') as HTMLInputElement | null;
  const errorEl = document.getElementById('error-msg');
  const emptyEl = document.getElementById('empty-state');
  const listEl = document.getElementById('trusted-list');
  const clearHistoryBtn = document.getElementById('clear-history-btn') as HTMLButtonElement | null;
  const historyStatusEl = document.getElementById('history-status');

  let currentDomains: string[] = [];

  const showError = (message: string | null) => {
    if (!errorEl) {
      return;
    }
    if (!message) {
      errorEl.textContent = '';
      errorEl.hidden = true;
      return;
    }
    errorEl.textContent = message;
    errorEl.hidden = false;
  };

  const renderList = (domains: string[]) => {
    currentDomains = domains;
    if (emptyEl) {
      emptyEl.hidden = domains.length > 0;
    }
    if (!listEl) {
      return;
    }

    listEl.replaceChildren();
    for (const domain of domains) {
      const li = document.createElement('li');
      li.className = 'trusted-item';

      const nameSpan = document.createElement('span');
      nameSpan.className = 'trusted-domain';
      nameSpan.textContent = domain;

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'btn btn-remove';
      removeBtn.textContent = 'Remove';
      removeBtn.setAttribute('aria-label', `Remove ${domain}`);
      removeBtn.addEventListener('click', () => {
        const next = removeTrustedDomain(currentDomains, domain);
        void browser.storage.sync.set({ trustedDomains: next });
      });

      li.append(nameSpan, removeBtn);
      listEl.appendChild(li);
    }
  };

  try {
    const result = await browser.storage.sync.get({ trustedDomains: [] });
    renderList(normalizeTrustedDomainsList(result.trustedDomains));
  } catch {
    renderList([]);
  }

  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'sync' && changes.trustedDomains) {
      renderList(normalizeTrustedDomainsList(changes.trustedDomains.newValue));
    }
  });

  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!input) {
      return;
    }
    const result = addTrustedDomain(currentDomains, input.value);
    if (!result.ok) {
      showError(result.reason);
      return;
    }
    showError(null);
    input.value = '';
    await browser.storage.sync.set({ trustedDomains: result.domains });
  });

  clearHistoryBtn?.addEventListener('click', async () => {
    await browser.storage.local.set({ seenSites: [] });
    if (historyStatusEl) {
      historyStatusEl.textContent = 'Site history cleared.';
    }
  });
}

void initOptions();
