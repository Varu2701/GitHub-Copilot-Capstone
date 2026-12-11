/* Pure title rules (architecture.md section 6.3). Has no dependency on messages.js. */
(function defineTitleValidator() {
  'use strict';

  const SimpleTodo = globalThis.SimpleTodo;

  const MAX_TITLE_LENGTH = 255;
  const RESERVED_TITLE = 'Not Found';

  function countCodePoints(text) {
    return Array.from(text).length;
  }

  function validateTitle(rawTitle) {
    if (typeof rawTitle !== 'string') {
      return { ok: false, reason: 'REQUIRED' };
    }
    const title = rawTitle.trim();
    if (title.length === 0) {
      return { ok: false, reason: 'REQUIRED' };
    }
    if (title === RESERVED_TITLE) {
      return { ok: false, reason: 'RESERVED' };
    }
    if (countCodePoints(title) > MAX_TITLE_LENGTH) {
      return { ok: false, reason: 'TOO_LONG', limit: MAX_TITLE_LENGTH };
    }
    return { ok: true, title };
  }

  SimpleTodo.define('title-validator', Object.freeze({ MAX_TITLE_LENGTH, validateTitle }));
})();
