import { test, expect, dialog } from '../fixtures/extension';

test.describe('Milestone B behaviour on fake Gmail', () => {
  test('M28: trusting a domain via dialog checkbox skips future interception and counting', async ({
    gmail,
    context,
    openPopup,
  }) => {
    await gmail.click('#text-link');
    await expect(dialog(gmail)).toBeVisible();
    const checkbox = dialog(gmail).locator('.lp-trust-checkbox');
    await expect(checkbox).toBeVisible();
    await checkbox.check();

    const [opened] = await Promise.all([
      context.waitForEvent('page'),
      dialog(gmail).getByRole('button', { name: 'Open link' }).click(),
    ]);
    expect(opened.url()).toBe('https://www.example.com/a');

    // Next click on any *.example.com link passes through with no dialog and no count.
    const [navRequest] = await Promise.all([
      gmail.context().waitForEvent('request', (req) => req.url() === 'https://example.com/x'),
      gmail.click('#html-text-link').catch(() => {}),
    ]);
    expect(navRequest.url()).toBe('https://example.com/x');
    await expect(dialog(gmail)).toHaveCount(0);

    const popup = await openPopup();
    await expect(popup.locator('#weekly-count')).toHaveText('1');
    await expect(popup.locator('#weekly-cancelled')).toHaveText('0');
  });

  test('M29: non-trustable domain (docs.google.com) does not show trust checkbox', async ({
    gmail,
  }) => {
    await gmail.click('#google-docs-link');
    await expect(dialog(gmail)).toBeVisible();
    await expect(dialog(gmail).locator('.lp-registrable')).toHaveText('google.com');
    await expect(dialog(gmail).locator('.lp-trust-checkbox')).toHaveCount(0);
  });

  test('M30/M31: options page validates domains, removes trusted sites, and restores pausing without reload', async ({
    gmail,
    context,
    openPopup,
  }) => {
    // First trust example.com via the dialog.
    await gmail.click('#text-link');
    await dialog(gmail).locator('.lp-trust-checkbox').check();
    await Promise.all([
      context.waitForEvent('page'),
      dialog(gmail).getByRole('button', { name: 'Open link' }).click(),
    ]);

    // Open options page via popup Settings button.
    const popup = await openPopup();
    const [optionsPage] = await Promise.all([
      context.waitForEvent('page'),
      popup.locator('#settings-link').click(),
    ]);
    await optionsPage.waitForLoadState('domcontentloaded');

    // M31: refuse shorteners and shared-hosting domains with a reason.
    await optionsPage.locator('#domain-input').fill('bit.ly');
    await optionsPage.locator('#add-btn').click();
    await expect(optionsPage.locator('#error-msg')).toBeVisible();

    await optionsPage.locator('#domain-input').fill('google.com');
    await optionsPage.locator('#add-btn').click();
    await expect(optionsPage.locator('#error-msg')).toBeVisible();

    // M30: remove example.com from trusted sites.
    const row = optionsPage.locator('.trusted-item', { hasText: 'example.com' });
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: 'Remove' }).click();
    await expect(optionsPage.locator('#empty-state')).toBeVisible();

    // Back on Gmail (no reload): links pause again.
    await gmail.bringToFront();
    await gmail.click('#text-link');
    await expect(dialog(gmail)).toBeVisible();
  });

  test('M32: snooze turns off pausing for 1 hour and Resume restores it', async ({
    gmail,
    openPopup,
  }) => {
    const popup = await openPopup();
    await popup.locator('#snooze-btn').click();
    await expect(popup.locator('#snooze-status')).toBeVisible();
    await expect(popup.locator('#snooze-status')).toContainText('Paused until');

    await gmail.bringToFront();
    await gmail.click('#text-link').catch(() => {});
    await expect(dialog(gmail)).toHaveCount(0);

    await popup.bringToFront();
    await popup.locator('#resume-btn').click();
    await expect(popup.locator('#snooze-btn')).toBeVisible();

    await gmail.bringToFront();
    await gmail.goto('https://mail.google.com/mail/u/0/#inbox/FMfcgzTestMessage0001');
    await gmail.click('#text-link');
    await expect(dialog(gmail)).toBeVisible();
  });

  test('M33: manifest declares Alt+Shift+L toggle-protection command', async ({
    openPopup,
  }) => {
    const popup = await openPopup();
    const commands = await popup.evaluate(() => chrome.runtime.getManifest().commands);
    expect(commands?.['toggle-protection']).toEqual({
      suggested_key: { default: 'Alt+Shift+L' },
      description: 'Turn LinkPause on or off',
    });
  });

  test('M34/M35: cancelled counter increments on Cancel/Esc/backdrop and stays unchanged on Open', async ({
    gmail,
    context,
    openPopup,
  }) => {
    // M34: Cancel, Esc, backdrop
    await gmail.click('#text-link');
    await dialog(gmail).getByRole('button', { name: 'Cancel' }).click();

    await gmail.click('#text-link');
    await gmail.keyboard.press('Escape');

    await gmail.click('#text-link');
    await gmail.locator('#linkpause-dialog-host .lp-backdrop').click({ position: { x: 5, y: 5 } });

    const popupAfterCancel = await openPopup();
    await expect(popupAfterCancel.locator('#weekly-count')).toHaveText('3');
    await expect(popupAfterCancel.locator('#weekly-cancelled')).toHaveText('3');
    await popupAfterCancel.close();

    // M35: Open link leaves cancelled unchanged
    await gmail.click('#text-link');
    await Promise.all([
      context.waitForEvent('page'),
      dialog(gmail).getByRole('button', { name: 'Open link' }).click(),
    ]);

    const popupAfterOpen = await openPopup();
    await expect(popupAfterOpen.locator('#weekly-count')).toHaveText('4');
    await expect(popupAfterOpen.locator('#weekly-cancelled')).toHaveText('3');
  });
});
