import {
  test,
  expect,
  dialog,
  getServiceWorker,
  getTabIdByUrl,
  getBadgeText,
} from '../fixtures/extension';

test.describe('Milestone A behaviour on fake Gmail', () => {
  test('M22: right-click on a body link shows the dialog and Open opens an active tab', async ({
    gmail,
    context,
  }) => {
    await gmail.click('#text-link', { button: 'right' });
    await expect(dialog(gmail)).toBeVisible();

    const [opened] = await Promise.all([
      context.waitForEvent('page'),
      dialog(gmail).getByRole('button', { name: 'Open link' }).click(),
    ]);
    expect(opened.url()).toBe('https://www.example.com/a');
    await expect(dialog(gmail)).toHaveCount(0);
  });

  test('M23: Shift + right-click on a body link does not open the dialog and does not prevent default', async ({
    gmail,
  }) => {
    await gmail.evaluate(() => {
      (window as unknown as { __lpContextMenuDefaultPrevented?: boolean }).__lpContextMenuDefaultPrevented =
        undefined;
      window.addEventListener(
        'contextmenu',
        (event) => {
          (
            window as unknown as { __lpContextMenuDefaultPrevented?: boolean }
          ).__lpContextMenuDefaultPrevented = event.defaultPrevented;
        },
        { capture: false, once: true },
      );
    });
    await gmail.click('#text-link', { button: 'right', modifiers: ['Shift'] });
    await expect(dialog(gmail)).toHaveCount(0);
    const wasPrevented = await gmail.evaluate(
      () =>
        (window as unknown as { __lpContextMenuDefaultPrevented?: boolean })
          .__lpContextMenuDefaultPrevented,
    );
    expect(wasPrevented).toBe(false);
  });

  test('M24: Shift+F10 on a focused body link opens the dialog', async ({ gmail }) => {
    await gmail.locator('#text-link').focus();
    await gmail.keyboard.press('Shift+F10');
    await expect(dialog(gmail)).toBeVisible();
  });

  test('M25: dragstart on a body link is prevented and opens no dialog', async ({ gmail }) => {
    const defaultPrevented = await gmail.locator('#text-link').evaluate((el) => {
      const event = new DragEvent('dragstart', { bubbles: true, cancelable: true });
      el.dispatchEvent(event);
      return event.defaultPrevented;
    });
    expect(defaultPrevented).toBe(true);
    await expect(dialog(gmail)).toHaveCount(0);
  });

  test('M26: Shift + click then Open opens the link in a new window', async ({
    gmail,
    context,
  }) => {
    const worker = await getServiceWorker(context);
    const windowsBefore = await worker.evaluate(async () => {
      const wins = await chrome.windows.getAll();
      return wins.map((w) => w.id);
    });

    await gmail.click('#text-link', { modifiers: ['Shift'] });
    await expect(dialog(gmail)).toBeVisible();

    const [opened] = await Promise.all([
      context.waitForEvent('page'),
      dialog(gmail).getByRole('button', { name: 'Open link' }).click(),
    ]);
    expect(opened.url()).toBe('https://www.example.com/a');
    await expect(dialog(gmail)).toHaveCount(0);

    const windowsAfter = await worker.evaluate(async () => {
      const wins = await chrome.windows.getAll();
      return wins.map((w) => w.id);
    });
    expect(windowsAfter.length).toBe(windowsBefore.length + 1);
  });

  test('M27: missing body selectors trigger broken health warning and badge, inbox does not false-alarm, and recovery clears badge', async ({
    gmail,
    context,
    openPopup,
  }) => {
    const worker = await getServiceWorker(context);
    const tabId = await getTabIdByUrl(worker, gmail.url());

    // First confirm inbox list (#inbox) does not trigger a broken warning even without body elements.
    await gmail.evaluate(() => {
      document.querySelectorAll('.a3s, .ii.gt').forEach((el) => {
        el.classList.remove('a3s', 'ii', 'gt');
      });
      window.location.hash = '#inbox';
    });
    await gmail.waitForTimeout(2300);

    const popupOnInbox = await openPopup();
    await expect(popupOnInbox.locator('#health-warning')).toBeHidden();
    await popupOnInbox.close();
    expect(await getBadgeText(worker, tabId)).toBe('');

    // Now navigate to an open conversation hash while body selectors are missing.
    await gmail.evaluate(() => {
      window.location.hash = '#inbox/FMfcgzTestMessage0002';
    });

    const popup = await openPopup();
    const warning = popup.locator('#health-warning');
    await expect(warning).toBeVisible({ timeout: 5000 });
    await expect(warning).toContainText(
      "LinkPause can't find the email on this Gmail page. Gmail may have changed, so links might open without a pause.",
    );
    await expect(popup.locator('#report-link')).toHaveAttribute(
      'href',
      'mailto:linkpause@carlsdaleescalo.com',
    );
    await expect.poll(() => getBadgeText(worker, tabId)).toBe('!');
    await popup.close();

    // Restore a body selector and navigate to another conversation: badge should clear.
    await gmail.evaluate(() => {
      document.querySelector('#message-1 > div')?.classList.add('ii', 'gt');
      document.querySelector('#message-1 > div > div')?.classList.add('a3s');
      window.location.hash = '#inbox/FMfcgzTestMessage0003';
    });
    await expect.poll(() => getBadgeText(worker, tabId), { timeout: 5000 }).toBe('');
  });

  test('M49: popup shows Refresh Gmail note when PING gets no answer, and Refresh button reloads Gmail and closes popup', async ({
    gmail,
    context,
    extensionId,
  }) => {
    const worker = await getServiceWorker(context);
    const tabId = await getTabIdByUrl(worker, gmail.url());

    // Wait until the content script is running and its READY message has been handled;
    // otherwise READY can arrive after we set the badge below and clear it.
    await expect
      .poll(() =>
        worker.evaluate(async (id) => {
          try {
            const res = await chrome.tabs.sendMessage(id, { type: 'PING' });
            return Boolean(res && (res as { ok?: boolean }).ok);
          } catch {
            return false;
          }
        }, tabId),
      )
      .toBe(true);
    await gmail.waitForTimeout(300);

    // Set the ! badge on the Gmail tab as onInstalled would for a pre-existing tab.
    await worker.evaluate(async (id) => {
      await chrome.action.setBadgeText({ text: '!', tabId: id });
    }, tabId);
    expect(await getBadgeText(worker, tabId)).toBe('!');

    const popup = await context.newPage();
    // Simulate a Gmail tab where the content script is not running yet (PING has no receiver).
    await popup.addInitScript(() => {
      const origSendMessage = chrome.tabs.sendMessage.bind(chrome.tabs);
      chrome.tabs.sendMessage = ((id: number, msg: unknown, ...rest: unknown[]) => {
        if (typeof msg === 'object' && msg !== null && (msg as { type?: unknown }).type === 'PING') {
          return Promise.reject(new Error('Could not establish connection. Receiving end does not exist.'));
        }
        return (origSendMessage as (...args: unknown[]) => Promise<unknown>)(id, msg, ...rest);
      }) as typeof chrome.tabs.sendMessage;
    });
    await popup.goto(`chrome-extension://${extensionId}/popup.html?tabId=${tabId}`);

    const refreshWarning = popup.locator('#refresh-warning');
    await expect(refreshWarning).toBeVisible();
    await expect(refreshWarning).toContainText(
      "LinkPause isn't running in this Gmail tab yet. Refresh the page to turn it on.",
    );
    await expect(popup.locator('#health-warning')).toBeHidden();

    const popupClosed = popup.waitForEvent('close');
    const gmailReloaded = gmail.waitForEvent('load');
    await popup.locator('#refresh-gmail-btn').click();
    await Promise.all([popupClosed, gmailReloaded]);

    await expect.poll(() => getBadgeText(worker, tabId)).toBe('');

    await gmail.click('#text-link');
    await expect(dialog(gmail)).toBeVisible();
  });

  test('M50: Gmail tab opened after install has no badge and no refresh note', async ({
    gmail,
    context,
    openPopup,
  }) => {
    const worker = await getServiceWorker(context);
    const tabId = await getTabIdByUrl(worker, gmail.url());

    await expect.poll(() => getBadgeText(worker, tabId)).toBe('');

    const popup = await openPopup(tabId);
    await expect(popup.locator('#refresh-warning')).toBeHidden();
    await popup.close();
  });

  test('M51: after extension reload, cut-off script shows updated note and Open link still opens via fallback', async ({
    gmail,
    context,
  }) => {
    const worker = await getServiceWorker(context);
    const workerClosed = new Promise<void>((resolve) => worker.once('close', () => resolve()));
    await worker.evaluate(() => {
      setTimeout(() => chrome.runtime.reload(), 50);
    });
    await workerClosed;

    await gmail.click('#text-link');
    await expect(dialog(gmail)).toBeVisible();
    await expect(dialog(gmail).locator('.lp-updated-note')).toHaveText(
      'LinkPause was updated. Refresh Gmail to finish.',
    );

    const [opened, navRequest] = await Promise.all([
      context.waitForEvent('page'),
      context.waitForEvent('request', (req) => req.url() === 'https://www.example.com/a'),
      dialog(gmail).getByRole('button', { name: 'Open link' }).click(),
    ]);
    expect(navRequest.url()).toBe('https://www.example.com/a');
    expect(opened).toBeTruthy();
    await expect(dialog(gmail)).toHaveCount(0);
  });

  test('M52: popup on a non-Gmail tab shows no refresh note', async ({ context, openPopup }) => {
    const nonGmail = await context.newPage();
    await nonGmail.setContent('<p>Not Gmail</p>');

    const worker = await getServiceWorker(context);
    const tabId = await worker.evaluate(async () => {
      const tabs = await chrome.tabs.query({ active: true });
      const nonGmailTab = tabs.find((t) => !t.url?.startsWith('https://mail.google.com/'));
      return nonGmailTab?.id ?? null;
    });
    expect(tabId).not.toBeNull();

    const popup = await openPopup(tabId!);
    await expect(popup.locator('#refresh-warning')).toBeHidden();
    await popup.close();
  });
});
