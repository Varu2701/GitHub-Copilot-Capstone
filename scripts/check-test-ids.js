/* Traceability check (NFR-11, NFR-12, DR-5): every FR, NFR and AC id in docs/requirements.md must appear as a whole token in a test name. Stdlib only. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REQUIREMENTS_FILE = path.join(PROJECT_ROOT, 'docs', 'requirements.md');
const TEST_DIRECTORIES = [path.join(PROJECT_ROOT, 'tests', 'unit'), path.join(PROJECT_ROOT, 'tests', 'e2e')];
const TEST_FILE_SUFFIX = '.test.js';

// Whole-token id: not preceded or followed by a letter or digit, so FR-1 does not match FR-10 or NFR-1.
const REQUIREMENT_ID_PATTERN = /(?<![A-Za-z0-9])(?:FR-\d+|NFR-\d+|AC\d+)(?![0-9])/g;
// A test(...) call with a quoted name; the name is group 2. Comments and file headers are not test calls.
const TEST_NAME_PATTERN = /\btest\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g;

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function wholeTokenPattern(id) {
  return new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(id)}(?![0-9])`);
}

/** Returns the sorted, de-duplicated FR, NFR and AC ids that appear in the requirements text. */
export function readRequirementIds(requirementsText) {
  const ids = new Set(requirementsText.match(REQUIREMENT_ID_PATTERN) ?? []);
  return Array.from(ids).sort();
}

/** Returns the names of the test(...) calls in one test file's source. */
export function extractTestNames(source) {
  return Array.from(source.matchAll(TEST_NAME_PATTERN), (match) => match[2]);
}

/** Returns the ids that no test name contains as a whole token. */
export function findMissingIds(ids, testNames) {
  return ids.filter((id) => {
    const pattern = wholeTokenPattern(id);
    return !testNames.some((name) => pattern.test(name));
  });
}

function listTestFiles(directory) {
  if (!fs.existsSync(directory)) {
    return [];
  }
  return fs
    .readdirSync(directory, { recursive: true })
    .map((entry) => path.join(directory, entry))
    .filter((file) => file.endsWith(TEST_FILE_SUFFIX) && fs.statSync(file).isFile());
}

/** Reads every test file under tests/unit and tests/e2e and returns all test names. */
export function collectTestNames(directories = TEST_DIRECTORIES) {
  return directories
    .flatMap(listTestFiles)
    .flatMap((file) => extractTestNames(fs.readFileSync(file, 'utf8')));
}

/** Runs the check on the given requirements text and test names; returns the ids checked and the missing ones. */
export function checkTraceability(requirementsText, testNames) {
  const ids = readRequirementIds(requirementsText);
  return { ids, missing: findMissingIds(ids, testNames) };
}

function runCli() {
  if (!fs.existsSync(REQUIREMENTS_FILE)) {
    console.error('check-test-ids: docs/requirements.md not found; no ids can be checked.');
    return 1;
  }
  const requirementsText = fs.readFileSync(REQUIREMENTS_FILE, 'utf8');
  const testNames = collectTestNames();
  const { ids, missing } = checkTraceability(requirementsText, testNames);
  console.log(`check-test-ids: ${ids.length} ids checked, ${testNames.length} test names scanned.`);
  if (ids.length === 0) {
    console.error('check-test-ids: no FR, NFR or AC ids found in docs/requirements.md.');
    return 1;
  }
  for (const id of missing) {
    console.log(`missing: ${id}`);
  }
  console.log(`check-test-ids: ${missing.length} missing.`);
  return missing.length === 0 ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  process.exitCode = runCli();
}
