import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, firefox } from 'playwright';
import { PROJECT_ROOT } from './load-app.js';

const LAUNCHERS = { chromium, firefox };
export const BROWSER_NAMES = Object.freeze(Object.keys(LAUNCHERS));

/** Returns the file: URL of index.html at the project root, the way a user opens the app. */
export function indexPageUrl() {
  return pathToFileURL(path.join(PROJECT_ROOT, 'index.html')).href;
}

/** Starts a headless browser by name through the pinned Playwright library. */
export function launchBrowser(browserName) {
  const launcher = LAUNCHERS[browserName];
  if (!launcher) {
    throw new Error(`launchBrowser: unknown browser "${String(browserName)}"`);
  }
  return launcher.launch({ headless: true });
}
