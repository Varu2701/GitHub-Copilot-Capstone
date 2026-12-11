import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from '../support/load-app.js';

const SCRIPTS = [
  'src/js/namespace.js',
  'src/js/messages.js',
  'src/js/ui/task-view-model.js',
];
const ID_A = 'a'.repeat(32);
const ID_B = 'b'.repeat(32);
const TIME = '2026-01-01T09:00:00.000Z';

function loadViewModel() {
  return loadScripts(SCRIPTS).context.SimpleTodo.use('task-view-model');
}

// Results come from a vm realm; a JSON copy makes them comparable with main-realm literals.
function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

function taskOf(id, title, completed = false) {
  return { id, title, completed, createdAt: TIME, updatedAt: TIME };
}

const LABEL_CASES = [
  { completed: false, statusLabel: 'Pending' },
  { completed: true, statusLabel: 'Completed' },
];

test('FR-6 labels are Completed and Pending', () => {
  const { buildTaskRows } = loadViewModel();
  for (const { completed, statusLabel } of LABEL_CASES) {
    const [row] = plain(buildTaskRows([taskOf(ID_A, 'A', completed)])).rows;
    assert.equal(row.statusLabel, statusLabel);
    assert.equal(row.completed, completed);
  }
});

test('FR-4 empty flag is set for zero rows and clear for one row', () => {
  const { buildTaskRows } = loadViewModel();
  assert.deepEqual(plain(buildTaskRows([])), { isEmpty: true, rows: [] });
  assert.equal(buildTaskRows([taskOf(ID_A, 'A')]).isEmpty, false);
});

test('FR-13 title is passed through unchanged, with no escaping', () => {
  const { buildTaskRows } = loadViewModel();
  const title = 'Tom & Jerry <img src=x onerror=alert(1)>';
  const [row] = plain(buildTaskRows([taskOf(ID_A, title)])).rows;
  assert.equal(row.title, title);
  assert.equal(row.titleIsPlaceholder, false);
});

test('FR-15 row order is kept', () => {
  const { buildTaskRows } = loadViewModel();
  const rows = plain(buildTaskRows([taskOf(ID_B, 'B'), taskOf(ID_A, 'A')])).rows;
  assert.deepEqual(
    rows.map((row) => row.id),
    [ID_B, ID_A],
  );
});

test('NFR-5 a null title shows Not Found and is marked as a placeholder', () => {
  const { buildTaskRows } = loadViewModel();
  const [row] = plain(buildTaskRows([taskOf(ID_A, null)])).rows;
  assert.equal(row.title, 'Not Found');
  assert.equal(row.titleIsPlaceholder, true);
});

test('NFR-5 an over-length stored title is shown as stored', () => {
  const { buildTaskRows } = loadViewModel();
  const longTitle = 'x'.repeat(256);
  const [row] = plain(buildTaskRows([taskOf(ID_A, longTitle)])).rows;
  assert.equal(row.title, longTitle);
});

test('NFR-9 every row has a status label', () => {
  const { buildTaskRows } = loadViewModel();
  const rows = plain(buildTaskRows([taskOf(ID_A, 'A'), taskOf(ID_B, 'B', true)])).rows;
  assert.ok(rows.every((row) => typeof row.statusLabel === 'string' && row.statusLabel.length > 0));
});
