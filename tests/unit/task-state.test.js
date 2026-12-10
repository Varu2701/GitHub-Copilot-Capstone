import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from '../support/load-app.js';

const SCRIPTS = ['src/js/namespace.js', 'src/js/domain/task-state.js'];
const EARLY = '2026-01-01T09:00:00.000Z';
const LATER = '2026-01-01T10:00:00.000Z';
const ID_A = 'a'.repeat(32);
const ID_B = 'b'.repeat(32);
const ID_C = 'c'.repeat(32);

function loadTaskState() {
  return loadScripts(SCRIPTS).context.SimpleTodo.use('task-state');
}

// Results come from a vm realm; a JSON copy makes them comparable with main-realm literals.
function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

function taskOf(id, title, completed = false, createdAt = EARLY, updatedAt = EARLY) {
  return { id, title, completed, createdAt, updatedAt };
}

test('FR-1 appends a pending task with createdAt and updatedAt set to now', () => {
  const state = loadTaskState();
  const result = plain(state.createTask([], 'Buy milk', ID_A, EARLY));
  assert.deepEqual(result, {
    ok: true,
    tasks: [taskOf(ID_A, 'Buy milk', false, EARLY, EARLY)],
  });
});

test('FR-1 createTask does not mutate the input array', () => {
  const state = loadTaskState();
  const input = [taskOf(ID_A, 'First')];
  state.createTask(input, 'Second', ID_B, EARLY);
  assert.equal(input.length, 1);
});

test('FR-7 completing a task keeps its title', () => {
  const state = loadTaskState();
  const tasks = [taskOf(ID_A, 'Buy milk')];
  const result = plain(state.setCompleted(tasks, ID_A, true, LATER));
  assert.deepEqual(result.tasks, [taskOf(ID_A, 'Buy milk', true, EARLY, LATER)]);
});

test('FR-8 reopening a completed task makes it pending', () => {
  const state = loadTaskState();
  const tasks = [taskOf(ID_A, 'Buy milk', true)];
  const result = plain(state.setCompleted(tasks, ID_A, false, LATER));
  assert.equal(result.tasks[0].completed, false);
  assert.equal(result.tasks[0].title, 'Buy milk');
});

test('FR-9 rename keeps the status and createdAt', () => {
  const state = loadTaskState();
  const tasks = [taskOf(ID_A, 'Old', true)];
  const result = plain(state.renameTask(tasks, ID_A, 'New', LATER));
  assert.deepEqual(result.tasks, [taskOf(ID_A, 'New', true, EARLY, LATER)]);
});

test('FR-11 removes one of three tasks and keeps the others in order', () => {
  const state = loadTaskState();
  const tasks = [taskOf(ID_A, 'A'), taskOf(ID_B, 'B'), taskOf(ID_C, 'C')];
  const result = plain(state.removeTask(tasks, ID_B));
  assert.deepEqual(
    result.tasks.map((task) => task.id),
    [ID_A, ID_C],
  );
});

test('FR-12 duplicate titles are separate tasks with distinct ids', () => {
  const state = loadTaskState();
  const first = state.createTask([], 'Same', ID_A, EARLY).tasks;
  const second = plain(state.createTask(first, 'Same', ID_B, EARLY));
  assert.equal(second.tasks.length, 2);
  assert.notEqual(second.tasks[0].id, second.tasks[1].id);
});

test('FR-15 a status change keeps the order of the list', () => {
  const state = loadTaskState();
  const tasks = [taskOf(ID_A, 'A'), taskOf(ID_B, 'B'), taskOf(ID_C, 'C')];
  const result = plain(state.setCompleted(tasks, ID_B, true, LATER));
  assert.deepEqual(
    result.tasks.map((task) => task.id),
    [ID_A, ID_B, ID_C],
  );
});

test('FR-16 updatedAt is not earlier than the previous value after a change', () => {
  const state = loadTaskState();
  const tasks = [taskOf(ID_A, 'A', false, LATER, LATER)];
  const result = plain(state.renameTask(tasks, ID_A, 'B', EARLY));
  assert.equal(result.tasks[0].updatedAt, LATER);
});

test('FR-16 a no-op rename leaves updatedAt unchanged and returns the same array', () => {
  const state = loadTaskState();
  const tasks = [taskOf(ID_A, 'Same')];
  const result = state.renameTask(tasks, ID_A, 'Same', LATER);
  assert.equal(result.ok, true);
  assert.equal(result.tasks, tasks);
  assert.equal(result.tasks[0].updatedAt, EARLY);
});

test('FR-16 a no-op status change leaves updatedAt unchanged and returns the same array', () => {
  const state = loadTaskState();
  const tasks = [taskOf(ID_A, 'A', true)];
  const result = state.setCompleted(tasks, ID_A, true, LATER);
  assert.equal(result.tasks, tasks);
});

test('FR-11 an unknown id returns NOT_FOUND for rename, status and remove', () => {
  const state = loadTaskState();
  const tasks = [taskOf(ID_A, 'A')];
  assert.deepEqual(plain(state.renameTask(tasks, ID_B, 'X', LATER)), {
    ok: false,
    reason: 'NOT_FOUND',
  });
  assert.deepEqual(plain(state.setCompleted(tasks, ID_B, true, LATER)), {
    ok: false,
    reason: 'NOT_FOUND',
  });
  assert.deepEqual(plain(state.removeTask(tasks, ID_B)), { ok: false, reason: 'NOT_FOUND' });
});
