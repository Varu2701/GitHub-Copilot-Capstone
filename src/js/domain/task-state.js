/* Pure task-list transitions (architecture.md sections 5 and 6.1). Every function returns a new array and never mutates input. */
(function defineTaskState() {
  'use strict';

  const SimpleTodo = globalThis.SimpleTodo;

  function laterTimestamp(now, previous) {
    const previousTime = Date.parse(previous);
    if (Number.isNaN(previousTime)) {
      return now;
    }
    return Date.parse(now) >= previousTime ? now : previous;
  }

  function findIndex(tasks, id) {
    return tasks.findIndex((task) => task.id === id);
  }

  function createTask(tasks, title, id, now) {
    const task = { id, title, completed: false, createdAt: now, updatedAt: now };
    return { ok: true, tasks: [...tasks, task] };
  }

  function replaceAt(tasks, index, task) {
    return tasks.map((existing, position) => (position === index ? task : existing));
  }

  function renameTask(tasks, id, title, now) {
    const index = findIndex(tasks, id);
    if (index === -1) {
      return { ok: false, reason: 'NOT_FOUND' };
    }
    const current = tasks[index];
    if (current.title === title) {
      return { ok: true, tasks };
    }
    const updated = {
      ...current,
      title,
      updatedAt: laterTimestamp(now, current.updatedAt),
    };
    return { ok: true, tasks: replaceAt(tasks, index, updated) };
  }

  function setCompleted(tasks, id, completed, now) {
    const index = findIndex(tasks, id);
    if (index === -1) {
      return { ok: false, reason: 'NOT_FOUND' };
    }
    const current = tasks[index];
    if (current.completed === completed) {
      return { ok: true, tasks };
    }
    const updated = {
      ...current,
      completed,
      updatedAt: laterTimestamp(now, current.updatedAt),
    };
    return { ok: true, tasks: replaceAt(tasks, index, updated) };
  }

  function removeTask(tasks, id) {
    const index = findIndex(tasks, id);
    if (index === -1) {
      return { ok: false, reason: 'NOT_FOUND' };
    }
    return { ok: true, tasks: tasks.filter((task) => task.id !== id) };
  }

  SimpleTodo.define(
    'task-state',
    Object.freeze({ createTask, renameTask, setCompleted, removeTask }),
  );
})();
