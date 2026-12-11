import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from '../support/load-app.js';
import { createFakeRepository, createSequenceIds } from '../support/fakes.js';

const SCRIPTS = [
  'src/js/namespace.js',
  'src/js/messages.js',
  'src/js/domain/title-validator.js',
  'src/js/domain/task-state.js',
  'src/js/controller/task-controller.js',
];
const ID_A = 'a'.repeat(32);
const ID_B = 'b'.repeat(32);
const EARLY = '2026-01-01T09:00:00.000Z';
const LATER = '2026-01-01T10:00:00.000Z';

function loadController() {
  return loadScripts(SCRIPTS).context.SimpleTodo.use('task-controller');
}

// Results come from a vm realm; a JSON copy makes them comparable with main-realm literals.
function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

function taskOf(id, title, completed = false, updatedAt = EARLY) {
  return { id, title, completed, createdAt: EARLY, updatedAt };
}

function controllerWith(repository, now = EARLY) {
  const controller = loadController().createTaskController({
    repository,
    createId: createSequenceIds(),
    clock: () => now,
  });
  controller.load();
  return controller;
}

test('NFR-2 invalid input never calls save or load', () => {
  const repository = createFakeRepository({ tasks: [taskOf(ID_A, 'A')] });
  const controller = controllerWith(repository);
  const loadsBefore = repository.loadCalls;
  assert.deepEqual(plain(controller.addTask('   ')), { ok: false, reason: 'REQUIRED' });
  assert.equal(repository.saveCalls.length, 0);
  assert.equal(repository.loadCalls, loadsBefore);
});

test('FR-2 a blank add leaves the list unchanged', () => {
  const repository = createFakeRepository({ tasks: [taskOf(ID_A, 'A')] });
  const controller = controllerWith(repository);
  controller.addTask('');
  assert.deepEqual(plain(controller.getTasks()), [taskOf(ID_A, 'A')]);
});

test('FR-1 a valid add appends a pending task with a generated id', () => {
  const repository = createFakeRepository();
  const controller = controllerWith(repository);
  const result = plain(controller.addTask('  Buy milk  '));
  assert.equal(result.ok, true);
  assert.deepEqual(result.tasks, [
    { id: '00000000000000000000000000000001', title: 'Buy milk', completed: false, createdAt: EARLY, updatedAt: EARLY },
  ]);
});

test('FR-3 an over-length edit is rejected even when the title is unchanged', () => {
  const longTitle = 'x'.repeat(256);
  const repository = createFakeRepository({ tasks: [taskOf(ID_A, longTitle)] });
  const controller = controllerWith(repository);
  assert.deepEqual(plain(controller.renameTask(ID_A, longTitle)), {
    ok: false,
    reason: 'TOO_LONG',
    limit: 255,
  });
  assert.equal(repository.saveCalls.length, 0);
});

test('FR-10 a failed edit keeps the old title and makes no save', () => {
  const repository = createFakeRepository({ tasks: [taskOf(ID_A, 'Keep me')] });
  const controller = controllerWith(repository);
  assert.deepEqual(plain(controller.renameTask(ID_A, 'Not Found')), {
    ok: false,
    reason: 'RESERVED',
  });
  assert.equal(repository.saveCalls.length, 0);
  assert.equal(controller.getTasks()[0].title, 'Keep me');
});

test('FR-14 a failed save restores the re-read list in memory', () => {
  const repository = createFakeRepository({ tasks: [taskOf(ID_A, 'A')], failSave: true });
  const controller = controllerWith(repository);
  assert.deepEqual(plain(controller.addTask('B')), { ok: false, reason: 'SAVE_FAILED' });
  assert.deepEqual(plain(controller.getTasks()), [taskOf(ID_A, 'A')]);
});

test('FR-14 a retry after a failed save adds the task once', () => {
  const repository = createFakeRepository({ failSave: true });
  const controller = controllerWith(repository);
  controller.addTask('B');
  repository.failSave = false;
  assert.equal(controller.addTask('B').ok, true);
  assert.equal(controller.getTasks().length, 1);
  assert.equal(repository.stored.length, 1);
});

test('NFR-4 memory is unchanged when the re-read fails', () => {
  const repository = createFakeRepository({ tasks: [taskOf(ID_A, 'A')] });
  const controller = controllerWith(repository);
  repository.failRead = true;
  assert.deepEqual(plain(controller.deleteTask(ID_A)), { ok: false, reason: 'SAVE_FAILED' });
  assert.equal(repository.saveCalls.length, 0);
  assert.deepEqual(plain(controller.getTasks()), [taskOf(ID_A, 'A')]);
});

test('FR-16 updatedAt never moves backwards on a rename', () => {
  const repository = createFakeRepository({ tasks: [taskOf(ID_A, 'A', false, LATER)] });
  const controller = controllerWith(repository, EARLY);
  controller.renameTask(ID_A, 'B');
  assert.equal(controller.getTasks()[0].updatedAt, LATER);
});

test('FR-7 completing a task keeps its title', () => {
  const repository = createFakeRepository({ tasks: [taskOf(ID_A, 'Buy milk')] });
  const controller = controllerWith(repository, LATER);
  assert.equal(controller.setCompleted(ID_A, true).ok, true);
  assert.deepEqual(plain(controller.getTasks()), [taskOf(ID_A, 'Buy milk', true, LATER)]);
});

test('FR-11 deleting removes one task and saves the rest', () => {
  const repository = createFakeRepository({ tasks: [taskOf(ID_A, 'A'), taskOf(ID_B, 'B')] });
  const controller = controllerWith(repository);
  controller.deleteTask(ID_A);
  assert.deepEqual(plain(controller.getTasks()), [taskOf(ID_B, 'B')]);
  assert.equal(repository.saveCalls.length, 1);
});

test('FR-11 an unknown id returns NOT_FOUND, makes no save, and keeps the re-read list', () => {
  const repository = createFakeRepository({ tasks: [taskOf(ID_A, 'A')] });
  const controller = controllerWith(repository);
  assert.deepEqual(plain(controller.deleteTask(ID_B)), { ok: false, reason: 'NOT_FOUND' });
  assert.equal(repository.saveCalls.length, 0);
  assert.deepEqual(plain(controller.getTasks()), [taskOf(ID_A, 'A')]);
});

test('FR-7 a status change to the current value makes no save', () => {
  const repository = createFakeRepository({ tasks: [taskOf(ID_A, 'A', true)] });
  const controller = controllerWith(repository);
  assert.equal(controller.setCompleted(ID_A, true).ok, true);
  assert.equal(repository.saveCalls.length, 0);
});

test('FR-4 load reports the notice from the repository', () => {
  const repository = createFakeRepository();
  repository.failRead = true;
  const controller = loadController().createTaskController({
    repository,
    createId: createSequenceIds(),
    clock: () => EARLY,
  });
  assert.deepEqual(plain(controller.load()), { ok: false, notice: 'UNREADABLE' });
  assert.deepEqual(plain(controller.getTasks()), []);
});
