import { test, expect, dialog } from '../fixtures/extension';

test.describe('Milestone D behaviour on fake Gmail', () => {
  test("M45: From row shows the clicked link's own message sender", async ({ gmail }) => {
    await gmail.click('#text-link');
    const dlg = dialog(gmail);
    await expect(dlg).toBeVisible();
    await expect(dlg.locator('.lp-sender')).toHaveText('From: Example News <newsletter@example.com>');
    await dlg.getByRole('button', { name: 'Cancel' }).click();
    await expect(dlg).toHaveCount(0);

    await gmail.click('#older-message-link');
    await expect(dlg).toBeVisible();
    await expect(dlg.locator('.lp-sender')).toHaveText('From: Older Sender <sender@example.org>');
  });

  test('M46: display name containing PayPal from gmail.com shows sender-brand warn', async ({
    gmail,
  }) => {
    await gmail.click('#spoofed-sender-link');
    const dlg = dialog(gmail);
    await expect(dlg).toBeVisible();

    await expect(dlg.locator('.lp-badge')).toHaveText('Look closely');
    await expect(dlg.locator('[data-flag-id="sender-brand"]')).toHaveText(
      /The sender's name says PayPal, but the email came from gmail\.com\./,
    );
    await expect(dlg.locator('.lp-sender')).toHaveText('From: PayPal Support <help@gmail.com>');
    await expect(dlg.getByRole('button', { name: 'Cancel' })).toHaveClass(/lp-btn-primary/);
  });

  test('M47: missing sender element omits From row and sender-brand flag without error', async ({
    gmail,
  }) => {
    await gmail.evaluate(() => {
      document.querySelector('#message-1 span.gD')?.remove();
    });

    await gmail.click('#text-link');
    const dlg = dialog(gmail);
    await expect(dlg).toBeVisible();
    await expect(dlg.locator('.lp-sender')).toHaveCount(0);
    await expect(dlg.locator('[data-flag-id="sender-brand"]')).toHaveCount(0);
  });
});
