# Instructions for the coding agent

You are building **LinkPause** (working name), a browser extension that pauses every link or button clicked inside an email and shows where it really goes before anything opens.

Read these files before writing code, in this order:

1. `SPEC.md`: what to build and the acceptance criteria. This is the source of truth.
2. `PLAN.md`: the build order. Tick tasks off as you finish them.
3. `DECISIONS.md`: decisions already made. Do not reverse them without asking.
4. `docs/TEST_CASES.md`: the cases every build must pass.

## Scope

- Build **Phase 1 only**. Phase 2 and Phase 3 in `SPEC.md` are a backlog for context. Do not build them.
- If something in the spec is unclear or seems wrong, stop and ask instead of guessing.

## Hard rules

- **Tech:** TypeScript, Manifest V3, built with WXT (https://wxt.dev). Package manager: npm.
- **Permissions:** only `storage`, plus content-script matches for the mail hosts listed in `SPEC.md`. Do not add `tabs`, `<all_urls>`, `scripting`, `webRequest`, `history` or any other permission without asking first.
- **No network calls.** No analytics, no telemetry, no fetch to any server, no remote code, no CDN scripts. Everything runs locally.
- **Never collect or store email content.** The only things stored are the on/off setting and a weekly counter.
- **Treat everything from the email page as untrusted.** Put link text and URLs into the DOM with `textContent` only. Never use `innerHTML` with values that came from the page.
- **Dialog UI lives in a Shadow DOM** so the mail page's CSS cannot change it and its CSS cannot leak out.
- Keep mail-site DOM selectors in one file (`src/lib/selectors.ts`) so they are easy to fix when Gmail or Outlook change their pages.
- Small, readable modules. Pure logic (URL unwrapping, domain splitting) goes in `src/lib/` with unit tests.

## Definition of done for each task

- `npm run build` succeeds with no TypeScript errors.
- `npm test` passes.
- The relevant cases in `docs/TEST_CASES.md` pass when loaded unpacked in Chrome.
- `PLAN.md` is updated.

## Commands (once scaffolded)

- `npm run dev`: dev build with reload
- `npm run build`: production build into `/mnt/c/Users/CTEscalo/Documents/Projects/linkpause/dist-chrome` on Linux/WSL (`dist-chrome/` on other OSes)
- `npm run zip`: zip for Chrome Web Store upload (`linkpause-<version>-chrome.zip` in the same output folder above)
- `npm test`: unit tests (Vitest)
