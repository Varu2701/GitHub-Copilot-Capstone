import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const SUPPORT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(SUPPORT_DIRECTORY, '..', '..');
const INDEX_HTML_FILE = 'index.html';
const SCRIPT_TAG_PATTERN = /<script\b[^>]*>/gi;
const SRC_ATTRIBUTE_PATTERN = /\ssrc\s*=\s*"([^"]*)"/i;

/** Reads a project file as UTF-8 text, using a project-relative path. */
export function readProjectFile(relativePath) {
  return fs.readFileSync(path.join(PROJECT_ROOT, relativePath), 'utf8');
}

/** Returns the src of each script element in index.html, in document order; null when a script has no src. */
export function listScriptSources(html = readProjectFile(INDEX_HTML_FILE)) {
  return Array.from(html.matchAll(SCRIPT_TAG_PATTERN), (match) => {
    const sourceMatch = SRC_ATTRIBUTE_PATTERN.exec(match[0]);
    return sourceMatch ? sourceMatch[1] : null;
  });
}

/** Returns the raw opening tag of each script element in index.html. */
export function listScriptTags(html = readProjectFile(INDEX_HTML_FILE)) {
  return Array.from(html.matchAll(SCRIPT_TAG_PATTERN), (match) => match[0]);
}

/** Lists the .js files under a project-relative directory, as sorted project-relative POSIX paths. */
export function listJavaScriptFiles(relativeDirectory) {
  const entries = fs.readdirSync(path.join(PROJECT_ROOT, relativeDirectory), { recursive: true });
  return entries
    .map((entry) => entry.split(path.sep).join('/'))
    .filter((entry) => entry.endsWith('.js'))
    .map((entry) => `${relativeDirectory}/${entry}`)
    .sort();
}

/**
 * Runs classic scripts, in the given order, in one vm context (no module system, like the browser).
 * Returns the context and the paths in the order they ran.
 */
export function loadScripts(relativePaths, { context = vm.createContext({}) } = {}) {
  const loadedPaths = [];
  for (const relativePath of relativePaths) {
    const source = readProjectFile(relativePath);
    new vm.Script(source, { filename: relativePath }).runInContext(context);
    loadedPaths.push(relativePath);
  }
  return { context, loadedPaths };
}
