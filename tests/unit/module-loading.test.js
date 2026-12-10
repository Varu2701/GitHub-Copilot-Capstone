import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  listJavaScriptFiles,
  listScriptSources,
  listScriptTags,
  loadScripts,
  readProjectFile,
} from '../support/load-app.js';

const SRC_JS_DIRECTORY = 'src/js';
const NAMESPACE_SCRIPT = 'src/js/namespace.js';
const MODULE_SYNTAX_PATTERN = /^\s*(import|export)\b/m;
const DEFINE_CALL_PATTERN = /SimpleTodo\.define\(\s*['"]([^'"]+)['"]/g;
const USE_CALL_PATTERN = /SimpleTodo\.use\(\s*['"]([^'"]+)['"]/g;
const EXPECTED_CSP =
  "default-src 'none'; script-src 'self' file:; style-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'";
const INLINE_SCRIPT_PATTERN = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
const INLINE_HANDLER_PATTERN = /\son[a-z]+\s*=/i;
const UNSAFE_DOM_OR_EVAL_PATTERN = /\binnerHTML\b|\binsertAdjacentHTML\b|\beval\s*\(|\bnew\s+Function\b/;
const NETWORK_API_PATTERN = /\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\b/;

function namesCalledBy(pattern, source) {
  return Array.from(source.matchAll(pattern), (match) => match[1]);
}

/** Maps each source file to the files it uses via SimpleTodo.use, ignoring self-references. */
function buildDependencyGraph(files) {
  const sources = new Map(files.map((file) => [file, readProjectFile(file)]));
  const definingFileByName = new Map();
  for (const [file, source] of sources) {
    for (const name of namesCalledBy(DEFINE_CALL_PATTERN, source)) {
      definingFileByName.set(name, file);
    }
  }
  const graph = new Map();
  for (const [file, source] of sources) {
    const dependencies = namesCalledBy(USE_CALL_PATTERN, source)
      .map((name) => definingFileByName.get(name))
      .filter((dependency) => dependency !== undefined && dependency !== file);
    graph.set(file, [...new Set(dependencies)]);
  }
  return graph;
}

/** Returns the files forming the first cycle found in the graph, or null when there is none. */
function findCycle(graph) {
  const onPath = new Set();
  const finished = new Set();

  function visit(file, trail) {
    if (onPath.has(file)) {
      return [...trail, file];
    }
    if (finished.has(file)) {
      return null;
    }
    onPath.add(file);
    for (const dependency of graph.get(file) ?? []) {
      const cycle = visit(dependency, [...trail, file]);
      if (cycle) {
        return cycle;
      }
    }
    onPath.delete(file);
    finished.add(file);
    return null;
  }

  for (const file of graph.keys()) {
    const cycle = visit(file, []);
    if (cycle) {
      return cycle;
    }
  }
  return null;
}

test('NFR-13 loads scripts in index.html order', () => {
  const scriptPaths = listScriptSources();
  const { context, loadedPaths } = loadScripts(scriptPaths);
  assert.equal(scriptPaths[0], NAMESPACE_SCRIPT);
  assert.deepEqual(loadedPaths, scriptPaths);
  assert.equal(typeof context.SimpleTodo, 'object');
});

test('NFR-13 has no import or export in src/js', () => {
  const files = listJavaScriptFiles(SRC_JS_DIRECTORY);
  assert.ok(files.length > 0, 'expected at least one file in src/js');
  const filesWithModuleSyntax = files.filter((file) => MODULE_SYNTAX_PATTERN.test(readProjectFile(file)));
  assert.deepEqual(filesWithModuleSyntax, []);
});

test('NFR-11 every script element has a src', () => {
  const tags = listScriptTags();
  assert.ok(tags.length > 0, 'expected at least one script element in index.html');
  const sourcesWithoutSrc = tags.filter((tag) => !/\ssrc\s*=\s*"[^"]+"/i.test(tag));
  assert.deepEqual(sourcesWithoutSrc, []);
});

test('NFR-12 no dependency cycle', () => {
  const files = listScriptSources().filter((file) => file !== null);
  assert.equal(findCycle(buildDependencyGraph(files)), null);
});

test('NFR-12 the cycle check reports a cycle when one exists', () => {
  const graph = new Map([
    ['a.js', ['b.js']],
    ['b.js', ['c.js']],
    ['c.js', ['a.js']],
  ]);
  assert.deepEqual(findCycle(graph), ['a.js', 'b.js', 'c.js', 'a.js']);
});

test('NFR-3 index.html sets the exact CSP from architecture section 8', () => {
  const html = readProjectFile('index.html');
  const cspMetaTag = html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]*)"/i);
  assert.ok(cspMetaTag, 'expected a CSP meta tag in index.html');
  assert.equal(cspMetaTag[1], EXPECTED_CSP);
});

test('NFR-11 index.html has no inline script and no on* handler attribute', () => {
  const html = readProjectFile('index.html');
  const inlineScriptBodies = Array.from(html.matchAll(INLINE_SCRIPT_PATTERN), (match) => match[1].trim());
  assert.deepEqual(inlineScriptBodies.filter((body) => body.length > 0), []);
  assert.doesNotMatch(html, INLINE_HANDLER_PATTERN);
});

test('NFR-12 every SimpleTodo.use(name) is defined by an earlier script', () => {
  const definedNames = new Set();
  const missing = [];
  for (const file of listScriptSources().filter((source) => source !== null)) {
    const source = readProjectFile(file);
    for (const name of namesCalledBy(USE_CALL_PATTERN, source)) {
      if (!definedNames.has(name) && !namesCalledBy(DEFINE_CALL_PATTERN, source).includes(name)) {
        missing.push(`${file}: ${name}`);
      }
    }
    namesCalledBy(DEFINE_CALL_PATTERN, source).forEach((name) => definedNames.add(name));
  }
  assert.deepEqual(missing, []);
});

test('NFR-1 no innerHTML or eval in src/js', () => {
  const offenders = listJavaScriptFiles(SRC_JS_DIRECTORY).filter((file) =>
    UNSAFE_DOM_OR_EVAL_PATTERN.test(readProjectFile(file)),
  );
  assert.deepEqual(offenders, []);
});

test('NFR-3 no network API in src/js', () => {
  const offenders = listJavaScriptFiles(SRC_JS_DIRECTORY).filter((file) =>
    NETWORK_API_PATTERN.test(readProjectFile(file)),
  );
  assert.deepEqual(offenders, []);
});

