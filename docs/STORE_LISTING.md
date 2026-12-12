# Chrome Web Store listing (draft)

**Name:** LinkPause (working name)

**Short description (max 132 characters):**
See where email links really go before they open. Every link and button in Gmail waits for your OK.

**Category:** Privacy and security

**Description:**

Phishing works because clicking is fast. LinkPause adds a pause.

When you click or right-click a link or button in an email, it doesn't open straight away. A small window shows you:
- the real website it goes to, with the main domain in large text
- the full address and what the email showed the link as
- who the email says it is from
- offline hints when something looks odd—such as a mismatched link address, a look-alike brand domain, a sender-name mismatch, a link shortener, or a site you haven't opened before

Then you choose: Open link, Copy link, or Cancel.

Built to fit your routine:
- Unwraps common email redirect links (Google, Proofpoint v2, Barracuda, Facebook, LinkedIn, Slack, YouTube) so you see the real site.
- Trusted sites: skip the pause for domains you choose to trust (managed in Settings).
- Quick pause: turn LinkPause off for 1 hour from the toolbar popup, or toggle it with `Alt+Shift+L`.

Works with Gmail on the web. LinkPause gives offline hints to help you check links before opening—it cannot detect every bad link or guarantee a site is safe.

Private by design: LinkPause collects nothing, sends nothing and makes no network requests. Everything happens in your browser.

**Single purpose (privacy tab):**
Shows the real destination of links clicked inside Gmail and asks for confirmation before opening them.

**Permission justifications:**
- Host access to `https://mail.google.com/*`: needed to detect clicks on links inside Gmail messages, show the confirmation dialog, check whether already-open Gmail tabs need a refresh after install or update, and warn if Gmail's layout changes.
- `storage`: saves your on/off setting, snooze time, and trusted sites (synced through your browser account), plus weekly link counts, hashed site history, install date, and layout health status on your device.
- Keyboard shortcut (`Alt+Shift+L` / `commands`): lets you turn LinkPause on or off quickly from the keyboard.

**Data usage:** No user data collected.

**Screenshots needed:** dialog on a sample email (light), dialog (dark), dialog with warning hints, popup.
