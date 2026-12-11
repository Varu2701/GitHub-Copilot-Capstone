import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BROWSER_NAMES } from '../support/browser.js';
import { addTask, readStoredTasks, rowTitles, withAppPage } from '../support/app-page.js';

for (const browserName of BROWSER_NAMES) {
  test(`AC1 adds a task in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Buy bread');
      assert.deepEqual(await rowTitles(page), ['Buy bread']);
    });
  });

  test(`FR-1 adds Buy milk as pending and clears the input in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Buy milk');
      assert.equal(await page.locator('#task-list .task-status').first().textContent(), 'Pending');
      assert.equal(await page.inputValue('#new-task-title'), '');
    });
  });

  test(`FR-4 shows No tasks yet. for zero tasks in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      assert.equal(await page.locator('#task-list .empty').textContent(), 'No tasks yet.');
    });
  });

  test(`FR-4 shows one row for one task in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Walk the dog');
      assert.equal(await page.locator('#task-list li[data-task-id]').count(), 1);
      assert.equal(await page.locator('#task-list .empty').count(), 0);
    });
  });

  test(`FR-12 duplicate titles are separate rows in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Milk');
      await addTask(page, 'Milk');
      assert.equal(await page.locator('#task-list li[data-task-id]').count(), 2);
      const ids = await page.$$eval('#task-list li[data-task-id]', (nodes) =>
        nodes.map((node) => node.dataset.taskId),
      );
      assert.notEqual(ids[0], ids[1]);
    });
  });

  test(`FR-15 keeps creation order in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'First');
      await addTask(page, 'Second');
      await addTask(page, 'Third');
      assert.deepEqual(await rowTitles(page), ['First', 'Second', 'Third']);
    });
  });

  test(`FR-16 timestamps are stored and not shown in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Stamped');
      const [record] = (await readStoredTasks(page)).tasks;
      assert.equal(typeof record.createdAt, 'string');
      assert.equal(typeof record.updatedAt, 'string');
      const pageText = await page.locator('main').innerText();
      assert.doesNotMatch(pageText, /\d{4}-\d{2}-\d{2}/);
    });
  });
}
