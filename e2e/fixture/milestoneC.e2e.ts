import { test, expect, dialog } from '../fixtures/extension';

test.describe('Milestone C behaviour on fake Gmail', () => {
  test('M36: text-mismatch shows Look closely, mismatch row, Cancel focused/primary, Open anyway, no trust checkbox', async ({
    gmail,
  }) => {
    await gmail.click('#mismatch-link');
    const dlg = dialog(gmail);
    await expect(dlg).toBeVisible();

    await expect(dlg.locator('.lp-badge')).toHaveText('Look closely');
    await expect(dlg.locator('.lp-badge')).toHaveClass(/lp-badge-warn/);
    await expect(dlg.locator('[data-flag-id="text-mismatch"]')).toHaveText(
      /The email shows paypal\.com but this link goes to example\.xyz\./,
    );

    const cancelBtn = dlg.getByRole('button', { name: 'Cancel' });
    await expect(cancelBtn).toHaveClass(/lp-btn-primary/);
    await expect(cancelBtn).toBeFocused();

    const openAnywayBtn = dlg.getByRole('button', { name: 'Open anyway' });
    await expect(openAnywayBtn).toBeVisible();
    await expect(openAnywayBtn).not.toHaveClass(/lp-btn-primary/);

    await expect(dlg.locator('.lp-trust-checkbox')).toHaveCount(0);
  });

  test('M37: shortener link shows info row and Paused badge', async ({ gmail }) => {
    await gmail.click('#shortener-link');
    const dlg = dialog(gmail);
    await expect(dlg).toBeVisible();

    await expect(dlg.locator('.lp-badge')).toHaveText('Paused');
    await expect(dlg.locator('.lp-badge')).not.toHaveClass(/lp-badge-warn/);
    await expect(dlg.locator('[data-flag-id="shortener"]')).toHaveText(
      'This is a short link. The final website is hidden until it opens.',
    );
    await expect(dlg.getByRole('button', { name: 'Open link' })).toBeVisible();
  });

  test('M38: Proofpoint v2, Barracuda, and Facebook wrapped links unwrap and show redirect note', async ({
    gmail,
  }) => {
    for (const selector of ['#proofpoint-link', '#barracuda-link', '#facebook-link']) {
      await gmail.click(selector);
      const dlg = dialog(gmail);
      await expect(dlg).toBeVisible();
      await expect(dlg.locator('.lp-registrable')).toHaveText('example.com');
      await expect(dlg.locator('.lp-redirect-note')).toHaveText(
        'The email hid this behind a redirect link. This is the real site.',
      );
      await dlg.getByRole('button', { name: 'Cancel' }).click();
      await expect(dlg).toHaveCount(0);
    }
  });

  test('M39: look-alike host shows lookalike warn row and Look closely badge', async ({
    gmail,
  }) => {
    await gmail.click('#lookalike-link');
    const dlg = dialog(gmail);
    await expect(dlg).toBeVisible();

    await expect(dlg.locator('.lp-badge')).toHaveText('Look closely');
    await expect(dlg.locator('[data-flag-id="lookalike"]')).toHaveText(
      /This looks like PayPal, but it isn't PayPal's website\./,
    );
  });

  test('M40: normal link to a previously opened site has no flags and looks like Phase 1', async ({
    gmail,
    context,
  }) => {
    await gmail.click('#text-link');
    await Promise.all([
      context.waitForEvent('page'),
      dialog(gmail).getByRole('button', { name: 'Open link' }).click(),
    ]);

    await gmail.click('#text-link');
    const dlg = dialog(gmail);
    await expect(dlg).toBeVisible();
    await expect(dlg.locator('.lp-badge')).toHaveText('Paused');
    await expect(dlg.locator('.lp-flags')).toHaveCount(0);
    await expect(dlg.getByRole('button', { name: 'Open link' })).toBeVisible();
  });

  test('M41: several flags fit and scroll at 360 px wide', async ({ gmail }) => {
    await gmail.setViewportSize({ width: 360, height: 640 });
    await gmail.click('#multi-flag-link');
    const dlg = dialog(gmail);
    await expect(dlg).toBeVisible();

    await expect(dlg.locator('.lp-flag')).toHaveCount(4);
    const fitsHorizontally = await dlg.evaluate(
      (el) => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().width <= 360,
    );
    expect(fitsHorizontally).toBe(true);

    const cancelBox = await dlg.getByRole('button', { name: 'Cancel' }).boundingBox();
    const openBox = await dlg.getByRole('button', { name: 'Open anyway' }).boundingBox();
    expect(cancelBox?.height).toBeGreaterThanOrEqual(44);
    expect(openBox?.height).toBeGreaterThanOrEqual(44);

    await gmail.screenshot({ path: 'test-results/M41-360px-flags.png' });
  });

  test('M42: dark theme with flags renders cleanly', async ({ gmail }) => {
    await gmail.emulateMedia({ colorScheme: 'dark' });
    await gmail.click('#multi-flag-link');
    const dlg = dialog(gmail);
    await expect(dlg).toBeVisible();
    await expect(dlg.locator('.lp-flag')).toHaveCount(4);

    await gmail.screenshot({ path: 'test-results/M42-dark-flags.png' });
  });

  test('M43/M44: first-time site row appears after 7 days, disappears after opening, and returns after Clear site history', async ({
    gmail,
    context,
    openPopup,
  }) => {
    const popup = await openPopup();
    await popup.evaluate(async () => {
      await chrome.storage.local.set({
        installedAt: Date.now() - 8 * 24 * 60 * 60 * 1000,
        seenSites: [],
      });
    });

    await gmail.bringToFront();
    await gmail.click('#text-link');
    const dlg = dialog(gmail);
    await expect(dlg).toBeVisible();
    await expect(dlg.locator('[data-flag-id="first-time"]')).toHaveText(
      "You haven't opened this site from an email before.",
    );

    // M43: Opening the link records it; next click does not show the first-time row.
    await Promise.all([
      context.waitForEvent('page'),
      dlg.getByRole('button', { name: 'Open link' }).click(),
    ]);

    await gmail.click('#text-link');
    await expect(dialog(gmail)).toBeVisible();
    await expect(dialog(gmail).locator('[data-flag-id="first-time"]')).toHaveCount(0);
    await dialog(gmail).getByRole('button', { name: 'Cancel' }).click();

    // M44: Options "Clear site history" brings the row back.
    await popup.bringToFront();
    const [optionsPage] = await Promise.all([
      context.waitForEvent('page'),
      popup.locator('#settings-link').click(),
    ]);
    await optionsPage.waitForLoadState('domcontentloaded');
    await optionsPage.locator('#clear-history-btn').click();
    await expect(optionsPage.locator('#history-status')).toHaveText('Site history cleared.');

    await gmail.bringToFront();
    await gmail.click('#text-link');
    await expect(dialog(gmail)).toBeVisible();
    await expect(dialog(gmail).locator('[data-flag-id="first-time"]')).toHaveText(
      "You haven't opened this site from an email before.",
    );
  });
});
