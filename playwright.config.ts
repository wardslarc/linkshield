import { defineConfig } from '@playwright/test';

/**
 * End-to-end tests for LinkPause in Chromium.
 *
 * - `fixture` project (npm run e2e): serves a fake Gmail page at https://mail.google.com
 *   from e2e/fixtures/gmail.html. No account, no network; safe to run any time.
 * - `live` project (npm run e2e:live): real Gmail in a logged-in TEST account profile.
 *   Run `npm run e2e:login` once first. See e2e/README.md.
 *
 * Both load the built extension, so run `npm run build` first (the e2e scripts do).
 * Test files end in `.e2e.ts` so Vitest does not pick them up.
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30_000,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'fixture', testMatch: 'fixture/**/*.e2e.ts' },
    { name: 'live', testMatch: 'live/**/*.e2e.ts', timeout: 90_000 },
  ],
});
