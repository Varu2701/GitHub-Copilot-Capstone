import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BROWSER_NAMES, launchBrowser } from '../support/browser.js';
import { readFixture } from '../support/fixtures.js';
import {
  addTask,
  openAppPage,
  readStoredTasks,
  readStoredText,
  rowByTitle,
  rowTitles,
  seedEnvelope,
  seedStoredText,
  setTaskWriteFailure,
  VIEWPORT,
  withAppPage,
} from '../support/app-page.js';

const SAVE_FAILED_MESSAGE = 'Unable to save the task. Please try again.';
const UNREADABLE_MESSAGE = 'Saved tasks could not be read.';
const EMPTY_MESSAGE = 'No tasks yet.';
const OLD_TIMESTAMP = '2024-01-01T00:00:00.000Z';

// Replaces the localStorage getter so that every read throws (DR-4). Runs before any page script.
const THROWING_GETTER_SCRIPT = `
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    get() { throw new Error('blocked'); },
  });
`;

function storedRecord(id, title, updatedAt = OLD_TIMESTAMP) {
  return { id, title, completed: false, createdAt: OLD_TIMESTAMP, updatedAt };
}

const BUY_MILK_ID = '0'.repeat(31) + '1';

async function seedBuyMilk(page) {
  await seedStoredText(page, seedEnvelope([storedRecord(BUY_MILK_ID, 'Buy milk')]));
}

function noticeText(page) {
  return page.locator('#notice-area').innerText();
}

function alertWith(page, text) {
  return page.locator('.message', { hasText: text });
}

async function startEdit(page, title) {
  await rowByTitle(page, title).getByRole('button', { name: 'Edit' }).click();
}

async function editingInput(page) {
  return page.getByLabel('Edit task title');
}

for (const browserName of BROWSER_NAMES) {
  test(`FR-14 failed add keeps the list and the input in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page, consoleMessages }) => {
      await seedBuyMilk(page);
      await setTaskWriteFailure(page, true);
      await page.fill('#new-task-title', 'Call Sam');
      await page.getByRole('button', { name: 'Add Task' }).click();

      assert.deepEqual(await rowTitles(page), ['Buy milk']);
      assert.equal(await page.inputValue('#new-task-title'), 'Call Sam');
      await alertWith(page, SAVE_FAILED_MESSAGE).waitFor();
      assert.ok(consoleMessages.some((message) => message.text === 'SAVE_FAILED'));
    });
  });

  test(`FR-14 failed edit keeps the old title and the draft in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await seedBuyMilk(page);
      await startEdit(page, 'Buy milk');
      await (await editingInput(page)).fill('Buy oat milk');
      await setTaskWriteFailure(page, true);
      await page.getByRole('button', { name: 'Save' }).click();

      assert.equal(await (await editingInput(page)).inputValue(), 'Buy oat milk');
      await alertWith(page, SAVE_FAILED_MESSAGE).waitFor();
      assert.equal((await readStoredTasks(page)).tasks[0].title, 'Buy milk');
    });
  });

  test(`FR-14 failed complete reverts the checkbox in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await seedBuyMilk(page);
      await setTaskWriteFailure(page, true);
      // A click, not check(): check() would fail because the checkbox is expected to revert.
      await rowByTitle(page, 'Buy milk').getByRole('checkbox').click();

      assert.equal(await rowByTitle(page, 'Buy milk').getByRole('checkbox').isChecked(), false);
      assert.equal(await noticeText(page), SAVE_FAILED_MESSAGE);
    });
  });

  test(`FR-11 failed delete keeps the task and shows an error in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await seedBuyMilk(page);
      await setTaskWriteFailure(page, true);
      await rowByTitle(page, 'Buy milk').getByRole('button', { name: 'Delete' }).click();

      assert.deepEqual(await rowTitles(page), ['Buy milk']);
      assert.equal(await noticeText(page), SAVE_FAILED_MESSAGE);
    });
  });

  test(`FR-14 retry after recovery adds once in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await setTaskWriteFailure(page, true);
      await addTask(page, 'Call Sam');
      await setTaskWriteFailure(page, false);
      await page.getByRole('button', { name: 'Add Task' }).click();

      assert.deepEqual(await rowTitles(page), ['Call Sam']);
      const stored = await readStoredTasks(page);
      assert.equal(stored.tasks.length, 1);
    });
  });

  test(`FR-16 failed edit leaves timestamps unchanged in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await seedBuyMilk(page);
      const before = (await readStoredTasks(page)).tasks[0];
      await startEdit(page, 'Buy milk');
      await (await editingInput(page)).fill('Buy oat milk');
      await setTaskWriteFailure(page, true);
      await page.getByRole('button', { name: 'Save' }).click();

      const after = (await readStoredTasks(page)).tasks[0];
      assert.equal(after.updatedAt, before.updatedAt);
      assert.equal(after.createdAt, before.createdAt);
    });
  });

  test(`NFR-4 rejected write changes no stored data in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await seedBuyMilk(page);
      const before = await readStoredText(page);
      await setTaskWriteFailure(page, true);
      await addTask(page, 'Call Sam');

      assert.equal(await readStoredText(page), before);
    });
  });

  test(`NFR-5 unreadable data shows the notice and an empty list in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await seedStoredText(page, readFixture('unreadable.json'));

      assert.equal(await noticeText(page), UNREADABLE_MESSAGE);
      assert.equal(await page.locator('#task-list .empty').innerText(), EMPTY_MESSAGE);
    });
  });

  test(`NFR-5 missing title shows Not Found in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await seedStoredText(page, readFixture('missing-title.json'));

      const titles = await rowTitles(page);
      assert.equal(titles.length, 5);
      assert.deepEqual(titles.slice(0, 4), ['Not Found', 'Not Found', 'Not Found', 'Not Found']);
      assert.equal(titles[4], 'Valid title');
    });
  });

  test(`NFR-5 over-length stored title is shown as stored in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await seedStoredText(page, readFixture('over-length-title.json'));

      const [shown] = await rowTitles(page);
      assert.equal(shown.length, 256);
      assert.equal(await noticeText(page), '');
    });
  });

  test(`NFR-5 throwing localStorage getter still starts the page in ${browserName}`, async () => {
    const browser = await launchBrowser(browserName);
    try {
      const context = await browser.newContext({ viewport: VIEWPORT });
      await context.addInitScript(THROWING_GETTER_SCRIPT);
      const { page } = await openAppPage(context);

      assert.equal(await noticeText(page), UNREADABLE_MESSAGE);
      assert.equal(await page.locator('#task-list .empty').innerText(), EMPTY_MESSAGE);
    } finally {
      await browser.close();
    }
  });

  test(`NFR-7 error is visible in a 1280×720 viewport in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await setTaskWriteFailure(page, true);
      await addTask(page, 'Call Sam');
      const box = await alertWith(page, SAVE_FAILED_MESSAGE).boundingBox();

      assert.ok(box, 'error message has no box');
      assert.ok(box.x >= 0 && box.y >= 0);
      assert.ok(box.x + box.width <= VIEWPORT.width);
      assert.ok(box.y + box.height <= VIEWPORT.height);
    });
  });
}
