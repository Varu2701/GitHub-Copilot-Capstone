import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from '../support/load-app.js';

const SCRIPTS = [
  'src/js/namespace.js',
  'src/js/storage/storage-adapter.js',
];

function loadAdapterModule() {
  return loadScripts(SCRIPTS).context.SimpleTodo.use('storage-adapter');
}

// Results come from a vm realm; a JSON copy makes them comparable with main-realm literals.
function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

// Scripted fake storage: records every call and throws when told to.
function fakeStorage({ items = {}, getItemError, setItemError } = {}) {
  const calls = [];
  return {
    calls,
    getItem(key) {
      calls.push(['getItem', key]);
      if (getItemError) {
        throw getItemError;
      }
      return Object.prototype.hasOwnProperty.call(items, key) ? items[key] : null;
    },
    setItem(key, value) {
      calls.push(['setItem', key, value]);
      if (setItemError) {
        throw setItemError;
      }
      items[key] = value;
    },
  };
}

function namedError(name) {
  const error = new Error('storage failure');
  error.name = name;
  return error;
}

test('NFR-3 reads and writes only the key it is given', () => {
  const storage = fakeStorage({ items: { 'simple-todo.tasks': 'stored' } });
  const adapter = loadAdapterModule().createStorageAdapter(() => storage);
  assert.deepEqual(plain(adapter.readItem('simple-todo.tasks')), { ok: true, raw: 'stored' });
  adapter.writeItem('simple-todo.tasks', 'next');
  assert.deepEqual(
    storage.calls.map((call) => call[1]),
    ['simple-todo.tasks', 'simple-todo.tasks'],
  );
});

test('NFR-4 one setItem per save', () => {
  const storage = fakeStorage();
  const adapter = loadAdapterModule().createStorageAdapter(() => storage);
  assert.deepEqual(plain(adapter.writeItem('simple-todo.tasks', '{}')), { ok: true });
  assert.equal(storage.calls.filter((call) => call[0] === 'setItem').length, 1);
});

test('NFR-5 an absent key reads as raw null, not as an error', () => {
  const adapter = loadAdapterModule().createStorageAdapter(() => fakeStorage());
  assert.deepEqual(plain(adapter.readItem('simple-todo.tasks')), { ok: true, raw: null });
});

test('FR-14 QuotaExceededError maps to QUOTA', () => {
  const storage = fakeStorage({ setItemError: namedError('QuotaExceededError') });
  const adapter = loadAdapterModule().createStorageAdapter(() => storage);
  assert.deepEqual(plain(adapter.writeItem('simple-todo.tasks', '{}')), {
    ok: false,
    reason: 'QUOTA',
  });
});

test('FR-14 the Firefox legacy quota name maps to QUOTA', () => {
  const storage = fakeStorage({ setItemError: namedError('NS_ERROR_DOM_QUOTA_REACHED') });
  const adapter = loadAdapterModule().createStorageAdapter(() => storage);
  assert.deepEqual(plain(adapter.writeItem('simple-todo.tasks', '{}')), {
    ok: false,
    reason: 'QUOTA',
  });
});

test('FR-14 any other write exception maps to WRITE_FAILED', () => {
  const storage = fakeStorage({ setItemError: new Error('disabled') });
  const adapter = loadAdapterModule().createStorageAdapter(() => storage);
  assert.deepEqual(plain(adapter.writeItem('simple-todo.tasks', '{}')), {
    ok: false,
    reason: 'WRITE_FAILED',
  });
});

test('NFR-5 a throwing getter returns UNAVAILABLE on read', () => {
  const adapter = loadAdapterModule().createStorageAdapter(() => {
    throw new DOMException('blocked', 'SecurityError');
  });
  assert.deepEqual(plain(adapter.readItem('simple-todo.tasks')), {
    ok: false,
    reason: 'UNAVAILABLE',
  });
});

test('NFR-5 a throwing getter returns WRITE_FAILED on write', () => {
  const adapter = loadAdapterModule().createStorageAdapter(() => {
    throw new Error('blocked');
  });
  assert.deepEqual(plain(adapter.writeItem('simple-todo.tasks', '{}')), {
    ok: false,
    reason: 'WRITE_FAILED',
  });
});

test('NFR-5 a throwing getItem returns UNAVAILABLE and never throws', () => {
  const storage = fakeStorage({ getItemError: new Error('read failure') });
  const adapter = loadAdapterModule().createStorageAdapter(() => storage);
  assert.doesNotThrow(() => adapter.readItem('simple-todo.tasks'));
  assert.deepEqual(plain(adapter.readItem('simple-todo.tasks')), {
    ok: false,
    reason: 'UNAVAILABLE',
  });
});

test('NFR-5 the adapter never throws when the error itself is unusual', () => {
  const adapter = loadAdapterModule().createStorageAdapter(() => ({
    setItem() {
      throw null;
    },
  }));
  assert.deepEqual(plain(adapter.writeItem('simple-todo.tasks', '{}')), {
    ok: false,
    reason: 'WRITE_FAILED',
  });
});
