import os from 'node:os';
import path from 'node:path';

/** Same output folder as wxt.config.ts. Override with LINKPAUSE_EXT_DIR. */
export const EXTENSION_DIR =
  process.env.LINKPAUSE_EXT_DIR ??
  (process.platform === 'linux'
    ? '/mnt/c/Users/CTEscalo/Documents/Projects/linkpause/dist-chrome'
    : path.resolve('dist-chrome'));

/**
 * Browser profile holding the logged-in TEST Gmail account. Lives outside the repo
 * so cookies can never be committed. Override with LINKPAUSE_E2E_PROFILE.
 */
export const LIVE_PROFILE_DIR =
  process.env.LINKPAUSE_E2E_PROFILE ?? path.join(os.homedir(), '.linkpause-e2e-profile');
