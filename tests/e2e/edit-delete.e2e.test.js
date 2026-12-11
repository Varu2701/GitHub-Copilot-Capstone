import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BROWSER_NAMES } from '../support/browser.js';
import {
  activeElementInfo,
  addTask,
  readStoredTasks,
  reloadAppPage,
  rowByTitle,
  seedEnvelope,
  seedStoredText,
  TASKS_KEY,
  withAppPage,
} from '../support/app-page.js';

const EDIT_INPUT_LABEL = 'Edit task title';
const NOT_FOUND_MESSAGE = 'Task title cannot be "Not Found".';
const REQUIRED_MESSAGE = 'Task title is required.';
const SAVE_FAILED_MESSAGE = 'Unable to save the task. Please try again.';

// Makes writes to the tasks key throw while the sessionStorage flag is set (it survives the reload).
const FAIL_FLAG_KEY = 'simple-todo.test.fail-task-writes';
const FAIL_TASK_WRITES_SCRIPT = `
  const realSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    if (key === 'simple-todo.tasks' && sessionStorage.getItem('${FAIL_FLAG_KEY}') === '1') {
      throw new Error('blocked');
    }
    return realSetItem.call(this, key, value);
  };
`;

function nullIdRecord() {
  return {
    id: null,
    title: 'No id',
    completed: false,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  };
}

function editingRow(page) {
  return page.locator('#task-list li[data-task-id]').filter({ has: page.getByLabel(EDIT_INPUT_LABEL) });
}

async function startEdit(page, title) {
  await rowByTitle(page, title).getByRole('button', { name: 'Edit' }).click();
}

async function taskIdOf(row) {
  return row.getAttribute('data-task-id');
}

for (const browserName of BROWSER_NAMES) {
  test(`AC4 edits a title and saves in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Buy milk');
      await startEdit(page, 'Buy milk');
      await editingRow(page).getByLabel(EDIT_INPUT_LABEL).fill('Buy oat milk');
      await editingRow(page).getByRole('button', { name: 'Save' }).click();
      assert.equal(await rowByTitle(page, 'Buy oat milk').count(), 1);
    });
  });

  test(`FR-9 cancel discards the change in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Buy milk');
      await startEdit(page, 'Buy milk');
      await editingRow(page).getByLabel(EDIT_INPUT_LABEL).fill('Changed');
      await editingRow(page).getByRole('button', { name: 'Cancel' }).click();
      assert.equal(await rowByTitle(page, 'Buy milk').count(), 1);
      assert.equal(await page.getByLabel(EDIT_INPUT_LABEL).count(), 0);
    });
  });

  test(`FR-9 saved title shows and status is unchanged in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Buy milk');
      await rowByTitle(page, 'Buy milk').getByRole('checkbox').check();
      await startEdit(page, 'Buy milk');
      await editingRow(page).getByLabel(EDIT_INPUT_LABEL).fill('Buy oat milk');
      await editingRow(page).getByRole('button', { name: 'Save' }).click();
      const row = rowByTitle(page, 'Buy oat milk');
      assert.equal(await row.locator('.task-status').textContent(), 'Completed');
    });
  });

  test(`FR-10 empty edit shows the message and keeps the title in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Buy milk');
      await startEdit(page, 'Buy milk');
      await editingRow(page).getByLabel(EDIT_INPUT_LABEL).fill('   ');
      await editingRow(page).getByRole('button', { name: 'Save' }).click();
      assert.equal(await editingRow(page).locator('.message').textContent(), REQUIRED_MESSAGE);
      await editingRow(page).getByRole('button', { name: 'Cancel' }).click();
      assert.equal(await rowByTitle(page, 'Buy milk').count(), 1);
    });
  });

  test(`FR-10 edit to Not Found is rejected in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Buy milk');
      await startEdit(page, 'Buy milk');
      await editingRow(page).getByLabel(EDIT_INPUT_LABEL).fill('Not Found');
      await editingRow(page).getByRole('button', { name: 'Save' }).click();
      assert.equal(await editingRow(page).locator('.message').textContent(), NOT_FOUND_MESSAGE);
    });
  });

  test(`AC5 deletes without a confirmation step in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      let dialogs = 0;
      page.on('dialog', async (dialog) => {
        dialogs += 1;
        await dialog.dismiss();
      });
      await addTask(page, 'Buy milk');
      await rowByTitle(page, 'Buy milk').getByRole('button', { name: 'Delete' }).click();
      assert.equal(await rowByTitle(page, 'Buy milk').count(), 0);
      assert.equal(dialogs, 0);
    });
  });

  test(`FR-11 deleting the last task shows No tasks yet. in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Buy milk');
      await rowByTitle(page, 'Buy milk').getByRole('button', { name: 'Delete' }).click();
      assert.equal(await page.locator('#task-list .empty').textContent(), 'No tasks yet.');
    });
  });

  test(`FR-11 delete moves focus to the next row checkbox in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'First');
      await addTask(page, 'Second');
      const secondId = await taskIdOf(rowByTitle(page, 'Second'));
      await rowByTitle(page, 'First').getByRole('button', { name: 'Delete' }).click();
      const focused = await activeElementInfo(page);
      assert.equal(focused.type, 'checkbox');
      assert.equal(focused.taskId, secondId);
    });
  });

  test(`FR-11 a Not Found row opens edit with an empty input in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      const record = {
        id: '0123456789abcdef0123456789abcdef',
        title: null,
        completed: false,
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
      };
      await seedStoredText(page, seedEnvelope([record]));
      assert.equal(await rowByTitle(page, 'Not Found').count(), 1);
      await rowByTitle(page, 'Not Found').getByRole('button', { name: 'Edit' }).click();
      assert.equal(await editingRow(page).getByLabel(EDIT_INPUT_LABEL).inputValue(), '');
    });
  });

  test(`FR-16 a failed repair write shows the notice and no row controls in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page, consoleMessages }) => {
      await page.addInitScript(FAIL_TASK_WRITES_SCRIPT);
      // Seed without a reload, so the repair write is only attempted by the reload below.
      await page.evaluate(
        ([key, text]) => window.localStorage.setItem(key, text),
        [TASKS_KEY, seedEnvelope([nullIdRecord()])],
      );
      await page.evaluate((flagKey) => window.sessionStorage.setItem(flagKey, '1'), FAIL_FLAG_KEY);
      await reloadAppPage(page);
      assert.equal((await readStoredTasks(page)).tasks[0].id, null);
      assert.equal(await page.locator('#notice-area .message').textContent(), SAVE_FAILED_MESSAGE);
      assert.equal(await page.locator('#task-list .task-title').textContent(), 'No id');
      assert.equal(await page.locator('#task-list [data-task-id]').count(), 0);
      assert.equal(await page.locator('#task-list button').count(), 0);
      assert.deepEqual(
        consoleMessages.filter((message) => message.type === 'error').map((message) => message.text),
        ['SAVE_FAILED'],
      );
    });
  });
}
