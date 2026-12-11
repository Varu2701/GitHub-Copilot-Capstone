import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BROWSER_NAMES } from '../support/browser.js';
import {
  addTask,
  reloadAppPage,
  rowByTitle,
  rowTitles,
  withAppPage,
} from '../support/app-page.js';

const IMAGE_PAYLOAD = '<img src=x onerror="window.__injected = 1">';
const LESS_THAN_TITLE = '<'.repeat(255);

// Counts elements added inside the list beyond the plain text of each title (FR-13, NFR-1).
async function injectedElementCount(page) {
  return page.evaluate(() => document.querySelectorAll('#task-list img, #task-list script, #task-list iframe, #task-list a').length);
}

async function titleHasNoChildElements(page, title) {
  return rowByTitle(page, title).locator('.task-title').evaluate((node) => node.children.length === 0);
}

// Every request made during a reload must be a file: URL of the app itself (NFR-3).
async function requestUrlsDuringReload(page) {
  const urls = [];
  const onRequest = (request) => urls.push(request.url());
  page.on('request', onRequest);
  await reloadAppPage(page);
  page.off('request', onRequest);
  return urls;
}

for (const browserName of BROWSER_NAMES) {
  test(`FR-13 Tom & Jerry is shown exactly in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Tom & Jerry');
      await reloadAppPage(page);
      assert.deepEqual(await rowTitles(page), ['Tom & Jerry']);
    });
  });

  test(`FR-13 img onerror text is literal and no script runs in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, IMAGE_PAYLOAD);
      await reloadAppPage(page);
      assert.deepEqual(await rowTitles(page), [IMAGE_PAYLOAD]);
      assert.equal(await titleHasNoChildElements(page, IMAGE_PAYLOAD), true);
      assert.equal(await page.evaluate(() => window.__injected), undefined);
    });
  });

  test(`FR-13 255 less-than characters render in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, LESS_THAN_TITLE);
      await reloadAppPage(page);
      const [shown] = await rowTitles(page);
      assert.equal(shown.length, 255);
      assert.equal(shown, LESS_THAN_TITLE);
    });
  });

  test(`NFR-1 no injected elements for FR-13 inputs in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, IMAGE_PAYLOAD);
      await addTask(page, 'Tom & Jerry');
      await addTask(page, LESS_THAN_TITLE);
      await reloadAppPage(page);
      assert.equal(await injectedElementCount(page), 0);
      assert.equal(await titleHasNoChildElements(page, 'Tom & Jerry'), true);
    });
  });

  test(`NFR-3 no request other than the page's own file: files in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, IMAGE_PAYLOAD);
      // Firefox may not report the top-level reload as a request event, so an empty list is allowed.
      const urls = await requestUrlsDuringReload(page);
      for (const url of urls) {
        assert.ok(url.startsWith('file:'), `non-file request: ${url}`);
      }
    });
  });
}
