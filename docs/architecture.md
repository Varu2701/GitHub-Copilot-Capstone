# Architecture — Develop a Simple To-Do Application

Based on: docs/requirements.md v1   Version: 2   Status: Draft

## 1. Context & Goals

A single-page, client-only To-Do application. The user adds, views, completes (and reopens), edits and deletes tasks. Tasks are kept in the browser's local storage on the same device until deleted. No server, no account, no network calls carry task data (A-4). The design must be small: six user actions, one list, one key of local data.

Baseline decision (A-2 in the requirements is confirmed): a client-only single-page app is the right shape. The requirements exclude sync, accounts, and any server-owned API (Section 2 and A-3, A-4). A server would add failure modes (network, timeouts, auth) the requirements do not ask for. Revision is not needed.

Top drivers:
- Functional: FR-1 (add), FR-2/FR-3/FR-10 (title rules), FR-4 (view and empty state), FR-5 (persist across sessions), FR-6/FR-7/FR-8 (status), FR-9 (edit), FR-11 (delete), FR-13 (plain text), FR-14 (failed write keeps last good list).
- Quality: NFR-1/NFR-2 (security and validation at boundaries), NFR-4/NFR-5 (no data loss, unreadable data recovery), NFR-6 (200 ms visible update at 1,000 tasks), NFR-8/NFR-9 (keyboard and contrast), NFR-10 (four browsers), NFR-11/NFR-12 (automated tests and traceability).

## 2. Technology Choices

Each row lists at least two options. Where a choice is not driven by a requirement, the rationale says so.

| Concern | Options considered | Decision | Rationale (FR/NFR ids) |
|---------|--------------------|----------|------------------------|
| Language and module system | (a) Plain JavaScript ES modules with JSDoc types; (b) TypeScript compiled with tsc; (c) Framework-generated code (React, Vue, Svelte) | (a) Plain JavaScript ES modules | Native modules run in all four target browsers (NFR-10) with no build step. The repository's JavaScript guidance uses ES modules and `node:test`. TypeScript adds a compile step and a dev dependency for a small app. Rejected (c): a framework runtime and build pipeline for six actions has no requirement behind it. |
| UI approach | (a) Vanilla DOM (`createElement`, `textContent`, event listeners); (b) Component framework (React, Preact, Vue); (c) Lightweight web-components library (Lit) | (a) Vanilla DOM | Rendering user text through `textContent` is simple to audit and meets FR-13 and NFR-1 directly. A framework's templating would need the same discipline and adds a runtime dependency (security rule: prefer the standard library). The list is small (NFR-6 targets 1,000 rows); full re-render is fast enough. |
| Persistence | (a) `localStorage`, one namespaced key with a JSON envelope; (b) IndexedDB; (c) `sessionStorage`; (d) Cookies | (a) `localStorage` | FR-5 needs data to survive closing the browser; `sessionStorage` does not (rejected c). Cookies are limited to about 4 KB and are sent with requests (rejected d). IndexedDB is asynchronous and more complex, and is not needed for at most about 1,000 tasks of at most 255 code points each (about 0.5 MB, under typical 5 MB origin quotas) (rejected b). Synchronous writes keep NFR-4 simple: one `setItem` either succeeds or throws. |
| Storage ID generation | (a) `crypto.getRandomValues` into a 32-character hex string; (b) `crypto.randomUUID()`; (c) Counter plus timestamp | (a) `crypto.getRandomValues` | Supports FR-12 (identical titles are separate tasks) with unique ids. `randomUUID` exists only in secure contexts, so it would fail if the app is opened over plain HTTP on a non-local host (rejected b). A counter can collide after reload (rejected c). |
| Timestamps | (a) ISO 8601 UTC strings; (b) Epoch milliseconds | (a) ISO 8601 UTC strings | Readable when inspecting stored data, and no locale or timezone logic is needed. Timestamps are not displayed (no requirement), so the format is a storage choice only. |
| Build and tooling | (a) No bundler; static files served as-is; (b) Vite; (c) esbuild or webpack | (a) No bundler | The app has no dependencies to bundle. A small stdlib static server (`scripts/serve.js`) is needed because Chrome blocks ES modules loaded from `file://`. Bundlers add dev dependencies with no requirement behind them (rejected b, c). |
| Unit test runner | (a) `node:test` with `node:assert/strict`; (b) Jest; (c) Vitest | (a) `node:test` | Built into Node 22; no dependency (security rule). Matches the repository's testing instructions. Jest and Vitest add dependencies and configuration for no gain. |
| Browser acceptance tests (NFR-7, NFR-8, NFR-9, NFR-10, AC1 to AC6) | (a) `playwright` library (dev dependency only) run under `node:test`; (b) Selenium WebDriver; (c) Manual checklist only; (d) jsdom for DOM tests | (a) `playwright` 1.65.2 (exact pin), dev dependency only | NFR-10 needs real Chromium, Firefox and WebKit engines, which only a browser driver provides. Selenium is excluded by the testing instructions for this app. A manual checklist cannot be re-run in CI (NFR-11). jsdom is not a real browser and would be a second runtime dependency. This is the only new dependency. Approved at G2 as a dev-only dependency (D-1, Section 11.2). Version pinned in Section 8. |
| DOM logic testing | (a) Keep all rules and view-models pure, so Node tests cover them; renderer checked in browser tests; (b) jsdom in Node tests | (a) Pure rules plus browser tests | Keeps the Node test suite hermetic with no DOM dependency (NFR-11). The renderer is thin, so its behaviour is checked where it matters: real DOM, real keyboard. |
| Security headers | (a) `<meta http-equiv="Content-Security-Policy">` in `index.html`; (b) HTTP headers from a server | (a) Meta CSP | There is no application server (A-4). The meta policy blocks inline scripts and all network requests from the page (`connect-src 'none'`), which supports NFR-1 and NFR-3 in the browser. |
| Runtime and dependency policy | (a) Node 22 LTS for tooling and tests; zero runtime dependencies; one dev dependency; (b) Node 20 | (a) Node 22 LTS | Node 20 reached end of life in April 2026, before this document's date. Node 22 provides `node:test` globs and built-in `crypto`. Runtime dependencies stay at zero (NFR-3 and security rules). |

## 3. Component Diagram

Dependencies point inward: UI and wiring depend on the controller; the controller depends on pure domain modules and on an injected repository; only the repository touches `localStorage`.

```mermaid
flowchart LR
  subgraph UI["UI layer (DOM)"]
    APP["app.js (composition root, event wiring)"]
    RND["task-list-renderer.js"]
    FBK["feedback-view.js"]
    VM["task-view-model.js"]
    PAGE["index.html + styles.css"]
  end
  subgraph APPL["Application layer"]
    CTL["task-controller.js"]
  end
  subgraph DOMAIN["Domain (pure, no browser APIs)"]
    VAL["title-validator.js"]
    STATE["task-state.js"]
    CODEC["task-codec.js"]
  end
  subgraph STORE["Storage edge"]
    REPO["task-repository.js"]
    ADP["storage-adapter.js"]
  end
  MSG["messages.js (all user-visible text)"]
  LS[("localStorage")]

  APP --> CTL
  APP --> RND
  APP --> FBK
  APP --> REPO
  APP --> ADP
  RND --> VM
  VM --> MSG
  FBK --> MSG
  CTL --> VAL
  CTL --> STATE
  CTL -. injected repository .-> REPO
  REPO --> CODEC
  REPO --> ADP
  CODEC --> VAL
  ADP --> LS
```

Rules that follow from the diagram:
- `domain/*` imports only other `domain/*` modules and `messages.js` is never imported by domain code. Domain returns reason codes; the UI maps codes to text.
- `task-controller.js` receives the repository as a parameter. Tests pass a fake repository.
- `app.js` is the only module that reads the globals `document`, `window`, `crypto` and `localStorage`. It creates the storage adapter and passes the dependencies down.

## 4. Components & Responsibilities

| Component | Responsibility | Inputs | Outputs | Covers (FR/NFR) |
|-----------|----------------|--------|---------|-----------------|
| `app.js` | Composition root. Creates the adapter, repository, controller and UI objects. Wires DOM events to controller actions. Holds UI-only state (which row is in edit mode, which input is focused). Calls the renderer after each action. No rules here. | DOM events; `crypto`; `localStorage` (global, read here only) | Calls to controller; render calls | FR-1, FR-7, FR-9, NFR-3, NFR-8 |
| `index.html`, `styles.css` | Page structure, labels, the form, the list container, the notice area. CSP meta tag. Focus styles, status colours with contrast of at least 4.5:1 (NFR-9), and a layout that keeps messages next to the input at 1280×720 (NFR-7). | Browser | Rendered page | FR-6, FR-13, NFR-1, NFR-3, NFR-7, NFR-8, NFR-9, NFR-10 |
| `messages.js` | Single owner of all user-visible text: validation messages, save error, unreadable-data notice, empty-list text, status labels, `Not Found`. Exports named constants (`UPPER_SNAKE_CASE`). | None | String constants | FR-2, FR-3, FR-4, FR-6, FR-14, NFR-3, NFR-5, NFR-7 |
| `domain/title-validator.js` | Pure. Checks type, trims, counts code points, returns `{ ok, title }` or `{ ok:false, reason }` with reason `REQUIRED` or `TOO_LONG`. Owns `MAX_TITLE_LENGTH = 255`. | Raw title (unknown type) | Result object | FR-1, FR-2, FR-3, FR-9, FR-10, NFR-2 |
| `domain/task-state.js` | Pure. Immutable operations on a task array: `createTask`, `renameTask`, `setCompleted`, `removeTask`. Each returns a new array and does not touch storage. Tasks are identified by `id`, never by title. New tasks are appended, so array order is creation order. | Task array; id; title; `now` ISO string | New task array; or `{ ok:false, reason:'NOT_FOUND' }` when the id is unknown | FR-1, FR-7, FR-8, FR-9, FR-11, FR-12, FR-15 |
| `domain/task-codec.js` | Pure. Encodes the task array to the stored JSON envelope. Decodes stored text: parses JSON, checks the envelope, normalises each record. Missing, non-text or empty-after-trim title becomes `null`; a title over 255 code points is kept as stored (D-4). Invalid `completed` becomes `false`. Invalid timestamps become `null`. Duplicate or missing ids get a new id from the injected id factory. | Stored text or task array; id factory | `{ ok, tasks }` or `{ ok:false, reason:'UNREADABLE' }`; or encoded string | FR-4, FR-5, FR-12, NFR-5 |
| `storage/storage-adapter.js` | The only code that calls the injected storage object. Reads and writes one key. Wraps every call in `try/catch` and returns results: `{ ok:true, raw }`, `{ ok:true }`, or `{ ok:false, reason:'UNAVAILABLE' or 'QUOTA' or 'WRITE_FAILED' }`. Never throws. | Injected storage object (`localStorage` in production); key name; string | Result objects | FR-1, FR-5, FR-14, NFR-3, NFR-4, NFR-6 |
| `storage/task-repository.js` | Load and save with recovery rules. Load: read raw, decode, and report whether the notice is needed. Save: copy unreadable raw text to a backup key once per session, write the new envelope, and report success only after the write succeeded. Blocks writes for the session if the read itself failed (see Section 7). | Adapter; codec; id factory | `loadTasks()` returns `{ tasks, notice }`; `saveTasks(tasks)` returns `{ ok }` or `{ ok:false, reason }` | FR-1, FR-4, FR-5, FR-7, FR-11, FR-14, NFR-4, NFR-5 |
| `controller/task-controller.js` | Application actions: `addTask`, `renameTask`, `setCompleted`, `deleteTask`, `load`, `getTasks`. For each change: validate (via validator), compute the next array (via state), save (via repository), and commit to the in-memory list only after the save succeeds. Returns `{ ok, tasks }` or `{ ok:false, reason }`. | Raw user input; ids; repository; id factory; clock | Result objects with reason codes | FR-1, FR-2, FR-3, FR-7, FR-8, FR-9, FR-10, FR-11, FR-14, NFR-2, NFR-4, NFR-6 |
| `ui/task-view-model.js` | Pure. Turns the task array into display rows: title (or `Not Found` when `null`; over-length stored titles as stored, D-4), status label `Completed` or `Pending` (default `Pending`), `completed` boolean for the checkbox, and whether the list is empty. | Task array | Row objects with display strings | FR-4, FR-6, FR-13, FR-15, NFR-1, NFR-5, NFR-9 |
| `ui/task-list-renderer.js` | Builds and replaces list rows from view-model output using `createElement` and `textContent` only. Each row: checkbox with label text (status), title text, Edit and Delete buttons. In edit mode: text input with Save and Cancel. Receives callbacks (`onToggle`, `onRename`, `onDelete`, ...) from `app.js`; does not import the controller. | Row objects; handler callbacks; edit-mode state | DOM updates | FR-1, FR-4, FR-6, FR-7, FR-8, FR-9, FR-11, FR-12, FR-13, NFR-1, NFR-6, NFR-8 |
| `ui/feedback-view.js` | Shows and clears the message next to the add input, next to the edited row, and the page-level notice (unreadable data, save failure). Uses `role="alert"` on messages. | Message strings | DOM updates | FR-2, FR-3, FR-10, FR-11, FR-14, NFR-5, NFR-7 |
| `scripts/serve.js` | Dev and test static server (Node stdlib only). Serves `src/` on `127.0.0.1` only. Rejects any path containing `..` or resolving outside `src/`. Used by the browser tests and manually. | Port (env var, optional) | HTTP responses | NFR-10 |
| `scripts/check-test-ids.js` | Traceability check (stdlib). Scans test names for FR, NFR and AC ids and fails if any id in `docs/requirements.md` has no test. | Test files; requirements file | Pass or fail report with missing ids | NFR-11, NFR-12 |

## 5. Data Flow

### 5.1 Main flow: add a task

```mermaid
sequenceDiagram
  actor User
  participant APP as app.js
  participant CTL as task-controller
  participant VAL as title-validator
  participant STATE as task-state
  participant REPO as task-repository
  participant ADP as storage-adapter
  participant RND as task-list-renderer
  participant FBK as feedback-view

  User->>APP: Activate Add with title text
  APP->>CTL: addTask(rawTitle)
  CTL->>VAL: validateTitle(rawTitle)
  alt invalid (empty, whitespace only, over 255)
    VAL-->>CTL: ok false, reason REQUIRED or TOO_LONG
    CTL-->>APP: ok false, reason
    APP->>FBK: show message next to input
    Note over APP: input keeps the entered text, list unchanged
  else valid
    VAL-->>CTL: ok true, title
    CTL->>STATE: createTask(tasks, title, newId, now)
    STATE-->>CTL: nextTasks
    CTL->>REPO: saveTasks(nextTasks)
    REPO->>ADP: writeRaw(encoded envelope)
    alt write succeeded
      ADP-->>REPO: ok true
      REPO-->>CTL: ok true
      Note over CTL: commit nextTasks to memory
      CTL-->>APP: ok true, tasks
      APP->>RND: render(viewModel of tasks)
      APP->>FBK: clear messages and clear input
    else write rejected
      ADP-->>REPO: ok false, reason
      REPO-->>CTL: ok false, reason SAVE_FAILED
      CTL-->>APP: ok false, list unchanged
      APP->>FBK: show save error, keep input text
    end
  end
```

Edit, complete, reopen and delete follow the same path. The validation step is skipped for complete, reopen and delete. For edit, the validator runs before the write, exactly as for add. Each action commits to memory only after a successful save (FR-14, NFR-4).

### 5.2 Load on start

```mermaid
sequenceDiagram
  participant APP as app.js
  participant REPO as task-repository
  participant ADP as storage-adapter
  participant CODEC as task-codec
  participant RND as task-list-renderer
  participant FBK as feedback-view

  APP->>REPO: loadTasks()
  REPO->>ADP: readRaw()
  alt read throws or storage unavailable
    ADP-->>REPO: ok false, reason UNAVAILABLE
    REPO-->>APP: tasks empty, notice UNREADABLE, writes blocked
  else nothing stored
    ADP-->>REPO: ok true, raw null
    REPO-->>APP: tasks empty, no notice
  else text stored
    ADP-->>REPO: ok true, raw text
    REPO->>CODEC: decode(raw, newId)
    alt envelope not readable
      CODEC-->>REPO: ok false, reason UNREADABLE
      REPO-->>APP: tasks empty, notice UNREADABLE, backup on first save
    else envelope readable
      CODEC-->>REPO: tasks, null where title or timestamp missing
      REPO-->>APP: tasks, no notice
    end
  end
  APP->>FBK: show notice if present
  APP->>RND: render(viewModel of tasks)
```

### 5.3 Narrative

Main flow. On start, `app.js` loads tasks and renders them. A user action goes to the controller, which validates and computes the next list. The repository saves it. Only after a successful save does the controller replace the in-memory list. The renderer then redraws from the new list. Rendering is always from the controller's list, never from the DOM.

Failure flows:
- API failure: not applicable. The application has no network calls (A-4).
- Missing file: not applicable as a file. For storage, "nothing stored" (`raw` is `null`) is the first-run state. It shows "No tasks yet." with no notice (FR-4).
- Empty input: a title that is empty or whitespace only is rejected before any write with "Task title is required." The input keeps its text and the list is unchanged (FR-2).
- Over-length input: a title over 255 code points after trim is rejected with "Task title must be 255 characters or fewer." (FR-3, FR-10).
- Write rejected (quota, storage disabled, or any exception): the controller returns `SAVE_FAILED`. The in-memory list stays as it was. The page shows "Unable to save the task. Please try again." The input keeps the user's text so the action can be retried (FR-14).
- Read throws (storage disabled or blocked): the app starts empty with "Saved tasks could not be read." Writes are blocked for the session, so no write can replace data that was not read (Section 7).
- Unreadable envelope (JSON parse error, wrong shape): the app starts empty with the same notice. Before the first successful save, the raw text is copied to the backup key, so nothing is lost silently (Section 7).
- Partial data: a record with a missing, non-text or empty title is loaded with `title: null`. The view-model shows `Not Found` in its place. A record whose title is over 255 code points is loaded as stored and shown as-is (D-4). The row keeps its checkbox and Delete button so the user can remove it. Invalid `completed` is shown as Pending. Invalid timestamps are kept as `null` and are not displayed.

## 6. Data Model / File Formats

### 6.1 Task (in memory and in storage)

| Field | Type | Required | Rules | Shown to user |
|-------|------|----------|-------|---------------|
| `id` | string, 32 lowercase hex characters | yes | Unique within the list. Generated from `crypto.getRandomValues`. A missing or duplicate id on load is replaced with a new id. | No |
| `title` | string or `null` | yes (may be `null` on load only) | After trim, 1 to 255 code points on write (validated, FR-3). On load: `null` means the stored title was missing, not text, or empty after trim; displayed as `Not Found` (only `task-view-model.js` performs this mapping). A stored title over 255 code points is loaded as stored and shown as-is (D-4). | Yes |
| `completed` | boolean | yes | `false` means Pending, `true` means Completed. Any non-boolean on load becomes `false`. | Yes, as text label |
| `createdAt` | ISO 8601 UTC string, or `null` | yes (may be `null` on load only) | Set once on add. | No |
| `updatedAt` | ISO 8601 UTC string, or `null` | yes (may be `null` on load only) | Set on add, rename and status change. | No |

There is no `status` string field. Status is derived from `completed` for display. This avoids two sources of truth.

### 6.2 Storage envelope

- Storage key: `simple-todo.tasks` (one key, UTF-8 text in `localStorage`).
- Backup key (used only for unreadable data, Section 7): `simple-todo.tasks.unreadable-backup`.
- Envelope version field: `schemaVersion`, value `1`. Used only to reject unknown shapes on load. No migration code is planned (YAGNI).

Example (fake values):

```json
{
  "schemaVersion": 1,
  "tasks": [
    {
      "id": "3f2a9c1e0b7d4e8f9a6b5c4d3e2f1a0b",
      "title": "Buy milk",
      "completed": false,
      "createdAt": "2026-01-01T09:00:00.000Z",
      "updatedAt": "2026-01-01T09:00:00.000Z"
    },
    {
      "id": "0a1b2c3d4e5f60718293a4b5c6d7e8f9",
      "title": null,
      "completed": true,
      "createdAt": null,
      "updatedAt": null
    }
  ]
}
```

The second record shows a load rule: a missing title is stored as `null` and rendered as `Not Found` by the view-model. An unknown timestamp is also `null`.

Note for implementers: the codec writes `null` for missing values. The text `Not Found` is a display value only and is never written to storage.

### 6.3 Validation rules (single definition, in `title-validator.js`)

- Type: must be a string. Anything else is `REQUIRED`.
- Trim: `String.prototype.trim()` (removes spaces, tabs and newlines). Internal spaces are kept (A-1).
- Empty after trim: `REQUIRED`.
- Length: `Array.from(trimmed).length`, which counts code points (A-2). If greater than 255, `TOO_LONG`.
- Scope: these rules apply on write (add and edit). On load, `task-codec` does not apply the length rule; a stored over-length title is kept as stored (D-4).
- The HTML `maxlength` attribute is not used. It counts UTF-16 units and would disagree with the rule for characters outside the Basic Multilingual Plane.

## 7. Error Handling Strategy

| Failure | Detection | User message (from `messages.js`) | State after failure | Recovery |
|---------|-----------|-----------------------------------|---------------------|----------|
| Title empty or whitespace only | `title-validator` returns `REQUIRED` | "Task title is required." | Input text kept; list unchanged; no write | User edits and retries |
| Title over 255 code points | `title-validator` returns `TOO_LONG` | "Task title must be 255 characters or fewer." | Input kept; no write | User shortens and retries |
| Write rejected (quota, disabled, exception) | `storage-adapter` returns `ok:false` | "Unable to save the task. Please try again." | In-memory list unchanged; input kept | User retries; state matches the last successful save |
| Read throws (storage disabled or blocked) | `storage-adapter` returns `UNAVAILABLE` on read | "Saved tasks could not be read." | Empty list; writes blocked for the session so data that was not read is never overwritten. Save attempts show the save error. | Reload after the storage problem is fixed |
| Stored envelope not parseable or wrong shape | `task-codec` returns `UNREADABLE` | "Saved tasks could not be read." | Empty list; raw text copied to backup key before the first successful save of the session; then writes allowed | User can still use the app; backup holds the old text on the same device |
| Stored record with missing, non-text or empty title | `task-codec` sets `title: null` | Row shows `Not Found` (no notice) | Row kept, so the user can delete it | Edit (must enter a valid title) or Delete |
| Stored record with invalid `completed` | `task-codec` sets `false` | Row shows `Pending` | Row kept | Mark completed |
| Stored record with invalid timestamp | `task-codec` sets `null` | Not displayed | Row kept | None needed |
| Duplicate or missing id on load | `task-codec` assigns a new id | None | Both rows kept | None needed |
| Stored title over 255 code points (only if storage was edited outside the app) | `task-codec` keeps the stored text (no length check on load) | Row shows the stored title as-is (Decision D-4; no notice) | Row kept | Edit (validated on save, so a shorter title is required) or Delete |
| Unknown task id in a controller action (for example a stale row) | `task-state` returns `NOT_FOUND` | "Unable to save the task. Please try again." | List unchanged | Reload |

Rules for all error paths:
- Results are returned as objects with reason codes. Expected failures are not thrown.
- The controller mutates memory only after a successful save (fail atomically).
- Errors shown to the user contain no stack traces, no paths, no task contents and no storage key names.
- The app writes nothing to the console. Reasons are returned to `app.js`, which shows only the mapped message.
- Storage exceptions are caught at the adapter edge only. No other code wraps `localStorage`.

## 8. Security Considerations

- Secrets handling: the application needs no secrets, tokens or credentials. None are stored in code, fixtures, storage or logs. Test fixtures use fake data only.
- Input validation: every boundary validates. User input passes through `title-validator` before any write (NFR-2). Data read from storage is checked for type and shape in `task-codec` before use, because local storage can be edited by the user or another script on the same origin. Length is not re-checked on load (D-4); titles are rendered as text only.
- Output encoding (NFR-1, FR-13): all task text is written with `textContent`. The code never uses `innerHTML`, `insertAdjacentHTML`, `eval`, `new Function` or inline event attributes.
- Content Security Policy: `index.html` sets `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'`. Inline scripts and any network request from the page are blocked by the browser (NFR-3). Scripts and styles are external files in `src/`.
- No network: the code contains no `fetch`, `XMLHttpRequest`, `WebSocket` or `navigator.sendBeacon`. Tests verify that no request is made (NFR-3).
- Logging: none. No console output of task data (NFR-3).
- Dependency policy: runtime dependencies are zero. One dev dependency is approved at G2 (D-1): `playwright` pinned to exact version `1.65.2` in `package.json` (no `^` or `~` range) and locked in `package-lock.json`. Version taken from the npm registry on 2026-12-10; re-check at each release (R-2). Run `npm audit` at verification. Any additional dependency needs a stated reason and human approval.
- Least privilege: the static server reads only `src/`, binds to `127.0.0.1`, and rejects `..` and any path outside `src/`. The app requests no browser permissions.
- Local data: task text is stored in the browser on the user's device only. Users can clear it through the browser. The backup key (Section 7) also stays on the device.
- Output documents: no absolute local paths, tokens or hostnames are written into any document.

## 9. Testing Strategy

Test names include the requirement ID (for example `fr3_rejects_256_code_points`). `npm run check:trace` checks that every FR, NFR and AC id appears in at least one test name or test file header (NFR-12).

### 9.1 Unit tests (Node, hermetic, `tests/unit/`)

| Test file | Component | Requirement coverage | Technique |
|-----------|-----------|----------------------|-----------|
| `title-validator.test.js` | `title-validator.js` | FR-1 (boundaries 1 and 255), FR-2 (empty, spaces, tab and newline, "  a" passes), FR-3 (255 passes, 256 rejected), FR-10, NFR-2 | Boundary values, equivalence classes, non-string input, astral characters counted as one code point |
| `task-state.test.js` | `task-state.js` | FR-1 (append, pending default), FR-7, FR-8, FR-9 (rename keeps status), FR-11 (remove one of three), FR-12 (duplicate titles, distinct ids), FR-15 (order preserved after toggle), unknown id returns `NOT_FOUND` | Positive, negative, idempotent repeat |
| `task-codec.test.js` | `task-codec.js` | FR-5 (round trip), FR-6 (invalid `completed` becomes `false`), FR-12, D-4 (over-length stored title is kept as stored, not set to `null`), NFR-5 (missing title on load becomes `null`; non-JSON, wrong shape, empty string, array top level) | Malformed input, missing fields, duplicate ids |
| `task-repository.test.js` | `task-repository.js` with fake adapter | FR-4 (zero tasks is not an error), FR-5, FR-14 (write rejected leaves caller state unchanged), NFR-4 (read throws blocks writes; unreadable envelope backs up once, then writes), NFR-5 | Fake adapter with scripted results, including exceptions |
| `task-controller.test.js` | `task-controller.js` with fake repository | FR-1, FR-2, FR-3, FR-7, FR-8, FR-9, FR-10, FR-11, FR-14 (retry after failure does not duplicate), NFR-2 (invalid input never calls save), NFR-4 (memory unchanged after failed save) | Fake repository records calls; asserts that no save call happens on invalid input |
| `task-view-model.test.js` | `task-view-model.js` | FR-4 (empty flag), FR-6 (labels `Completed` and `Pending`), FR-13 (title passed through unchanged, no escaping in model), NFR-5 (`null` title becomes `Not Found`), NFR-9 (label present for every row) | Table-driven |

Each unit test file uses `node:test` and `node:assert/strict`.

### 9.2 Browser tests (Playwright library under `node:test`, `tests/e2e/`)

Run against `scripts/serve.js`. Browsers: Chromium (also Microsoft Edge channel where installed), Firefox and WebKit (the Safari engine, see R-1).

| Test file | Requirement coverage |
|-----------|----------------------|
| `add-view.e2e.test.js` | AC1, AC2, FR-1, FR-4 (empty text and one row), FR-12 (duplicate titles), FR-15 |
| `status.e2e.test.js` | AC3, FR-6 (labels in DOM), FR-7, FR-8, NFR-9 (contrast computed from styles, at least 4.5:1) |
| `edit-delete.e2e.test.js` | AC4, AC5, FR-9 (save and cancel), FR-10 (edit to empty shows message, title kept), FR-11 |
| `validation.e2e.test.js` | AC6, FR-2, FR-3, NFR-7 (message visible in 1280×720 viewport with input) |
| `persistence.e2e.test.js` | FR-5 (reload and new page keep data), NFR-4 (100 consecutive reload cycles, zero tasks lost) |
| `safety.e2e.test.js` | FR-13 (`Tom & Jerry`, `<img src=x onerror=...>`, 255 `<` characters), NFR-1 (no script runs and no injected elements), NFR-3 (no network requests other than the page itself) |
| `failure.e2e.test.js` | FR-14 (`setItem` replaced by a throwing function through an init script; list unchanged; input kept), NFR-5 (corrupt stored value shows notice and empty list; record with missing title shows `Not Found`; D-4 over-length stored title shown as stored), FR-11 with write failure |
| `keyboard.e2e.test.js` | NFR-8 (Tab, Enter and Space for add, edit, save, cancel, complete, delete; no pointer input) |
| `performance.e2e.test.js` | NFR-6 (1,000 seeded tasks; visible update within 200 ms at the 95th percentile over 50 actions, on the reference machine, A-7) |

### 9.3 Checks

- Traceability: `npm run check:trace` (NFR-12). Fails if any FR, NFR or AC has no test name reference.
- Test independence: each test creates its own storage state; no test depends on order (testing instructions).
- Fixtures: `tests/fixtures/` holds seed JSON for unreadable, missing-title and 1,000-task cases. Fake values only.
- Network: unit tests run with the network disabled. Browser tests fail if any request leaves the origin (NFR-3, NFR-11).
- Security checks at verification: `npm audit`, and grep of `src/` for `innerHTML`, `insertAdjacentHTML`, `eval` and `new Function` (expected: no matches).

## 10. Project Structure

```text
index.html                      -> see src/index.html
package.json                    -> scripts: test, test:e2e, check:trace, serve; engines node >=22
package-lock.json               -> locked dev dependency tree
.gitignore                      -> existing; keep node_modules and .env ignored
src/
  index.html                    page shell, CSP meta tag, form, list, notice area
  styles.css                    layout, focus styles, status colours
  app.js                        composition root and DOM event wiring
  messages.js                   all user-visible text constants
  domain/
    title-validator.js          pure title rules (MAX_TITLE_LENGTH = 255)
    task-state.js               pure immutable task operations
    task-codec.js               pure encode and decode with record normalisation
  storage/
    storage-adapter.js          only code that touches the injected storage object
    task-repository.js          load and save with recovery and backup rules
  controller/
    task-controller.js          application actions: validate, compute, save, commit
  ui/
    task-view-model.js          pure display rows (Not Found, Completed, Pending)
    task-list-renderer.js       DOM rows via createElement and textContent
    feedback-view.js            messages and notices with role="alert"
scripts/
  serve.js                      stdlib static server for src/ (127.0.0.1 only)
  check-test-ids.js             traceability check for FR, NFR and AC ids
tests/
  unit/                         node:test files named *.test.js (section 9.1)
  e2e/                          browser tests named *.e2e.test.js (section 9.2)
  fixtures/                     seed storage JSON (fake values only)
  support/                      shared helpers (fake repository, fake storage, contrast calculation)
```

Naming rules for implementers (from the repository's JavaScript conventions): kebab-case file names; camelCase functions; PascalCase only if a class is introduced (none is required); UPPER_SNAKE_CASE module constants; named exports only; relative imports with `.js` extension; `const` by default.

Module-level note: the architecture uses factory functions (`createTaskController`, `createTaskRepository`, `createStorageAdapter`, `createTaskListRenderer`) that take their dependencies as parameters. No classes are needed.

Entry points:
- `npm test` runs `node --test "tests/unit/**/*.test.js"`.
- `npm run test:e2e` runs `node --test "tests/e2e/**/*.e2e.test.js"`.
- `npm run check:trace` runs `node scripts/check-test-ids.js`.
- `npm run serve` runs `node scripts/serve.js` (port from `PORT`, default `3000`; optional, no secrets).

## 11. Risks & Open Questions

### 11.1 Risks

| ID | Risk | Impact | Mitigation |
|----|------|--------|------------|
| R-1 | Safari is not available on Windows. WebKit (Playwright) is a proxy for the Safari engine, not Safari itself. | NFR-10 may pass in tests and still fail in Safari | Run the browser suite on a macOS machine with real Safari before release. Record the result in the verification report. This is a manual step. |
| R-2 | Playwright bundles browser builds that may be older than "latest stable" (NFR-10, A-8). | Tests may pass on a build that is not the latest stable | Update the pinned Playwright version and reinstall browsers at each release; record browser versions in the verification output. |
| R-3 | `localStorage` is per origin and can be cleared by the user, by the browser, or by another script on the same origin. | Tasks lost (NFR-4 scope) | Accepted limit of A-3 (same device, same browser). Keep the key namespaced. No other script runs on this origin. |
| R-4 | Storage quota: about 5 MB per origin in common browsers. 1,000 tasks of 255 code points use about 0.5 MB. | Quota failure at very large volumes | FR-14 handles it with the save error. Not a risk at the A-7 volume. |
| R-5 | Full re-render on every action may exceed 200 ms at 1,000 tasks on slow machines (NFR-6). | NFR-6 failure | First mitigation: update only the changed row. Not built now (no evidence yet). Measured by `performance.e2e.test.js`. |
| R-6 | A workspace `.env` file was reported by the SDLC state file as containing a live-looking token. It was not opened by the architect. | Credential exposure if committed | Human to confirm `.env` is git-ignored, that the value is rotated, and that `.env.example` holds placeholders only (security instructions). Not part of this design. |
| R-7 | `src/` is absent in the workspace. The repository's JavaScript guidance describes module names that are not yet in code. | Naming drift | This document is the source of names. The implementer follows Section 10. |
| R-8 | The unreadable-data backup key keeps user task text on the device after recovery. | Privacy: task text remains in storage | Stays on the same device (A-3, A-4). Decision D-3 asks product to accept the backup or remove it. |

### 11.2 Open questions

No blocking questions. The design can proceed with the decisions below. Each one has a default that the design already uses. Confirm them at the human gate.

| ID | Question | Default used in this design | Owner |
|----|----------|-----------------------------|-------|
| D-1 | Approve one new dev dependency (`playwright`) for browser acceptance tests, needed for NFR-10. | APPROVED at G2 (human decision): dev-only, exact-pinned at `1.65.2`. Without it, NFR-10 can only be checked manually. | Architect and human approver |
| D-2 | Include reopen (FR-8) now? | Yes. The same checkbox toggles both ways, so FR-8 costs nothing extra. If excluded, the checkbox must be disabled once checked (A-10). | Product owner (OI-8) |
| D-3 | Keep the unreadable-data backup key (`simple-todo.tasks.unreadable-backup`)? | Yes. It preserves data that cannot be read, consistent with "never lose data". Alternative: no backup, overwrite on first save (simpler, loses unreadable text). | Product owner |
| D-4 | A stored title over 255 code points (possible only if storage was edited outside the app): show `Not Found`, truncate it, or show it as stored? | REVISED at G2 by human: validate on write; show an over-length stored title as-is (not `Not Found`, not truncated). `Not Found` is used only for a missing title (NFR-5). Validation on write stays (NFR-2, FR-3). The requirements do not require hiding invalid stored data. NFR-2's target "0 invalid titles found in stored data after the test run" holds only when tests write through the validator; seeded over-length fixtures are a deliberate exception. | Product owner |
| D-5 | Is Node 22 LTS acceptable as the minimum runtime for developers and CI? | Yes. Node 20 reached end of life in April 2026. | Architect (confirm with human) |

## 12. Requirement Coverage

Every FR and NFR maps to at least one component. Acceptance criteria AC1 to AC6 are included for NFR-12 traceability.

| Requirement | Component(s) |
|-------------|--------------|
| FR-1 (add a task) | `app.js`; `task-controller.js`; `title-validator.js`; `task-state.js`; `task-repository.js`; `storage-adapter.js`; `task-list-renderer.js` |
| FR-2 (reject empty or whitespace title, message next to input) | `title-validator.js`; `task-controller.js`; `feedback-view.js`; `messages.js` |
| FR-3 (reject over 255 code points on add and edit) | `title-validator.js`; `task-controller.js`; `feedback-view.js`; `messages.js` |
| FR-4 (show all tasks on open; "No tasks yet.") | `task-repository.js`; `task-codec.js`; `task-view-model.js`; `task-list-renderer.js`; `messages.js` |
| FR-5 (keep tasks across sessions) | `storage-adapter.js`; `task-repository.js`; `task-codec.js` |
| FR-6 (status text Completed or Pending; not colour only) | `task-view-model.js`; `task-list-renderer.js`; `index.html`, `styles.css`; `messages.js` |
| FR-7 (mark completed; title unchanged) | `app.js`; `task-controller.js`; `task-state.js`; `task-repository.js`; `task-list-renderer.js` |
| FR-8 (Should: mark pending again) | `task-controller.js`; `task-state.js` (same operation as FR-7 with `completed:false`); `task-list-renderer.js` (checkbox) |
| FR-9 (edit title and save; cancel discards) | `app.js` (edit-mode state); `task-list-renderer.js`; `task-controller.js`; `task-state.js`; `title-validator.js` |
| FR-10 (edit uses FR-2 and FR-3 rules; old title kept on failure) | `title-validator.js`; `task-controller.js`; `feedback-view.js` |
| FR-11 (delete without confirmation) | `task-list-renderer.js`; `task-controller.js`; `task-state.js`; `task-repository.js`; `feedback-view.js` (save error) |
| FR-12 (duplicate titles are separate tasks) | `task-state.js` (identity by id); `task-codec.js` (id normalisation); `task-list-renderer.js` |
| FR-13 (markup in titles is plain text) | `task-list-renderer.js` (`textContent`); `index.html` (CSP); `task-view-model.js` (no escaping, no HTML) |
| FR-14 (failed write keeps last saved list; message; input kept) | `task-controller.js` (commit after save); `task-repository.js`; `storage-adapter.js`; `feedback-view.js`; `messages.js` |
| FR-15 (Should: oldest first) | `task-state.js` (append; no sorting); `task-view-model.js` (keeps order) |
| NFR-1 (plain text rendering, no script) | `task-list-renderer.js`; `index.html` (CSP); `task-view-model.js` |
| NFR-2 (validate before any write, on add and edit) | `title-validator.js`; `task-controller.js` |
| NFR-3 (no secrets or task data in logs or outbound requests) | `index.html` (`connect-src 'none'`); `app.js` (no network, no logging); `storage-adapter.js`; `messages.js` (no task text in messages) |
| NFR-4 (no loss on failed write or closing mid-action) | `task-controller.js` (commit after save); `storage-adapter.js` (single `setItem`); `task-repository.js` (write blocking on read failure) |
| NFR-5 (unreadable data: empty list and notice; `Not Found` for missing titles) | `task-repository.js`; `task-codec.js`; `task-view-model.js`; `feedback-view.js`; `messages.js` |
| NFR-6 (visible update within 200 ms at 1,000 tasks) | `task-list-renderer.js`; `task-controller.js` (synchronous update); `storage-adapter.js` (synchronous write); `performance.e2e.test.js` |
| NFR-7 (messages next to the input, visible at 1280×720) | `feedback-view.js`; `index.html`, `styles.css`; `messages.js` |
| NFR-8 (keyboard-only operation) | `index.html` (native form, buttons, checkbox); `task-list-renderer.js`; `styles.css` (focus); `app.js` (Enter submits) |
| NFR-9 (text labels and contrast of at least 4.5:1) | `task-view-model.js` (label in every row); `styles.css` (colours); `status.e2e.test.js` |
| NFR-10 (latest stable Chrome, Edge, Firefox, Safari) | `index.html`, `styles.css` (standard features only); `scripts/serve.js`; browser tests under `tests/e2e/` (R-1, R-2) |
| NFR-11 (every FR scenario automated, no network) | `tests/unit/`; `tests/e2e/`; `scripts/check-test-ids.js` |
| NFR-12 (every FR, NFR and AC referenced by a test) | `scripts/check-test-ids.js`; test names in `tests/unit/` and `tests/e2e/` |
| AC1 (Add Task) | FR-1 components; `add-view.e2e.test.js` |
| AC2 (View Tasks) | FR-4 and FR-5 components; `add-view.e2e.test.js`; `persistence.e2e.test.js` |
| AC3 (Complete Task) | FR-7 and FR-6 components; `status.e2e.test.js` |
| AC4 (Edit Task) | FR-9 and FR-10 components; `edit-delete.e2e.test.js` |
| AC5 (Delete Task) | FR-11 components; `edit-delete.e2e.test.js` |
| AC6 (Empty Task Validation) | FR-2 components; `validation.e2e.test.js` |

## 13. Revision History

| Version | Date | Change | Trigger (review finding / human request) |
|---------|------|--------|------------------------------------------|
| 1 | 2026-12-10 | Initial architecture (client-only SPA, vanilla ES modules, localStorage, node:test, Playwright dev dependency). Requirement coverage for FR-1 to FR-15, NFR-1 to NFR-12, AC1 to AC6. | Stage 2 request after G1 approval of docs/requirements.md v1 |
| 2 | 2026-12-10 | (1) D-1 approved at G2: `playwright` 1.65.2 recorded as the approved dev-only dependency (Sections 2, 8, 11.2). (2) D-4 revised: validate on write; over-length stored titles shown as stored; `Not Found` only for a missing title. Updated Sections 4, 5.3, 6.1, 6.3, 7, 8, 9.1, 9.2, 11.2, 12. NFR-2 no longer claims validation of stored data (Section 12). (3) Section 4 Covers aligned with Section 12 for every component. | G2 human decisions: D-1 approved, D-4 revised, consistency fix requested |
