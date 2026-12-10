import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from '../support/load-app.js';
import { createFakeAdapter, createSequenceIds } from '../support/fakes.js';

const SCRIPTS = [
  'src/js/namespace.js',
  'src/js/domain/task-codec.js',
  'src/js/storage/storage-adapter.js',
  'src/js/storage/task-repository.js',
];
const TASKS_KEY = 'simple-todo.tasks';
const BACKUP_KEY = 'simple-todo.tasks.unreadable-backup';
const ID_A = 'a'.repeat(32);
const TIME = '2026-01-01T09:00:00.000Z';
const HEX_ID = /^[0-9a-f]{32}$/;

function loadRepositoryModule() {
  return loadScripts(SCRIPTS).context.SimpleTodo.use('task-repository');
}

// Results come from a vm realm; a JSON copy makes them comparable with main-realm literals.
function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

function taskOf(id, title, completed = false) {
  return { id, title, completed, createdAt: TIME, updatedAt: TIME };
}

function repositoryWith(adapter, createId = createSequenceIds()) {
  return loadRepositoryModule().createTaskRepository({ adapter, createId });
}

test('FR-4 zero tasks is not an error', () => {
  const repository = repositoryWith(createFakeAdapter());
  assert.deepEqual(plain(repository.loadTasks()), { ok: true, tasks: [], notice: null });
});

test('FR-5 a saved list loads back', () => {
  const adapter = createFakeAdapter();
  const repository = repositoryWith(adapter);
  const saved = repository.saveTasks([taskOf(ID_A, 'Buy milk')]);
  assert.deepEqual(plain(saved), { ok: true, tasks: [taskOf(ID_A, 'Buy milk')] });
  assert.deepEqual(plain(repository.loadTasks()), {
    ok: true,
    tasks: [taskOf(ID_A, 'Buy milk')],
    notice: null,
  });
});

test('FR-14 a rejected write returns SAVE_FAILED and leaves the caller list unchanged', () => {
  const adapter = createFakeAdapter({ writeFailures: { [TASKS_KEY]: 'QUOTA' } });
  const repository = repositoryWith(adapter);
  const input = [taskOf(ID_A, 'Buy milk')];
  const snapshot = JSON.stringify(input);
  assert.deepEqual(plain(repository.saveTasks(input)), { ok: false, reason: 'SAVE_FAILED' });
  assert.equal(JSON.stringify(input), snapshot);
});

test('NFR-4 a failed read makes no write on load', () => {
  const adapter = createFakeAdapter({ readFailure: 'UNAVAILABLE' });
  const repository = repositoryWith(adapter);
  assert.deepEqual(plain(repository.loadTasks()), { ok: false, tasks: [], notice: 'UNREADABLE' });
  assert.equal(adapter.writes.length, 0);
});

test('NFR-4 a failed read on save makes no write', () => {
  const adapter = createFakeAdapter({ readFailure: 'UNAVAILABLE' });
  const repository = repositoryWith(adapter);
  assert.deepEqual(plain(repository.saveTasks([taskOf(ID_A, 'A')])), {
    ok: false,
    reason: 'SAVE_FAILED',
  });
  assert.equal(adapter.writes.length, 0);
});

test('NFR-5 an unreadable envelope loads as an empty list with the UNREADABLE notice', () => {
  const adapter = createFakeAdapter({ items: { [TASKS_KEY]: '{not json' } });
  const repository = repositoryWith(adapter);
  assert.deepEqual(plain(repository.loadTasks()), { ok: true, tasks: [], notice: 'UNREADABLE' });
  assert.equal(adapter.writes.length, 0);
});

test('NFR-5 an unreadable envelope is backed up on the first save only', () => {
  const adapter = createFakeAdapter({ items: { [TASKS_KEY]: '{first' } });
  const repository = repositoryWith(adapter);
  assert.equal(repository.saveTasks([taskOf(ID_A, 'A')]).ok, true);
  assert.equal(adapter.items[BACKUP_KEY], '{first');

  adapter.items[TASKS_KEY] = '{second';
  assert.equal(repository.saveTasks([taskOf(ID_A, 'B')]).ok, true);
  assert.equal(adapter.items[BACKUP_KEY], '{first');
});

test('NFR-5 a backup write failure blocks the save and keeps the stored text', () => {
  const adapter = createFakeAdapter({
    items: { [TASKS_KEY]: '{broken' },
    writeFailures: { [BACKUP_KEY]: 'QUOTA' },
  });
  const repository = repositoryWith(adapter);
  assert.deepEqual(plain(repository.saveTasks([taskOf(ID_A, 'A')])), {
    ok: false,
    reason: 'SAVE_FAILED',
  });
  assert.equal(adapter.items[TASKS_KEY], '{broken');
});

test('FR-16 null ids are assigned on save and returned with the saved list', () => {
  const adapter = createFakeAdapter();
  const repository = repositoryWith(adapter);
  const result = plain(repository.saveTasks([taskOf(null, 'Repaired')]));
  assert.equal(result.ok, true);
  assert.match(result.tasks[0].id, HEX_ID);
  const reloaded = plain(repository.loadTasks());
  assert.equal(reloaded.tasks[0].id, result.tasks[0].id);
});

test('FR-16 a failed repair write on load is reported and the null id is kept', () => {
  const stored = JSON.stringify({
    schemaVersion: 1,
    tasks: [{ id: null, title: 'No id', completed: false, createdAt: TIME, updatedAt: TIME }],
  });
  const adapter = createFakeAdapter({
    items: { [TASKS_KEY]: stored },
    writeFailures: { [TASKS_KEY]: 'QUOTA' },
  });
  const repository = repositoryWith(adapter);
  const loaded = plain(repository.loadTasks());
  assert.equal(loaded.ok, true);
  assert.equal(loaded.notice, 'SAVE_FAILED');
  assert.equal(loaded.tasks[0].id, null);
});

test('FR-16 null ids found on load are repaired and saved so the ids stay stable', () => {
  const stored = JSON.stringify({
    schemaVersion: 1,
    tasks: [{ id: null, title: 'No id', completed: false, createdAt: TIME, updatedAt: TIME }],
  });
  const adapter = createFakeAdapter({ items: { [TASKS_KEY]: stored } });
  const repository = repositoryWith(adapter);
  const first = plain(repository.loadTasks());
  const second = plain(repository.loadTasks());
  assert.match(first.tasks[0].id, HEX_ID);
  assert.equal(second.tasks[0].id, first.tasks[0].id);
});
