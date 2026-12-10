/* Task actions for the UI (architecture.md sections 4, 5 and 7). Re-reads storage before every change (DR-6). */
(function defineTaskController() {
  'use strict';

  const SimpleTodo = globalThis.SimpleTodo;
  const { validateTitle } = SimpleTodo.use('title-validator');
  const taskState = SimpleTodo.use('task-state');

  function createTaskController({ repository, createId, clock }) {
    let tasks = [];

    function load() {
      const result = repository.loadTasks();
      tasks = result.tasks;
      return { ok: result.ok, notice: result.notice };
    }

    // Re-reads, computes the next list, saves, and only then replaces the in-memory list (fail atomically).
    function applyChange(computeNext) {
      const reread = repository.loadTasks();
      if (!reread.ok) {
        return { ok: false, reason: 'SAVE_FAILED' };
      }
      const next = computeNext(reread.tasks);
      if (!next.ok) {
        tasks = reread.tasks;
        return { ok: false, reason: next.reason };
      }
      if (next.tasks === reread.tasks) {
        tasks = reread.tasks;
        return { ok: true, tasks };
      }
      const saved = repository.saveTasks(next.tasks);
      if (!saved.ok) {
        tasks = reread.tasks;
        return { ok: false, reason: 'SAVE_FAILED' };
      }
      tasks = saved.tasks;
      return { ok: true, tasks };
    }

    // Validation runs first, so invalid input never reaches the repository.
    function withValidTitle(rawTitle, applyWithTitle) {
      const validation = validateTitle(rawTitle);
      if (!validation.ok) {
        return validation;
      }
      return applyWithTitle(validation.title);
    }

    function addTask(rawTitle) {
      return withValidTitle(rawTitle, (title) =>
        applyChange((current) => taskState.createTask(current, title, createId(), clock())),
      );
    }

    function renameTask(id, rawTitle) {
      return withValidTitle(rawTitle, (title) =>
        applyChange((current) => taskState.renameTask(current, id, title, clock())),
      );
    }

    function setCompleted(id, completed) {
      return applyChange((current) => taskState.setCompleted(current, id, completed, clock()));
    }

    function deleteTask(id) {
      return applyChange((current) => taskState.removeTask(current, id));
    }

    function getTasks() {
      return tasks;
    }

    return Object.freeze({ load, addTask, renameTask, setCompleted, deleteTask, getTasks });
  }

  SimpleTodo.define('task-controller', Object.freeze({ createTaskController }));
})();
