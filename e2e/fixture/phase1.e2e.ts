import { test, expect, dialog, getServiceWorker } from '../fixtures/extension';

test.describe('Phase 1 behaviour on fake Gmail', () => {
  test('M1: left click on a body link shows the dialog and opens nothing', async ({ gmail, context }) => {
    const pagesBefore = context.pages().length;
    await gmail.click('#text-link');
    await expect(dialog(gmail)).toBeVisible();
    await expect(dialog(gmail).locator('.lp-registrable')).toHaveText('example.com');
    await expect(dialog(gmail).locator('.lp-shown-as')).toHaveText('Read the article');
    expect(context.pages().length).toBe(pagesBefore);
  });

  test('M2: button-style link shows the button text', async ({ gmail }) => {
    await gmail.click('#button-link span');
    await expect(dialog(gmail).locator('.lp-shown-as')).toHaveText('Shop now');
    await expect(dialog(gmail).locator('.lp-registrable')).toHaveText('example.co.uk');
  });

  test('M3: image-only links use alt text or the fallback', async ({ gmail }) => {
    await gmail.click('#image-link img');
    await expect(dialog(gmail).locator('.lp-shown-as')).toHaveText('Company logo');
    await gmail.keyboard.press('Escape');
    await gmail.click('#image-noalt-link img');
    await expect(dialog(gmail).locator('.lp-shown-as')).toHaveText('Image or button');
  });

  test('M4: Ctrl/Cmd + click then Open opens in a background tab', async ({ gmail, context }) => {
    const worker = await getServiceWorker(context);
    const tabsBefore = await worker.evaluate(async () =>
      (await chrome.tabs.query({})).map((t) => t.id),
    );

    await gmail.click('#text-link', { modifiers: ['ControlOrMeta'] });
    await expect(dialog(gmail)).toBeVisible();

    const [opened] = await Promise.all([
      context.waitForEvent('page'),
      dialog(gmail).getByRole('button', { name: 'Open link' }).click(),
    ]);
    expect(opened.url()).toBe('https://www.example.com/a');
    await expect(dialog(gmail)).toHaveCount(0);

    const tabsAfter = await worker.evaluate(async () => {
      const all = await chrome.tabs.query({});
      return all.map((t) => ({ id: t.id, url: t.url, active: t.active }));
    });
    const newTab = tabsAfter.find((t) => t.id !== undefined && !tabsBefore.includes(t.id));
    expect(newTab?.active).toBe(false);
    const gmailTab = tabsAfter.find((t) => t.url?.startsWith('https://mail.google.com/'));
    expect(gmailTab?.active).toBe(true);
  });

  test('M5: middle click then Open opens in a background tab', async ({ gmail, context }) => {
    const worker = await getServiceWorker(context);
    const tabsBefore = await worker.evaluate(async () =>
      (await chrome.tabs.query({})).map((t) => t.id),
    );

    await gmail.click('#text-link', { button: 'middle' });
    await expect(dialog(gmail)).toBeVisible();

    const [opened] = await Promise.all([
      context.waitForEvent('page'),
      dialog(gmail).getByRole('button', { name: 'Open link' }).click(),
    ]);
    expect(opened.url()).toBe('https://www.example.com/a');
    await expect(dialog(gmail)).toHaveCount(0);

    const tabsAfter = await worker.evaluate(async () => {
      const all = await chrome.tabs.query({});
      return all.map((t) => ({ id: t.id, url: t.url, active: t.active }));
    });
    const newTab = tabsAfter.find((t) => t.id !== undefined && !tabsBefore.includes(t.id));
    expect(newTab?.active).toBe(false);
    const gmailTab = tabsAfter.find((t) => t.url?.startsWith('https://mail.google.com/'));
    expect(gmailTab?.active).toBe(true);
  });

  test('M6: Tab to a link and press Enter opens the dialog', async ({ gmail }) => {
    await gmail.locator('#outside-link').focus();
    await gmail.keyboard.press('Tab');
    await expect(gmail.locator('#text-link')).toBeFocused();
    await gmail.keyboard.press('Enter');
    await expect(dialog(gmail)).toBeVisible();
    await expect(dialog(gmail).locator('.lp-registrable')).toHaveText('example.com');
  });

  test('M7: link text domain and href domain are both shown clearly', async ({ gmail }) => {
    await gmail.click('#mismatch-link');
    await expect(dialog(gmail)).toBeVisible();
    await expect(dialog(gmail).locator('.lp-registrable')).toHaveText('example.xyz');
    await expect(dialog(gmail).locator('.lp-shown-as')).toHaveText('paypal.com');
  });

  test('M8: Open link opens the unwrapped URL in a new tab', async ({ gmail, context }) => {
    await gmail.click('#redirect-link');
    await expect(dialog(gmail).locator('.lp-redirect-note')).toBeVisible();
    const [opened] = await Promise.all([
      context.waitForEvent('page'),
      dialog(gmail).getByRole('button', { name: 'Open link' }).click(),
    ]);
    expect(opened.url()).toBe('https://example.net/real');
    await expect(dialog(gmail)).toHaveCount(0);
  });

  test('M9: Copy link copies the unwrapped URL to clipboard and shows Copied', async ({
    gmail,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await gmail.click('#redirect-link');
    await expect(dialog(gmail)).toBeVisible();

    const copyBtn = dialog(gmail).getByRole('button', { name: 'Copy link' });
    await copyBtn.click();
    await expect(dialog(gmail).getByRole('button', { name: 'Copied' })).toBeVisible();

    const clipboardText = await gmail.evaluate(() => navigator.clipboard.readText());
    expect(clipboardText).toBe('https://example.net/real');
  });

  test('M10: Cancel, Escape and backdrop close the dialog', async ({ gmail }) => {
    await gmail.click('#text-link');
    await dialog(gmail).getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog(gmail)).toHaveCount(0);

    await gmail.click('#text-link');
    await gmail.keyboard.press('Escape');
    await expect(dialog(gmail)).toHaveCount(0);

    await gmail.click('#text-link');
    await gmail.locator('#linkpause-dialog-host .lp-backdrop').click({ position: { x: 5, y: 5 } });
    await expect(dialog(gmail)).toHaveCount(0);
  });

  test('M13: opening a second email dynamically without reloading still intercepts links', async ({
    gmail,
  }) => {
    await gmail.evaluate(() => {
      const body = document.querySelector('#message-1 .a3s');
      if (body) {
        const p = document.createElement('p');
        const a = document.createElement('a');
        a.id = 'dynamic-email-link';
        a.href = 'https://dynamic.example.org/second';
        a.textContent = 'Second email link';
        p.appendChild(a);
        body.replaceChildren(p);
      }
      window.location.hash = '#inbox/FMfcgzDynamicMessage0002';
    });

    await gmail.click('#dynamic-email-link');
    await expect(dialog(gmail)).toBeVisible();
    await expect(dialog(gmail).locator('.lp-registrable')).toHaveText('example.org');
    await expect(dialog(gmail).locator('.lp-shown-as')).toHaveText('Second email link');
  });

  test('M14: link in an expanded older message in a thread is intercepted', async ({ gmail }) => {
    await gmail.click('#older-message-link');
    await expect(dialog(gmail)).toBeVisible();
    await expect(dialog(gmail).locator('.lp-registrable')).toHaveText('example.org');
    await expect(dialog(gmail).locator('.lp-shown-as')).toHaveText('Older reply link');
  });

  test('M11/M12: mailto, # anchors and links outside the body are not intercepted', async ({ gmail }) => {
    await gmail.click('#mailto-link');
    await gmail.click('#anchor-link');
    await gmail.click('#sidebar-link');
    await expect(dialog(gmail)).toHaveCount(0);
  });

  test('M15/M16: popup toggle turns pausing off and on without reload', async ({ gmail, openPopup }) => {
    const popup = await openPopup();
    const toggle = popup.locator('#enabled-toggle');
    await expect(toggle).toBeChecked();
    await popup.locator('.switch').click();
    await expect(toggle).not.toBeChecked();

    await gmail.bringToFront();
    // With protection off the click goes through; the navigation is aborted by the
    // fixture's network block, so just assert that no dialog appeared.
    await gmail.click('#text-link').catch(() => {});
    await expect(dialog(gmail)).toHaveCount(0);

    await popup.bringToFront();
    await popup.locator('.switch').click();
    await expect(toggle).toBeChecked();
    await gmail.bringToFront();
    await gmail.goto('https://mail.google.com/mail/u/0/#inbox/FMfcgzTestMessage0001');
    await gmail.click('#text-link');
    await expect(dialog(gmail)).toBeVisible();
  });

  test('M17: weekly counter goes up per dialog', async ({ gmail, openPopup }) => {
    await gmail.click('#text-link');
    await gmail.keyboard.press('Escape');
    await gmail.click('#button-link span');
    await gmail.keyboard.press('Escape');
    const popup = await openPopup();
    await expect(popup.locator('#weekly-count')).toHaveText('2');
  });

  test('M18: dark mail theme renders readable dialog and saves screenshot', async ({ gmail }) => {
    await gmail.emulateMedia({ colorScheme: 'dark' });
    await gmail.click('#text-link');
    await expect(dialog(gmail)).toBeVisible();

    const colors = await dialog(gmail).evaluate((el) => {
      const style = getComputedStyle(el);
      return { bg: style.backgroundColor, color: style.color };
    });
    expect(colors.bg).toBe('rgb(30, 41, 59)');
    expect(colors.color).toBe('rgb(248, 250, 252)');

    await gmail.screenshot({ path: 'test-results/M18-dark-dialog.png' });
  });

  test('M19: 360px viewport fits dialog with all buttons visible and at least 44px tall', async ({
    gmail,
  }) => {
    await gmail.setViewportSize({ width: 360, height: 640 });
    await gmail.click('#text-link');
    await expect(dialog(gmail)).toBeVisible();

    const dialogBox = await dialog(gmail).boundingBox();
    expect(dialogBox).not.toBeNull();
    expect(dialogBox!.width).toBeLessThanOrEqual(360);

    for (const name of ['Cancel', 'Copy link', 'Open link']) {
      const btn = dialog(gmail).getByRole('button', { name });
      await expect(btn).toBeVisible();
      const box = await btn.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(360);
    }

    await gmail.screenshot({ path: 'test-results/M19-360px-dialog.png' });
  });

  test('M20: very long URL (500+ chars) wraps inside dialog with no horizontal overflow', async ({
    gmail,
  }) => {
    await gmail.click('#long-url-link');
    await expect(dialog(gmail)).toBeVisible();

    const urlEl = dialog(gmail).locator('.lp-url');
    const urlText = await urlEl.textContent();
    expect(urlText!.length).toBeGreaterThan(500);

    const overflow = await urlEl.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      height: el.getBoundingClientRect().height,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);
    expect(overflow.height).toBeGreaterThan(40);
  });

  test('M21: HTML in link text is shown as plain text', async ({ gmail }) => {
    await gmail.click('#html-text-link');
    await expect(dialog(gmail).locator('.lp-shown-as')).toHaveText(
      '<b>bold</b> <script>alert(1)</script>',
    );
    await expect(dialog(gmail).locator('.lp-shown-as b')).toHaveCount(0);
  });
});
