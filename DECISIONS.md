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

## Mail site DOM notes

Record the selectors used for message bodies, the date checked, and anything odd (for example how Gmail handles clicks).

- Gmail: _to be filled in after inspection_
- Outlook: _to be filled in after inspection_
