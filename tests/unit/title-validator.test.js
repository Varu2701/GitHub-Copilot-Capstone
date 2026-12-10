import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from '../support/load-app.js';

const SCRIPTS = ['src/js/namespace.js', 'src/js/domain/title-validator.js'];

function loadValidator() {
  return loadScripts(SCRIPTS).context.SimpleTodo.use('title-validator');
}

// Results come from a vm realm; a JSON copy makes them comparable with main-realm literals.
function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

test('FR-3 accepts a title and returns it trimmed', () => {
  const { validateTitle } = loadValidator();
  assert.deepEqual(plain(validateTitle('  Buy milk\t\n')), { ok: true, title: 'Buy milk' });
});

test('FR-3 keeps internal spaces', () => {
  const { validateTitle } = loadValidator();
  assert.deepEqual(plain(validateTitle('a   b')), { ok: true, title: 'a   b' });
});

test('FR-3 rejects a non-string title as REQUIRED', () => {
  const { validateTitle } = loadValidator();
  for (const value of [null, undefined, 42, {}, ['x']]) {
    assert.deepEqual(plain(validateTitle(value)), { ok: false, reason: 'REQUIRED' });
  }
});

test('FR-3 rejects an empty or whitespace-only title as REQUIRED', () => {
  const { validateTitle } = loadValidator();
  for (const value of ['', '   ', '\t\n']) {
    assert.deepEqual(plain(validateTitle(value)), { ok: false, reason: 'REQUIRED' });
  }
});

test('DR-33 rejects exactly "Not Found" after trim as RESERVED', () => {
  const { validateTitle } = loadValidator();
  assert.deepEqual(plain(validateTitle('Not Found')), { ok: false, reason: 'RESERVED' });
  assert.deepEqual(plain(validateTitle('  Not Found  ')), { ok: false, reason: 'RESERVED' });
});

test('DR-33 is case-sensitive, so other spellings of the reserved text are valid', () => {
  const { validateTitle } = loadValidator();
  for (const value of ['not found', 'NOT FOUND', 'Not found', 'Not Found!']) {
    assert.deepEqual(plain(validateTitle(value)), { ok: true, title: value });
  }
});

test('FR-3 accepts a title of exactly 255 code points', () => {
  const { validateTitle } = loadValidator();
  const title = 'a'.repeat(255);
  assert.deepEqual(plain(validateTitle(title)), { ok: true, title });
});

test('FR-3 rejects a title of 256 code points as TOO_LONG with the limit', () => {
  const { validateTitle } = loadValidator();
  assert.deepEqual(plain(validateTitle('a'.repeat(256))), {
    ok: false,
    reason: 'TOO_LONG',
    limit: 255,
  });
});

test('DR-7 counts code points, not UTF-16 units', () => {
  const { validateTitle } = loadValidator();
  // Each emoji is 2 UTF-16 units but 1 code point: 255 emoji fit, 256 do not.
  assert.equal(validateTitle('\u{1F600}'.repeat(255)).ok, true);
  assert.deepEqual(plain(validateTitle('\u{1F600}'.repeat(256))).reason, 'TOO_LONG');
});

test('DR-7 measures length after trim', () => {
  const { validateTitle } = loadValidator();
  assert.equal(validateTitle(`  ${'a'.repeat(255)}  `).ok, true);
});
