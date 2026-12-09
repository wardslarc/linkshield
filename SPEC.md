# LinkPause: product spec

Working name. Change it before publishing if a check of the Chrome Web Store and trademarks turns up a clash. Never use "Gmail", "Google" or "Outlook" in the name or icon; "Works with Gmail and Outlook" in the description is fine.

## What it is

A free browser extension for Chrome (Edge later). When you click any link or button inside an email, it does **not** open. A dialog appears first, showing where the link really goes. Nothing opens until you choose.

**Principles**

- Nothing opens without the user's OK.
- No email content or browsing data is collected, stored or sent anywhere.
- The free core stays free forever.

---

## Phase 1: free core (build this)

### Supported mail sites

Content scripts run only on:

- `https://mail.google.com/*`
- `https://outlook.live.com/*`
- `https://outlook.office.com/*`
- `https://outlook.office365.com/*`

Gmail must work fully before Outlook work starts.

### F1. Click interception

Intercept these, but only for links **inside an email message body** (not the mail app's own menus, sidebar, toolbar or inbox list):

| Action | Behaviour after the user clicks "Open link" |
|---|---|
| Left click | Opens in a new active tab next to the current tab |
| Ctrl/Cmd + click | Opens in a new background tab |
| Middle click (`auxclick`, button 1) | Opens in a new background tab |
| Enter key on a focused link | Same as left click |
| Click on an image or element inside a link | Treated as a click on the link |

Implementation notes:

- Listen on `window` in the **capture** phase so the extension runs before the mail app's own handlers. Call `preventDefault()`, `stopPropagation()` and `stopImmediatePropagation()`.
- Find the link with `event.composedPath()`: the first `<a>` element with an `href`.
- Only intercept `http:` and `https:` links. Ignore `mailto:`, `tel:`, `#` anchors, `javascript:` and links with no `href`.
- Decide "inside an email body" using container selectors kept in `src/lib/selectors.ts`. Verify them against the live Gmail and Outlook pages and note in `DECISIONS.md` what you found, because these change over time.
- Gmail and Outlook load messages dynamically. Interception must work for messages opened after page load, in threads, and in the preview pane, without reloading.
- When protection is off (F6), do nothing and let clicks through untouched.

### F2. Warning dialog

Shown over the mail page, centred, with a dimmed backdrop.

Content, top to bottom:

1. Label "Paused" and title "Check this link before opening".
2. **"This link goes to"**, then the destination host in large bold text. The registrable domain is bold and dark, and any subdomain before it is lighter. Example: `northbank-verify.` (light) + `login-secure.xyz` (bold).
3. The full destination URL in small text, wrapping, never cut off.
4. **"The email shows it as"**, then the link's visible text (trimmed, max 120 characters with an ellipsis). For an image-only link use the image's `alt` text, or "Image or button" if there is none.
5. When the link was unwrapped (F3), a short note: "The email hid this behind a redirect link. This is the real site."
6. Buttons: **Cancel**, **Copy link**, **Open link** (primary).

Behaviour:

- **Open link:** opens the **unwrapped** URL according to the F1 table, then closes the dialog.
- **Copy link:** copies the unwrapped URL to the clipboard, shows "Copied" for about 1.5 s, does not close.
- **Cancel**, Esc key or a click on the backdrop: closes, nothing opens.
- Focus moves to "Open link" when the dialog opens. Tab and Shift+Tab stay inside the dialog. Focus returns to the page on close.
- Works in light and dark mail themes. Buttons at least 44 px tall. Readable at 360 px wide.
- Rendered inside a Shadow DOM attached to one host element appended to `document.body`, with the highest z-index.
- All page-derived text set with `textContent`.

Opening tabs: content scripts cannot call `chrome.tabs`, so the content script sends a message to the background service worker, which calls `chrome.tabs.create({ url, active, index: senderTab.index + 1 })`. This needs no `tabs` permission.

### F3. Redirect unwrapping

Pure function in `src/lib/unwrap.ts`: `unwrap(url: string): { url: string; wrapped: boolean }`.

- Google redirect: host `www.google.com` or `google.com` with path `/url` and a `q` or `url` parameter.
- Outlook Safe Links: host ending in `.safelinks.protection.outlook.com` with a `url` parameter.
- Repeat up to 3 times for nested wrapping.
- If the result is not a valid `http:` or `https:` URL, return the original URL with `wrapped: false`.
- Do **not** follow link shorteners or make any network request in Phase 1. Show the shortener's own domain.

### F4. Domain display

Pure function in `src/lib/domain.ts`: `splitHost(url): { subdomain: string; registrable: string }`.

- Use the `tldts` package so multi-part suffixes are correct (`bpi.com.ph`, `example.co.uk`).
- Show the hostname as the browser parses it. Punycode (`xn--...`) stays visible as punycode; do not convert it to unicode.
- IP-address hosts: show the whole IP as the registrable part.

### F5. Toolbar popup

Opens from the extension icon.

- Product name and a one-line description.
- On/off switch, label "Pause email links". Default on.
- "Links checked this week: N".
- Footer: version number and a "Privacy" link to the privacy policy URL (placeholder constant in `src/lib/config.ts` until the page exists).

### F6. Storage

- `chrome.storage.sync`: `{ enabled: boolean }`, default `true`. The content script listens for changes so toggling applies immediately without reload.
- `chrome.storage.local`: `{ stats: { weekStart: string (YYYY-MM-DD, Monday, local time), count: number } }`. Count goes up by 1 each time the dialog opens and resets when a new week starts.
- Nothing else is stored.

### F7. Store assets (end of Phase 1)

- Icons at 16, 32, 48 and 128 px (simple placeholder is fine; final design comes later).
- Privacy policy text in `docs/PRIVACY_POLICY.md`, to be published on a public page.
- Store description draft in `docs/STORE_LISTING.md`.

### Non-goals for Phase 1

No warnings or risk verdicts, no trusted domains, no sender checks, no website, no accounts, no payments, no Firefox build, no network calls.

---

## Phase 2: free upgrades (backlog, do not build yet)

- Trusted domains that skip the dialog, managed in an options page.
- Red flags in the dialog: link text shows a different domain than the destination, link shorteners, IP-address hosts, plain HTTP, `@` in the URL, punycode.
- Look-alike brand warnings (for example `paypa1.com`).
- Sender check: display name that names a brand while the address is a free-mail or unrelated domain.
- Edge and Firefox builds.

## Phase 3: paid "Family" tier (backlog, only if demand is proven)

- Link up to 5 family members' browsers to one account; alerts when they are about to open a risky link.
- "Ask me first" approval mode.
- Real threat lookups through Google Web Risk API (Safe Browsing API is non-commercial only).
- Protection on sites beyond email.
- Breach alerts (Have I Been Pwned API, paid key).
- Accounts (Supabase), website dashboard, Polar billing.
- Demand test first: a "Protect a family member: coming soon" item in the popup.
