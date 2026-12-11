import { indexPageUrl, launchBrowser } from './browser.js';

export const VIEWPORT = Object.freeze({ width: 1280, height: 720 });
export const TASKS_KEY = 'simple-todo.tasks';

// Runs before any page script: records CSP violations and counts localStorage writes (NFR-2, NFR-13).
const PAGE_PROBE_SCRIPT = `
  window.__cspViolations = [];
  window.__storageWrites = 0;
  document.addEventListener('securitypolicyviolation', (event) => {
    window.__cspViolations.push(event.violatedDirective);
  });
  const originalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    window.__storageWrites += 1;
    return originalSetItem.call(this, key, value);
  };
`;

/** Opens index.html in a new page of the context and records console messages. */
export async function openAppPage(context) {
  const page = await context.newPage();
  const consoleMessages = [];
  page.on('console', (message) => consoleMessages.push({ type: message.type(), text: message.text() }));
  await page.addInitScript(PAGE_PROBE_SCRIPT);
  await page.goto(indexPageUrl(), { waitUntil: 'load' });
  return { page, consoleMessages };
}

/** Starts a browser, opens the app in a fresh context and runs the callback, then closes the browser. */
export async function withAppPage(browserName, run) {
  const browser = await launchBrowser(browserName);
  try {
    const context = await browser.newContext({ viewport: VIEWPORT });
    const opened = await openAppPage(context);
    await run({ context, ...opened });
  } finally {
    await browser.close();
  }
}

export async function addTask(page, title) {
  await page.fill('#new-task-title', title);
  await page.getByRole('button', { name: 'Add Task' }).click();
}

/** Returns the row <li> whose title is exactly the given text. */
export function rowByTitle(page, title) {
  return page
    .locator('#task-list li[data-task-id]')
    .filter({ has: page.locator('.task-title', { hasText: new RegExp(`^${escapeRegExp(title)}$`) }) });
}

export async function rowTitles(page) {
  return page.$$eval('#task-list li[data-task-id] .task-title', (nodes) =>
    nodes.map((node) => node.textContent),
  );
}

export async function reloadAppPage(page) {
  await page.reload({ waitUntil: 'load' });
}

/** Writes raw text to the app key and reloads, so the page loads that stored data. */
export async function seedStoredText(page, rawText) {
  await page.evaluate(
    ([key, text]) => window.localStorage.setItem(key, text),
    [TASKS_KEY, rawText],
  );
  await reloadAppPage(page);
}

export function seedEnvelope(records) {
  return JSON.stringify({ schemaVersion: 1, tasks: records });
}

/** Returns the raw stored text of the app key, or null when nothing is stored. */
export async function readStoredText(page) {
  return page.evaluate((key) => window.localStorage.getItem(key), TASKS_KEY);
}

export async function readStoredTasks(page) {
  const raw = await readStoredText(page);
  return raw === null ? null : JSON.parse(raw);
}

/**
 * Makes writes to the app key throw while enabled, without a reload (FR-14 tests).
 * The wrapper is installed once per page and only affects the app key.
 */
export async function setTaskWriteFailure(page, enabled) {
  await page.evaluate(
    ([key, on]) => {
      if (!window.__writeFailureInstalled) {
        window.__writeFailureInstalled = true;
        window.__failTaskWrites = false;
        const realSetItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function (storageKey, value) {
          if (storageKey === key && window.__failTaskWrites) {
            throw new Error('blocked');
          }
          return realSetItem.call(this, storageKey, value);
        };
      }
      window.__failTaskWrites = on;
    },
    [TASKS_KEY, enabled],
  );
}

export async function storageWriteCount(page) {
  return page.evaluate(() => window.__storageWrites);
}

export async function cspViolations(page) {
  return page.evaluate(() => window.__cspViolations);
}

/** Returns the info of the element that currently has focus. */
export async function activeElementInfo(page) {
  return page.evaluate(() => {
    const element = document.activeElement;
    return {
      id: element.id,
      type: element.type || '',
      ariaLabel: element.getAttribute('aria-label') || '',
      text: element.textContent.trim(),
      taskId: element.closest('li[data-task-id]')?.dataset.taskId ?? null,
    };
  });
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
