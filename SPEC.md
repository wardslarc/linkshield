# LinkPause: product spec

Working name. Change it before publishing if a check of the Chrome Web Store and trademarks turns up a clash. Never use "Gmail", "Google" or "Outlook" in the name or icon; "Works with Gmail" in the description is fine.

## What it is

A free browser extension for Chrome (Edge later). When you click any link or button inside an email, it does **not** open. A dialog appears first, showing where the link really goes. Nothing opens until you choose.

**Principles**

- Nothing opens without the user's OK.
- No email content or browsing data is collected, stored or sent anywhere.
- The free core stays free forever.

---

## Phase 1: free core (done, v0.1.0)

### Supported mail sites

Content scripts run only on:

- `https://mail.google.com/*`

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
- Decide "inside an email body" using container selectors kept in `src/lib/selectors.ts`. Verify them against the live Gmail page and note in `DECISIONS.md` what you found, because these change over time.
- Gmail loads messages dynamically. Interception must work for messages opened after page load, in threads, and in the preview pane, without reloading.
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
- Outlook Safe Links: host ending in `.safelinks.protection.outlook.com` with a `url` parameter (kept in `unwrap.ts` for forwarded emails and future Outlook support).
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

## v1.1: close gaps, less friction, smarter dialog (build this)

Planned 2026-12-13. Build in milestone order (A → E); see `PLAN.md`. Phase 1 rules still hold: only the `storage` permission, no network calls, nothing leaves the device, page text set with `textContent` only. The `commands` manifest key, `chrome.windows.create` and `chrome.action.setBadgeText` need no extra permission and are allowed.

**Tone rule for every new message:** hints, never verdicts. Never say a link is "safe", never show a green check. Warnings say what looks odd and why.

### Milestone A: close the bypasses

#### G0. "Refresh Gmail" indicator after install or update

Problem: Chrome does not inject content scripts into tabs that were already open when the extension is installed or updated. A Gmail tab opened before install has no protection until it is reloaded. After an update, the old script in an open tab is cut off from the extension: the dialog still shows, but "Open link" cannot reach the background.

Fix without new permissions (`mail.google.com` host access already allows `tabs.query` by URL, reading Gmail tab URLs, `tabs.sendMessage`, `tabs.reload` and per-tab badges):

- **Content script ready signal:** on start it answers `{ type: 'PING' }` messages with `{ ok: true }`, and sends `{ type: 'READY' }` to the background once.
- **Background on install/update:** in `runtime.onInstalled` (reasons `install` and `update`), query `tabs.query({ url: 'https://mail.google.com/*' })`. For each tab, set badge text `!` (amber) and title "Refresh this Gmail tab to turn on LinkPause" with that `tabId`. On `READY` from a tab, clear that tab's badge and title (unless G4 says `broken`).
- **Popup:** if the active tab's URL starts with `https://mail.google.com/`, send `PING` to it (`tabs.sendMessage`, 500 ms timeout). No answer → show an amber note at the top: "LinkPause isn't running in this Gmail tab yet. Refresh the page to turn it on." with a **Refresh Gmail** button that calls `tabs.reload(tabId)` and closes the popup. This note takes priority over the G4 health note. Non-Gmail tabs: no note.
- **Cut-off script fallback:** in the content script's "Open link" handler, if `runtime.sendMessage` throws or rejects (extension context invalidated), open the URL with `window.open(url, '_blank', 'noopener,noreferrer')` from the click, so the user's choice still works. Also in that state, show a one-line note in the dialog: "LinkPause was updated. Refresh Gmail to finish." Detect the state with a guarded check (`browser.runtime?.id` is undefined, or the call throws).
- No reload is ever done automatically; only when the user presses the button.

#### G1. Right-click on a body link

- Listen for `contextmenu` on `window` in the capture phase. For an interceptable body link (same rules as F1), call `preventDefault()` (no native menu) and show the dialog. "Open link" opens in a new active tab.
- **Shift + right-click** is not intercepted: the native menu appears (escape hatch for "Copy link address" etc.).
- The keyboard context-menu key and Shift+F10 fire `contextmenu` too and are handled the same way.

#### G2. Drag a body link

- Listen for `dragstart` in the capture phase. For an interceptable body link, call `preventDefault()` so the link cannot be dragged to the tab bar or address bar. No dialog.

#### G3. Shift + click

- Shift + left click → after "Open link", open in a **new window**: content script sends `{ type: 'OPEN_TAB', url, active: true, newWindow: true }`; background calls `chrome.windows.create({ url })`.

#### G4. Selector health check

Goal: if Gmail changes its markup, the user is told instead of protection silently stopping.

- In the content script, after each `hashchange` and on load, wait 2 s, then decide if a conversation is open: the last `#` path segment matches `/^[A-Za-z0-9]{16,}$/` and `[role="main"]` exists. (Verify this on live Gmail and record it in `DECISIONS.md`; keep the selector/regex in `selectors.ts`.)
- If a conversation is open and no element matches the body selectors → status `broken`. If a body element matches → `ok`. If no conversation is open → do nothing.
- Write `{ health: { status: 'ok' | 'broken', checkedAt: number } }` to `storage.local` **only when the status changes**.
- On `broken`, send `{ type: 'HEALTH', status }` to the background, which sets the badge text `!` (amber background) for that tab only; clear it on `ok`.
- Popup: when `broken`, show an amber note above the toggle: "LinkPause can't find the email on this Gmail page. Gmail may have changed, so links might open without a pause." plus a "Report it" `mailto:` link to `CONTACT_EMAIL` (add it to `config.ts`: `linkpause@carlsdaleescalo.com`).
- Must never produce `broken` when the preview pane or inbox list is showing (false alarms are worse than none). Prefer missing a case over a false alarm.

### Milestone B: less friction

#### G5. Trusted sites

- `storage.sync`: `trustedDomains: string[]` of registrable domains (lowercase, from `tldts`), max 200.
- A link whose destination's registrable domain (after unwrapping) is in the list **is not intercepted at all**: the click passes through untouched and is not counted.
- Dialog: below the "shows it as" block, a checkbox "Always open links to **{registrable}** without asking". If checked when "Open link" is pressed, add the domain, then open. Not shown when: the host is an IP; any `warn` flag is present (G9); or the registrable domain is in `NON_TRUSTABLE_DOMAINS`.
- `NON_TRUSTABLE_DOMAINS` (in `src/lib/hostLists.ts`): sites where anyone can host pages, e.g. `google.com`, `microsoft.com`, `live.com`, `sharepoint.com`, `office.com`, `dropbox.com`, `box.com`, `notion.site`, `wixsite.com`, `weebly.com`, `squarespace.com`, `canva.site`, `typeform.com`, `jotform.com`, `forms.app`, `shorturl.at` and all shorteners from G9. Options page refuses to add these with a one-line reason.
- Options page (`entrypoints/options/`): list of trusted sites with "Remove" buttons; an input to add a domain (normalised to its registrable domain via `tldts`; reject invalid, IPs and non-trustable); empty state text. Link to it from the popup ("Settings").

#### G6. Snooze and shortcut

- `storage.sync`: `snoozeUntil: number` (epoch ms, default 0). Protection is active when `enabled && Date.now() >= snoozeUntil`, checked at click time (no timers needed).
- Popup: when active, a text button "Turn off for 1 hour". When snoozed, show "Paused until {local time}" and a "Resume" button (sets `snoozeUntil` to 0).
- Keyboard shortcut via manifest `commands`: `toggle-protection`, suggested `Alt+Shift+L`, description "Turn LinkPause on or off". The background flips `enabled`.

#### G7. Better counter

- `stats` becomes `{ weekStart, count, cancelled }`. `cancelled` goes up when the dialog is closed by Cancel, Esc or backdrop. `normalizeStats` must accept old objects without `cancelled` (treat as 0).
- Popup: "This week: **N** links checked · **M** cancelled".

### Milestone C: smarter dialog (all offline)

#### G8. More redirect unwrapping (extend `unwrap.ts`)

| Wrapper | Rule |
|---|---|
| Proofpoint v2 | host `urldefense.proofpoint.com`, path `/v2/url`, param `u`: replace `-` with `%` and `_` with `/`, then percent-decode |
| Proofpoint v3 | host `urldefense.com`, path starts `/v3/__`: decode per Proofpoint's published v3 algorithm (URL between `__` and `__;`, `*` placeholders filled from the base64url bytes after `;` up to `!!`). Use test vectors from Proofpoint's open-source decoder. If decoding fails, treat as not wrapped |
| Barracuda | host `linkprotect.cudasvc.com`, path `/url`, param `a` |
| Facebook | host `l.facebook.com` or `lm.facebook.com`, path `/l.php`, param `u` |
| LinkedIn | host `www.linkedin.com`, path `/redir/redirect`, param `url` |
| Slack | host `slack-redir.net`, path `/link`, param `url` |
| YouTube | host `www.youtube.com`, path `/redirect`, param `q` |

Same safety rules as F3: max depth 3, result must be `http:`/`https:`, otherwise return the original.

#### G9. Red-flag hints

Pure function in `src/lib/flags.ts`:
`getFlags(input: { url: string; linkText: string; sender?: { name: string; email: string } }): Flag[]` where `Flag = { id: string; severity: 'warn' | 'info'; message: string }`. `url` is the unwrapped URL; `linkText` is the **full** link text (not the 120-character display version). Order: `warn` first.

| id | severity | When | Message |
|---|---|---|---|
| `text-mismatch` | warn | The link text contains a domain-like token (e.g. `paypal.com`, `https://www.bpi.com.ph/login`; ignore tokens right after `@`, i.e. email addresses) whose registrable domain (via `tldts`, ICANN suffix only) differs from the destination's | The email shows **{textDomain}** but this link goes to **{destDomain}**. |
| `lookalike` | warn | See G10 | This looks like **{Brand}**, but it isn't {Brand}'s website. |
| `userinfo` | warn | URL has a username or password (`https://paypal.com@evil.xyz`) | This address uses an @ sign to disguise the real site. |
| `punycode` | warn | Any host label starts with `xn--` | This site name uses special characters that can look like normal letters. |
| `ip-host` | warn | Host is an IP address | This link goes to a bare number address instead of a website name. |
| `sender-brand` | warn | See G12 | The sender's name says **{Brand}**, but the email came from **{senderDomain}**. |
| `shortener` | info | Registrable domain in `SHORTENERS` | This is a short link. The final website is hidden until it opens. |
| `tracking` | info | Host in `TRACKING_HOSTS` or `SCANNER_HOSTS` | This is a tracking or security-scanner link. It forwards you to a site that isn't shown here. |
| `http` | info | Protocol is `http:` | This link isn't encrypted (http). |

Lists live in `src/lib/hostLists.ts`:
- `SHORTENERS`: bit.ly, tinyurl.com, t.co, goo.gl, ow.ly, is.gd, buff.ly, rebrand.ly, cutt.ly, shorturl.at, rb.gy, tiny.cc, s.id, lnkd.in, bit.do, t.ly.
- `TRACKING_HOSTS` (suffix match): list-manage.com, sendgrid.net, mandrillapp.com, hubspotlinks.com, klclick.com, klclick1.com, mailchimp.com click hosts, mlsend.com, sparkpostmail.com, exacttarget.com, rs6.net.
- `SCANNER_HOSTS` (suffix match): mimecast.com (`protect-*`), safelinks wrappers that failed to unwrap.

Dialog changes:
- Flags appear as a list between the host heading and the full URL. `warn` rows: amber/red tint with a "!" mark; `info` rows: neutral grey. Text via `textContent` (bold parts via separate `<strong>` elements, never `innerHTML`).
- If any `warn` flag: badge reads "Look closely" (red tint) instead of "Paused"; **Cancel** becomes the primary-styled button and gets initial focus; the open button reads "Open anyway" and gets secondary style. Trust checkbox hidden (G5).
- No flags: dialog looks exactly as in Phase 1.
- Must still fit and scroll at 360 px wide.

#### G10. Look-alike brands

- `src/lib/brands.ts`: `BRANDS: { name: string; key: string; domains: string[] }[]`, about 60 entries: global (PayPal, Apple/iCloud, Microsoft/Outlook/Office, Google, Amazon, Netflix, Facebook, Instagram, WhatsApp, LinkedIn, Dropbox, DocuSign, Adobe, Chase, Wells Fargo, Bank of America, Citibank, HSBC, DHL, FedEx, UPS, USPS, Coinbase, Binance, MetaMask, Steam, Spotify, eBay, Yahoo, X/Twitter, TikTok, Shopee, Lazada, Grab) and Philippines (BPI, BDO, Metrobank, Landbank, PNB, Security Bank, UnionBank, RCBC, China Bank, GCash, Maya). `domains` are the official registrable domains (e.g. PayPal: `paypal.com`, `paypal.me`, `paypalobjects.com`).
- Check the destination's registrable domain, minus its public suffix, split on `-` and `.` into tokens. Normalise confusables (`0→o`, `1→l` and `1→i`, `3→e`, `4→a`, `5→s`, `7→t`, `rn→m`, `vv→w`).
- Flag when the registrable domain is not in that brand's `domains` and any token: equals the brand key; or (key length ≥ 5) contains the key; or (key length ≥ 5) is within edit distance 1 of it.
- Also check subdomain tokens with the exact-match rule only (`paypal.login-secure.xyz`).
- Unit tests must include: `paypa1.com`, `rnicrosoft.com`, `paypal-secure.xyz`, `login.bpi.com.ph.evil.xyz` flagged; `paypal.com`, `www.bpi.com.ph`, `bdoctors.com`, `example.com`, `upstream.io` not flagged.

#### G11. First time opening this site

- `storage.local`: `seenSites: string[]` of SHA-256 hex hashes (Web Crypto) of registrable domains, max 5000 (drop oldest), plus `installedAt: number` (set in background `onInstalled` reason `install`).
- When "Open link" is pressed, add the hash.
- When the dialog opens and the hash is not in the set, show an `info` row: "You haven't opened this site from an email before." Skip during the first 7 days after install (everything is new then).
- Options page: "Clear site history" button.

### Milestone D: sender context and details

#### G12. Sender in the dialog

- From the clicked link, find its message container and the sender element (Gmail today: message `div.adn`, sender `span.gD[email]` with `name` attribute; verify live, put both in `selectors.ts`, record in `DECISIONS.md`).
- Dialog shows a row "From: {name} <{email}>" above the buttons. Read only at click time; never stored.
- `sender-brand` flag (G9): the display name contains a brand `name` or `key` as a whole word, the sender's registrable domain is not one of that brand's official domains, **and** the display name looks like a company sender, not a person (rule below, revised 2026-12-13). If the sender element is not found, omit the row and the flag silently.
- **Company-sender rule.** Many brand names are also first names or common words (Maya, Apple, Chase, Amazon, Grab, UPS, Steam, Adobe, X). Flag only when, after removing the brand words and punctuation, the rest of the display name is either:
  - empty (the name is just the brand, e.g. "PayPal", "GCash"), **except** for brands marked `ambiguousName: true`, which are never flagged on the bare name; or
  - made up only of service words: `support, team, account, accounts, security, billing, service, services, customer, care, help, helpdesk, desk, notification, notifications, alert, alerts, verify, verification, official, online, bank, banking, unibank, wallet, pay, payments, store, prime, mail, no-reply, noreply, admin, center, centre, inc, ltd, corp, ph, philippines`.
  - Mark `ambiguousName: true` on: Maya, Apple, Chase, Amazon, Grab, UPS, Steam, Adobe, X.
- Examples. Flagged: "PayPal Support" <help@gmail.com>, "BDO Unibank" <alerts@bdo-secure.net>, "GCash" <noreply@yahoo.com>, "Microsoft Account Team" <security@outlook-verify.com>, "Netflix Billing" <billing@netflix-account.com>, "Maya Wallet Support" <support@maya-wallet.com>, "Apple Support" <id@apple-verify.com>. Not flagged: "Maya Santos" <maya.santos@gmail.com>, "Apple Cruz", "Chase Miller", "Amazon Rivera", "Maya" <maya@gmail.com>, "Grab your discount", "Ups and Downs Newsletter", "Steam Cleaning PH", "Adobe Construction", and every official sender (Google Calendar, Amazon Web Services, PayPal from paypal.com.ph, Applebee's, Grab Food from grab.com, Steam Support from steampowered.com).

#### G13. Link details (optional; moved after the Chrome v0.2.0 release)

- A "Show details" disclosure under the full URL listing the path and each query parameter (name = decoded value), one per line, `textContent` only. Collapsed by default.

### Milestone E: reach (after the Chrome v0.2.0 release)

Chrome v0.2.0 ships after Milestone D plus the release prep in `PLAN.md`. The items below are separate later updates; do not start them until the owner says so.

- **Edge:** add `zip:edge` script (`wxt zip -b edge`); load in Edge and run all manual cases. Store submission is done by the owner.
- **Outlook on the web (owner-assisted):** the Phase 2 Outlook item. Needs the owner to share message-body HTML from outlook.live.com / outlook.office.com; then fill `MAIL_BODY_SELECTORS.outlook`, add host matches, run cases. Ask before adding host permissions.
- **Firefox:** `build:firefox`, add `browser_specific_settings.gecko.id`, run all manual cases in Firefox.

### v1.1 storage summary

- `storage.sync`: `enabled`, `snoozeUntil`, `trustedDomains`.
- `storage.local`: `stats { weekStart, count, cancelled }`, `health`, `seenSites` (hashes), `installedAt`.
- Nothing else. Update `docs/PRIVACY_POLICY.md` and `docs/STORE_LISTING.md` before release.

### Not in v1.1 (on purpose)

Shortener expansion, any threat-lookup API, anything that makes a network request, accounts, payments. See `DECISIONS.md`.

---

## Phase 2: free upgrades (backlog, do not build yet)

Most of the original Phase 2 list moved into v1.1 (2026-12-13). Remaining:

- Edge and Firefox store listings once v1.1 is stable (builds are in v1.1 Milestone E).
- Anything learned from v1.1 user feedback.

## Phase 3: paid "Family" tier (backlog, only if demand is proven)

- Link up to 5 family members' browsers to one account; alerts when they are about to open a risky link.
- "Ask me first" approval mode.
- Real threat lookups through Google Web Risk API (Safe Browsing API is non-commercial only).
- Protection on sites beyond email.
- Breach alerts (Have I Been Pwned API, paid key).
- Accounts (Supabase), website dashboard, Polar billing.
- Demand test first: a "Protect a family member: coming soon" item in the popup.
