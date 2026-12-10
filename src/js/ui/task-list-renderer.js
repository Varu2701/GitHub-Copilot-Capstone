/* Builds the task rows with createElement and textContent only (architecture.md sections 4 and 5.3). Callbacks come from app.js. */
(function defineTaskListRenderer() {
  'use strict';

  const SimpleTodo = globalThis.SimpleTodo;

  function createTaskListRenderer({ document, listElement, handlers }) {
    let controls = new Map();

    function element(tagName, className, text) {
      const node = document.createElement(tagName);
      if (className) {
        node.className = className;
      }
      if (text !== undefined) {
        node.textContent = text;
      }
      return node;
    }

    function button(label, onClick) {
      const node = element('button', '', label);
      node.type = 'button';
      node.addEventListener('click', onClick);
      return node;
    }

    function createItem(taskId) {
      const item = element('li');
      item.dataset.taskId = taskId;
      return item;
    }

    function buildViewItem(row) {
      const titleId = `task-title-${row.id}`;
      const statusId = `task-status-${row.id}`;
      const checkbox = element('input');
      checkbox.type = 'checkbox';
      checkbox.checked = row.completed;
      checkbox.setAttribute('aria-labelledby', `${titleId} ${statusId}`);
      checkbox.addEventListener('change', () => handlers.onToggle(row.id, checkbox.checked));

      const titleClass = row.titleIsPlaceholder ? 'task-title placeholder' : 'task-title';
      const title = element('span', titleClass, row.title);
      title.id = titleId;
      const status = element('span', 'task-status', row.statusLabel);
      status.id = statusId;

      const editButton = button('Edit', () => handlers.onStartEdit(row.id));
      const deleteButton = button('Delete', () => handlers.onDelete(row.id));

      controls.set(row.id, { checkbox, 'edit-button': editButton, 'delete-button': deleteButton });
      const item = createItem(row.id);
      item.append(checkbox, title, status, editButton, deleteButton);
      return item;
    }

    function buildEditItem(row, draft) {
      const input = element('input');
      input.type = 'text';
      input.value = draft;
      input.setAttribute('aria-label', 'Edit task title');
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          handlers.onSaveEdit(row.id, input.value);
        }
      });
      const saveButton = button('Save', () => handlers.onSaveEdit(row.id, input.value));
      const cancelButton = button('Cancel', () => handlers.onCancelEdit(row.id));

      controls.set(row.id, { 'edit-input': input, 'save-button': saveButton, 'cancel-button': cancelButton });
      const item = createItem(row.id);
      item.append(input, saveButton, cancelButton);
      return item;
    }

    function buildEmptyItem(text) {
      return element('li', 'empty', text);
    }

    // A row whose id could not be saved has no controls and no data-task-id: an action would name a null id.
    function buildUnactionableItem(row) {
      const titleClass = row.titleIsPlaceholder ? 'task-title placeholder' : 'task-title';
      const item = element('li');
      item.append(element('span', titleClass, row.title), element('span', 'task-status', row.statusLabel));
      return item;
    }

    function buildRowItem(row, editingId, draft) {
      if (row.id === null) {
        return buildUnactionableItem(row);
      }
      return row.id === editingId ? buildEditItem(row, draft) : buildViewItem(row);
    }

    function render({ isEmpty, rows, editingId, draft, emptyText }) {
      controls = new Map();
      if (isEmpty) {
        listElement.replaceChildren(buildEmptyItem(emptyText));
        return;
      }
      const items = rows.map((row) => buildRowItem(row, editingId, draft));
      listElement.replaceChildren(...items);
    }

    function focusControl(taskId, controlName) {
      const target = controls.get(taskId)?.[controlName];
      if (target) {
        target.focus();
      }
    }

    return Object.freeze({ render, focusControl });
  }

  SimpleTodo.define('task-list-renderer', Object.freeze({ createTaskListRenderer }));
})();
