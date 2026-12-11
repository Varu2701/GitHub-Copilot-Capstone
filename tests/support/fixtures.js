import { readProjectFile } from './load-app.js';

const FIXTURE_DIRECTORY = 'tests/fixtures';

/** Reads a seed file from tests/fixtures as UTF-8 text (fake values only). */
export function readFixture(fileName) {
  return readProjectFile(`${FIXTURE_DIRECTORY}/${fileName}`);
}
