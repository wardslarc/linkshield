# Release checklist: Chrome v0.2.0

0. **Build the release zip last**
   - Run `npm run release` after all tests pass. It builds the zip and copies it to `C:\Users\CTEscalo\Documents\Projects\linkpause\releases\`.
   - Upload the copy in `releases\`. The one in `dist-chrome\` is deleted by every build or test run.

1. **Upload for review (manual publish)**
   - Upload `releases\linkpause-0.2.0-chrome.zip` in the Chrome Web Store Developer Dashboard.
   - Select **Publish manually after review** (do not auto-publish).

2. **Run human checks while in review**
   - Run `npm run e2e:manual` and complete the human checks in `e2e/README.md`:
     - **M23**: Shift + right-click shows the native Chrome menu.
     - **M25**: Dragging a body link to the tab bar does nothing.
     - **M33**: Pressing `Alt+Shift+L` in Chrome toggles LinkPause.
     - **M48**: Installing/updating the unpacked zip with a Gmail tab already open shows the `!` badge and "Refresh Gmail" popup note.
     - Final check: unzip `releases\linkpause-0.2.0-chrome.zip` to a folder, then in `chrome://extensions` use "Load unpacked" on that folder and click a few test links.

3. **Publish**
   - Once the store review is approved and all human checks pass, click **Publish** in the Developer Dashboard.

4. **Post-publish smoke check**
   - Install LinkPause from the Chrome Web Store once in normal Chrome and click one test link in Gmail to confirm it pauses and opens as expected.
