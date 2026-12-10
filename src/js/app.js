/* Composition root (architecture.md sections 4, 5 and 5.3). The only module that writes to the console, reason codes only (Q-8). */
(function bootstrapApp() {
  'use strict';

  const SimpleTodo = globalThis.SimpleTodo;

  function createTaskId() {
    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  function nowIsoText() {
    return new Date().toISOString();
  }

  function logReason(reason) {
    console.error(reason);
  }

  // Focus after a removal (or a stale row): the next row, else the previous row, else null (add input).
  function neighbourAfterRemoval(previousIds, removedId, currentIds) {
    const index = previousIds.indexOf(removedId);
    if (index === -1) {
      return null;
    }
    const current = new Set(currentIds);
    const after = previousIds.slice(index + 1).find((id) => current.has(id));
    const before = previousIds.slice(0, index).reverse().find((id) => current.has(id));
    return after ?? before ?? null;
  }

  function startApp(document) {
    const messages = SimpleTodo.use('messages');
    const { createStorageAdapter } = SimpleTodo.use('storage-adapter');
    const { createTaskRepository } = SimpleTodo.use('task-repository');
    const { createTaskController } = SimpleTodo.use('task-controller');
    const taskViewModel = SimpleTodo.use('task-view-model');
    const { createTaskListRenderer } = SimpleTodo.use('task-list-renderer');
    const { createFeedbackView } = SimpleTodo.use('feedback-view');

    const noticeArea = document.getElementById('notice-area');
    const addForm = document.getElementById('add-task-form');
    const addInput = document.getElementById('new-task-title');
    const taskList = document.getElementById('task-list');

    const adapter = createStorageAdapter(() => globalThis.localStorage);
    const repository = createTaskRepository({ adapter, createId: createTaskId });
    const controller = createTaskController({
      repository,
      createId: createTaskId,
      clock: nowIsoText,
    });
    const feedback = createFeedbackView({ document, noticeArea, addInput, taskList });
    const ui = { editingId: null, draft: '' };

    // Declared here, assigned below: the renderer's callbacks call back into app.js.
    let renderer;

    function currentIds() {
      return controller.getTasks().map((task) => task.id);
    }

    function render() {
      const model = taskViewModel.buildTaskRows(controller.getTasks());
      if (ui.editingId !== null && !currentIds().includes(ui.editingId)) {
        ui.editingId = null;
        ui.draft = '';
      }
      renderer.render({
        isEmpty: model.isEmpty,
        rows: model.rows,
        editingId: ui.editingId,
        draft: ui.draft,
        emptyText: messages.EMPTY_LIST_MESSAGE,
      });
    }

    function focusRow(taskId, controlName) {
      renderer.focusControl(taskId, controlName);
    }

    function focusAddInput() {
      addInput.focus();
    }

    function focusAfterRemoval(previousIds, removedId) {
      const next = neighbourAfterRemoval(previousIds, removedId, currentIds());
      if (next === null) {
        focusAddInput();
      } else {
        focusRow(next, 'checkbox');
      }
    }

    function reportSaveFailure(reason) {
      logReason(reason);
      feedback.showNotice(messages.messageForReason(reason));
    }

    function onAdd(event) {
      event.preventDefault();
      const result = controller.addTask(addInput.value);
      render();
      if (result.ok) {
        addInput.value = '';
        feedback.clearAddMessage();
        feedback.clearNotice();
      } else {
        if (result.reason === 'SAVE_FAILED') {
          logReason(result.reason);
        }
        feedback.showAddMessage(messages.messageForReason(result.reason, result.limit));
      }
      focusAddInput();
    }

    function onStartEdit(taskId) {
      const task = controller.getTasks().find((candidate) => candidate.id === taskId);
      ui.editingId = taskId;
      ui.draft = task && task.title !== null ? task.title : '';
      render();
      focusRow(taskId, 'edit-input');
    }

    function onCancelEdit(taskId) {
      ui.editingId = null;
      ui.draft = '';
      render();
      focusRow(taskId, 'edit-button');
    }

    function onSaveEdit(taskId, text) {
      const previous = currentIds();
      ui.draft = text;
      const result = controller.renameTask(taskId, text);
      if (result.ok) {
        ui.editingId = null;
        ui.draft = '';
        render();
        feedback.clearRowMessage(taskId);
        feedback.clearNotice();
        focusRow(taskId, 'edit-button');
        return;
      }
      if (result.reason === 'NOT_FOUND') {
        ui.editingId = null;
        ui.draft = '';
        render();
        reportSaveFailure(result.reason);
        focusAfterRemoval(previous, taskId);
        return;
      }
      if (result.reason === 'SAVE_FAILED') {
        logReason(result.reason);
      }
      render();
      feedback.showRowMessage(taskId, messages.messageForReason(result.reason, result.limit));
      focusRow(taskId, 'edit-input');
    }

    function onToggle(taskId, completed) {
      const previous = currentIds();
      const result = controller.setCompleted(taskId, completed);
      render();
      if (result.ok) {
        feedback.clearNotice();
        focusRow(taskId, 'checkbox');
      } else if (result.reason === 'NOT_FOUND') {
        reportSaveFailure(result.reason);
        focusAfterRemoval(previous, taskId);
      } else {
        reportSaveFailure(result.reason);
        focusRow(taskId, 'checkbox');
      }
    }

    function onDelete(taskId) {
      const previous = currentIds();
      const result = controller.deleteTask(taskId);
      render();
      if (result.ok) {
        feedback.clearNotice();
        focusAfterRemoval(previous, taskId);
      } else if (result.reason === 'NOT_FOUND') {
        reportSaveFailure(result.reason);
        focusAfterRemoval(previous, taskId);
      } else {
        reportSaveFailure(result.reason);
        focusRow(taskId, 'delete-button');
      }
    }

    renderer = createTaskListRenderer({
      document,
      listElement: taskList,
      handlers: {
        onToggle,
        onStartEdit,
        onCancelEdit,
        onSaveEdit,
        onDelete,
      },
    });

    const loaded = controller.load();
    if (loaded.notice !== null) {
      logReason(loaded.notice);
      feedback.showNotice(messages.messageForReason(loaded.notice));
    }
    render();
    addForm.addEventListener('submit', onAdd);
  }

  // Runs only in a page; the unit tests load this file without a DOM.
  if (globalThis.document) {
    startApp(globalThis.document);
  }
})();
