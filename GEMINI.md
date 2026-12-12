# Instructions for the coding agent

You are building **LinkPause** (working name), a browser extension that pauses every link or button clicked inside an email and shows where it really goes before anything opens.

Read these files before writing code, in this order:

1. `SPEC.md`: what to build and the acceptance criteria. This is the source of truth.
2. `PLAN.md`: the build order. Tick tasks off as you finish them.
3. `DECISIONS.md`: decisions already made. Do not reverse them without asking.
4. `docs/TEST_CASES.md`: the cases every build must pass.

## Scope

- Phase 1 is done. Build **v1.1** (`SPEC.md` → "v1.1"), one milestone at a time, in order. Stop after each milestone and report so the owner can test in Gmail.
- Phase 2 and Phase 3 in `SPEC.md` are a backlog for context. Do not build them.
- If something in the spec is unclear or seems wrong, stop and ask instead of guessing.

## Hard rules

- **Tech:** TypeScript, Manifest V3, built with WXT (https://wxt.dev). Package manager: npm.
- **Permissions:** only `storage`, plus content-script matches for the mail hosts listed in `SPEC.md`. The `commands` manifest key, `chrome.windows.create` and `chrome.action.setBadgeText` are allowed (no permission needed). Do not add `tabs`, `<all_urls>`, `scripting`, `webRequest`, `history` or any other permission without asking first.
- **No network calls.** No analytics, no telemetry, no fetch to any server, no remote code, no CDN scripts. Everything runs locally.
- **Never collect or store email content.** The only things stored are those listed in `SPEC.md` → "v1.1 storage summary". The sender name and address are read at click time and never stored.
- **Hints, never verdicts.** No message may call a link "safe"; no green checks.
- **Treat everything from the email page as untrusted.** Put link text and URLs into the DOM with `textContent` only. Never use `innerHTML` with values that came from the page.
- **Dialog UI lives in a Shadow DOM** so the mail page's CSS cannot change it and its CSS cannot leak out.
- Keep mail-site DOM selectors in one file (`src/lib/selectors.ts`) so they are easy to fix when Gmail or Outlook change their pages.
- Mail-site selectors you rely on (body, conversation-open check, sender) must be verified on live Gmail and recorded with the date in `DECISIONS.md`. If you cannot see live Gmail, stop and ask the owner for the HTML.
- Small, readable modules. Pure logic (URL unwrapping, domain splitting, flags, look-alikes, trust validation) goes in `src/lib/` with unit tests.

## Definition of done for each task

- `npm run build` succeeds with no TypeScript errors.
- `npm test` passes.
- `npm run e2e` passes (Playwright + Chromium, fake Gmail, no login). Every new manual case in `docs/TEST_CASES.md` that can run on the fake Gmail page gets an e2e test in `e2e/fixture/`, named with its case number (e.g. `M22: ...`). Add the links it needs to `e2e/fixtures/gmail.html`. See `e2e/README.md`.
- If the change touches Gmail selectors, also run `npm run e2e:live` (see "Live Gmail" below).
- The cases that cannot be automated are listed in your report for the owner to run by hand.
- `PLAN.md` is updated.

## Commands (once scaffolded)

- `npm run dev`: dev build with reload
- `npm run build`: production build into `/mnt/c/Users/CTEscalo/Documents/Projects/linkpause/dist-chrome` on Linux/WSL (`dist-chrome/` on other OSes)
- `npm run zip`: zip for Chrome Web Store upload (`linkpause-<version>-chrome.zip` in the same output folder above)
- `npm test`: unit tests (Vitest)
- `npm run e2e`: Playwright e2e tests on the fake Gmail page (builds first; `HEADED=1` to watch)
- `npm run e2e:live`: read-only smoke test on real Gmail in the owner's logged-in **test** account

## Live Gmail (test account)

- The owner logs in by hand with `npm run e2e:login`. Never type, store, print or ask for a password, and never automate sign-in.
- The session lives in `~/.linkpause-e2e-profile`. Never read its files, copy it into the repo, or print cookies or tokens.
- Live tests are **read-only**: open messages, click links inside message bodies, inspect the DOM, cancel the dialog. Never send, reply, forward, archive, delete, label, mark read/unread in bulk, or change Gmail settings.
- Only open emails whose subject is "LinkPause test" from the sender in `e2e/live-settings.json`. Do not read or summarise any other email.
- **Use Gmail only through the Playwright harness** (`liveTest` in `e2e/fixtures/extension.ts`), never with any other browser tool. Live tests must keep `guardLiveContext`, check links against `safeDomains` before clicking, and never press "Open link".
- Never loosen `guardLiveContext`, add entries to `safeDomains`, or edit `e2e/live-settings.json` without asking the owner.
- If a test email contains a link outside `safeDomains`, stop and tell the owner. It may be phishing.
- Use live Gmail to verify selectors (body, conversation-open check, sender) and record what you found in `DECISIONS.md`. If the session has expired, stop and ask the owner to run `npm run e2e:login`.
- Network rule for the extension itself is unchanged: the e2e harness may load Gmail, but the extension code must make no network calls.
