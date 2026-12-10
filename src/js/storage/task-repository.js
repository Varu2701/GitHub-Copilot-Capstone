/* Load and save of the task list through the storage adapter (architecture.md sections 5, 6.2, 7). Never throws. */
(function defineTaskRepository() {
  'use strict';

  const SimpleTodo = globalThis.SimpleTodo;
  const codec = SimpleTodo.use('task-codec');

  const TASKS_KEY = 'simple-todo.tasks';
  const BACKUP_KEY = 'simple-todo.tasks.unreadable-backup';

  function hasId(task) {
    return typeof task.id === 'string';
  }

  function withAssignedIds(tasks, createId) {
    return tasks.map((task) => (hasId(task) ? task : { ...task, id: createId() }));
  }

  function createTaskRepository({ adapter, createId }) {
    function persist(tasks) {
      return adapter.writeItem(TASKS_KEY, codec.encode(tasks));
    }

    // Keeps the first unreadable text only (DR-8); an existing backup is never overwritten.
    function backUpUnreadable(raw) {
      const existing = adapter.readItem(BACKUP_KEY);
      if (!existing.ok) {
        return false;
      }
      if (existing.raw !== null && existing.raw !== '') {
        return true;
      }
      return adapter.writeItem(BACKUP_KEY, raw).ok;
    }

    function isUnreadable(raw) {
      return !codec.decode(raw).ok;
    }

    function loadTasks() {
      const read = adapter.readItem(TASKS_KEY);
      if (!read.ok) {
        return { ok: false, tasks: [], notice: 'UNREADABLE' };
      }
      if (read.raw === null) {
        return { ok: true, tasks: [], notice: null };
      }
      const decoded = codec.decode(read.raw);
      if (!decoded.ok) {
        return { ok: true, tasks: [], notice: 'UNREADABLE' };
      }
      const tasks = withAssignedIds(decoded.tasks, createId);
      if (tasks.some((task, index) => task !== decoded.tasks[index])) {
        // Repaired ids are saved now so the row ids the screen holds stay valid on the next re-read.
        // If the write fails, the ids are not stored, so they are not handed out: the null-id rows
        // stay as decoded (no controls) and the caller gets the SAVE_FAILED notice (DR-39, G5).
        if (!persist(tasks).ok) {
          return { ok: true, tasks: decoded.tasks, notice: 'SAVE_FAILED' };
        }
      }
      return { ok: true, tasks, notice: null };
    }

    function saveTasks(tasks) {
      const failure = { ok: false, reason: 'SAVE_FAILED' };
      const current = adapter.readItem(TASKS_KEY);
      if (!current.ok) {
        return failure;
      }
      if (current.raw !== null && isUnreadable(current.raw) && !backUpUnreadable(current.raw)) {
        return failure;
      }
      const persisted = withAssignedIds(tasks, createId);
      if (!persist(persisted).ok) {
        return failure;
      }
      return { ok: true, tasks: persisted };
    }

    return Object.freeze({ loadTasks, saveTasks });
  }

  SimpleTodo.define(
    'task-repository',
    Object.freeze({ createTaskRepository, TASKS_KEY, BACKUP_KEY }),
  );
})();
