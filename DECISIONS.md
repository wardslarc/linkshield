# Decision log

Add new decisions at the bottom with the date. Do not delete old ones; mark them superseded.

| Date | Decision | Why |
|---|---|---|
| 2026-12-09 | Phase 1 pauses **every** link in an email body; no risk verdicts | Simplest useful version; the owner will use it daily and learn what is annoying before adding checks |
| 2026-12-09 | Core feature stays free; payment only for extra features (Phase 3 Family tier) | Free link-confirm extensions already exist, so the confirm feature alone cannot be sold |
| 2026-12-09 | WXT + TypeScript, Manifest V3 | One codebase for Chrome, Edge and later Firefox |
| 2026-12-09 | Only `storage` permission plus mail-host content scripts | Smaller install warning, easier store review, matches the no-data promise |
| 2026-12-09 | No network calls in Phase 1; shorteners are not expanded | No data leaves the device; nothing to pay for or host |
| 2026-12-09 | Open the unwrapped URL, not the mail provider's redirect | The user approved the real destination they saw |
| 2026-12-09 | No website in Phase 1; only a public privacy-policy page (on the owner's existing personal site or similar) | Store needs a privacy policy URL; a landing page waits until there are users |
| 2026-12-09 | Google Safe Browsing API not used; Phase 3 threat checks would use Web Risk API | Safe Browsing API is for non-commercial use only |
| 2026-12-09 | Ship v1 as Gmail-only (`https://mail.google.com/*`); move Outlook web support to v1.1 / Phase 2 | Faster path to shipping and testing v1 with a single minimal host permission; Outlook Safe Links unwrapping code and tests stay in place for forwarded emails and v1.1 |
| 2026-12-11 | Privacy policy URL is the GitHub file view of `docs/PRIVACY_POLICY.md` in the public repo; contact `linkpause@carlsdaleescalo.com` | No hosting setup; the page is live once `main` is pushed. Replaces the personal-site plan |
| 2026-12-13 | v1.1 adds hints in the dialog (red flags, look-alikes, sender check), still no verdicts; never call a link "safe" | Partially supersedes "no risk verdicts" from 2026-12-09. Offline hints add value without network calls; a "safe" label would be a promise we cannot keep |
| 2026-12-13 | Right-click on a body link shows the dialog; Shift + right-click keeps the native menu | Right-click → "Open in new tab" was a full bypass; Shift is a deliberate escape hatch for power users |
| 2026-12-13 | Trusted sites skip interception entirely, matched on registrable domain; shared-hosting domains (google.com, sharepoint.com, etc.) and shorteners cannot be trusted | Pausing every link causes users to switch the extension off; trusting google.com would also trust phishing on Google Forms/Sites |
| 2026-12-13 | When any warning is shown, Cancel becomes the primary button and gets focus | The fastest key press should be the safe one when something looks wrong |
| 2026-12-13 | "First time opening this site" stores SHA-256 hashes of registrable domains locally, capped at 5000, hidden for the first 7 days | Useful signal without a readable browsing list on disk |
| 2026-12-13 | Selector health check: prefer a missed alarm over a false alarm | False "broken" warnings would teach users to ignore the badge |
| 2026-12-13 | Still no network calls in v1.1; shortener expansion and Web Risk stay out | "Nothing leaves the device" is the strongest selling point |
| 2026-12-13 | Already-open Gmail tabs after install/update get a badge and a popup "Refresh Gmail" button, not automatic script injection | Injection would need the `scripting` permission; a visible prompt needs no new permission. Never reload Gmail without the user pressing the button (unsent drafts) |
| 2026-12-13 | Manifest declares `host_permissions: ["https://mail.google.com/*"]` (G0) | Same host the content script already runs on, so the install warning does not change; makes `tabs.query` by URL and Gmail tab URLs available for the refresh indicator. Added by the coding agent; approved by the owner after the fact |
| 2026-12-13 | Ship Proofpoint v2 unwrapping only in v1.1; omit Proofpoint v3 | Could not verify full Proofpoint v3 decoder edge cases and test vectors directly from Proofpoint's published open-source decoder; shipping v2 only avoids silent mis-decoding |
| 2026-12-13 | Ship Chrome v0.2.0 after Milestone D + release prep; Edge, Firefox, Outlook, G13 and Proofpoint v3 become later updates. Upload with "publish manually after review" and run the human checks on the submitted build before publishing | Gets the main features to users sooner; each later item needs its own testing round. Human checks happen before users get the update, not after |
| 2026-12-13 | `sender-brand` only fires for company-style display names (brand alone, or brand + service words like Support/Team/Billing); names that are also first names or common words (Maya, Apple, Chase, Amazon, Grab, UPS, Steam, Adobe, X) never fire on the bare name | The first version flagged friends named Maya or Apple and businesses like "Steam Cleaning PH"; false warnings on personal mail would teach users to ignore warnings |

## Mail site DOM notes

Record the selectors used for message bodies, the date checked, and anything odd (for example how Gmail handles clicks).

- Gmail (2026-12-09): Primary selector `div.a3s`, fallback `div.ii.gt`. HTML button links can have `<a>` wrapping a `<table>`, so the link is detected by walking up from the click target (`composedPath()`). Gmail's own "Unsubscribe" link in the message header is outside `div.a3s` / `div.ii.gt` and is not intercepted. Note: Gmail class names (`a3s`, `ii`, `gt`) are minified and may change over time. Expanded older messages in threads use the same body containers; confirmed by manual test M14 on 2026-12-11.
- Gmail conversation-open check (2026-12-13): Verified on live Gmail via `npm run e2e:live`. List/search hashes (`#search/...`) do not end with `/^[A-Za-z0-9]{16,}$/`; opening a conversation updates the hash to end with a 16+ char alphanumeric ID and renders `[role="main"]` containing `div.a3s` / `div.ii.gt`.
- Gmail sender selectors (2026-12-13): Verified on live Gmail via `npm run e2e:live`. Each message in a thread is wrapped in `div.adn`, and its sender element is `span.gD[email]` with `email` and `name` attributes. Reading from `anchor.closest('div.adn')` ensures the dialog shows the clicked link's own message sender.
- Outlook: _moved to v1.1_
