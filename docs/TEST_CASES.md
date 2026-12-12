# Test cases

Send these to a test Gmail account as HTML emails. Use harmless destinations (your own sites, example.com, github.com). Never use real phishing links.

## Unit tests (Vitest)

| Input | Expected |
|---|---|
| `https://www.google.com/url?q=https://example.com/a&sa=D` | `https://example.com/a`, wrapped |
| `https://nam02.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.com%2Fb&data=x` | `https://example.com/b`, wrapped |
| Google redirect wrapping a Safe Link wrapping `https://example.com` | `https://example.com`, wrapped |
| `https://www.google.com/url?q=javascript:alert(1)` | original URL, not wrapped |
| `https://bit.ly/abc` | unchanged, not wrapped |
| `https://login.bpi.com.ph.evil.xyz/x` | subdomain `login.bpi.com.ph`, registrable `evil.xyz` |
| `https://www.bpi.com.ph` | subdomain `www`, registrable `bpi.com.ph` |
| `https://shop.example.co.uk` | subdomain `shop`, registrable `example.co.uk` |
| `http://192.168.1.10/login` | registrable `192.168.1.10` |
| `https://xn--pypal-4ve.com` | shown as punycode, not unicode |

## Manual cases (Gmail)

| # | Case | Expected | Status |
|---|---|---|---|
| M1 | Left click a text link in an email | Dialog; nothing opens | auto (`phase1.e2e.ts`: M1) |
| M2 | Click an HTML button-style link | Dialog shows the button text | auto (`phase1.e2e.ts`: M2) |
| M3 | Click an image-only link | Dialog shows alt text or "Image or button" | auto (`phase1.e2e.ts`: M3) |
| M4 | Ctrl/Cmd + click, then Open | Opens in a background tab | auto (`phase1.e2e.ts`: M4) |
| M5 | Middle click, then Open | Opens in a background tab | auto (`phase1.e2e.ts`: M5) |
| M6 | Tab to a link, press Enter | Dialog | auto (`phase1.e2e.ts`: M6) |
| M7 | Link text says one domain, href goes to another | Dialog shows both clearly | auto (`phase1.e2e.ts`: M7) |
| M8 | Open link | Real (unwrapped) URL opens in a new tab next to the mail tab | auto (`phase1.e2e.ts`: M8) |
| M9 | Copy link | Clipboard holds the unwrapped URL; "Copied" shows | auto (`phase1.e2e.ts`: M9) |
| M10 | Cancel, Esc, backdrop click | Dialog closes; nothing opens | auto (`phase1.e2e.ts`: M10) |
| M11 | `mailto:` link | Not intercepted | auto (`phase1.e2e.ts`: M11/M12) |
| M12 | Mail app's own UI (sidebar, inbox list, toolbar) | Not intercepted | auto (`phase1.e2e.ts`: M11/M12) |
| M13 | Open a second email without reloading | Still intercepted | auto (`phase1.e2e.ts`: M13) |
| M14 | Link in an expanded older message in a thread | Intercepted | auto (`phase1.e2e.ts`: M14) |
| M15 | Turn protection off in popup | Links open normally right away, no reload | auto (`phase1.e2e.ts`: M15/M16) |
| M16 | Turn it back on | Pausing resumes, no reload | auto (`phase1.e2e.ts`: M15/M16) |
| M17 | Weekly counter | Goes up per dialog; resets on a new Monday (test by changing stored weekStart) | auto (`phase1.e2e.ts`: M17; `stats.test.ts`) |
| M18 | Dark mail theme | Dialog readable | auto (`phase1.e2e.ts`: M18) + human (judge `test-results/M18-dark-dialog.png`) |
| M19 | Browser window 360 px wide | Dialog fits, buttons usable | auto (`phase1.e2e.ts`: M19) + human (judge `test-results/M19-360px-dialog.png`) |
| M20 | Very long URL (500+ characters) | Wraps inside the dialog, no overflow | auto (`phase1.e2e.ts`: M20) |
| M21 | Link text containing `<b>` or `<script>` characters | Shown as plain text, never rendered | auto (`phase1.e2e.ts`: M21) |

## v1.1 unit tests (Vitest)

| Input | Expected |
|---|---|
| `https://urldefense.proofpoint.com/v2/url?u=https-3A__example.com_a&d=x` | `https://example.com/a`, wrapped |
| Proofpoint v3 vectors from Proofpoint's open-source decoder | decoded URL, wrapped |
| Malformed Proofpoint v3 | original URL, not wrapped |
| `https://linkprotect.cudasvc.com/url?a=https%3A%2F%2Fexample.com&c=x` | `https://example.com`, wrapped |
| `https://l.facebook.com/l.php?u=https%3A%2F%2Fexample.com%2F` | `https://example.com/`, wrapped |
| `https://www.linkedin.com/redir/redirect?url=https%3A%2F%2Fexample.com` | `https://example.com`, wrapped |
| `https://slack-redir.net/link?url=https%3A%2F%2Fexample.com` | `https://example.com`, wrapped |
| `https://www.youtube.com/redirect?q=https%3A%2F%2Fexample.com` | `https://example.com`, wrapped |
| flags: text `paypal.com`, url `https://evil.xyz` | `text-mismatch` warn |
| flags: text `support@paypal.com`, url `https://evil.xyz` | no `text-mismatch` |
| flags: text `www.bpi.com.ph`, url `https://online.bpi.com.ph/x` | no `text-mismatch` |
| flags: text `Click here`, url `https://example.com` | `[]` |
| flags: `https://paypal.com@evil.xyz/` | `userinfo` warn |
| flags: `https://xn--pypal-4ve.com` | `punycode` warn |
| flags: `http://192.168.1.10/login` | `ip-host` warn and `http` info |
| flags: `https://bit.ly/abc` | `shortener` info |
| flags: `https://us1.list-manage.com/track/click?u=x` | `tracking` info |
| flags: warn flags come before info flags | ordering holds |
| look-alike: `paypa1.com`, `rnicrosoft.com`, `paypal-secure.xyz`, `login.bpi.com.ph.evil.xyz` | flagged |
| look-alike: `paypal.com`, `www.bpi.com.ph`, `bdoctors.com`, `example.com`, `upstream.io` | not flagged |
| sender: name `PayPal Support`, email `help@gmail.com` | `sender-brand` warn |
| sender: name `PayPal`, email `service@paypal.com` | no flag |
| trust: `https://Shop.Example.co.uk/x` → normalise | `example.co.uk` |
| trust: `google.com`, `bit.ly`, `192.168.1.1`, `not a domain` | rejected |
| stats: old `{ weekStart, count }` | `cancelled: 0` |

## v1.1 manual cases (Gmail)

| # | Case | Expected | Status |
|---|---|---|---|
| M22 | Right-click a body link | Dialog, no native menu; Open → active tab | auto (`milestoneA.e2e.ts`: M22) |
| M23 | Shift + right-click a body link | Native menu, no dialog | auto (`milestoneA.e2e.ts`: M23) + human (confirm native menu appears in Chrome) |
| M24 | Context-menu key / Shift+F10 on a focused body link | Dialog | auto (`milestoneA.e2e.ts`: M24) |
| M25 | Drag a body link to the tab bar | Nothing happens | auto (`milestoneA.e2e.ts`: M25) + human (confirm real drag to tab bar does nothing in Chrome) |
| M26 | Shift + click, then Open | Opens in a new window | auto (`milestoneA.e2e.ts`: M26) |
| M27 | In DevTools, rename every `a3s`/`ii gt` class on an open email, then change conversation | Badge `!` on the tab, popup shows the amber note; open inbox list → no false alarm | auto (`milestoneA.e2e.ts`: M27) |
| M28 | Tick "Always open links to example.com", Open | Opens; next click on any `*.example.com` link opens with no dialog and no count | auto (`milestoneB.e2e.ts`: M28) |
| M29 | Link to `docs.google.com` | No trust checkbox | auto (`milestoneB.e2e.ts`: M29) |
| M30 | Options page: remove a trusted site | Its links pause again, no reload | auto (`milestoneB.e2e.ts`: M30/M31) |
| M31 | Options page: add `bit.ly` or `google.com` | Refused with a reason | auto (`milestoneB.e2e.ts`: M30/M31) |
| M32 | "Turn off for 1 hour" | Links open normally; popup shows "Paused until …"; Resume restores pausing | auto (`milestoneB.e2e.ts`: M32) |
| M33 | Alt+Shift+L | Toggles protection; popup reflects it | auto (`milestoneB.e2e.ts`: M33 manifest) + human (press `Alt+Shift+L` in Chrome) |
| M34 | Cancel, Esc, backdrop | `cancelled` goes up by 1 each | auto (`milestoneB.e2e.ts`: M34/M35) |
| M35 | Open link | `cancelled` unchanged | auto (`milestoneB.e2e.ts`: M34/M35) |
| M36 | Text `paypal.com`, href `https://example.com` | "Look closely", mismatch row, Cancel focused and primary, "Open anyway" | auto (`milestoneC.e2e.ts`: M36) |
| M37 | Link to `bit.ly/...` | Short-link info row; Paused badge (not "Look closely") | auto (`milestoneC.e2e.ts`: M37) |
| M38 | Proofpoint / Barracuda / Facebook wrapped link | Real site shown, redirect note shown | auto (`milestoneC.e2e.ts`: M38) |
| M39 | Link to `paypa1.com` style host (use a harmless test host you control, or a unit test only) | Look-alike row | auto (`milestoneC.e2e.ts`: M39; `brands.test.ts`) |
| M40 | Normal link to a site opened before | Looks exactly like Phase 1 | auto (`milestoneC.e2e.ts`: M40) |
| M41 | Several flags at 360 px wide | Dialog scrolls, buttons usable | auto (`milestoneC.e2e.ts`: M41) + human (judge `test-results/M41-360px-flags.png`) |
| M42 | Dark theme with flags | Readable | auto (`milestoneC.e2e.ts`: M42) + human (judge `test-results/M42-dark-flags.png`) |
| M43 | New site after the first 7 days (edit `installedAt`) | "You haven't opened this site" row; gone after opening it once | auto (`milestoneC.e2e.ts`: M43/M44) |
| M44 | Options "Clear site history" | Row appears again for previously opened sites | auto (`milestoneC.e2e.ts`: M43/M44) |
| M45 | Email from yourself | "From" row shows your name and address | auto (`milestoneD.e2e.ts`: M45; `gmail.e2e.ts`) |
| M46 | Display name containing "PayPal" from a gmail.com address | `sender-brand` warn | auto (`milestoneD.e2e.ts`: M46) |
| M47 | Sender element missing (DevTools remove) | Dialog works, no From row, no error | auto (`milestoneD.e2e.ts`: M47) |
| M48 | Gmail open, then install the unpacked extension | Badge `!` on the Gmail tab; popup shows "isn't running in this Gmail tab yet" | human (final check of zip in normal Chrome) |
| M49 | Press "Refresh Gmail" in the popup | Tab reloads, badge clears, links pause | auto (`milestoneA.e2e.ts`: M49) |
| M50 | Gmail tab opened after install | No badge, no note | auto (`milestoneA.e2e.ts`: M50) |
| M51 | Gmail open, then "Reload" the extension in chrome://extensions, click a body link, press Open | Link still opens in a new tab; dialog says "LinkPause was updated. Refresh Gmail to finish." | auto (`milestoneA.e2e.ts`: M51) |
| M52 | Popup on a non-Gmail tab | No refresh note | auto (`milestoneA.e2e.ts`: M52) |
