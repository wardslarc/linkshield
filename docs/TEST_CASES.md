# Test cases

Send these to a test Gmail account and a test Outlook.com account as HTML emails. Use harmless destinations (your own sites, example.com, github.com). Never use real phishing links.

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

## Manual cases (each in Gmail, then Outlook)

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
