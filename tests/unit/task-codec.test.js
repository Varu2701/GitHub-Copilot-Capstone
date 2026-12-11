import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from '../support/load-app.js';

const SCRIPTS = ['src/js/namespace.js', 'src/js/domain/task-codec.js'];
const ID_A = '3f2a9c1e0b7d4e8f9a6b5c4d3e2f1a0b';
const ID_B = '0a1b2c3d4e5f60718293a4b5c6d7e8f9';
const TIME = '2026-01-01T09:00:00.000Z';

function loadCodec() {
  return loadScripts(SCRIPTS).context.SimpleTodo.use('task-codec');
}

// Results come from a vm realm; a JSON copy makes them comparable with main-realm literals.
function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

function envelopeText(tasks) {
  return JSON.stringify({ schemaVersion: 1, tasks });
}

function validRecord(overrides = {}) {
  return {
    id: ID_A,
    title: 'Buy milk',
    completed: false,
    createdAt: TIME,
    updatedAt: TIME,
    ...overrides,
  };
}

test('FR-5 round trip keeps title and status', () => {
  const codec = loadCodec();
  const tasks = [
    { id: ID_A, title: 'Buy milk', completed: false, createdAt: TIME, updatedAt: TIME },
    { id: ID_B, title: 'Walk dog', completed: true, createdAt: TIME, updatedAt: TIME },
  ];
  const decoded = plain(codec.decode(codec.encode(tasks)));
  assert.deepEqual(decoded, { ok: true, tasks });
});

test('FR-5 encode writes the schemaVersion 1 envelope', () => {
  const codec = loadCodec();
  const written = JSON.parse(codec.encode([]));
  assert.deepEqual(written, { schemaVersion: 1, tasks: [] });
});

test('FR-4 an empty list decodes without error', () => {
  const codec = loadCodec();
  assert.deepEqual(plain(codec.decode(envelopeText([]))), { ok: true, tasks: [] });
});

test('FR-6 invalid completed becomes false', () => {
  const codec = loadCodec();
  const text = envelopeText([validRecord({ completed: 'yes' }), validRecord({ id: ID_B, completed: 1 })]);
  const decoded = plain(codec.decode(text));
  assert.deepEqual(
    decoded.tasks.map((task) => task.completed),
    [false, false],
  );
});

test('FR-12 duplicate ids: the first valid id is kept and later copies become null', () => {
  const codec = loadCodec();
  const text = envelopeText([validRecord(), validRecord({ title: 'Second' })]);
  const decoded = plain(codec.decode(text));
  assert.equal(decoded.tasks[0].id, ID_A);
  assert.equal(decoded.tasks[1].id, null);
  assert.equal(decoded.tasks[1].title, 'Second');
});

test('FR-12 ids that do not match the 32 lowercase hex pattern become null', () => {
  const codec = loadCodec();
  const badIds = ['', 'ABCDEF0123456789ABCDEF0123456789', 'short', 42, null, 'g'.repeat(32)];
  const text = envelopeText(badIds.map((id, index) => validRecord({ id, title: `T${index}` })));
  const decoded = plain(codec.decode(text));
  assert.ok(decoded.tasks.every((task) => task.id === null));
});

test('FR-16 invalid timestamp becomes null', () => {
  const codec = loadCodec();
  const text = envelopeText([validRecord({ createdAt: 'not a date', updatedAt: 42 })]);
  const decoded = plain(codec.decode(text));
  assert.equal(decoded.tasks[0].createdAt, null);
  assert.equal(decoded.tasks[0].updatedAt, null);
});

test('FR-16 createdAt and updatedAt survive a round trip', () => {
  const codec = loadCodec();
  const later = '2026-02-02T10:30:00.000Z';
  const tasks = [{ id: ID_A, title: 'A', completed: false, createdAt: TIME, updatedAt: later }];
  const decoded = plain(codec.decode(codec.encode(tasks)));
  assert.equal(decoded.tasks[0].createdAt, TIME);
  assert.equal(decoded.tasks[0].updatedAt, later);
});

test('NFR-5 missing, empty, blank and non-text titles become null', () => {
  const codec = loadCodec();
  const text = envelopeText([
    { id: ID_A, completed: false, createdAt: TIME, updatedAt: TIME },
    validRecord({ id: ID_B, title: '   ' }),
    validRecord({ id: 'c'.repeat(32), title: 7 }),
  ]);
  const decoded = plain(codec.decode(text));
  assert.deepEqual(
    decoded.tasks.map((task) => task.title),
    [null, null, null],
  );
});

test('NFR-5 a non-JSON text is UNREADABLE', () => {
  const codec = loadCodec();
  assert.deepEqual(plain(codec.decode('{not json')), { ok: false, reason: 'UNREADABLE' });
});

test('NFR-5 a wrong envelope shape is UNREADABLE', () => {
  const codec = loadCodec();
  const shapes = [
    '[]',
    'null',
    '"text"',
    JSON.stringify({ schemaVersion: 2, tasks: [] }),
    JSON.stringify({ tasks: [] }),
    JSON.stringify({ schemaVersion: 1, tasks: 'nope' }),
  ];
  for (const text of shapes) {
    assert.deepEqual(plain(codec.decode(text)), { ok: false, reason: 'UNREADABLE' }, text);
  }
});

test('NFR-5 a non-text stored value is UNREADABLE', () => {
  const codec = loadCodec();
  assert.deepEqual(plain(codec.decode(null)), { ok: false, reason: 'UNREADABLE' });
});

test('NFR-5 over-length stored title is kept as stored', () => {
  const codec = loadCodec();
  const longTitle = 'x'.repeat(256);
  const decoded = plain(codec.decode(envelopeText([validRecord({ title: longTitle })])));
  assert.equal(decoded.tasks[0].title, longTitle);
});
