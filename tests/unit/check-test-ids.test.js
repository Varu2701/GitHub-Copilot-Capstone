import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkTraceability, extractTestNames, findMissingIds, readRequirementIds } from '../../scripts/check-test-ids.js';

const SAMPLE_REQUIREMENTS = 'Rows: FR-1, FR-10, NFR-1, NFR-10, AC1 and AC10 (see **[v4] NFR-6**).';

test('NFR-12 FR-1 is not matched by FR-10 alone', () => {
  assert.deepEqual(findMissingIds(['FR-1'], ['FR-10 accepts a long title']), ['FR-1']);
  assert.deepEqual(findMissingIds(['FR-1'], ['FR-10 accepts a long title', 'FR-1 accepts a title']), []);
});

test('NFR-12 NFR-1 is not matched by NFR-10 alone', () => {
  assert.deepEqual(findMissingIds(['NFR-1'], ['NFR-10 launch passes']), ['NFR-1']);
  assert.deepEqual(findMissingIds(['NFR-1'], ['NFR-1 no innerHTML']), []);
});

test('NFR-12 AC1 is not matched by AC10 alone', () => {
  assert.deepEqual(findMissingIds(['AC1'], ['AC10 is covered']), ['AC1']);
  assert.deepEqual(findMissingIds(['AC1'], ['AC1 adds a task']), []);
});

test('NFR-12 FR-1 is not matched by NFR-1 alone', () => {
  assert.deepEqual(findMissingIds(['FR-1'], ['NFR-1 no network']), ['FR-1']);
});

test('NFR-12 a missing ID is reported', () => {
  const ids = ['FR-2', 'NFR-3', 'AC4'];
  assert.deepEqual(findMissingIds(ids, ['FR-2 rejects blanks', 'AC4 edits a title']), ['NFR-3']);
});

test('NFR-12 the id list is read from requirements text, sorted and unique', () => {
  assert.deepEqual(readRequirementIds(SAMPLE_REQUIREMENTS), ['AC1', 'AC10', 'FR-1', 'FR-10', 'NFR-1', 'NFR-10', 'NFR-6']);
});

test('NFR-12 only test(...) call names are scanned, not comments', () => {
  const source = [
    '// FR-1 in a header comment',
    "test('NFR-6 timed run', () => {});",
    'test(`FR-7 template ${name}`, async () => {});',
    'const text = "FR-9 in a string";',
  ].join('\n');
  assert.deepEqual(extractTestNames(source), ['NFR-6 timed run', 'FR-7 template ${name}']);
});

test('NFR-12 checkTraceability reports the missing ids of a sample', () => {
  const result = checkTraceability(SAMPLE_REQUIREMENTS, ['FR-1 one', 'FR-10 two', 'NFR-10 three', 'AC10 four']);
  assert.deepEqual(result.missing, ['AC1', 'NFR-1', 'NFR-6']);
});
