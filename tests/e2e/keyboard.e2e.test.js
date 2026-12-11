import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BROWSER_NAMES } from '../support/browser.js';
import {
  activeElementInfo,
  cspViolations,
  rowByTitle,
  rowTitles,
  withAppPage,
} from '../support/app-page.js';

const MAX_TAB_PRESSES = 20;

function matchesTarget(info, target) {
  return Object.entries(target).every(([key, value]) => info[key] === value);
}

// Presses Tab until the focused element matches every property of the target (keyboard only).
async function tabUntil(page, target) {
  for (let press = 0; press < MAX_TAB_PRESSES; press += 1) {
    if (matchesTarget(await activeElementInfo(page), target)) {
      return;
    }
    await page.keyboard.press('Tab');
  }
  assert.fail(`focus did not reach ${JSON.stringify(target)}`);
}

async function taskIdOf(page, title) {
  return rowByTitle(page, title).getAttribute('data-task-id');
}

async function addByKeyboard(page, title) {
  await page.focus('#new-task-title');
  await page.keyboard.type(title);
  await page.keyboard.press('Enter');
}

for (const browserName of BROWSER_NAMES) {
  test(`NFR-8 add, edit, save, cancel, complete and delete work by keyboard in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addByKeyboard(page, 'Buy milk');
      const taskId = await taskIdOf(page, 'Buy milk');

      await tabUntil(page, { type: 'checkbox', taskId });
      await page.keyboard.press('Space');
      assert.equal(await rowByTitle(page, 'Buy milk').getByRole('checkbox').isChecked(), true);

      await tabUntil(page, { text: 'Edit', taskId });
      await page.keyboard.press('Enter');
      await page.keyboard.press('Control+A');
      await page.keyboard.type('Buy oat milk');
      await page.keyboard.press('Enter');
      assert.deepEqual(await rowTitles(page), ['Buy oat milk']);

      await tabUntil(page, { text: 'Edit', taskId });
      await page.keyboard.press('Enter');
      await page.keyboard.press('Control+A');
      await page.keyboard.type('Changed my mind');
      await tabUntil(page, { text: 'Cancel', taskId });
      await page.keyboard.press('Enter');
      assert.deepEqual(await rowTitles(page), ['Buy oat milk']);

      await tabUntil(page, { text: 'Delete', taskId });
      await page.keyboard.press('Enter');
      assert.deepEqual(await rowTitles(page), []);
    });
  });

  test(`NFR-8 Enter in the add form adds the task with no CSP error in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page, consoleMessages }) => {
      await addByKeyboard(page, 'Call Sam');

      assert.deepEqual(await rowTitles(page), ['Call Sam']);
      assert.deepEqual(await cspViolations(page), []);
      assert.equal(consoleMessages.filter((message) => message.type === 'error').length, 0);
    });
  });

  test(`NFR-8 focus after each action follows architecture.md §5.3 in ${browserName}`, async () => {
    await withAppPage(browserName, async ({ page }) => {
      await addByKeyboard(page, 'Buy milk');
      assert.equal((await activeElementInfo(page)).id, 'new-task-title');

      await addByKeyboard(page, 'Call Sam');
      const buyMilkId = await taskIdOf(page, 'Buy milk');
      const callSamId = await taskIdOf(page, 'Call Sam');

      await tabUntil(page, { type: 'checkbox', taskId: buyMilkId });
      await page.keyboard.press('Space');
      assert.equal((await activeElementInfo(page)).taskId, buyMilkId);
      assert.equal((await activeElementInfo(page)).type, 'checkbox');

      await tabUntil(page, { text: 'Edit', taskId: buyMilkId });
      await page.keyboard.press('Enter');
      assert.equal((await activeElementInfo(page)).ariaLabel, 'Edit task title');

      await page.keyboard.press('Enter');
      assert.equal((await activeElementInfo(page)).text, 'Edit');
      assert.equal((await activeElementInfo(page)).taskId, buyMilkId);

      await tabUntil(page, { text: 'Delete', taskId: buyMilkId });
      await page.keyboard.press('Enter');
      const afterDelete = await activeElementInfo(page);
      assert.equal(afterDelete.taskId, callSamId);
      assert.equal(afterDelete.type, 'checkbox');
    });
  });
}
