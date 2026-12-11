/* The only code that touches the storage object (architecture.md sections 4 and 7). Never throws. */
(function defineStorageAdapter() {
  'use strict';

  const SimpleTodo = globalThis.SimpleTodo;

  // Quota names differ by browser: Firefox uses a legacy DOMException name.
  const QUOTA_ERROR_NAMES = new Set(['QuotaExceededError', 'NS_ERROR_DOM_QUOTA_REACHED']);

  function classifyWriteError(error) {
    try {
      return QUOTA_ERROR_NAMES.has(error?.name) ? 'QUOTA' : 'WRITE_FAILED';
    } catch {
      return 'WRITE_FAILED';
    }
  }

  function createStorageAdapter(getStorage) {
    function readItem(key) {
      try {
        const storage = getStorage();
        return { ok: true, raw: storage.getItem(key) };
      } catch {
        return { ok: false, reason: 'UNAVAILABLE' };
      }
    }

    function writeItem(key, value) {
      try {
        const storage = getStorage();
        storage.setItem(key, value);
        return { ok: true };
      } catch (error) {
        return { ok: false, reason: classifyWriteError(error) };
      }
    }

    return Object.freeze({ readItem, writeItem });
  }

  SimpleTodo.define('storage-adapter', Object.freeze({ createStorageAdapter }));
})();
