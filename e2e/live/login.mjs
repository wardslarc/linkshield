// One-time manual Gmail login for the live tests: `npm run e2e:login`.
//
// Google refuses sign-in in a browser controlled by automation ("This browser or app may
// not be secure"). So this starts the same Chromium that Playwright uses, but as a
// normal browser: no automation flags, no remote-debugging connection. Sign in by hand,
// then close the window. The live tests reuse the saved session in the same profile.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';

const profileDir =
  process.env.LINKPAUSE_E2E_PROFILE ?? path.join(os.homedir(), '.linkpause-e2e-profile');
fs.mkdirSync(profileDir, { recursive: true });

console.log(`\nA Chromium window will open. Sign in to the TEST Gmail account only.`);
console.log(`When the inbox has loaded, close the window. Profile: ${profileDir}\n`);

const child = spawn(
  chromium.executablePath(),
  [
    `--user-data-dir=${profileDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    'https://mail.google.com/mail/u/0/#inbox',
  ],
  { stdio: 'ignore' },
);

child.on('exit', () => {
  console.log('Window closed. Now run: npm run e2e:live');
});
