# Build plan: Phase 1

Tick each box when its definition of done in `GEMINI.md` is met.

## Day 1: setup and pure logic

- [x] Scaffold WXT project with TypeScript (`npm create wxt@latest`), vanilla template, npm
- [x] Manifest: name, description, `storage` permission only, content-script matches from `SPEC.md`
- [x] Add Vitest; `npm test` script
- [x] `src/lib/unwrap.ts` + tests (F3)
- [x] `src/lib/domain.ts` with `tldts` + tests (F4)
- [x] `src/lib/config.ts` (privacy URL placeholder) and `src/lib/selectors.ts`

## Day 2–3: Gmail interception and dialog

- [x] Inspect live Gmail DOM; record message-body selectors in `selectors.ts` and `DECISIONS.md`
- [x] Content script: capture-phase click, auxclick and Enter handling (F1)
- [x] Shadow-DOM dialog with all content and buttons (F2)
- [x] Background service worker: open tab on message (active or background, next to current tab)
- [x] Copy link, Esc, backdrop click, focus trap
- [x] Pass Gmail cases in `docs/TEST_CASES.md`

## Day 4: popup and storage

- [x] Popup UI (F5)
- [x] `enabled` setting with live update in content script (F6)
- [x] Weekly counter with Monday reset (F6)

## Day 5: Outlook web (Moved to v1.1)

- [ ] Inspect Outlook DOM on outlook.live.com and outlook.office.com; add selectors *(Moved to v1.1)*
- [ ] Pass Outlook cases in `docs/TEST_CASES.md` *(Moved to v1.1)*

## Day 6–7: polish and store prep

- [ ] Light and dark mail themes, 360 px width check
- [ ] Placeholder icons (16/32/48/128)
- [ ] Review `docs/PRIVACY_POLICY.md` and `docs/STORE_LISTING.md` against the final behaviour
- [ ] `npm run zip`; load the built zip unpacked and run all test cases once more
- [ ] Screenshots of the dialog and popup for the store listing
