export default defineContentScript({
  matches: [
    'https://mail.google.com/*',
    'https://outlook.live.com/*',
    'https://outlook.office.com/*',
    'https://outlook.office365.com/*',
  ],
  main() {
    // Phase 1 click interception will be implemented on Day 2-3.
  },
});
