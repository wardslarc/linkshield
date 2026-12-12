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

| # | Case | Expected |
|---|---|---|
| M1 | Left click a text link in an email | Dialog; nothing opens |
| M2 | Click an HTML button-style link | Dialog shows the button text |
| M3 | Click an image-only link | Dialog shows alt text or "Image or button" |
| M4 | Ctrl/Cmd + click, then Open | Opens in a background tab |
| M5 | Middle click, then Open | Opens in a background tab |
| M6 | Tab to a link, press Enter | Dialog |
| M7 | Link text says one domain, href goes to another | Dialog shows both clearly |
| M8 | Open link | Real (unwrapped) URL opens in a new tab next to the mail tab |
| M9 | Copy link | Clipboard holds the unwrapped URL; "Copied" shows |
| M10 | Cancel, Esc, backdrop click | Dialog closes; nothing opens |
| M11 | `mailto:` link | Not intercepted |
| M12 | Mail app's own UI (sidebar, inbox list, toolbar) | Not intercepted |
| M13 | Open a second email without reloading | Still intercepted |
| M14 | Link in an expanded older message in a thread | Intercepted |
| M15 | Turn protection off in popup | Links open normally right away, no reload |
| M16 | Turn it back on | Pausing resumes, no reload |
| M17 | Weekly counter | Goes up per dialog; resets on a new Monday (test by changing stored weekStart) |
| M18 | Dark mail theme | Dialog readable |
| M19 | Browser window 360 px wide | Dialog fits, buttons usable |
| M20 | Very long URL (500+ characters) | Wraps inside the dialog, no overflow |
| M21 | Link text containing `<b>` or `<script>` characters | Shown as plain text, never rendered |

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

| # | Case | Expected |
|---|---|---|
| M22 | Right-click a body link | Dialog, no native menu; Open → active tab |
| M23 | Shift + right-click a body link | Native menu, no dialog |
| M24 | Context-menu key / Shift+F10 on a focused body link | Dialog |
| M25 | Drag a body link to the tab bar | Nothing happens |
| M26 | Shift + click, then Open | Opens in a new window |
| M27 | In DevTools, rename every `a3s`/`ii gt` class on an open email, then change conversation | Badge `!` on the tab, popup shows the amber note; open inbox list → no false alarm |
| M28 | Tick "Always open links to example.com", Open | Opens; next click on any `*.example.com` link opens with no dialog and no count |
| M29 | Link to `docs.google.com` | No trust checkbox |
| M30 | Options page: remove a trusted site | Its links pause again, no reload |
| M31 | Options page: add `bit.ly` or `google.com` | Refused with a reason |
| M32 | "Turn off for 1 hour" | Links open normally; popup shows "Paused until …"; Resume restores pausing |
| M33 | Alt+Shift+L | Toggles protection; popup reflects it |
| M34 | Cancel, Esc, backdrop | `cancelled` goes up by 1 each |
| M35 | Open link | `cancelled` unchanged |
| M36 | Text `paypal.com`, href `https://example.com` | "Look closely", mismatch row, Cancel focused and primary, "Open anyway" |
| M37 | Link to `bit.ly/...` | Short-link info row; Paused badge (not "Look closely") |
| M38 | Proofpoint / Barracuda / Facebook wrapped link | Real site shown, redirect note shown |
| M39 | Link to `paypa1.com` style host (use a harmless test host you control, or a unit test only) | Look-alike row |
| M40 | Normal link to a site opened before | Looks exactly like Phase 1 |
| M41 | Several flags at 360 px wide | Dialog scrolls, buttons usable |
| M42 | Dark theme with flags | Readable |
| M43 | New site after the first 7 days (edit `installedAt`) | "You haven't opened this site" row; gone after opening it once |
| M44 | Options "Clear site history" | Row appears again for previously opened sites |
| M45 | Email from yourself | "From" row shows your name and address |
| M46 | Display name containing "PayPal" from a gmail.com address | `sender-brand` warn |
| M47 | Sender element missing (DevTools remove) | Dialog works, no From row, no error |
| M48 | Gmail open, then install the unpacked extension | Badge `!` on the Gmail tab; popup shows "isn't running in this Gmail tab yet" |
| M49 | Press "Refresh Gmail" in the popup | Tab reloads, badge clears, links pause |
| M50 | Gmail tab opened after install | No badge, no note |
| M51 | Gmail open, then "Reload" the extension in chrome://extensions, click a body link, press Open | Link still opens in a new tab; dialog says "LinkPause was updated. Refresh Gmail to finish." |
| M52 | Popup on a non-Gmail tab | No refresh note |
