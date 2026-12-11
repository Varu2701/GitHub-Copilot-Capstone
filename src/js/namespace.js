/* Creates the single global, SimpleTodo. Loaded first; classic script, no import or export (NFR-13). */
(function createSimpleTodoNamespace(globalScope) {
  'use strict';

  // The IIFE keeps the helpers out of the global scope; only SimpleTodo is attached to it.
  const definitions = new Map();

  function define(name, exports) {
    if (typeof name !== 'string' || name.length === 0) {
      throw new TypeError('SimpleTodo.define: name must be a non-empty string');
    }
    if (definitions.has(name)) {
      throw new Error(`SimpleTodo.define: "${name}" is already defined`);
    }
    definitions.set(name, exports);
  }

  function use(name) {
    if (!definitions.has(name)) {
      throw new Error(`SimpleTodo.use: "${String(name)}" is not defined`);
    }
    return definitions.get(name);
  }

  globalScope.SimpleTodo = Object.freeze({ define, use });
})(globalThis);
