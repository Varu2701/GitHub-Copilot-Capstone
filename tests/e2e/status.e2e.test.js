import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BROWSER_NAMES } from '../support/browser.js';
import { addTask, rowByTitle, withAppPage } from '../support/app-page.js';
import { contrastRatio } from '../support/contrast.js';

const MIN_CONTRAST = 4.5;

async function statusColours(page, title) {
  return rowByTitle(page, title).locator('.task-status').evaluate((node) => {
    let background = 'rgb(255, 255, 255)';
    for (let current = node; current; current = current.parentElement) {
      const colour = getComputedStyle(current).backgroundColor;
      if (colour !== 'rgba(0, 0, 0, 0)' && colour !== 'transparent') {
        background = colour;
        break;
      }
    }
    return { foreground: getComputedStyle(node).color, background };
  });
}

for (const browserName of BROWSER_NAMES) {
  test(`AC3 completes a task in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Pay rent');
      await rowByTitle(page, 'Pay rent').getByRole('checkbox').check();
      assert.equal(await rowByTitle(page, 'Pay rent').getByRole('checkbox').isChecked(), true);
    });
  });

  test(`FR-6 shows Completed and Pending text in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Pay rent');
      const row = rowByTitle(page, 'Pay rent');
      assert.equal(await row.locator('.task-status').textContent(), 'Pending');
      await row.getByRole('checkbox').check();
      assert.equal(await row.locator('.task-status').textContent(), 'Completed');
    });
  });

  test(`FR-7 completing keeps the title in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Pay rent');
      await rowByTitle(page, 'Pay rent').getByRole('checkbox').check();
      assert.equal(await rowByTitle(page, 'Pay rent').locator('.task-title').textContent(), 'Pay rent');
    });
  });

  test(`FR-8 reopens a completed task in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Pay rent');
      const row = rowByTitle(page, 'Pay rent');
      await row.getByRole('checkbox').check();
      await row.getByRole('checkbox').uncheck();
      assert.equal(await row.locator('.task-status').textContent(), 'Pending');
      assert.equal(await row.getByRole('checkbox').isChecked(), false);
    });
  });

  test(`NFR-9 status label contrast is at least 4.5:1 in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Pay rent');
      const row = rowByTitle(page, 'Pay rent');
      const pending = await statusColours(page, 'Pay rent');
      assert.ok(contrastRatio(pending.foreground, pending.background) >= MIN_CONTRAST);
      await row.getByRole('checkbox').check();
      const completed = await statusColours(page, 'Pay rent');
      assert.ok(contrastRatio(completed.foreground, completed.background) >= MIN_CONTRAST);
    });
  });

  test(`NFR-9 label is in the DOM for every row in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'One');
      await addTask(page, 'Two');
      const rows = page.locator('#task-list li[data-task-id]');
      assert.equal(await rows.count(), 2);
      assert.equal(await page.locator('#task-list li[data-task-id] .task-status').count(), 2);
    });
  });
}
