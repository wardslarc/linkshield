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

- [x] Light and dark mail themes, 360 px width check
- [x] Placeholder icons (16/32/48/128)
- [x] Review `docs/PRIVACY_POLICY.md` and `docs/STORE_LISTING.md` against the final behaviour
- [x] `npm run zip`; load the built zip unpacked and run all test cases once more
- [ ] Screenshots of the dialog and popup for the store listing

---

# Build plan: v1.1

Spec: `SPEC.md` → "v1.1". Build milestones in order. **Stop at the end of each milestone** so the owner can test in Gmail before you go on. Bump `package.json` version to `0.2.0` in Milestone E.

Testing: `npm test` + `npm run e2e` for every milestone; `npm run e2e:live` when Gmail selectors are touched (A: G4, D: G12). Harness is in `e2e/` (see `e2e/README.md`).

## Testing harness (done 2026-12-13)

- [x] Playwright + Chromium, fake Gmail fixture, Phase 1 e2e tests (M1–M3, M8, M10–M12, M15–M17, M21)
- [x] Live Gmail login + read-only smoke test (`npm run e2e:login`, `npm run e2e:live`)

## Milestone A: close the bypasses

- [x] G0 "Refresh Gmail" indicator: PING/READY, install/update badge on open Gmail tabs, popup note + Refresh button, cut-off script fallback for Open link
- [x] G1 right-click opens the dialog; Shift + right-click passes through
- [x] G2 block dragging body links
- [x] G3 Shift + click opens a new window after "Open link"
- [x] G4 selector health check: storage, tab badge, popup note; verify the "conversation open" rule on live Gmail and record it in `DECISIONS.md`
- [x] `CONTACT_EMAIL` in `config.ts`
- [x] Manual cases M22–M27 and M48–M52 pass (automated in `milestoneA.e2e.ts`; human checks for M23 native menu, M25 real drag, and M48 zip install)

## Milestone B: less friction

- [x] `src/lib/hostLists.ts` with `NON_TRUSTABLE_DOMAINS` and `SHORTENERS` (+ tests for lookups)
- [x] `src/lib/trust.ts`: normalise/validate a domain for the trusted list (+ tests)
- [x] G5 trusted sites: skip interception, dialog checkbox, options page, popup "Settings" link
- [x] G6 snooze (popup) and `Alt+Shift+L` command
- [x] G7 `cancelled` counter with migration of old stats (+ tests)
- [x] Manual cases M28–M35 pass (automated in `milestoneB.e2e.ts`; human check for real `Alt+Shift+L` keypress in Chrome)

## Milestone C: smarter dialog

- [x] G8 new unwrappers in `unwrap.ts` (+ tests; Proofpoint v2 only, v3 omitted and recorded in `DECISIONS.md`)
- [x] G9 `src/lib/flags.ts` (+ tests for every flag and for "no flags")
- [x] G10 `src/lib/brands.ts` and look-alike check (+ the required tests)
- [x] Dialog: flag list, "Look closely" state, Cancel primary when warned
- [x] G11 first-time-site note, `installedAt`, "Clear site history"
- [x] Manual cases M36–M44 pass (automated in `milestoneC.e2e.ts`; human visual checks for `test-results/M41-360px-flags.png` and `test-results/M42-dark-flags.png`)

## Milestone D: sender context

- [x] Verify Gmail sender selectors live; add to `selectors.ts`; record in `DECISIONS.md`
- [x] G12 "From" row and `sender-brand` flag (+ tests)
- [ ] ~~G13 link details disclosure~~ *(skipped for v0.2.0; backlog)*
- [x] Manual cases M45–M47 pass (automate where possible)

## Milestone E: release prep (Chrome v0.2.0)

- [x] Update `docs/PRIVACY_POLICY.md` with a new date: trusted sites (synced through the browser account), snooze setting, weekly checked/cancelled counts, hashed site history, install date, selector health status, sender name/address read at click time and never stored
- [x] Update `docs/STORE_LISTING.md` (description of the new features; permission justification for `host_permissions` and the keyboard shortcut) and the manifest description if needed
- [x] Version `0.2.0` in `package.json`; `npm run zip`
- [x] All automated suites pass on the final build: `npm run compile`, `npm test`, `npm run e2e`, `npm run e2e:live`
- [ ] Release checklist in `docs/RELEASE.md`: upload the zip, choose "publish manually after review", then the owner's human checks with `npm run e2e:manual` (see `e2e/README.md`) on the submitted build, then Publish

## After the Chrome release (separate updates, not part of v0.2.0)

Do not start these until the owner says so.

- [ ] Edge: `zip:edge` script (`wxt zip -b edge`); run the suites against an Edge build; owner submits to Edge Add-ons
- [ ] Firefox: `build:firefox`, `browser_specific_settings.gecko.id`, a Firefox test run of all cases
- [ ] Outlook on the web: wait for owner-supplied DOM; do not start without it
- [ ] G13 link details disclosure
- [ ] Proofpoint v3 unwrapping, once test vectors can be verified
