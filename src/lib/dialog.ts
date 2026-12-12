import type { Flag } from './flags';
import type { SenderInfo } from './selectors';

export const DIALOG_HOST_ID = 'linkpause-dialog-host';

export interface DialogOptions {
  subdomain: string;
  registrable: string;
  fullUrl: string;
  displayText: string;
  wrapped: boolean;
  flags?: Flag[];
  sender?: SenderInfo;
  contextInvalidated?: boolean;
  showTrustCheckbox?: boolean;
  onOpen: (trustDomain: boolean) => void;
  onCancel?: () => void;
}

const DIALOG_STYLES = `
  :host {
    all: initial;
    color-scheme: light dark;
  }

  *, *::before, *::after {
    box-sizing: border-box;
  }

  .lp-backdrop {
    position: fixed;
    inset: 0;
    z-index: 2147483647;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 12px;
    background: rgba(15, 23, 42, 0.58);
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }

  .lp-dialog {
    width: min(460px, calc(100vw - 24px));
    max-height: calc(100vh - 24px);
    overflow-y: auto;
    border-radius: 14px;
    padding: 20px;
    background: #ffffff;
    color: #0f172a;
    border: 1px solid #cbd5e1;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
  }

  .lp-badge {
    display: inline-block;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    padding: 3px 8px;
    border-radius: 999px;
    background: #fef3c7;
    color: #92400e;
    margin-bottom: 8px;
  }

  .lp-badge-warn {
    background: #fee2e2;
    color: #991b1b;
  }

  .lp-title {
    margin: 0 0 16px 0;
    font-size: 18px;
    line-height: 1.3;
    font-weight: 700;
    color: #0f172a;
  }

  .lp-label {
    margin: 0 0 4px 0;
    font-size: 12px;
    font-weight: 600;
    color: #475569;
  }

  .lp-host {
    margin: 0 0 8px 0;
    font-size: 22px;
    line-height: 1.25;
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .lp-subdomain {
    font-weight: 500;
    color: #64748b;
  }

  .lp-registrable {
    font-weight: 800;
    color: #0f172a;
  }

  .lp-flags {
    list-style: none;
    margin: 0 0 12px 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .lp-flag {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 9px 11px;
    border-radius: 8px;
    font-size: 13px;
    line-height: 1.4;
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .lp-flag-warn {
    background: #fef2f2;
    border: 1px solid #fecaca;
    color: #991b1b;
  }

  .lp-flag-info {
    background: #f1f5f9;
    border: 1px solid #cbd5e1;
    color: #334155;
  }

  .lp-flag-mark {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 800;
    flex-shrink: 0;
    margin-top: 1px;
    background: #dc2626;
    color: #ffffff;
  }

  .lp-url {
    margin: 0 0 16px 0;
    padding: 10px 12px;
    border-radius: 8px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 1.45;
    color: #334155;
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .lp-shown-as {
    margin: 0 0 16px 0;
    font-size: 14px;
    line-height: 1.4;
    color: #1e293b;
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .lp-redirect-note {
    margin: 0 0 16px 0;
    padding: 10px 12px;
    border-radius: 8px;
    background: #eff6ff;
    border: 1px solid #bfdbfe;
    font-size: 13px;
    line-height: 1.4;
    color: #1e40af;
  }

  .lp-updated-note {
    margin: 0 0 16px 0;
    padding: 10px 12px;
    border-radius: 8px;
    background: #fffbeb;
    border: 1px solid #f59e0b;
    font-size: 13px;
    line-height: 1.4;
    color: #78350f;
  }

  .lp-sender {
    margin: 0 0 16px 0;
    font-size: 13px;
    line-height: 1.4;
    color: #475569;
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .lp-trust-row {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin: 0 0 16px 0;
    padding: 10px 12px;
    border-radius: 8px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    font-size: 13px;
    line-height: 1.4;
    color: #1e293b;
    cursor: pointer;
    user-select: none;
  }

  .lp-trust-checkbox {
    margin-top: 2px;
    width: 16px;
    height: 16px;
    flex-shrink: 0;
    cursor: pointer;
  }

  .lp-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: flex-end;
  }

  .lp-btn {
    min-height: 44px;
    padding: 10px 14px;
    border-radius: 10px;
    font-family: inherit;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.2;
    white-space: nowrap;
    cursor: pointer;
    border: 1px solid #cbd5e1;
    background: #ffffff;
    color: #0f172a;
    flex: 1 1 auto;
  }

  .lp-btn:hover {
    background: #f1f5f9;
  }

  .lp-btn:focus-visible {
    outline: 3px solid #2563eb;
    outline-offset: 2px;
  }

  .lp-btn-primary {
    border-color: #1d4ed8;
    background: #1d4ed8;
    color: #ffffff;
  }

  .lp-btn-primary:hover {
    background: #1e40af;
  }

  @media (prefers-color-scheme: dark) {
    .lp-dialog {
      background: #1e293b;
      color: #f8fafc;
      border-color: #334155;
    }

    .lp-badge {
      background: #78350f;
      color: #fef3c7;
    }

    .lp-badge-warn {
      background: #7f1d1d;
      color: #fecaca;
    }

    .lp-title {
      color: #f8fafc;
    }

    .lp-label {
      color: #94a3b8;
    }

    .lp-subdomain {
      color: #94a3b8;
    }

    .lp-registrable {
      color: #ffffff;
    }

    .lp-flag-warn {
      background: #450a0a;
      border-color: #991b1b;
      color: #fecaca;
    }

    .lp-flag-info {
      background: #0f172a;
      border-color: #334155;
      color: #cbd5e1;
    }

    .lp-flag-mark {
      background: #ef4444;
      color: #ffffff;
    }

    .lp-url {
      background: #0f172a;
      border-color: #334155;
      color: #cbd5e1;
    }

    .lp-shown-as {
      color: #e2e8f0;
    }

    .lp-redirect-note {
      background: #172554;
      border-color: #1d4ed8;
      color: #bfdbfe;
    }

    .lp-updated-note {
      background: #451a03;
      border-color: #d97706;
      color: #fef3c7;
    }

    .lp-sender {
      color: #94a3b8;
    }

    .lp-trust-row {
      background: #0f172a;
      border-color: #334155;
      color: #e2e8f0;
    }

    .lp-btn {
      background: #0f172a;
      border-color: #475569;
      color: #f8fafc;
    }

    .lp-btn:hover {
      background: #334155;
    }

    .lp-btn-primary {
      background: #2563eb;
      border-color: #2563eb;
      color: #ffffff;
    }

    .lp-btn-primary:hover {
      background: #1d4ed8;
    }
  }
`;

let activeCleanup: (() => void) | null = null;

export function closeLinkPauseDialog(): void {
  activeCleanup?.();
}

export function isDialogHostTarget(path: EventTarget[]): boolean {
  return path.some((node) => node instanceof HTMLElement && node.id === DIALOG_HOST_ID);
}

async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    return document.execCommand('copy');
  } finally {
    textarea.remove();
  }
}

export function showLinkPauseDialog(options: DialogOptions): void {
  closeLinkPauseDialog();

  const previousFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;

  const host = document.createElement('div');
  host.id = DIALOG_HOST_ID;
  const shadow = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = DIALOG_STYLES;

  const backdrop = document.createElement('div');
  backdrop.className = 'lp-backdrop';

  const dialog = document.createElement('div');
  dialog.className = 'lp-dialog';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'lp-dialog-title');

  const flags = options.flags ?? [];
  const hasWarn = flags.some((flag) => flag.severity === 'warn');

  const badge = document.createElement('span');
  badge.className = hasWarn ? 'lp-badge lp-badge-warn' : 'lp-badge';
  badge.textContent = hasWarn ? 'Look closely' : 'Paused';

  const title = document.createElement('h2');
  title.id = 'lp-dialog-title';
  title.className = 'lp-title';
  title.textContent = 'Check this link before opening';

  const goesToLabel = document.createElement('p');
  goesToLabel.className = 'lp-label';
  goesToLabel.textContent = 'This link goes to';

  const hostHeading = document.createElement('p');
  hostHeading.className = 'lp-host';
  if (options.subdomain) {
    const subSpan = document.createElement('span');
    subSpan.className = 'lp-subdomain';
    subSpan.textContent = `${options.subdomain}.`;
    hostHeading.appendChild(subSpan);
  }
  const regSpan = document.createElement('span');
  regSpan.className = 'lp-registrable';
  regSpan.textContent = options.registrable || options.fullUrl;
  hostHeading.appendChild(regSpan);

  const urlBox = document.createElement('p');
  urlBox.className = 'lp-url';
  urlBox.textContent = options.fullUrl;

  const shownAsLabel = document.createElement('p');
  shownAsLabel.className = 'lp-label';
  shownAsLabel.textContent = 'The email shows it as';

  const shownAsValue = document.createElement('p');
  shownAsValue.className = 'lp-shown-as';
  shownAsValue.textContent = options.displayText;

  dialog.append(badge, title, goesToLabel, hostHeading);

  if (flags.length > 0) {
    const flagList = document.createElement('ul');
    flagList.className = 'lp-flags';
    for (const flag of flags) {
      const item = document.createElement('li');
      item.className = flag.severity === 'warn' ? 'lp-flag lp-flag-warn' : 'lp-flag lp-flag-info';
      item.dataset.flagId = flag.id;

      if (flag.severity === 'warn') {
        const mark = document.createElement('span');
        mark.className = 'lp-flag-mark';
        mark.setAttribute('aria-hidden', 'true');
        mark.textContent = '!';
        item.appendChild(mark);
      }

      const textSpan = document.createElement('span');
      if (flag.segments && flag.segments.length > 0) {
        for (const segment of flag.segments) {
          if (segment.bold) {
            const strong = document.createElement('strong');
            strong.textContent = segment.text;
            textSpan.appendChild(strong);
          } else {
            textSpan.append(segment.text);
          }
        }
      } else {
        textSpan.textContent = flag.message;
      }

      item.appendChild(textSpan);
      flagList.appendChild(item);
    }
    dialog.appendChild(flagList);
  }

  dialog.append(urlBox, shownAsLabel, shownAsValue);

  let trustCheckbox: HTMLInputElement | null = null;
  if (options.showTrustCheckbox && !hasWarn && options.registrable) {
    const trustLabel = document.createElement('label');
    trustLabel.className = 'lp-trust-row';

    trustCheckbox = document.createElement('input');
    trustCheckbox.type = 'checkbox';
    trustCheckbox.className = 'lp-trust-checkbox';

    const trustText = document.createElement('span');
    trustText.append('Always open links to ');
    const domainStrong = document.createElement('strong');
    domainStrong.textContent = options.registrable;
    trustText.append(domainStrong, ' without asking');

    trustLabel.append(trustCheckbox, trustText);
    dialog.appendChild(trustLabel);
  }

  if (options.wrapped) {
    const redirectNote = document.createElement('p');
    redirectNote.className = 'lp-redirect-note';
    redirectNote.textContent =
      'The email hid this behind a redirect link. This is the real site.';
    dialog.appendChild(redirectNote);
  }

  if (options.contextInvalidated) {
    const updatedNote = document.createElement('p');
    updatedNote.className = 'lp-updated-note';
    updatedNote.textContent = 'LinkPause was updated. Refresh Gmail to finish.';
    dialog.appendChild(updatedNote);
  }

  if (options.sender?.email) {
    const senderRow = document.createElement('p');
    senderRow.className = 'lp-sender';
    senderRow.textContent = options.sender.name
      ? `From: ${options.sender.name} <${options.sender.email}>`
      : `From: <${options.sender.email}>`;
    dialog.appendChild(senderRow);
  }

  const actions = document.createElement('div');
  actions.className = 'lp-actions';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = hasWarn ? 'lp-btn lp-btn-primary' : 'lp-btn';
  cancelBtn.textContent = 'Cancel';

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'lp-btn';
  copyBtn.textContent = 'Copy link';

  const openBtn = document.createElement('button');
  openBtn.type = 'button';
  openBtn.className = hasWarn ? 'lp-btn' : 'lp-btn lp-btn-primary';
  openBtn.textContent = hasWarn ? 'Open anyway' : 'Open link';

  actions.append(cancelBtn, copyBtn, openBtn);
  dialog.appendChild(actions);
  backdrop.appendChild(dialog);
  shadow.append(style, backdrop);

  const focusableElements: HTMLElement[] = trustCheckbox
    ? [trustCheckbox, cancelBtn, copyBtn, openBtn]
    : [cancelBtn, copyBtn, openBtn];
  let copyTimer: number | undefined;

  const cleanup = () => {
    if (copyTimer !== undefined) {
      window.clearTimeout(copyTimer);
    }
    window.removeEventListener('keydown', handleKeyDown, true);
    host.remove();
    activeCleanup = null;
    previousFocus?.focus();
  };

  const cancelAndClose = () => {
    cleanup();
    options.onCancel?.();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      cancelAndClose();
      return;
    }

    if (event.key === 'Tab') {
      event.preventDefault();
      event.stopPropagation();
      const activeEl = shadow.activeElement as HTMLElement | null;
      const currentIndex = activeEl ? focusableElements.indexOf(activeEl) : -1;
      const delta = event.shiftKey ? -1 : 1;
      const nextIndex =
        currentIndex === -1
          ? event.shiftKey
            ? focusableElements.length - 1
            : 0
          : (currentIndex + delta + focusableElements.length) % focusableElements.length;
      focusableElements[nextIndex]?.focus();
    }
  };

  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) {
      cancelAndClose();
    }
  });

  cancelBtn.addEventListener('click', () => {
    cancelAndClose();
  });

  copyBtn.addEventListener('click', async () => {
    const ok = await copyToClipboard(options.fullUrl);
    if (ok) {
      copyBtn.textContent = 'Copied';
      if (copyTimer !== undefined) {
        window.clearTimeout(copyTimer);
      }
      copyTimer = window.setTimeout(() => {
        copyBtn.textContent = 'Copy link';
      }, 1500);
    }
  });

  openBtn.addEventListener('click', () => {
    const trustDomain = Boolean(trustCheckbox?.checked);
    cleanup();
    options.onOpen(trustDomain);
  });

  activeCleanup = cleanup;
  document.body.appendChild(host);
  window.addEventListener('keydown', handleKeyDown, true);
  if (hasWarn) {
    cancelBtn.focus();
  } else {
    openBtn.focus();
  }
}
