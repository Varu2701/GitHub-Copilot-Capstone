// Shared test doubles for the unit tests. They return results and never throw, like the real adapter.

export const FIXED_TIME = '2026-01-01T09:00:00.000Z';

export function createFixedClock(isoText = FIXED_TIME) {
  return () => isoText;
}

// Returns 32-character lowercase hex ids: 00000000000000000000000000000001, then ...02, and so on.
export function createSequenceIds() {
  let counter = 0;
  return () => {
    counter += 1;
    return String(counter).padStart(32, '0');
  };
}

// In-memory adapter with scripted failures. items maps key to raw text.
export function createFakeAdapter({ items = {}, readFailure = null, writeFailures = {} } = {}) {
  const writes = [];
  return {
    items,
    writes,
    readItem(key) {
      if (readFailure) {
        return { ok: false, reason: readFailure };
      }
      return { ok: true, raw: Object.prototype.hasOwnProperty.call(items, key) ? items[key] : null };
    },
    writeItem(key, value) {
      writes.push({ key, value });
      if (Object.prototype.hasOwnProperty.call(writeFailures, key)) {
        return { ok: false, reason: writeFailures[key] };
      }
      items[key] = value;
      return { ok: true };
    },
  };
}

// In-memory repository for controller tests. Failures are scripted per call type.
export function createFakeRepository({ tasks = [], failRead = false, failSave = false } = {}) {
  const repository = {
    stored: tasks,
    failRead,
    failSave,
    saveCalls: [],
    loadCalls: 0,
    loadTasks() {
      repository.loadCalls += 1;
      if (repository.failRead) {
        return { ok: false, tasks: [], notice: 'UNREADABLE' };
      }
      return { ok: true, tasks: repository.stored.map((task) => ({ ...task })), notice: null };
    },
    saveTasks(nextTasks) {
      repository.saveCalls.push(nextTasks.map((task) => ({ ...task })));
      if (repository.failSave) {
        return { ok: false, reason: 'SAVE_FAILED' };
      }
      repository.stored = nextTasks.map((task) => ({ ...task }));
      return { ok: true, tasks: repository.stored };
    },
  };
  return repository;
}
