import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { loadScripts } from '../support/load-app.js';

const NAMESPACE_SCRIPT = 'src/js/namespace.js';

function globalNamesOf(context) {
  return Array.from(vm.runInContext('Object.getOwnPropertyNames(globalThis)', context));
}

function loadNamespace() {
  return loadScripts([NAMESPACE_SCRIPT]).context.SimpleTodo;
}

test('NFR-13 namespace defines only the SimpleTodo global', () => {
  const context = vm.createContext({});
  const namesBefore = globalNamesOf(context);
  loadScripts([NAMESPACE_SCRIPT], { context });
  const addedNames = globalNamesOf(context).filter((name) => !namesBefore.includes(name));
  assert.deepEqual(addedNames, ['SimpleTodo']);
});

test('NFR-13 define stores exports that use returns unchanged', () => {
  const SimpleTodo = loadNamespace();
  const exportsValue = { answer: 42 };
  SimpleTodo.define('sample', exportsValue);
  assert.equal(SimpleTodo.use('sample'), exportsValue);
});

test('NFR-13 define rejects a second definition of the same name and keeps the first', () => {
  const SimpleTodo = loadNamespace();
  const firstExports = { version: 1 };
  SimpleTodo.define('sample', firstExports);
  assert.throws(() => SimpleTodo.define('sample', { version: 2 }), {
    name: 'Error',
    message: 'SimpleTodo.define: "sample" is already defined',
  });
  assert.equal(SimpleTodo.use('sample'), firstExports);
});

test('NFR-13 define rejects an empty or non-text name', () => {
  const SimpleTodo = loadNamespace();
  assert.throws(() => SimpleTodo.define('', {}), {
    name: 'TypeError',
    message: 'SimpleTodo.define: name must be a non-empty string',
  });
  assert.throws(() => SimpleTodo.define(42, {}), {
    name: 'TypeError',
    message: 'SimpleTodo.define: name must be a non-empty string',
  });
});

test('NFR-13 use throws a developer error for an unknown name', () => {
  const SimpleTodo = loadNamespace();
  assert.throws(() => SimpleTodo.use('missing'), {
    name: 'Error',
    message: 'SimpleTodo.use: "missing" is not defined',
  });
});
