import { test } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import { BROWSER_NAMES, launchBrowser } from '../support/browser.js';
import { readFixture } from '../support/fixtures.js';
import {
  openAppPage,
  seedEnvelope,
  seedStoredText,
  VIEWPORT,
} from '../support/app-page.js';

// Method: architecture.md section 9.4 (NFR-6, Q-5).
const BASELINE_TASK_COUNT = 10;
const TARGET_TASK_COUNT = 10;
const LARGE_FIXTURE = 'tasks-1000.json';
const WARM_UP_ACTIONS = 3;
const ADD_COUNT = 20;
const STATUS_COUNT = 10;
const RENAME_COUNT = 10;
const DELETE_COUNT = 10;
const RELATIVE_LIMIT = 2.0;
const FLOOR_MS = 5;
const BROWSER_LABELS = Object.freeze({ chromium: 'Chromium', firefox: 'Firefox' });

// Runs one user action in the page and returns the visible update time in ms (start at dispatch, end after two frames).
// Self-contained on purpose: Playwright serialises this function into the page.
async function timedAction({ kind, taskId, title }) {
  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
  const rowOf = (id) => document.querySelector(`#task-list li[data-task-id="${id}"]`);
  const buttonIn = (row, label) => Array.from(row.querySelectorAll('button')).find((b) => b.textContent === label);

  const start = performance.now();
  if (kind === 'add') {
    document.getElementById('new-task-title').value = title;
    document.querySelector('#add-task-form button[type="submit"]').click();
  } else if (kind === 'toggle') {
    rowOf(taskId).querySelector('input[type="checkbox"]').click();
  } else if (kind === 'rename') {
    rowOf(taskId).querySelector('input[type="text"]').value = title;
    buttonIn(rowOf(taskId), 'Save').click();
  } else if (kind === 'delete') {
    buttonIn(rowOf(taskId), 'Delete').click();
  }
  await nextFrame();
  await nextFrame();
  return performance.now() - start;
}

// Opens the Edit input for a row without timing it (the rename is timed at Save).
async function startEdit(page, taskId) {
  await page.evaluate((id) => {
    const row = document.querySelector(`#task-list li[data-task-id="${id}"]`);
    Array.from(row.querySelectorAll('button')).find((b) => b.textContent === 'Edit').click();
  }, taskId);
}

function baselineRecords() {
  return Array.from({ length: BASELINE_TASK_COUNT }, (_, index) => ({
    id: String(index + 1).padStart(32, '0'),
    title: `Baseline task ${index + 1}`,
    completed: index % 3 === 0,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  }));
}

function idsOf(envelopeText, count) {
  return JSON.parse(envelopeText).tasks.slice(0, count).map((task) => task.id);
}

// Warm-up (discarded), then the 50 measured actions in fixed order: 20 adds, 10 status, 10 renames, 10 deletes.
async function measureRun(page, seededIds) {
  for (let index = 0; index < WARM_UP_ACTIONS; index += 1) {
    await page.evaluate(timedAction, { kind: 'add', title: `Warm-up ${index + 1}` });
  }
  const durations = [];
  for (let index = 0; index < ADD_COUNT; index += 1) {
    durations.push(await page.evaluate(timedAction, { kind: 'add', title: `Perf add ${index + 1}` }));
  }
  for (const taskId of seededIds.slice(0, STATUS_COUNT)) {
    durations.push(await page.evaluate(timedAction, { kind: 'toggle', taskId }));
  }
  for (const [index, taskId] of seededIds.slice(0, RENAME_COUNT).entries()) {
    await startEdit(page, taskId);
    durations.push(await page.evaluate(timedAction, { kind: 'rename', taskId, title: `Renamed ${index + 1}` }));
  }
  for (const taskId of seededIds.slice(0, DELETE_COUNT)) {
    durations.push(await page.evaluate(timedAction, { kind: 'delete', taskId }));
  }
  assert.equal(durations.length, ADD_COUNT + STATUS_COUNT + RENAME_COUNT + DELETE_COUNT);
  return durations;
}

// Nearest rank: the 48th of 50 sorted values.
function p95NearestRank(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(0.95 * sorted.length) - 1];
}

function withinRelativeLimit(largeP95, baselineP95) {
  return largeP95 <= RELATIVE_LIMIT * Math.max(baselineP95, FLOOR_MS);
}

function hostDescription() {
  const cpu = os.cpus()[0]?.model ?? 'Not Found';
  const ramGb = (os.totalmem() / 1024 ** 3).toFixed(1);
  return `CPU: ${cpu} (${os.cpus().length} logical); RAM: ${ramGb} GB`;
}

for (const browserName of BROWSER_NAMES) {
  const label = BROWSER_LABELS[browserName] ?? browserName;

  test(`NFR-6 1,000-task p95 is within 2.0 times the baseline in ${label}`, async (t) => {
    const browser = await launchBrowser(browserName);
    try {
      const context = await browser.newContext({ viewport: VIEWPORT });
      const { page } = await openAppPage(context);

      const baselineText = JSON.stringify({ schemaVersion: 1, tasks: baselineRecords() });
      await seedStoredText(page, baselineText);
      const baselineDurations = await measureRun(page, idsOf(baselineText, TARGET_TASK_COUNT));

      const largeText = readFixture(LARGE_FIXTURE);
      await seedStoredText(page, largeText);
      const largeDurations = await measureRun(page, idsOf(largeText, TARGET_TASK_COUNT));

      const baselineP95 = p95NearestRank(baselineDurations);
      const largeP95 = p95NearestRank(largeDurations);
      const baselineFloored = Math.max(baselineP95, FLOOR_MS);
      t.diagnostic(`browser ${label} build ${browser.version()}; ${hostDescription()}`);
      t.diagnostic(
        `baseline p95 ${baselineP95.toFixed(2)} ms; 1,000-task p95 ${largeP95.toFixed(2)} ms; ` +
          `ratio ${(largeP95 / baselineFloored).toFixed(2)} (limit ${RELATIVE_LIMIT}, floor ${FLOOR_MS} ms)`,
      );

      assert.ok(
        withinRelativeLimit(largeP95, baselineP95),
        `1,000-task p95 ${largeP95.toFixed(2)} ms exceeds ${RELATIVE_LIMIT} x max(${baselineP95.toFixed(2)}, ${FLOOR_MS}) ms`,
      );
    } finally {
      await browser.close();
    }
  });
}
