import { test, expect, dialog } from '../fixtures/extension';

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

  test('M21: HTML in link text is shown as plain text', async ({ gmail }) => {
    await gmail.click('#html-text-link');
    await expect(dialog(gmail).locator('.lp-shown-as')).toHaveText(
      '<b>bold</b> <script>alert(1)</script>',
    );
    await expect(dialog(gmail).locator('.lp-shown-as b')).toHaveCount(0);
  });
});
