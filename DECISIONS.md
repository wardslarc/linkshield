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

## Mail site DOM notes

Record the selectors used for message bodies, the date checked, and anything odd (for example how Gmail handles clicks).

- Gmail (2026-12-09): Primary selector `div.a3s`, fallback `div.ii.gt`. HTML button links can have `<a>` wrapping a `<table>`, so the link is detected by walking up from the click target (`composedPath()`). Gmail's own "Unsubscribe" link in the message header is outside `div.a3s` / `div.ii.gt` and is not intercepted. Note: Gmail class names (`a3s`, `ii`, `gt`) are minified and may change over time. Expanded older messages in threads use the same body containers; confirmed by manual test M14 on 2026-12-11.
- Outlook: _moved to v1.1_
