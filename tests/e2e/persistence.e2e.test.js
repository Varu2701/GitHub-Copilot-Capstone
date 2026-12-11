import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BROWSER_NAMES } from '../support/browser.js';
import {
  addTask,
  openAppPage,
  readStoredTasks,
  reloadAppPage,
  rowByTitle,
  rowTitles,
  seedEnvelope,
  seedStoredText,
  withAppPage,
} from '../support/app-page.js';

const RELOAD_CYCLES = 100;

async function completeRow(page, title) {
  await rowByTitle(page, title).getByRole('checkbox').check();
}

async function deleteRow(page, title) {
  await rowByTitle(page, title).getByRole('button', { name: 'Delete' }).click();
}

for (const browserName of BROWSER_NAMES) {
  test(`AC2 shows saved tasks after reload in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Buy milk');
      await addTask(page, 'Call Sam');
      await reloadAppPage(page);
      assert.deepEqual(await rowTitles(page), ['Buy milk', 'Call Sam']);
    });
  });

  test(`FR-5 a task survives reopen in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ context, page }) => {
      await addTask(page, 'Buy milk');
      await completeRow(page, 'Buy milk');
      await page.close();

      const { page: reopened } = await openAppPage(context);
      assert.deepEqual(await rowTitles(reopened), ['Buy milk']);
      assert.equal(await rowByTitle(reopened, 'Buy milk').getByRole('checkbox').isChecked(), true);
    });
  });

  test(`FR-5 a deleted task stays deleted after reopen in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ context, page }) => {
      await addTask(page, 'Buy milk');
      await addTask(page, 'Call Sam');
      await deleteRow(page, 'Buy milk');
      await page.close();

      const { page: reopened } = await openAppPage(context);
      assert.deepEqual(await rowTitles(reopened), ['Call Sam']);
    });
  });

  test(`NFR-4 100 reload cycles lose no task in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      const titles = ['Buy milk', 'Call Sam', 'Pay rent'];
      for (const title of titles) {
        await addTask(page, title);
      }
      for (let cycle = 0; cycle < RELOAD_CYCLES; cycle += 1) {
        await reloadAppPage(page);
        assert.deepEqual(await rowTitles(page), titles, `cycle ${cycle + 1}`);
      }
    });
  });

  test(`NFR-4 page closed during a write leaves the full old or the full new list in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ context, page }) => {
      await seedStoredText(
        page,
        seedEnvelope([
          { id: '0'.repeat(31) + '1', title: 'One', completed: false, createdAt: '2024-01-01T00:00:00.000Z', updatedAt: '2024-01-01T00:00:00.000Z' },
          { id: '0'.repeat(31) + '2', title: 'Two', completed: false, createdAt: '2024-01-01T00:00:00.000Z', updatedAt: '2024-01-01T00:00:00.000Z' },
          { id: '0'.repeat(31) + '3', title: 'Three', completed: false, createdAt: '2024-01-01T00:00:00.000Z', updatedAt: '2024-01-01T00:00:00.000Z' },
        ]),
      );
      // Start the add and close the page without waiting for the click to finish.
      await page.fill('#new-task-title', 'Four');
      const clicking = page.getByRole('button', { name: 'Add Task' }).click().catch(() => {});
      await Promise.all([clicking, page.close()]);

      // localStorage writes are synchronous: the stored text is the old list or the new list, never partial.
      const { page: reopened } = await openAppPage(context);
      const stored = await readStoredTasks(reopened);
      assert.equal(stored.schemaVersion, 1);
      assert.ok([3, 4].includes(stored.tasks.length), `unexpected length ${stored.tasks.length}`);
      assert.ok(stored.tasks.every((task) => typeof task.title === 'string' && task.title.length > 0));
    });
  });

  test(`FR-5 second page keeps the first page change in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ context, page: firstPage }) => {
      // The second page loads before the first page's change, so its in-memory list is stale.
      const { page: secondPage } = await openAppPage(context);
      await addTask(firstPage, 'From first page');
      await addTask(secondPage, 'From second page');

      await reloadAppPage(secondPage);
      assert.deepEqual(await rowTitles(secondPage), ['From first page', 'From second page']);
      const stored = await readStoredTasks(secondPage);
      assert.deepEqual(
        stored.tasks.map((task) => task.title),
        ['From first page', 'From second page'],
      );
    });
  });
}
