/* Pure mapping from task records to display rows (architecture.md sections 4 and 6.1). No escaping and no HTML. */
(function defineTaskViewModel() {
  'use strict';

  const SimpleTodo = globalThis.SimpleTodo;
  const messages = SimpleTodo.use('messages');

  function titleForDisplay(title) {
    return title === null ? messages.NOT_FOUND_TEXT : title;
  }

  function statusLabelFor(completed) {
    return completed === true ? messages.STATUS_COMPLETED_LABEL : messages.STATUS_PENDING_LABEL;
  }

  function toRow(task) {
    return {
      id: task.id,
      title: titleForDisplay(task.title),
      titleIsPlaceholder: task.title === null,
      completed: task.completed === true,
      statusLabel: statusLabelFor(task.completed),
    };
  }

  function buildTaskRows(tasks) {
    return { isEmpty: tasks.length === 0, rows: tasks.map(toRow) };
  }

  SimpleTodo.define('task-view-model', Object.freeze({ buildTaskRows }));
})();
