# LinkPause (working name)

Browser extension that pauses every link or button clicked inside an email and shows where it really goes before opening.

- `SPEC.md`: what to build (Phase 1) and the backlog (Phases 2 and 3)
- `PLAN.md`: build order and checklist
- `DECISIONS.md`: decision log and mail-site DOM notes
- `GEMINI.md`: rules for the coding agent
- `docs/TEST_CASES.md`: unit and manual test cases
- `docs/PRIVACY_POLICY.md`, `docs/STORE_LISTING.md`: drafts for publishing

## Load it in Chrome while developing

1. `npm install`, then `npm run build`
2. Open `chrome://extensions`, turn on Developer mode
3. Click "Load unpacked" and pick the build output folder:
   - On Linux/WSL: `/mnt/c/Users/CTEscalo/Documents/Projects/linkpause/dist-chrome` (in the Windows file picker: `C:\Users\CTEscalo\Documents\Projects\linkpause\dist-chrome`)
   - On other OSes: `dist-chrome/`

To package for the Chrome Web Store, run `npm run zip`. It writes `linkpause-<version>-chrome.zip` inside the same output folder above.
