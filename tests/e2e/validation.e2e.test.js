import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BROWSER_NAMES } from '../support/browser.js';
import {
  addTask,
  rowByTitle,
  seedEnvelope,
  seedStoredText,
  storageWriteCount,
  withAppPage,
} from '../support/app-page.js';

const REQUIRED_MESSAGE = 'Task title is required.';
const NOT_FOUND_MESSAGE = 'Task title cannot be "Not Found".';
const TOO_LONG_MESSAGE = 'Task title must be 255 characters or fewer.';
const EDIT_INPUT_LABEL = 'Edit task title';
const VIEWPORT = { width: 1280, height: 720 };
const OVER_LENGTH_TITLE = 'a'.repeat(256);

function addMessage(page) {
  return page.locator('#add-task-form .message');
}

function editingRow(page) {
  return page.locator('#task-list li[data-task-id]').filter({ has: page.getByLabel(EDIT_INPUT_LABEL) });
}

function overLengthRecord() {
  return {
    id: 'fedcba9876543210fedcba9876543210',
    title: OVER_LENGTH_TITLE,
    completed: false,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  };
}

for (const browserName of BROWSER_NAMES) {
  test(`AC6 empty title shows the message in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, '');
      assert.equal(await addMessage(page).textContent(), REQUIRED_MESSAGE);
    });
  });

  test(`FR-2 spaces-only add is rejected in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, '   ');
      assert.equal(await addMessage(page).textContent(), REQUIRED_MESSAGE);
      assert.equal(await page.locator('#task-list .empty').count(), 1);
    });
  });

  test(`FR-2 tab and newline add is rejected in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, '\t');
      assert.equal(await addMessage(page).textContent(), REQUIRED_MESSAGE);
    });
  });

  test(`FR-2 Not Found add is rejected with the reserved message in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Not Found');
      assert.equal(await addMessage(page).textContent(), NOT_FOUND_MESSAGE);
      assert.equal(await page.locator('#task-list li[data-task-id]').count(), 0);
    });
  });

  test(`FR-2 not found in lower case is accepted in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'not found');
      assert.equal(await rowByTitle(page, 'not found').count(), 1);
    });
  });

  test(`FR-3 256 code points are rejected on add in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, OVER_LENGTH_TITLE);
      assert.equal(await addMessage(page).textContent(), TOO_LONG_MESSAGE);
      assert.equal(await page.locator('#task-list li[data-task-id]').count(), 0);
    });
  });

  test(`FR-3 255 code points are accepted in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'a'.repeat(255));
      assert.equal(await rowByTitle(page, 'a'.repeat(255)).count(), 1);
    });
  });

  test(`FR-3 over-length edit is rejected even when unchanged in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await seedStoredText(page, seedEnvelope([overLengthRecord()]));
      await rowByTitle(page, OVER_LENGTH_TITLE).getByRole('button', { name: 'Edit' }).click();
      await editingRow(page).getByRole('button', { name: 'Save' }).click();
      assert.equal(await editingRow(page).locator('.message').textContent(), TOO_LONG_MESSAGE);
    });
  });

  test(`FR-10 Not Found edit is rejected in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Buy milk');
      await rowByTitle(page, 'Buy milk').getByRole('button', { name: 'Edit' }).click();
      await editingRow(page).getByLabel(EDIT_INPUT_LABEL).fill('Not Found');
      await editingRow(page).getByRole('button', { name: 'Save' }).click();
      assert.equal(await editingRow(page).locator('.message').textContent(), NOT_FOUND_MESSAGE);
    });
  });

  test(`NFR-2 invalid add and edit make no storage write in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, 'Buy milk');
      await rowByTitle(page, 'Buy milk').getByRole('button', { name: 'Edit' }).click();
      const before = await storageWriteCount(page);
      await editingRow(page).getByLabel(EDIT_INPUT_LABEL).fill('   ');
      await editingRow(page).getByRole('button', { name: 'Save' }).click();
      await editingRow(page).getByRole('button', { name: 'Cancel' }).click();
      await addTask(page, '');
      assert.equal(await storageWriteCount(page), before);
    });
  });

  test(`NFR-7 message is visible in a 1280x720 viewport in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addTask(page, '');
      const message = addMessage(page);
      assert.equal(await message.isVisible(), true);
      const box = await message.boundingBox();
      assert.ok(box, 'message has a box');
      assert.ok(box.x >= 0 && box.x + box.width <= VIEWPORT.width);
      assert.ok(box.y >= 0 && box.y + box.height <= VIEWPORT.height);
    });
  });
}
