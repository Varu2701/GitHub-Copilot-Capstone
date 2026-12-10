import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BROWSER_NAMES } from '../support/browser.js';
import {
  addTask,
  cspViolations,
  openAppPage,
  rowTitles,
  withAppPage,
} from '../support/app-page.js';

const STYLED_ELEMENT_SELECTOR = 'main';
const EXPECTED_MAX_WIDTH = '640px';

for (const browserName of BROWSER_NAMES) {
  test(`NFR-13 page opens from a file URL and the list renders in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page, consoleMessages }) => {
      const namespaceType = await page.evaluate(() => typeof window.SimpleTodo);
      const maxWidth = await page.evaluate(
        (selector) => window.getComputedStyle(document.querySelector(selector)).maxWidth,
        STYLED_ELEMENT_SELECTOR,
      );
      assert.equal(namespaceType, 'object');
      assert.equal(maxWidth, EXPECTED_MAX_WIDTH);
      assert.equal(await page.locator('#task-list .empty').textContent(), 'No tasks yet.');
      assert.deepEqual(consoleMessages.filter((message) => message.type === 'error'), []);
    });
  });

  test(`NFR-10 launch passes in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      assert.equal(await page.title(), 'Simple To-Do');
      assert.deepEqual(await cspViolations(page), []);
    });
  });

  test(`NFR-13 CSP smoke test runs in every e2e run in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'CSP check');
      assert.deepEqual(await cspViolations(page), []);
    });
  });

  test(`NFR-13 reopening the same file path shows saved tasks in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ context, page }) => {
      await addTask(page, 'Saved across opens');
      await page.close();
      const reopened = await openAppPage(context);
      assert.deepEqual(await rowTitles(reopened.page), ['Saved across opens']);
    });
  });

  test(`NFR-3 page writes no console output except reason codes in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page, consoleMessages }) => {
      await addTask(page, 'Quiet');
      await addTask(page, '');
      assert.deepEqual(consoleMessages, []);
    });
  });
}
