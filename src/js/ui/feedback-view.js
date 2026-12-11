/* Shows and clears messages next to the control they belong to (architecture.md sections 5.3 and 7). Text only via textContent. */
(function defineFeedbackView() {
  'use strict';

  const SimpleTodo = globalThis.SimpleTodo;

  function createFeedbackView({ document, noticeArea, addInput, taskList }) {
    let addMessage = null;

    function createMessage(text) {
      const message = document.createElement('p');
      message.className = 'message';
      message.setAttribute('role', 'alert');
      message.textContent = text;
      return message;
    }

    function findRowItem(taskId) {
      return Array.from(taskList.children).find((item) => item.dataset.taskId === taskId) || null;
    }

    function showNotice(text) {
      noticeArea.replaceChildren(createMessage(text));
    }

    function clearNotice() {
      noticeArea.replaceChildren();
    }

    function clearAddMessage() {
      if (addMessage) {
        addMessage.remove();
        addMessage = null;
      }
    }

    function showAddMessage(text) {
      clearAddMessage();
      addMessage = createMessage(text);
      addInput.after(addMessage);
    }

    function clearRowMessage(taskId) {
      const item = findRowItem(taskId);
      if (item) {
        item.querySelectorAll(':scope > .message').forEach((message) => message.remove());
      }
    }

    function showRowMessage(taskId, text) {
      const item = findRowItem(taskId);
      if (!item) {
        return;
      }
      clearRowMessage(taskId);
      item.append(createMessage(text));
    }

    return Object.freeze({
      showNotice,
      clearNotice,
      showAddMessage,
      clearAddMessage,
      showRowMessage,
      clearRowMessage,
    });
  }

  SimpleTodo.define('feedback-view', Object.freeze({ createFeedbackView }));
})();
