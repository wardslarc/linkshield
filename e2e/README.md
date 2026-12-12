# End-to-end tests (Playwright + Chromium)

Two kinds of tests, both loading the **built** extension (`npm run build` runs first).

| Command | What it does | Needs login |
|---|---|---|
| `npm run e2e` | Fake Gmail page (`e2e/fixtures/gmail.html`) served at `https://mail.google.com`. All other network is blocked. Headless. | No |
| `HEADED=1 npm run e2e` | Same, with a visible window | No |
| `npm run e2e:login` | Opens Chromium so you can sign in to the **test** Gmail account by hand. Run once (or when the session expires) | You type it |
| `npm run e2e:live` | Real Gmail in that saved session: checks the selectors and that a body link pauses. Visible window | Yes |

## Use a dedicated test Gmail account

Do **not** log in with your personal or work account. The saved session gives anyone running the tests (including a coding agent) full access to that mailbox. Create a throwaway Gmail account used only for this.

- The session is stored in `~/.linkpause-e2e-profile` (override with `LINKPAUSE_E2E_PROFILE`). It is outside the repo and must never be committed or copied into it.
- To log out for good, delete that folder.
- `e2e:login` opens Chromium as a normal browser (no automation), because Google blocks sign-in in automated browsers. Sign in, wait for the inbox, close the window. Automated sign-in (typing the password from a script) is not supported; always sign in by hand.

## Phishing safety in live tests

The test inbox can receive real phishing. The live tests are built so that clicking one cannot hurt:

1. **Sender + subject filter:** only emails from `sender` in `e2e/live-settings.json` with subject "LinkPause test" are opened.
2. **Link allowlist:** before clicking, every link in the message body is unwrapped and checked against `safeDomains`. If any link points elsewhere, the test fails **without clicking**.
3. **Browser safety net (`guardLiveContext`):** tabs may only load pages on `mail.google.com` and `accounts.google.com`; other requests may only go to Google's own hosts. Everything else, including phishing pages on `docs.google.com`/`sites.google.com`, is blocked before it loads. Downloads are off.
4. **Cancel only:** live tests never press "Open link".

Setup: copy `e2e/live-settings.example.json` to `e2e/live-settings.json` (git-ignored) and set `sender` to the address you send test emails from.

Keep the test account clean: no saved passwords, no payment methods, not used as a recovery address for real accounts.

## Test email for the live tests

Send one email **from the `sender` address** to the test account with the subject **LinkPause test** and a body with a few links, all to `safeDomains` only: for example a plain link to `https://example.com`, a link whose text says `paypal.com` but points to `https://example.org`, and an image link. Add more as v1.1 cases need them (keep the same subject).

## Where the build is loaded from

Same folder as `wxt.config.ts` (`/mnt/c/.../dist-chrome` on WSL). Override with `LINKPAUSE_EXT_DIR`.

## Writing new tests

- Fake-Gmail tests go in `e2e/fixture/*.e2e.ts` and use `test` from `e2e/fixtures/extension.ts`. Add whatever links a case needs to `gmail.html`, keeping Gmail's real class names in step with `src/lib/selectors.ts`.
- Live tests go in `e2e/live/*.e2e.ts` and use `liveTest`. Keep them read-only.
- The dialog is in an open shadow root; `dialog(page)` returns its locator.
- The popup is at `chrome-extension://<id>/popup.html` (`openPopup()`); the options page will be `options.html`.
