/* Pure conversion between stored text and task records (architecture.md sections 6.1 and 6.2). Creates no ids. */
(function defineTaskCodec() {
  'use strict';

  const SimpleTodo = globalThis.SimpleTodo;

  const SCHEMA_VERSION = 1;
  const ID_PATTERN = /^[0-9a-f]{32}$/;

  function isPlainRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  // The stored title is kept as written; only missing, non-text or blank titles become null.
  function normalizeTitle(value) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      return null;
    }
    return value;
  }

  function normalizeTimestamp(value) {
    if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
      return null;
    }
    return value;
  }

  function normalizeId(value, seenIds) {
    if (typeof value !== 'string' || !ID_PATTERN.test(value) || seenIds.has(value)) {
      return null;
    }
    seenIds.add(value);
    return value;
  }

  function normalizeRecord(record, seenIds) {
    const source = isPlainRecord(record) ? record : {};
    return {
      id: normalizeId(source.id, seenIds),
      title: normalizeTitle(source.title),
      completed: source.completed === true,
      createdAt: normalizeTimestamp(source.createdAt),
      updatedAt: normalizeTimestamp(source.updatedAt),
    };
  }

  function normalizeRecords(records) {
    const seenIds = new Set();
    return records.map((record) => normalizeRecord(record, seenIds));
  }

  function encode(tasks) {
    const records = tasks.map((task) => ({
      id: task.id ?? null,
      title: task.title ?? null,
      completed: task.completed === true,
      createdAt: task.createdAt ?? null,
      updatedAt: task.updatedAt ?? null,
    }));
    return JSON.stringify({ schemaVersion: SCHEMA_VERSION, tasks: records });
  }

  function decode(text) {
    if (typeof text !== 'string') {
      return { ok: false, reason: 'UNREADABLE' };
    }
    let envelope;
    try {
      envelope = JSON.parse(text);
    } catch {
      return { ok: false, reason: 'UNREADABLE' };
    }
    if (!isPlainRecord(envelope) || envelope.schemaVersion !== SCHEMA_VERSION) {
      return { ok: false, reason: 'UNREADABLE' };
    }
    if (!Array.isArray(envelope.tasks)) {
      return { ok: false, reason: 'UNREADABLE' };
    }
    return { ok: true, tasks: normalizeRecords(envelope.tasks) };
  }

  SimpleTodo.define('task-codec', Object.freeze({ encode, decode }));
})();
