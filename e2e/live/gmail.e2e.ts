import { liveTest as test, expect, dialog } from '../fixtures/extension';
import { isSafeTestLink, loadLiveSettings } from '../fixtures/liveSettings';

/**
 * Read-only smoke tests against real Gmail in the logged-in TEST account.
 *
 * Phishing safety (all enforced here, not just by convention):
 * - Only emails FROM the sender in e2e/live-settings.json with subject "LinkPause test";
 *   the opened email's sender is checked again before any link is read or clicked.
 * - Every link in the message body must point (after unwrapping) to a domain on the
 *   safe list. If any does not, the test stops without clicking anything.
 * - The browser blocks every page outside mail.google.com / accounts.google.com and every
 *   request outside Google's hosts (guardLiveContext), and downloads are off. A click that
 *   slips past the extension therefore loads nothing.
 * - Tests only ever press Cancel, never "Open link".
 */
const settings = loadLiveSettings();
const query = `from:${settings.sender} subject:"LinkPause test"`;
const SEARCH_URL = `https://mail.google.com/mail/u/0/#search/${encodeURIComponent(query)}`;

test('live: Gmail selectors still find the message body and links pause', async ({
  gmail,
  blockedRequests,
}) => {
  // Let Gmail finish loading first; a search URL opened during load is reset to the inbox.
  await expect(gmail.locator('[role="main"]')).toBeVisible({ timeout: 60_000 });
  await gmail.goto(SEARCH_URL);
  await expect(gmail).toHaveURL(/#search\//);

  // Only a row that shows the test subject. Gmail's row class is minified; update if it changes.
  // Gmail keeps the previous (hidden) inbox list in the page; only use visible search rows.
  const testRow = gmail
    .locator('[role="main"] tr.zA', { hasText: 'LinkPause test' })
    .filter({ visible: true })
    .first();
  await expect(testRow, `No "LinkPause test" email from ${settings.sender} in the test inbox`).toBeVisible({
    timeout: 30_000,
  });

  // G4: list/search view hash must not look like an open conversation.
  const listHash = await gmail.evaluate(() => window.location.hash);
  const listLastSegment = listHash.replace(/^#/, '').split('/').filter(Boolean).pop() ?? '';
  expect(listLastSegment).not.toMatch(/^[A-Za-z0-9]{16,}$/);

  // Gmail can swap list views right after we find the row; retry the click (re-finding the
  // visible row each time) until a conversation is actually open.
  await expect(async () => {
    await testRow.click({ timeout: 3_000 });
    await expect(gmail.locator('[role="main"] div.adn').first()).toBeVisible({ timeout: 5_000 });
  }).toPass({ timeout: 45_000 });

  // Gmail groups emails with the same subject into one conversation. Use only the newest
  // message (the last expanded one), so an older test email can never be the one clicked.
  // Gmail renders the conversation in steps; wait until the message count stops changing.
  const messages = gmail.locator('[role="main"] div.adn');
  await expect(messages.first()).toBeVisible({ timeout: 30_000 });
  let previousCount = -1;
  for (let i = 0; i < 20; i++) {
    const count = await messages.count();
    if (count === previousCount) break;
    previousCount = count;
    await gmail.waitForTimeout(500);
  }
  const message = messages.last();
  await expect(message, 'Could not find the opened message').toBeVisible({ timeout: 30_000 });

  // Check who sent that message before touching any link in it.
  const senderEl = message.locator('span.gD[email]').first();
  await expect(senderEl, 'Could not find the sender of the opened email').toBeVisible({ timeout: 30_000 });
  const senderEmail = ((await senderEl.getAttribute('email')) ?? '').toLowerCase();
  expect(senderEmail, 'Opened email is not from the test sender. Not clicking anything.').toBe(
    settings.sender,
  );

  // Same selectors as src/lib/selectors.ts (Gmail).
  const body = message.locator('div.a3s, div.ii.gt').first();
  await expect(body, 'Message body selector no longer matches Gmail').toBeVisible({ timeout: 30_000 });

  // G4: open conversation has [role="main"] and a >=16-char alphanumeric last hash segment.
  await expect(gmail.locator('[role="main"]')).toHaveCount(1);
  const convHash = await gmail.evaluate(() => window.location.hash);
  const convLastSegment = convHash.replace(/^#/, '').split('/').filter(Boolean).pop() ?? '';
  expect(convLastSegment).toMatch(/^[A-Za-z0-9]{16,}$/);

  const hrefs = await body
    .locator('a[href^="http"]')
    .evaluateAll((links) => links.map((a) => (a as HTMLAnchorElement).href));
  expect(hrefs.length, 'Test email has no http(s) link').toBeGreaterThan(0);
  const unsafe = hrefs.filter((href) => !isSafeTestLink(href, settings.safeDomains));
  expect(unsafe, 'Test email contains links outside safeDomains. Not clicking anything.').toEqual([]);

  await body.locator('a[href^="http"]').first().click();
  await expect(dialog(gmail)).toBeVisible();
  await expect(dialog(gmail).locator('.lp-sender')).toContainText(`<${settings.sender}>`, {
    ignoreCase: true,
  });
  await dialog(gmail).getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog(gmail)).toHaveCount(0);

  const leaked = blockedRequests.filter((u) => settings.safeDomains.some((d) => u.includes(d)));
  expect(leaked, 'A link click got past the dialog (blocked by the safety net)').toEqual([]);
});
