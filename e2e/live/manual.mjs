// Manual testing in Chromium with the TEST Gmail account and the built extension:
// `npm run e2e:manual`. Same profile as the live tests (log in once with `npm run e2e:login`).
// The browser is a normal one you control by hand: no automation and no safety net, so
// "Open link" really opens sites. Use the test emails only.
//
// Close this window before running `npm run e2e:live`: one profile can't be open twice.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';

const profileDir =
  process.env.LINKPAUSE_E2E_PROFILE ?? path.join(os.homedir(), '.linkpause-e2e-profile');
const extensionDir =
  process.env.LINKPAUSE_EXT_DIR ??
  (process.platform === 'linux'
    ? '/mnt/c/Users/CTEscalo/Documents/Projects/linkpause/dist-chrome'
    : path.resolve('dist-chrome'));

if (!fs.existsSync(profileDir)) {
  console.error(`No test profile at ${profileDir}. Run "npm run e2e:login" first.`);
  process.exit(1);
}
if (!fs.existsSync(path.join(extensionDir, 'manifest.json'))) {
  console.error(`No built extension at ${extensionDir}. Run "npm run build" first.`);
  process.exit(1);
}

console.log(`\nChromium is opening with LinkPause loaded from:\n  ${extensionDir}`);
console.log(`and the test Gmail profile:\n  ${profileDir}\n`);
console.log('Close the window when you are done.\n');

const child = spawn(
  chromium.executablePath(),
  [
    `--user-data-dir=${profileDir}`,
    `--disable-extensions-except=${extensionDir}`,
    `--load-extension=${extensionDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    'https://mail.google.com/mail/u/0/#inbox',
  ],
  { stdio: 'ignore' },
);

child.on('exit', () => console.log('Window closed.'));
