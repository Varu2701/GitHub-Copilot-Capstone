/* Single owner of user-visible text (architecture.md section 7). Classic script; loaded after namespace.js. */
(function defineMessages() {
  'use strict';

  const SimpleTodo = globalThis.SimpleTodo;

  const TITLE_REQUIRED_MESSAGE = 'Task title is required.';
  const TITLE_RESERVED_MESSAGE = 'Task title cannot be "Not Found".';
  const SAVE_FAILED_MESSAGE = 'Unable to save the task. Please try again.';
  const READ_FAILED_MESSAGE = 'Saved tasks could not be read.';
  const EMPTY_LIST_MESSAGE = 'No tasks yet.';
  const STATUS_COMPLETED_LABEL = 'Completed';
  const STATUS_PENDING_LABEL = 'Pending';
  const NOT_FOUND_TEXT = 'Not Found';

  // Reason code to text. This is the only place the mapping is stated; NOT_FOUND shares the save text (OQ-4).
  const MESSAGE_BY_REASON = new Map([
    ['REQUIRED', TITLE_REQUIRED_MESSAGE],
    ['RESERVED', TITLE_RESERVED_MESSAGE],
    ['SAVE_FAILED', SAVE_FAILED_MESSAGE],
    ['NOT_FOUND', SAVE_FAILED_MESSAGE],
    ['UNREADABLE', READ_FAILED_MESSAGE],
  ]);

  function titleTooLongMessage(limit) {
    return `Task title must be ${limit} characters or fewer.`;
  }

  function messageForReason(reason, limit) {
    if (reason === 'TOO_LONG') {
      return titleTooLongMessage(limit);
    }
    return MESSAGE_BY_REASON.get(reason) || SAVE_FAILED_MESSAGE;
  }

  SimpleTodo.define(
    'messages',
    Object.freeze({
      TITLE_REQUIRED_MESSAGE,
      TITLE_RESERVED_MESSAGE,
      SAVE_FAILED_MESSAGE,
      READ_FAILED_MESSAGE,
      EMPTY_LIST_MESSAGE,
      STATUS_COMPLETED_LABEL,
      STATUS_PENDING_LABEL,
      NOT_FOUND_TEXT,
      titleTooLongMessage,
      messageForReason,
    }),
  );
})();
