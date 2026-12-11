# Architecture — Develop a Simple To-Do Application

Based on: docs/requirements.md v4.1   Version: 4.1   Status: Draft

## 1. Context & Goals

A single-page, client-only To-Do application. The user adds, views, completes (and reopens), edits and deletes tasks. Tasks are kept in the browser's local storage on the same device until deleted. No server, no account, no network calls carry task data (A-4). The design must be small: six user actions, one list, one key of local data.

Baseline decision (A-4 in the requirements is confirmed): a client-only single-page app is the right shape. The requirements exclude sync, accounts, and any server-owned API (Section 2 and A-3, A-4). A server would add failure modes (network, timeouts, auth) the requirements do not ask for. Revision is not needed.

Top drivers:
- Functional: FR-1 (add), FR-2/FR-3/FR-10 (title rules), FR-4 (view and empty state), FR-5 (persist across sessions), FR-6/FR-7/FR-8 (status), FR-9 (edit), FR-11 (delete), FR-13 (plain text), FR-14 (failed write keeps last good list), FR-16 (timestamps stored, not shown).
- Quality: NFR-1/NFR-2 (security and validation at boundaries), NFR-4/NFR-5 (no data loss, unreadable data recovery), NFR-6 (visible update at 1,000 tasks, relative to a same-host baseline, Section 9.4), NFR-8/NFR-9 (keyboard and contrast), NFR-10 (four target browsers; Chromium and Firefox automated, Safari and Edge manual, D-7), NFR-11/NFR-12 (automated tests and traceability), NFR-13 (opens from the file system, no server).

## 2. Technology Choices

Each row lists at least two options. Where a choice is not driven by a requirement, the rationale says so.

| Concern | Options considered | Decision | Rationale (FR/NFR ids) |
|---------|--------------------|----------|------------------------|
| Language and module system | (a) Plain JavaScript ES modules (`import` and `export`) loaded by `index.html`; (b) Plain JavaScript classic scripts, loaded in a fixed order, each registering its exports on one global namespace (`SimpleTodo`) with JSDoc types; (c) TypeScript compiled with tsc; (d) Framework-generated code (React, Vue, Svelte) | (b) Classic scripts with one namespace | Launch model (next row, DR-14): the user double-clicks `index.html`, which opens the page from `file://`. Browsers block ES module scripts loaded from `file://` (CORS check on an opaque origin), so (a) does not work for the required launch. Option (b) runs from `file://` with no server and no build step, in all four target browsers (NFR-10; Safari and Edge are checked manually, D-7), and adds no dependency (NFR-11). Its cost is one global name and a load order in `index.html`; `module-loading.test.js` checks both (Section 9.1). Rejected (c): a compile step and dev dependency for a small app. Rejected (d): a framework runtime and build pipeline for six actions has no requirement behind it. |
| Launch model (how the user opens the app, DR-14) | (a) Double-click `index.html` (`file://`) with classic scripts; (b) Local dev server (`npm run serve`) on a fixed port; (c) Static hosting; (d) Single bundled script from a bundler (esbuild, a new dev dependency) | (a) Double-click `index.html` | The requirement for this story is that the app opens from the file system. (b) adds a command, a port and an origin the user must reuse to see stored tasks, plus a second code path to test. (c) adds a hosting service and network use (A-4). (d) would work from `file://`, but it adds a dependency that needs approval and a build step with no requirement behind it. Consequence: the browser chooses the storage origin for `file://` pages, which is recorded as R-3. Decision recorded as D-6 (Section 11.2). |
| UI approach | (a) Vanilla DOM (`createElement`, `textContent`, event listeners); (b) Component framework (React, Preact, Vue); (c) Lightweight web-components library (Lit) | (a) Vanilla DOM | Rendering user text through `textContent` is simple to audit and meets FR-13 and NFR-1 directly. A framework's templating would need the same discipline and adds a runtime dependency (security rule: prefer the standard library). The list is small (NFR-6 targets 1,000 rows); full re-render is fast enough. |
| Persistence | (a) `localStorage`, one namespaced key with a JSON envelope; (b) IndexedDB; (c) `sessionStorage`; (d) Cookies | (a) `localStorage` | FR-5 needs data to survive closing the browser; `sessionStorage` does not (rejected c). Cookies are limited to about 4 KB and are sent with requests (rejected d). IndexedDB is asynchronous and more complex, and is not needed for at most about 1,000 tasks of at most 255 code points each (about 0.5 MB, under typical 5 MB origin quotas) (rejected b). Synchronous writes keep NFR-4 simple: one `setItem` either succeeds or throws. |
| Storage ID generation | (a) `crypto.getRandomValues` into a 32-character hex string; (b) `crypto.randomUUID()`; (c) Counter plus timestamp | (a) `crypto.getRandomValues` | Supports FR-12 (identical titles are separate tasks) with unique ids. `randomUUID` exists only in secure contexts, so it would fail if the app is opened over plain HTTP on a non-local host (rejected b). A counter can collide after reload (rejected c). |
| Timestamps | (a) ISO 8601 UTC strings; (b) Epoch milliseconds | (a) ISO 8601 UTC strings | `createdAt` and `updatedAt` are part of the task data (requirements §5, v2; DR-9). ISO strings are readable when inspecting stored data, and no locale or timezone logic is needed. Timestamps are not displayed, because no requirement asks for it, so the format is a storage choice only. |
| Build and tooling | (a) No bundler; files run as they are from `file://`; (b) Vite; (c) esbuild or webpack | (a) No bundler | The app has no dependencies to bundle, and its classic scripts need no build step (Language row). No server is needed because the app runs from `file://` (Launch row), so no static server is written. Bundlers add dev dependencies with no requirement behind them (rejected b, c). |
| Unit test runner | (a) `node:test` with `node:assert/strict`; (b) Jest; (c) Vitest | (a) `node:test` | Built into Node 22; no dependency (security rule). Matches the repository's testing instructions. Jest and Vitest add dependencies and configuration for no gain. Classic scripts are loaded for unit tests by `tests/support/load-app.js`, which runs them in a `vm` context in the order listed in `index.html`. |
| Browser acceptance tests (NFR-7, NFR-8, NFR-9, NFR-10, AC1 to AC6) | (a) `playwright` library (dev dependency only) run under `node:test`, with Chromium and Firefox projects; (b) Selenium WebDriver; (c) Manual checklist only; (d) jsdom for DOM tests | (a) `playwright` 1.65.2 (exact pin), dev dependency only, Chromium and Firefox automated. Safari and Edge are verified manually and recorded as a known limitation (DR-16, D-7, R-1). | NFR-10 needs real browser engines, which only a browser driver provides. Chromium and Firefox are automated, as decided by the human reviewer (DR-16). Safari and Edge are checked by hand with the checklist in Section 9.5, because Safari does not run on the Windows test host and Edge is not a separate automated project. Selenium is excluded by the testing instructions for this app. A manual checklist alone cannot be re-run by the automated verification (NFR-11). jsdom is not a real browser and would be a second runtime dependency. Playwright is the only new dependency, approved at G2 as a dev-only dependency (D-1, Section 11.2). Version pinned in Section 8. All browser tests open `index.html` by `file:` URL, so no test server is needed. |
| DOM logic testing | (a) Keep all rules and view-models pure, so Node tests cover them; renderer checked in browser tests; (b) jsdom in Node tests | (a) Pure rules plus browser tests | Keeps the Node test suite hermetic with no DOM dependency (NFR-11). The renderer is thin, so its behaviour is checked where it matters: real DOM, real keyboard. |
| Security headers | (a) `<meta http-equiv="Content-Security-Policy">` in `index.html`; (b) HTTP headers from a server | (a) Meta CSP | There is no application server (A-4). The meta policy blocks inline scripts and all network requests from the page (`connect-src 'none'`), which supports NFR-1 and NFR-3 in the browser. Under `file://`, `script-src` also lists the `file:` source (Q-1; exact string in Section 8). The file:// smoke test checks it in Chromium and Firefox (R-9). |
| Runtime and dependency policy | (a) Node 22 LTS for tooling and tests; zero runtime dependencies; one dev dependency; (b) Node 20 | (a) Node 22 LTS | Node 20 reached end of life in April 2026, before this document's date. Node 22 provides `node:test` globs and built-in `crypto`. Runtime dependencies stay at zero (security rules in Section 8; NFR-3 covers only the no-egress point). |

## 3. Component Diagram

Dependencies point inward: UI and wiring depend on the controller; the controller depends on pure domain modules and on an injected repository; only the storage adapter touches `localStorage`.

```mermaid
flowchart LR
  subgraph UI["UI layer (DOM)"]
    APP["app.js (composition root, event wiring)"]
    RND["task-list-renderer.js"]
    FBK["feedback-view.js"]
    VM["task-view-model.js"]
    PAGE["index.html (project root) + src/styles.css"]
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
    ADP["storage-adapter.js (guarded access)"]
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
- `domain/*` uses only other `domain/*` modules, through `SimpleTodo.use`. `messages.js` is never used by domain code. Domain returns reason codes; the UI maps codes to text.
- `task-controller.js` receives the repository, the id factory and the clock as parameters. Tests pass fakes.
- `app.js` is the only module that reads `document`, `crypto` and `globalThis`. It passes a getter, `() => globalThis.localStorage`, to the storage adapter. The storage object is read only inside that getter and the adapter's `try/catch`, so blocked storage does not stop startup (DR-4).
- Scripts are classic scripts, not ES modules, because browsers block module scripts from `file://` (Section 2, D-6). `index.html` loads them in dependency order: `src/js/namespace.js`, `messages.js`, `domain/*`, `storage/*`, `controller/*`, `ui/*`, and `app.js` last. Each file calls `SimpleTodo.define(name, exports)`. A file gets another module only through `SimpleTodo.use(name)`, so a module used before it is defined fails in tests (`module-loading.test.js`). No cycles are allowed.
- There is no server component. The app and its browser tests run from `file://` (D-6).

## 4. Components & Responsibilities

| Component | Responsibility | Inputs | Outputs | Covers (FR/NFR) |
|-----------|----------------|--------|---------|-----------------|
| `app.js` | Composition root. Creates the storage adapter (given the getter `() => globalThis.localStorage`), repository, controller and UI objects. Calls `controller.load()` once at start, before it wires DOM events (DR-2). Wires DOM events to controller actions. Holds UI-only state: which row is in edit mode and the edit draft text, so a failed save keeps the typed text (DR-3). For a row whose title is `null`, the edit draft starts empty, never the `Not Found` text (DR-33). The form has no `action` attribute, and its submit handler calls `preventDefault` (DR-40). It passes the focus target to the renderer (DR-12). It is the only module that writes to the console, and only a reason code string (Q-8). Calls the renderer after every action, success or failure, from `controller.getTasks()`. No rules here. | DOM events; `crypto`; `globalThis` (read here only) | Calls to controller; render calls | FR-1, FR-7, FR-9, FR-14, NFR-3, NFR-4, NFR-8, NFR-13 |
| `src/js/namespace.js` | Creates the single global `SimpleTodo` with `define(name, exports)` and `use(name)`. Loaded first. | None | `SimpleTodo` object | NFR-13 |
| `index.html`, `styles.css` | Page structure, labels, the form, the list container, the notice area. CSP meta tag with the exact string in Section 8. Focus styles, status colours with contrast of at least 4.5:1 (NFR-9), and a layout that keeps messages next to the input at 1280×720 (NFR-7). | Browser | Rendered page | FR-6, FR-13, NFR-1, NFR-3, NFR-7, NFR-8, NFR-9, NFR-10, NFR-13 |
| `messages.js` | Single owner of all user-visible text: validation messages, save error, unreadable-data notice, empty-list text, status labels, `Not Found`, the NOT_FOUND message (DR-23), and the reserved-title message (DR-33). The 255-limit message is the function `titleTooLongMessage(limit)`, so the number comes from `title-validator.js` (DR-19). Exports named constants (`UPPER_SNAKE_CASE`) and that function. | None | String constants | FR-2, FR-3, FR-4, FR-6, FR-14, NFR-3, NFR-5, NFR-7 |
| `domain/title-validator.js` | Pure. Checks type, trims, counts code points, returns `{ ok, title }` or `{ ok:false, reason }` with reason `REQUIRED`, `TOO_LONG` (which also carries `limit: 255`) or `RESERVED` (the trimmed text is exactly `Not Found`, DR-33). Owns `MAX_TITLE_LENGTH = 255`, the only place the limit is defined (DR-19). | Raw title (unknown type) | Result object | FR-1, FR-2, FR-3, FR-9, FR-10, NFR-2 |
| `domain/task-state.js` | Pure. Immutable operations on a task array: `createTask`, `renameTask`, `setCompleted`, `removeTask`. Each returns a new array and does not touch storage. Tasks are identified by `id`, never by title. New tasks are appended, so array order is creation order. A status change to the current value, or a rename to the current title, is a no-op: same array, no write, `updatedAt` unchanged (DR-36). | Task array; id; title; `now` ISO string | New task array; or `{ ok:false, reason:'NOT_FOUND' }` when the id is unknown | FR-1, FR-7, FR-8, FR-9, FR-11, FR-12, FR-15, FR-16 |
| `domain/task-codec.js` | Pure. Encodes the task array to the stored JSON envelope. Decodes stored text: parses JSON, checks the envelope, normalises each record. Missing, non-text or empty-after-trim title becomes `null`; a title over 255 code points is kept as stored (D-4). Invalid `completed` becomes `false`. Invalid timestamps become `null`. An id that is missing, does not match `^[0-9a-f]{32}$`, or repeats an earlier id is returned as `id: null`; the first record with a valid id keeps its id (DR-28, DR-38). The codec never creates ids (DR-39). Repaired ids are saved on the next write, not at load. | Stored text or task array | `{ ok, tasks }` or `{ ok:false, reason:'UNREADABLE' }`; or encoded string | FR-4, FR-5, FR-12, FR-16, NFR-5 |
| `storage/storage-adapter.js` | The only code that calls the injected storage object. Receives a getter (`() => globalThis.localStorage` in production) and calls it only inside its `try/catch`, so blocked or throwing storage access becomes a result, not an exception at start-up (DR-4). Reads and writes one key. Returns `{ ok:true, raw }`, `{ ok:true }`, or `{ ok:false, reason:'UNAVAILABLE' or 'QUOTA' or 'WRITE_FAILED' }`. Never throws; it is the only layer that turns exceptions into results (DR-15). | Storage getter (`localStorage` in production); key name; string | Result objects | FR-1, FR-5, FR-14, NFR-3, NFR-4, NFR-5, NFR-6 |
| `storage/task-repository.js` | Load and save with recovery rules. `loadTasks()` reads raw text, decodes it, and returns `{ ok, tasks, notice }`; `ok:false` means the read itself failed. The controller calls it before every change (DR-6), so storage is the source of truth. If an unreadable envelope was loaded, the repository keeps its raw text until the next save. `saveTasks(tasks)` copies that raw text to the backup key only if the backup key is empty (the first backup is never overwritten, DR-8); if that backup write fails, the save is blocked. It assigns a new id, from the injected id factory, to each record the codec returned with `id: null`; the repaired ids are saved on the next write, not at load (DR-28, DR-39). It writes the new envelope and reports success only after the write succeeded. | Adapter; codec; id factory | `loadTasks()` returns `{ ok, tasks, notice }`; `saveTasks(tasks)` returns `{ ok }` or `{ ok:false, reason }` | FR-1, FR-4, FR-5, FR-7, FR-11, FR-14, FR-16, NFR-4, NFR-5 |
| `controller/task-controller.js` | Application actions: `load`, `addTask`, `renameTask`, `setCompleted`, `deleteTask`, `getTasks`. `load` is the only read path at start, and it runs before any change is accepted. Each change: validate (via validator; an over-length title is rejected on add and on edit, even when unchanged, DR-7); re-read storage through the repository (DR-6); compute the next array (via state, with `updatedAt` set to the later of `clock()` and the previous value, FR-16); save; then replace the in-memory list only after the save succeeds. If the re-read fails, it returns `SAVE_FAILED` and the list is unchanged. If the save fails, memory is set to the list from the re-read, which matches storage. Returns `{ ok, tasks }` or `{ ok:false, reason }`. | Raw user input; ids; repository; id factory; clock | Result objects with reason codes | FR-1, FR-2, FR-3, FR-5, FR-7, FR-8, FR-9, FR-10, FR-11, FR-14, FR-16, NFR-2, NFR-4, NFR-6 |
| `ui/task-view-model.js` | Pure. Turns the task array into display rows: title (or `Not Found` when `null`, which covers missing, non-text and empty stored titles, Q-7; over-length stored titles as stored, D-4, with no display cap, Q-4), status label `Completed` or `Pending` (default `Pending`), `completed` boolean for the checkbox, and whether the list is empty. | Task array | Row objects with display strings | FR-4, FR-6, FR-13, FR-15, NFR-1, NFR-5, NFR-9 |
| `ui/task-list-renderer.js` | Builds and replaces list rows from view-model output using `createElement` and `textContent` only. Each row: checkbox whose accessible name comes from `aria-labelledby` pointing at its title and status elements (DR-22), title text, Edit and Delete buttons. In edit mode: text input with Save and Cancel. It restores focus after each render from the target that `app.js` passes in (DR-12; Section 5.3). Receives callbacks (`onToggle`, `onRename`, `onDelete`, ...) from `app.js`; does not import the controller. | Row objects; handler callbacks; edit-mode state | DOM updates | FR-1, FR-4, FR-6, FR-7, FR-8, FR-9, FR-11, FR-12, FR-13, NFR-1, NFR-6, NFR-8 |
| `ui/feedback-view.js` | Shows and clears the message next to the add input, next to the edited row, and the page-level notice (unreadable data, save failure). Uses `role="alert"` on messages. | Message strings | DOM updates | FR-2, FR-3, FR-10, FR-11, FR-14, NFR-5, NFR-7 |
| `scripts/check-test-ids.js` | Traceability check (stdlib, Node only). Reads the FR, NFR and AC ids from `docs/requirements.md`. Scans test names for each id as a whole token: the id must not be preceded or followed by a letter or digit, pattern `(?<![A-Za-z0-9])FR-1(?![0-9])`, so `FR-1` does not match `FR-10` (DR-5). Test file headers are not scanned. Fails if any id has no matching test name. | Test files; requirements file | Pass or fail report with missing ids | NFR-11, NFR-12 |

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
  alt invalid (empty, whitespace only, over 255, or reserved)
    VAL-->>CTL: ok false, reason REQUIRED, TOO_LONG or RESERVED
    CTL-->>APP: ok false, reason
    APP->>FBK: show message next to input
    Note over APP: input keeps the entered text, list unchanged
  else valid
    VAL-->>CTL: ok true, title
    CTL->>REPO: loadTasks() re-read before write (DR-6)
    REPO->>ADP: readRaw()
    alt re-read failed
      ADP-->>REPO: ok false, reason UNAVAILABLE
      REPO-->>CTL: ok false, reason UNAVAILABLE
      CTL-->>APP: ok false, reason SAVE_FAILED, list unchanged
      APP->>FBK: show save error, keep input text
    else re-read ok
      ADP-->>REPO: ok true, raw text
      REPO-->>CTL: ok true, tasks from storage
      CTL->>STATE: createTask(storedTasks, title, newId, now)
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
        Note over CTL: memory set to the tasks from the re-read, which match storage
        CTL-->>APP: ok false, tasks from storage
        APP->>RND: render(viewModel of tasks)
        APP->>FBK: show save error, keep input text
      end
    end
  end
```

Edit, complete, reopen and delete use the same re-read, compute and save steps, and their failure paths are drawn in Section 5.4 (DR-37). Every action re-reads storage before it computes the next list (DR-6). The validation step is skipped for complete, reopen and delete, because they write no title. For edit, the validator runs before any read or write, exactly as for add, and rejects a title over 255 code points even when the title is unchanged (DR-7). Each action commits to memory only after a successful save (FR-14, NFR-4). A failed save re-renders the list from the re-read tasks, so the screen matches storage (DR-3).

### 5.2 Load on start

```mermaid
sequenceDiagram
  participant APP as app.js
  participant CTL as task-controller
  participant REPO as task-repository
  participant ADP as storage-adapter
  participant CODEC as task-codec
  participant RND as task-list-renderer
  participant FBK as feedback-view

  APP->>CTL: load() before any DOM event is wired (DR-2)
  CTL->>REPO: loadTasks()
  REPO->>ADP: readRaw()
  alt read throws or storage unavailable
    ADP-->>REPO: ok false, reason UNAVAILABLE
    REPO-->>CTL: ok false, tasks empty, notice UNREADABLE
    CTL-->>APP: tasks empty, notice UNREADABLE
  else nothing stored
    ADP-->>REPO: ok true, raw null
    REPO-->>CTL: ok true, tasks empty, no notice
    CTL-->>APP: tasks empty, no notice
  else text stored
    ADP-->>REPO: ok true, raw text
    REPO->>CODEC: decode(raw)
    alt envelope not readable
      CODEC-->>REPO: ok false, reason UNREADABLE
      REPO-->>CTL: ok true, tasks empty, notice UNREADABLE, raw kept for backup
      CTL-->>APP: tasks empty, notice UNREADABLE
    else envelope readable
      CODEC-->>REPO: tasks; id, title or timestamp set to null where invalid
      REPO-->>CTL: ok true, tasks, no notice
      CTL-->>APP: tasks, no notice
    end
  end
  APP->>FBK: show notice if present
  APP->>RND: render(viewModel of controller.getTasks())
```

Load runs once, before any user event can call a change action, so no write can happen before the stored list has been read (DR-2). Records whose id the codec returned as `null` get new ids from the repository at this point, in memory only (DR-39).

### 5.3 Narrative

Main flow. On start, `app.js` calls `controller.load()` before it wires any DOM event, and renders the result (DR-2). A user action goes to the controller, which validates the input and then re-reads storage (DR-6). It computes the next list from the re-read tasks and asks the repository to save it. Only after a successful save does the controller replace the in-memory list. The renderer then redraws from the controller's list. Rendering is always from the controller's list, never from the DOM.

Failure flows:
- API failure: not applicable. The application has no network calls (A-4).
- Missing file: not applicable as a file. For storage, "nothing stored" (`raw` is `null`) is the first-run state. It shows "No tasks yet." with no notice (FR-4).
- Empty input: a title that is empty or whitespace only is rejected before any write with "Task title is required." The input keeps its text and the list is unchanged (FR-2).
- Over-length input: a title over 255 code points after trim is rejected with the message built by `titleTooLongMessage(MAX_TITLE_LENGTH)` in `messages.js` (FR-3, FR-10, DR-19).
- Reserved input: a title that is exactly `Not Found` after trim is rejected on add and on edit with the reserved-title message, and no write is made (DR-33). A stored title of exactly `Not Found` (set outside the app) loads and displays as-is, indistinguishable from the placeholder, and an unchanged edit of that row is rejected as `RESERVED`.
- Write rejected (quota, storage disabled, or any exception): the controller returns `SAVE_FAILED`. The in-memory list is set to the tasks from the re-read, which match storage, and the page re-renders from that list (DR-3). The page shows "Unable to save the task. Please try again." The input keeps the user's text so the action can be retried (FR-14).
- Read throws (storage disabled or blocked): the app starts empty with "Saved tasks could not be read." No write is made for that action. The next action re-reads storage, so the app recovers as soon as storage works again (DR-4, DR-6). Section 7.
- Unreadable envelope (JSON parse error, wrong shape): the app starts empty with the same notice. The raw text is copied to the backup key on the first save, only if the backup key is empty. The first backup is never overwritten (DR-8). If the backup key already holds text, a later unreadable value is not copied (R-8). Section 7.
- Partial data: a record with a missing, non-text or empty title is loaded with `title: null`. The view-model shows `Not Found` in its place. A record whose title is over 255 code points is loaded as stored and shown as-is (D-4). The row keeps its checkbox and Delete button so the user can remove it. Invalid `completed` is shown as Pending. Invalid timestamps are kept as `null` and are not displayed.
- Two tabs (DR-6): each action re-reads storage before it saves, so the last write wins and no tab writes a list it has not just read. A tab shows another tab's change after its next action or after a reload. There is no storage event listener. The residual window is one synchronous read-then-write step (R-10).
- Stale row (`NOT_FOUND`): if an action names an id that the re-read no longer contains (deleted in another tab), the controller returns `NOT_FOUND`, the list is re-rendered from the re-read tasks, and the page shows the NOT_FOUND message (Section 7).

Focus rule (DR-12). After each render, `app.js` passes a focus target: a task id with a control name, or the add input. The renderer finds the element by task id, never by row position, and focuses it:
- Add succeeds: the add input (cleared). Add rejected, or save failed: the add input, with the text kept.
- Enter edit mode: the edit input of that row.
- Save succeeds, or Cancel: the Edit button of that row.
- Save rejected: the edit input of that row, with the draft kept.
- Complete or reopen, success or failure: the checkbox of that row.
- Delete succeeds, or the row is stale (`NOT_FOUND`): the checkbox of the next row, else of the previous row, else the add input when the list is empty.
- Delete rejected: the Delete button of that row.

### 5.4 Failed write on edit, complete or delete

```mermaid
sequenceDiagram
  actor User
  participant APP as app.js
  participant CTL as task-controller
  participant REPO as task-repository
  participant ADP as storage-adapter
  participant RND as task-list-renderer
  participant FBK as feedback-view

  User->>APP: Save edited title, toggle status, or Delete
  APP->>CTL: renameTask or setCompleted or deleteTask
  CTL->>REPO: loadTasks() re-read before write (DR-6)
  REPO->>ADP: readRaw()
  ADP-->>REPO: ok true, raw text
  REPO-->>CTL: ok true, tasks from storage
  CTL->>CTL: compute next list from re-read tasks
  CTL->>REPO: saveTasks(nextTasks)
  REPO->>ADP: writeRaw(encoded envelope)
  ADP-->>REPO: ok false, reason WRITE_FAILED
  REPO-->>CTL: ok false, reason SAVE_FAILED
  Note over CTL: memory unchanged, set to the re-read tasks
  CTL-->>APP: ok false, tasks from storage
  APP->>RND: render(viewModel of tasks), so the row shows its saved state
  APP->>FBK: show save error, keep edit draft text in edit mode
```

If the user was editing, the edit draft stays in edit mode so the user can retry (FR-14, DR-3). If the user was toggling or deleting, the row shows its previously saved state. Focus follows the focus rule in Section 5.3 (DR-12).

## 6. Data Model / File Formats

### 6.1 Task (in memory and in storage)

| Field | Type | Required | Rules | Shown to user |
|-------|------|----------|-------|---------------|
| `id` | string, 32 lowercase hex characters | yes | Unique within the list. Generated from `crypto.getRandomValues`. A missing or duplicate id on load is replaced with a new id. | No |
| `title` | string or `null` | yes (may be `null` on load only) | After trim, 1 to 255 code points on write (validated, FR-3), and not exactly `Not Found` (DR-33). On load: `null` means the stored title was missing, not text, or empty after trim; displayed as `Not Found` (only `task-view-model.js` performs this mapping). The edit draft for a `null` title starts empty, never with the `Not Found` text (DR-33). A stored title over 255 code points is loaded as stored and shown as-is (D-4). | Yes |
| `completed` | boolean | yes | `false` means Pending, `true` means Completed. Any non-boolean on load becomes `false`. | Yes, as text label |
| `createdAt` | ISO 8601 UTC string, or `null` | yes (may be `null` on load only) | Set once on add and never changed by rename or status change. On load, an invalid value becomes `null` and is not displayed (DR-9, FR-16). |
| `updatedAt` | ISO 8601 UTC string, or `null` | yes (may be `null` on load only) | Set on add, and on each rename or status change that writes. A no-op (same status, or same title) makes no write and leaves it unchanged (DR-36). When set, it is the later of the current time and the previous `updatedAt`, so it never moves backwards (FR-16). On load, an invalid value becomes `null` and is not displayed. |

There is no `status` string field. Status is derived from `completed` for display. This avoids two sources of truth.

### 6.2 Storage envelope

- Storage key: `simple-todo.tasks` (one key, UTF-8 text in `localStorage`).
- Backup key (used only for unreadable data, Section 7): `simple-todo.tasks.unreadable-backup`. It is written only when the key is empty. The first backup is never overwritten (DR-8). If the backup write fails, the save is blocked and the user sees the save error.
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

Note for implementers: the codec writes `null` for missing values. The text `Not Found` is a display value only and is never written to storage. The title validator rejects a typed `Not Found` (Section 6.3), so the placeholder cannot be saved that way either.

### 6.3 Validation rules (single definition, in `title-validator.js`)

- Type: must be a string. Anything else is `REQUIRED`.
- Trim: `String.prototype.trim()` (removes spaces, tabs and newlines). Internal spaces are kept (A-1).
- Empty after trim: `REQUIRED`.
- Reserved: after trim, the exact text `Not Found` (case-sensitive) is `RESERVED`, on add and on edit. This closes the path from the placeholder to storage (DR-33). Other text, including `not found`, is valid. A stored title of exactly `Not Found` set outside the app loads and displays as-is, indistinguishable from the placeholder, and an unchanged edit of it is rejected as `RESERVED`.
- Length: `Array.from(trimmed).length`, which counts code points (A-2). If greater than 255, `TOO_LONG`.
- Scope: these rules apply to every title save, add and edit, including an edit whose title is unchanged. A title over 255 code points is rejected on save even when it is the title already stored (DR-7; A-12 as amended in requirements v3). Status changes carry no title and are not checked against these rules. On load, `task-codec` does not apply the length rule; a stored over-length title is kept as stored (D-4).
- The HTML `maxlength` attribute is not used. It counts UTF-16 units and would disagree with the rule for characters outside the Basic Multilingual Plane.

## 7. Error Handling Strategy

| Failure | Detection | User message (from `messages.js`) | State after failure | Recovery |
|---------|-----------|-----------------------------------|---------------------|----------|
| Title empty or whitespace only | `title-validator` returns `REQUIRED` | "Task title is required." | Input text kept; list unchanged; no write | User edits and retries |
| Title over 255 code points on add or edit, including an unchanged title (DR-7) | `title-validator` returns `TOO_LONG` | Built by `titleTooLongMessage(MAX_TITLE_LENGTH)` in `messages.js`: "Task title must be 255 characters or fewer." | Input kept; no write | User shortens and retries |
| Title is exactly `Not Found` after trim, on add or edit (DR-33) | `title-validator` returns `RESERVED` | `Task title cannot be "Not Found".` | Input kept; no write | User changes the title and retries |
| Write rejected (quota, disabled, exception) or re-read failed before a write | `storage-adapter` returns `ok:false` | "Unable to save the task. Please try again." | Memory set to the re-read tasks, which match storage; the list is re-rendered (DR-3). Add input text and edit draft kept | User retries; the screen shows what is saved |
| Read throws (storage disabled or blocked, including a throwing getter) | `storage-adapter` catches the exception and returns `UNAVAILABLE` (DR-4) | At start: "Saved tasks could not be read." At an action: "Unable to save the task. Please try again." | At start: empty list. An action whose re-read fails makes no write, so data that was not read is never overwritten (DR-6) | Each action re-reads storage, so the app recovers when storage works again; reload also works |
| Stored envelope not parseable or wrong shape | `task-codec` returns `UNREADABLE` | "Saved tasks could not be read." | Empty list; raw text kept and copied to the backup key on the first save, only if the backup key is empty (DR-8) | The backup keeps the first unreadable text on this device; later unreadable text is not copied while a backup exists (R-8) |
| Stored record with missing, non-text or empty title | `task-codec` sets `title: null` | Row shows `Not Found` (no notice; also used for empty and non-text titles, Q-7) | Row kept, so the user can delete it | Edit (must enter a valid title) or Delete |
| Stored record with invalid `completed` | `task-codec` sets `false` | Row shows `Pending` | Row kept | Mark completed |
| Stored record with invalid timestamp | `task-codec` sets `null` | Not displayed | Row kept | None needed |
| Duplicate or missing id on load | `task-codec` returns `id: null` (DR-38); `task-repository` assigns a new id (DR-39) | `Unable to save the task. Please try again.` only when the id-repair write fails (G5 decision; the null-id rows are shown without controls) | Both rows kept; repaired ids saved on the next write | None needed |
| Stored title over 255 code points (only if storage was edited outside the app) | `task-codec` keeps the stored text (no length check on load) | Row shows the stored title as-is (Decision D-4; no notice; no display cap, Q-4) | Row kept | Edit (validated on save, so a title of 255 code points or fewer is required) or Delete |
| Unknown task id in an action (stale row, for example deleted in another tab) | `task-state` returns `NOT_FOUND` on the re-read list | Unable to save the task. Please try again. (NOT_FOUND message, DR-23) | No write; list re-rendered from the re-read tasks, so the stale row disappears (DR-6) | None needed; the re-rendered list no longer shows the row |

Rules for all error paths:
- Results are returned as objects with reason codes. Expected failures are not thrown.
- The controller mutates memory only after a successful save (fail atomically). On a failed save it sets memory to the list from a fresh re-read, so the screen matches storage (DR-3).
- Every change action re-reads storage before it computes the next list (DR-6). Last write wins across tabs. The only unprotected window is one synchronous read-then-write step (R-10).
- Errors shown to the user contain no stack traces, no paths, no task contents and no storage key names.
- Console (Q-8): the only console output is a reason code string, such as `SAVE_FAILED`, written by `app.js` alone. No titles, storage contents, storage keys, paths or stack traces are written. Reasons are returned to `app.js`, which shows the mapped message.
- Storage exceptions are caught at the adapter edge only. The storage object is read only through the getter passed in by `app.js`, inside the adapter's `try/catch`, so blocked storage (for example a throwing `localStorage` getter) becomes `UNAVAILABLE` and does not stop start-up (DR-4). No other code wraps `localStorage`.

## 8. Security Considerations

- Secrets handling: the application needs no secrets, tokens or credentials. None are stored in code, fixtures, storage or logs. Test fixtures use fake data only.
- Input validation: every boundary validates. User input passes through `title-validator` before any write (NFR-2). Data read from storage is checked for type and shape in `task-codec` before use, because local storage can be edited by the user or another script on the same origin. Length is not re-checked on load (D-4); titles are rendered as text only.
- Output encoding (NFR-1, FR-13): all task text is written with `textContent`. The code never uses `innerHTML`, `insertAdjacentHTML`, `eval`, `new Function` or inline event attributes.
- Content Security Policy: `index.html` sets this exact policy (Q-1):

`default-src 'none'; script-src 'self' file:; style-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'`

Rationale (Q-1; D-6 is not reopened): `file:` is the narrowest scheme source that lets the classic scripts in `src/js/` load when the page is opened from `file://`, where `'self'` does not reliably match same-folder files. The policy adds no `unsafe-inline`, `unsafe-eval`, `http:`, `https:` or host source. A scheme source allows any local `file:` script, so the page's own files are the only scripts it references, and the spike and smoke test in Section 9.3 check this. Inline scripts and any network request from the page are blocked by the browser (NFR-3). Scripts are classic external files in `src/js/`, loaded in order by `index.html`; styles are in `src/styles.css`. Whether `script-src 'self' file:` and `style-src 'self'` behave as intended under `file://` is OQ-2, RESOLVED by human decision Q-1 to the policy string above (approved as "Add a specific file: source to script-src"); the spike below still checks it. Before implementation, a spike checks the exact string with one classic script in Chromium and Firefox, and the result is recorded (Section 9.3, R-9). The CSP smoke test in `launch.e2e.test.js` runs in every e2e run. Decided fallback (Q-1): the `file:` source in `script-src` above. The spike and smoke test are gates: if either fails, a human decides a new option. A server is not added without a new decision.
- No network: the code contains no `fetch`, `XMLHttpRequest`, `WebSocket` or `navigator.sendBeacon`. Tests verify that no request is made (NFR-3).
- Logging (NFR-3, Q-8): console output is reason codes only, such as `SAVE_FAILED`. The app writes no task data, storage contents, storage keys, paths or stack traces to the console. Browser-reported CSP events seen by tests are test observations, not app output.
- Dependency policy: runtime dependencies are zero. One dev dependency is approved at G2 (D-1): `playwright` pinned to exact version `1.65.2` in `package.json` (no `^` or `~` range) and locked in `package-lock.json`. Version taken from the npm registry on 2026-12-10; re-check at each release (R-2). Install with `npm ci` so the lockfile is used as written, and check its integrity. Record the npm registry version in the verification output. Run `npm audit` at verification (DR-27). Any additional dependency needs a stated reason and human approval.
- Least privilege: the app has no server, so it opens no listening port and handles no URL paths. Its only file access is the browser's own load of `index.html` and the scripts and styles it references. The app requests no browser permissions.
- Local data: task text is stored in the browser on the user's device only. Users can clear it through the browser. The backup key (Section 7) also stays on the device. Known limitation (Q-3, DR-32): in most browsers, all `file://` pages share one storage origin, so other `file://` pages in the same browser profile can read or change this data. Moving the project folder may change the origin and hide saved tasks (R-3).
- Output documents: no absolute local paths, tokens or hostnames are written into any document.

## 9. Testing Strategy

Test names include the requirement ID as a whole token, in the form `FR-3 rejects 256 code points` (not `fr3_...`, so the traceability check matches the id exactly). `npm run check:trace` checks that every FR, NFR and AC id appears in at least one test name (NFR-12). Test file headers are not scanned (DR-5).

Verification environment (Q-6, DR-18): there is no CI in this story. Verification is a local run on Windows with Node 22 LTS: `npm ci`, then `npm test`, `npm run test:e2e` and `npm run check:trace`. Globs in npm scripts are quoted so they work in Windows shells. `.gitattributes` sets `text=auto` and `eol=lf` so line endings do not change results. A CI pipeline is a later decision and is not designed here.

### 9.1 Unit tests (Node, hermetic, `tests/unit/`)

| Test file | Component | Requirement coverage | Technique |
|-----------|-----------|----------------------|-----------|
| `title-validator.test.js` | `title-validator.js` | FR-1 (boundaries 1 and 255), FR-2 (empty, spaces, tab and newline, "  a" passes), FR-3 (255 passes, 256 rejected), FR-10, NFR-2, DR-33 (`Not Found` exactly after trim is `RESERVED`; `not found` is valid) | Boundary values, equivalence classes, non-string input, astral characters counted as one code point |
| `task-state.test.js` | `task-state.js` | FR-1 (append, pending default), FR-7, FR-8, FR-9 (rename keeps status), FR-11 (remove one of three), FR-12 (duplicate titles, distinct ids), FR-15 (order preserved after toggle), unknown id returns `NOT_FOUND`; DR-36 (a no-op status or title change leaves the state and `updatedAt` unchanged) | Positive, negative, idempotent repeat |
| `task-codec.test.js` | `task-codec.js` | FR-5 (round trip), FR-6 (invalid `completed` becomes `false`), FR-12, FR-16 (`createdAt` and `updatedAt` kept on round trip; invalid values become `null`), D-4 (over-length stored title is kept as stored, not set to `null`), NFR-5 (missing title on load becomes `null`; non-JSON, wrong shape, empty string, array top level) | Malformed input, missing fields, duplicate ids; DR-28 and DR-38: invalid, missing or duplicate ids are returned as `id: null`, and the codec creates no id |
| `task-repository.test.js` | `task-repository.js` with fake adapter | FR-4 (zero tasks is not an error), FR-5, FR-14 (write rejected leaves caller state unchanged), NFR-4 (read throws: no write for that action; unreadable envelope backs up on first save only; DR-8 first backup never overwritten; backup write failure blocks save), NFR-5 | Fake adapter returns results only and never throws (DR-15); DR-28 and DR-39: `id: null` records get ids from the injected factory and are saved on the next write |
| `storage-adapter.test.js` | `storage-adapter.js` with fake storage getter | NFR-3 (only one key is read or written), NFR-4 (single `setItem`; `QUOTA` and `WRITE_FAILED` mapped), NFR-5, DR-4 and DR-15 (one rule: the adapter never throws; a throwing getter or `setItem` returns `UNAVAILABLE` or a failure result) | Fake getter and fake storage with scripted exceptions; the only unit tests that script exceptions |
| `task-controller.test.js` | `task-controller.js` with fake repository | FR-1, FR-2, FR-3, FR-7, FR-8, FR-9, FR-10, FR-11, FR-14 (retry after failure does not duplicate), FR-16 (`updatedAt` never moves backwards), NFR-2 (invalid input never calls save), NFR-4 (memory unchanged after failed save), DR-2 (`load` runs before any change is accepted), DR-3 (failed save sets memory to the re-read list), DR-6 (re-read before every save; another tab's change is kept), DR-7 (over-length unchanged title on edit is rejected with no save) | Fake repository records calls; asserts that no save call happens on invalid input and that `loadTasks` precedes `saveTasks` |
| `task-view-model.test.js` | `task-view-model.js` | FR-4 (empty flag), FR-6 (labels `Completed` and `Pending`), FR-13 (title passed through unchanged, no escaping in model), NFR-5 and Q-7 (`null` title, from missing, empty or non-text stored data, becomes `Not Found`), D-4 (over-length stored title shown as stored), NFR-9 (label present for every row) | Table-driven |
| `check-test-ids.test.js` | `scripts/check-test-ids.js` | NFR-12 and DR-5: `FR-1` is not matched by a test name that contains only `FR-10`; `NFR-1` is not matched by `NFR-10` alone; `AC1` is not matched by `AC10` alone; an id with no test name is reported | Table-driven over sample names and a sample requirements file |
| `module-loading.test.js` | `index.html` and `src/js/` | NFR-11, DR-14: scripts are listed in dependency order; no `import` or `export` keyword in `src/js/`; no cycle; every `SimpleTodo.use(name)` is defined earlier in the order; DR-30: `index.html` has no inline script or inline event handler attribute, and every script element has a `src` | Static read of files; runs the scripts in the `vm` context in listed order |

Each unit test file uses `node:test` and `node:assert/strict`.

### 9.2 Browser tests (Playwright library under `node:test`, `tests/e2e/`)

Tests open `index.html` by its `file:` URL, the same way a user opens the app. No server is started (NFR-13). Automated projects: Chromium and Firefox (DR-16). Safari and Edge are not automated. They are verified by hand against the AC1 to AC6 checklist, and this is recorded as a known limitation (D-7, R-1). Playwright 1.65.2 is a dev-only dependency (D-1). Manual Safari and Edge runs follow the checklist and evidence format in Section 9.5 (Q-2, DR-31).

| Test file | Requirement coverage |
|-----------|----------------------|
| `launch.e2e.test.js` | NFR-13 (page opens from `file:` URL; scripts run; the CSP smoke test in Section 9.3 passes; the browser reports no CSP violation; the app writes no console output, Q-8), NFR-10 (Chromium and Firefox); DR-32 (reopening the same `file:` path shows the saved list, R-3) |
| `add-view.e2e.test.js` | AC1, AC2, FR-1, FR-4 (empty text and one row), FR-12 (duplicate titles), FR-15, FR-16 (timestamps stored, not shown) |
| `status.e2e.test.js` | AC3, FR-6 (labels in DOM), FR-7, FR-8, NFR-9 (contrast computed from styles, at least 4.5:1) |
| `edit-delete.e2e.test.js` | AC4, AC5, FR-9 (save and cancel), FR-10 (edit to empty shows message, title kept), FR-11; DR-33 (a `Not Found` row opens edit with an empty input, and save shows REQUIRED); DR-12 (focus rule) |
| `validation.e2e.test.js` | AC6, FR-2, FR-3, NFR-2 (invalid add and edit: the storage write spy is not called), DR-7 (over-length unchanged title on edit is rejected); DR-33 (typed `Not Found` is rejected on add and edit with the reserved message), NFR-7 (message visible in 1280×720 viewport with input) |
| `persistence.e2e.test.js` | FR-5 (reload and new page keep data), NFR-4 (100 consecutive reload cycles, zero tasks lost), DR-10 (page closed during a write: stored value is the full old list or the full new list, never partial; DR-35: the page is closed only after the action's visible result, so the test proves the write completed; atomicity rests on one `setItem` call), DR-6 (two pages: the second page's save keeps the first page's change after its re-read) |
| `safety.e2e.test.js` | FR-13 (`Tom & Jerry`, `<img src=x onerror=...>`, 255 `<` characters), NFR-1 (no script runs and no injected elements), NFR-3 (no network requests other than the page's own `file:` files) |
| `failure.e2e.test.js` | FR-14 (`setItem` replaced by a throwing function through an init script; list unchanged; input kept), DR-3 (failed save re-renders the list from storage; edit draft kept), DR-4 (`localStorage` getter throws; page starts and shows the notice), NFR-5 (corrupt stored value shows notice and empty list; record with missing title shows `Not Found`; D-4 over-length stored title shown as stored), FR-11 with write failure; DR-34 (the viewport for FR-14 cases and the FR-11 delete failure is 1280×720, NFR-7); DR-3 (a failed checkbox change reverts the checkbox) |
| `keyboard.e2e.test.js` | NFR-8 (Tab, Enter and Space for add, edit, save, cancel, complete, delete; no pointer input); DR-40 (Enter in the add form adds the task with no CSP error); DR-12 (focus after each action, Section 5.3) |
| `performance.e2e.test.js` | NFR-6 (measured run uses 1,000 seeded tasks, human decision G3; the 10-task baseline run is unchanged; visible update within the relative threshold of Section 9.4, Q-5; requirements §9 entries 7 and 9) |

### 9.3 Checks

- Traceability: `npm run check:trace` (NFR-12). Fails if any FR, NFR or AC has no test name reference. Matching is by whole token (DR-5): `FR-1` does not match `FR-10`, and the check uses the pattern `(?<![A-Za-z0-9])FR-1(?![0-9])`. Only test names are scanned. Test file headers are not (`check-test-ids.test.js`).
- Module loading (DR-14): `module-loading.test.js` checks that the scripts in `index.html` load in dependency order, that no file in `src/js/` uses `import` or `export`, and that there are no cycles.
- Launch (NFR-13, DR-14, DR-30): before implementation starts, a spike opens `index.html` by `file://` in Chromium and Firefox with the exact CSP string from Section 8 and one classic script. The result is recorded in the verification report. The CSP smoke test in `launch.e2e.test.js` runs in every e2e run and checks that the list renders. Decided fallback (Q-1, Section 8): the `file:` source in `script-src`. The spike is a gate: if it fails, a human decides a new option (R-9; OQ-2).
- Docs sync (DR-17): before each release, a manual check confirms that the run steps in README.md, the CHANGELOG entry and the checklist in Section 9.5 match this document.
- Test independence: each test creates its own storage state; no test depends on order (testing instructions).
- Fixtures: `tests/fixtures/` holds seed JSON for unreadable, missing-title and 1,000-task cases. Fake values only.
- Network: unit tests run with the network disabled. Browser tests fail if the page requests anything other than its own `file:` files (NFR-3, NFR-11).
- Security checks at verification: `npm audit`, and grep of `src/` for `innerHTML`, `insertAdjacentHTML`, `eval` and `new Function` (expected: no matches).

### 9.4 Performance method (NFR-6, Q-5)

The NFR-6 threshold is relative to a same-host baseline, not an absolute time.
- Pass rule: p95 of the 1,000-task run is at most 2.0 times the p95 of the 10-task baseline on the same host and browser. If the baseline p95 is below 5 ms, 5 ms is used as the baseline, so timer noise cannot fail the test.
- Setup: same host, same browser build, same session. Run the 10-task baseline first, then the 1,000-task run, back to back. Runs are serial; no other browser test runs at the same time.
- Warm-up: 3 actions per run are discarded.
- Measured actions: 50 per run, in fixed order: 20 adds, 10 status changes, 10 renames, 10 deletes.
- Timing: start is `performance.now()` at the user event dispatch; end is after two `requestAnimationFrame` callbacks that follow the DOM change. The visible update time is end minus start.
- Statistic: p95 by nearest rank (the 48th of 50 sorted values).
- Browsers: Chromium and Firefox are measured separately. Each has its own ratio.
- Record for each run: the ratio, both p95 values, host CPU and RAM, and browser build numbers. Keep them with the verification output.
- Resolved (OQ-1, human decision): the threshold is the 2.0 factor and 5 ms floor above. The requirements analyst aligns the NFR-6 wording in `docs/requirements.md` with this method.

### 9.5 Manual browser checklist (Safari on macOS, Edge on Windows; Q-2, DR-31)

Run this checklist for each browser before each release. It uses the same scenarios as the automated tests.

Step 0 (launch): open `index.html` by double-clicking it, so it loads from `file://`. Open the developer console. Expected: the list, or "No tasks yet.", is shown, and the console has no CSP error.

| Step | Check | Requirement |
|------|-------|-------------|
| 1 | Add a task; it appears at the end of the list | AC1, FR-1 |
| 2 | Reload the page; the task is still listed | AC2, FR-5 |
| 3 | Mark the task completed, then pending again; the text label changes each time | AC3, FR-6, FR-7, FR-8 |
| 4 | Edit the title and save; then edit again and cancel; the cancelled change is discarded | AC4, FR-9 |
| 5 | Delete a task; it is removed without a confirmation prompt | AC5, FR-11 |
| 6 | Add and edit with an empty title; "Task title is required." appears next to the input | AC6, FR-2 |
| 7 | Add a title containing `<b>bold</b>`; it appears as plain text | FR-13, NFR-1 |
| 8 | Status text (Completed or Pending) is visible in every row; text contrast is at least 4.5:1 | NFR-9 |
| 9 | Complete steps 1 to 5 with the keyboard only (Tab, Enter, Space) | NFR-8 |
| 10 | Add `Not Found`; the reserved-title message appears and no task is added | DR-33 |
| 11 | Add 256 characters; the 255-character message appears. Add 255 characters; it is accepted | FR-3 |

Evidence record (one per browser per release, kept with the verification report):
- Release and date
- Tester name or ID
- Browser name and exact version string
- OS name and exact version
- Host label (a label such as `mac-host-A`, never a hostname)
- Step 0 result, with any console note
- Pass or fail for each step 1 to 11
- Defect IDs for each failure

Pass: step 0 and all steps 1 to 11 pass, with 0 browser-attributable defects (NFR-10). A failure blocks the release until it is fixed or the product owner accepts it.

## 10. Project Structure

```text
index.html                      page shell at the project root: CSP meta tag, form, list, notice area; loads src/js scripts in order (no server)
package.json                    scripts: test, test:e2e, check:trace; engines node >=22; dev dependency playwright 1.65.2 (exact pin)
package-lock.json               locked dev dependency tree
.gitignore                      existing; keep node_modules and .env ignored
.gitattributes                  text=auto and eol=lf (DR-18)
README.md                       run steps, file:// origin note (Q-3), link to the Section 9.5 checklist (DR-17)
CHANGELOG.md                    one entry per release (DR-17)
src/
  styles.css                    layout, focus styles, status colours
  js/
    namespace.js                creates the global SimpleTodo object with define(name, exports) and use(name); loaded first
    messages.js                 all user-visible text constants
    domain/
      title-validator.js        pure title rules (MAX_TITLE_LENGTH = 255)
      task-state.js             pure immutable task operations
      task-codec.js             pure encode and decode with record normalisation
    storage/
      storage-adapter.js        only code that touches the storage object: getter, try/catch, never throws
      task-repository.js        load and save with re-read, recovery and backup rules
    controller/
      task-controller.js        application actions: load, validate, re-read, compute, save, commit
    ui/
      task-view-model.js        pure display rows (Not Found, Completed, Pending)
      task-list-renderer.js     DOM rows via createElement and textContent
      feedback-view.js          messages and notices with role="alert"
    app.js                      composition root and DOM event wiring; loaded last
scripts/
  check-test-ids.js             traceability check for FR, NFR and AC ids (stdlib, Node only)
tests/
  unit/                         node:test files named *.test.js (section 9.1)
  e2e/                          browser tests named *.e2e.test.js (section 9.2); open index.html by file: URL
  fixtures/                     seed storage JSON (fake values only)
  support/
    load-app.js                 runs the src/js scripts in index.html order in a vm context (unit tests)
    fakes and helpers           fake repository, fake storage, contrast calculation
```

Script load order (listed in `index.html`): `namespace.js`, `messages.js`, `domain/title-validator.js`, `domain/task-state.js`, `domain/task-codec.js`, `storage/storage-adapter.js`, `storage/task-repository.js`, `controller/task-controller.js`, `ui/task-view-model.js`, `ui/task-list-renderer.js`, `ui/feedback-view.js`, `app.js`. `module-loading.test.js` checks this order (DR-14).

Naming rules for implementers (from the repository's JavaScript conventions): kebab-case file names; camelCase functions; PascalCase only if a class is introduced (none is required); UPPER_SNAKE_CASE module constants; `const` by default. Scripts use no `import` or `export` keywords (browsers block ES module scripts under `file://`). Each file calls `SimpleTodo.define(name, exports)` once and reads another module only with `SimpleTodo.use(name)`. No global is created other than `SimpleTodo`.

Module-level note: the architecture uses factory functions (`createTaskController`, `createTaskRepository`, `createStorageAdapter`, `createTaskListRenderer`) that take their dependencies as parameters. No classes are needed.

Entry points:
- Use: double-click `index.html`. The app opens from `file://` and needs no install, no server and no build step (NFR-13).
- `npm test` runs `node --test "tests/unit/**/*.test.js"`.
- `npm run test:e2e` runs `node --test "tests/e2e/**/*.e2e.test.js"`. The tests open `index.html` by `file:` URL. Chromium and Firefox projects only (DR-16).
- `npm run check:trace` runs `node scripts/check-test-ids.js`.


## 11. Risks & Open Questions

### 11.1 Risks

| ID | Risk | Impact | Mitigation |
|----|------|--------|------------|
| R-1 | Safari and Edge are not automated (D-7). Safari cannot run on the Windows test host, and Edge is not a separate automated project. Chromium and Firefox are automated. | Safari and Edge behaviour may differ and is covered only by manual checks (known limitation) | Before release, a human runs the AC1 to AC6 checklist by hand in Safari and in Edge and records the result in the verification report. This is a manual step. |
| R-2 | Playwright bundles browser builds that may be older than "latest stable" (NFR-10, A-8). | Tests may pass on a build that is not the latest stable | Update the pinned Playwright version and reinstall browsers at each release; record browser versions in the verification output. |
| R-3 | Known limitation (Q-3, DR-32): all `file://` apps in one browser share one `localStorage` origin, so another local app can read or change the task key. Data also differs between browsers, and moving the project folder may change the origin. | Tasks lost, not seen in another browser, or overwritten by another local app | Accepted by human decision (Q-3). The key is namespaced (`simple-todo.tasks`). Per browser, `launch.e2e.test.js` reopens the same `file:` path and checks that saved tasks are shown (Section 9.2). Stated in README.md (Section 10). |
| R-4 | Storage quota: about 5 MB per origin in common browsers. 1,000 tasks of 255 code points use about 0.5 MB. | Quota failure at very large volumes | FR-14 handles it with the save error. Not a risk at the measured volume of 1,000 tasks (NFR-6; requirements §9 entries 7 and 9). |
| R-5 | Full re-render on every action may exceed the NFR-6 relative threshold at 1,000 tasks on slow machines (NFR-6, Section 9.4). | NFR-6 failure | First mitigation: update only the changed row. Not built now (no evidence yet). Measured by `performance.e2e.test.js` with the method in Section 9.4. |
| R-6 | A workspace `.env` file was reported by the SDLC state file as containing a live-looking token. It was not opened by the architect. | Credential exposure if committed | Human to confirm `.env` is git-ignored, that the value is rotated, and that `.env.example` holds placeholders only (security instructions). Not part of this design. |
| R-7 | `src/` is absent in the workspace. The repository's JavaScript guidance describes module names that are not yet in code. | Naming drift | This document is the source of names. The implementer follows Section 10. |
| R-8 | The unreadable-data backup key keeps user task text on the device after recovery. The first backup is never overwritten (DR-8), so later unreadable text is not copied while a backup exists. | Privacy: task text remains in storage. Later unreadable text is not backed up. | Stays on the same device (A-3, A-4). Decision D-3 asks product to accept the backup or remove it. |
| R-9 | Classic scripts and the CSP `script-src 'self' file:` source under `file://` (NFR-13, DR-14, DR-30). The browser may restrict `file://` pages differently from `http://` pages. | The app does not start, or the list does not show, in a browser | Spike before implementation (Section 9.3). The CSP smoke test in `launch.e2e.test.js` runs in every e2e run in Chromium and Firefox. Decided fallback (Q-1, Section 8): the `file:` source in `script-src`. If the spike fails, a human decides a new option (OQ-2); no server is added silently. |
| R-11 | A stored title over 255 code points is rendered as stored (D-4, Q-4); there is no display cap. | Long rows may slow rendering and wrap heavily in the layout | Accepted by human decision (Q-4). Validation applies on every save, so only storage edited outside the app can create such a title. |
| R-10 | Two tabs of the app are open on the same device (DR-6). Each change re-reads storage first, but another tab can write in the short gap between that re-read and the write. | Last write wins: the other tab's change can be overwritten in that gap. A tab shows stale data until its next action or reload. | Accepted. The re-read limits the window to one short step. There is no storage event listener. `persistence.e2e.test.js` covers the two-page case. |

Note (known limitation, human decision; no new risk ID): the `Not Found` placeholder and a stored title of exactly `Not Found` look the same. A title set to that text outside the app loads and displays as-is (not as a missing title). An unchanged edit of such a row is rejected by the reserved-title rule (`RESERVED`, Section 6.3), so the user must change the title to save the row. Delete is unaffected (Sections 5.3, 6.3).

### 11.2 Open questions

D-rows are decisions with defaults that the design uses. OQ-rows are open questions; the design uses the proposed value until its owner confirms it, and each must be answered before the affected area is implemented. OQ-1, OQ-3 and OQ-4 are resolved by human decision and are marked RESOLVED.

| ID | Question | Default used in this design | Owner |
|----|----------|-----------------------------|-------|
| D-1 | Approve one new dev dependency (`playwright`) for browser acceptance tests, needed for NFR-10. | APPROVED at G2 (human decision): dev-only, exact-pinned at `1.65.2`. Without it, NFR-10 can only be checked manually. | Architect and human approver |
| D-2 | Include reopen (FR-8) now? | Yes. The same checkbox toggles both ways, so FR-8 costs nothing extra. If excluded, the checkbox must be disabled once checked (A-10). | Product owner (OI-8) |
| D-3 | Keep the unreadable-data backup key (`simple-todo.tasks.unreadable-backup`)? | Yes, first backup only. It is written when the backup key is empty and is never overwritten (DR-8). Alternative: no backup, overwrite on first save (simpler, loses unreadable text). | Product owner |
| D-4 | A stored title over 255 code points (possible only if storage was edited outside the app): show `Not Found`, truncate it, or show it as stored? | REVISED by human decision (DR-1, DR-7): stored titles are not validated on load. An over-length stored title is shown as stored (not `Not Found`, not truncated). `Not Found` is used only for a missing title (NFR-5). Validation applies on write: add and edit reject any title over 255 code points, including an unchanged title (DR-7; A-12 as amended in requirements v3). | Product owner |
| D-5 | Is Node 22 LTS acceptable as the minimum runtime for developers and CI? | Yes. Node 20 reached end of life in April 2026. | Architect (confirm with human) |
| D-6 | How does the user open the app, when browsers block ES module scripts under `file://` (DR-14)? | Double-click `index.html`, with classic scripts loaded in a fixed order and one `SimpleTodo` namespace. No bundler and no server. Rejected: a bundler (for example esbuild) gives one script but adds a dev dependency and a build step with no requirement behind them; a local server adds a command, a port and a changed origin for stored data. The storage origin under `file://` is browser-defined (R-3). | Human (launch requirement, NFR-13); architect |
| D-7 | Which browsers are automated (NFR-10, DR-16)? | Chromium and Firefox are automated with Playwright. Safari and Edge are verified manually against the AC1 to AC6 checklist before release and recorded as a known limitation (R-1). | Human reviewer; product owner to accept the limitation | 
| OQ-1 | RESOLVED (human decision): NFR-6 relative threshold (Q-5) is a factor of 2.0 of the same-host 10-task baseline p95, with a 5 ms baseline floor. | Method in Section 9.4, as decided. | Human approver (decided); requirements analyst (aligns NFR-6 wording with this method) |
| OQ-2 | RESOLVED (human decision Q-1): the decided option is the `file:` source in `script-src`, approved as "Add a specific file: source to script-src". Its behaviour under `file://`, including `style-src 'self'` (`src/styles.css`), is still checked by the spike gate (Section 9.3). | CSP string in Section 8 as written. If the spike fails, a human decides a new option. | Human approver (decided); architect |
| OQ-3 | RESOLVED (human decisions OQ-3 and OI-11): the reserved title rule is accepted, with the message `Task title cannot be "Not Found".`. A typed title that is exactly `Not Found` (case-sensitive, after trim) is rejected on add and on edit (DR-33, A-15). | Rule in Section 6.3 and message in Section 7, as accepted. | Product owner (decided) |
| OQ-4 | RESOLVED (human decision): the NOT_FOUND message uses the original wording, "Unable to save the task. Please try again." (DR-23). The proposed rewording is withdrawn. | Section 7 NOT_FOUND row, as decided. | Human approver (decided) |

## 12. Requirement Coverage

Every FR and NFR maps to at least one component. Acceptance criteria AC1 to AC6 are included for NFR-12 traceability. Module names match Section 4 and Section 10.

| Requirement | Component(s) |
|-------------|--------------|
| FR-1 (add a task; reserved `Not Found` title rejected, A-15: exact, case-sensitive after trim) | `app.js`; `task-controller.js`; `title-validator.js`; `task-state.js`; `task-repository.js`; `storage-adapter.js`; `task-list-renderer.js` |
| FR-2 (reject empty or whitespace title, message next to input; reserved `Not Found` title rejected, A-15: exact, case-sensitive after trim) | `title-validator.js`; `task-controller.js`; `feedback-view.js`; `messages.js` |
| FR-3 (reject over 255 code points on add and edit, including an unchanged title, DR-7) | `title-validator.js`; `task-controller.js`; `feedback-view.js`; `messages.js` |
| FR-4 (show all tasks on open; "No tasks yet.") | `task-repository.js`; `task-codec.js`; `task-view-model.js`; `task-list-renderer.js`; `messages.js` |
| FR-5 (keep tasks across sessions) | `storage-adapter.js`; `task-repository.js`; `task-codec.js` |
| FR-6 (status text Completed or Pending; not colour only) | `task-view-model.js`; `task-list-renderer.js`; `index.html`, `styles.css`; `messages.js` |
| FR-7 (mark completed; title unchanged) | `app.js`; `task-controller.js`; `task-state.js`; `task-repository.js`; `task-list-renderer.js` |
| FR-8 (Should: mark pending again) | `task-controller.js`; `task-state.js` (same operation as FR-7 with `completed:false`); `task-list-renderer.js` (checkbox) |
| FR-9 (edit title and save; cancel discards) | `app.js` (edit-mode state); `task-list-renderer.js`; `task-controller.js`; `task-state.js`; `title-validator.js` |
| FR-10 (edit uses FR-2 and FR-3 rules, including reserved `Not Found` title, A-15: exact, case-sensitive after trim; old title kept on failure) | `title-validator.js`; `task-controller.js`; `feedback-view.js` |
| FR-11 (delete without confirmation) | `task-list-renderer.js`; `task-controller.js`; `task-state.js`; `task-repository.js`; `feedback-view.js` (save error) |
| FR-12 (duplicate titles are separate tasks) | `task-state.js` (identity by id); `task-codec.js` (id normalisation); `task-list-renderer.js` |
| FR-13 (markup in titles is plain text) | `task-list-renderer.js` (`textContent`); `index.html` (CSP); `task-view-model.js` (no escaping, no HTML) |
| FR-14 (failed write keeps last saved list, re-rendered from storage; message; input kept) | `task-controller.js` (commit after save; re-read before save, DR-6); `task-repository.js`; `storage-adapter.js`; `app.js` (re-render, edit draft, DR-3); `feedback-view.js`; `messages.js` |
| FR-15 (Should: oldest first) | `task-state.js` (append; no sorting); `task-view-model.js` (keeps order) |
| FR-16 (createdAt and updatedAt stored as ISO 8601, not displayed) | `task-state.js` (timestamps set on add, rename, status change); `task-controller.js` (clock input, `updatedAt` never backwards); `task-codec.js` (round trip, invalid value becomes `null`); `task-repository.js` |
| NFR-1 (plain text rendering, no script) | `task-list-renderer.js`; `index.html` (CSP); `task-view-model.js` |
| NFR-2 (validate before any write, on add and edit, including an unchanged title; stored titles not validated on load, DR-1) | `title-validator.js`; `task-controller.js` (no save on invalid input; re-read before save); `validation.e2e.test.js` (write spy) |
| NFR-3 (no secrets or task data in logs or outbound requests) | `index.html` (`connect-src 'none'`); `app.js` (no network, no logging); `storage-adapter.js`; `messages.js` (no task text in messages) |
| NFR-4 (no loss on failed write or closing mid-action) | `task-controller.js` (commit after save; re-read before save, DR-6); `storage-adapter.js` (single `setItem`; never throws, DR-4); `task-repository.js` (no write when the read fails; first backup kept, DR-8) |
| NFR-5 (unreadable data: empty list and notice; `Not Found` for missing, empty or non-text titles, Q-7) | `task-repository.js`; `task-codec.js`; `task-view-model.js`; `feedback-view.js`; `messages.js` |
| NFR-6 (visible update within the relative threshold at 1,000 tasks, Section 9.4, Q-5) | `task-list-renderer.js`; `task-controller.js` (synchronous update); `storage-adapter.js` (synchronous write); `performance.e2e.test.js` |
| NFR-7 (messages next to the input, visible at 1280×720) | `feedback-view.js`; `index.html`, `styles.css`; `messages.js` |
| NFR-8 (keyboard-only operation) | `index.html` (native form, buttons, checkbox); `task-list-renderer.js`; `styles.css` (focus); `app.js` (Enter submits) |
| NFR-9 (text labels and contrast of at least 4.5:1) | `task-view-model.js` (label in every row); `styles.css` (colours); `status.e2e.test.js` |
| NFR-10 (latest stable Chrome, Edge, Firefox, Safari; Chromium and Firefox automated, Safari and Edge manual, D-7) | `index.html`, `styles.css` (standard features only); browser tests under `tests/e2e/`; `launch.e2e.test.js` (R-1, R-2, R-9) |
| NFR-11 (every FR scenario automated, no network) | `tests/unit/`; `tests/e2e/`; `scripts/check-test-ids.js` |
| NFR-12 (every FR, NFR and AC referenced by a test) | `scripts/check-test-ids.js` (whole-token match, DR-5); test names in `tests/unit/` and `tests/e2e/` |
| NFR-13 (opens from the file system, no server) | `index.html` (loads `src/js/` classic scripts in order); `src/js/namespace.js`; `tests/support/load-app.js`; `module-loading.test.js`; `launch.e2e.test.js` (D-6, R-9) |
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
| 3 | 2026-12-10 | (1) Launch model changed to double-click `index.html` (`file://`): ES modules replaced by classic scripts in a fixed order on one `SimpleTodo` namespace; no bundler and no server (D-6, Sections 2, 3, 4, 5, 9, 10, 11.2). (2) Change flow re-reads storage before each write; failed saves re-render from storage; `load` runs before any change (DR-2, DR-3, DR-6; Sections 4, 5, 7). (3) Storage access guarded by a getter inside `try/catch` (DR-4; Sections 3, 4, 7, 8). (4) Traceability matches whole ids; examples use `FR-3` form (DR-5; Sections 9.1, 9.3). (5) Backup written once, first backup kept (DR-8; Sections 4, 6.2, 7, 11.1, 11.2). (6) `createdAt` and `updatedAt` kept (DR-9; Sections 2, 6.1, 4, 9.1, 12). (7) Stored titles not validated on load; over-length titles shown as stored; any over-length title save rejected, including unchanged (DR-1, DR-7; Sections 6.3, 7, 11.2 D-4, 12). (8) Browser matrix: Chromium and Firefox automated, Safari and Edge manual, known limitation (DR-16; Sections 2, 9.2, 11.1 R-1, 11.2 D-7). (9) Serve script and traversal rules removed (DR-13; Sections 8, 10, 12). (10) Two-tab last-write-wins with re-read, persistence test for page closed during write (DR-6, DR-10; Sections 5.3, 7, 9.2, 11.1 R-10). (11) New failed-edit flow (DR-24; Section 5.4). (12) Added R-9 launch risk and D-6, D-7. | Design review Round 1 (Reject): DR-1, DR-2, DR-3, DR-4, DR-5, DR-6, DR-7, DR-8, DR-9, DR-10, DR-13, DR-14, DR-16, DR-24; human decisions on DR-1, DR-6, DR-7, DR-8, DR-9, DR-14, DR-16 |
| 4 | 2026-12-10 | (1) Q-1: CSP `script-src` adds `file:`; exact policy string, rationale and spike gate in Sections 8 and 9.3; CSP smoke test in `launch.e2e.test.js` (DR-30; D-6 not reopened). (2) Q-2: manual Safari and Edge checklist and evidence format in Section 9.5 (DR-31). (3) Q-3: shared `file://` origin recorded as a known limitation (Sections 8, 11.1 R-3; DR-32). (4) Q-4: no display cap for over-length stored titles (Section 11.1 R-11; DR-29). (5) Q-5: NFR-6 relative threshold and baseline method in Section 9.4 (DR-11; OQ-1). (6) Q-6: no CI; local Windows run with Node 22 LTS (Section 9; DR-18). (7) Q-7: empty and non-text stored titles show `Not Found` (Sections 5.3, 7, 9.1, 12; DR-20). (8) Q-8: console output is reason codes only (Sections 7, 8, 12; DR-21). (9) DR-12 focus rule (Section 5.3). (10) DR-15: the storage adapter never throws (Sections 4, 7, 9.1). (11) DR-33: reserved title `Not Found` rejected; null-title edit draft starts empty (Sections 5.3, 6.1, 6.3, 7; OQ-3). (12) DR-37: stale A-12 wording removed; §5.1 sentence fixed; Section 4 and Section 12 module sets aligned. (13) DR-39 adopted: the codec creates no ids; the repository assigns them (Sections 4, 5.2, 6.2). DR-25 kept (storage adapter stays). (14) DR-17, DR-18, DR-19, DR-22, DR-23, DR-26, DR-27, DR-28 resolved in the text (README, CHANGELOG, `.gitattributes`; over-length message; aria-labelledby; NOT_FOUND message; security reference; `npm ci`; id rules). (15) DR-34, DR-35, DR-36, DR-38, DR-40 applied (Sections 5.3, 6.1, 9.2). OQ-1 to OQ-4 remain open. | Design review Round 2 (Approve with changes): DR-11, DR-12, DR-15, DR-17 to DR-23, DR-26, DR-27, DR-28, DR-30 to DR-40; human decisions Q-1 to Q-8 at G3 |
| 4.1 | 2026-12-10 | v4.1 wording/decision update: (1) OQ-4 resolved by human decision: the NOT_FOUND message is the original wording, "Unable to save the task. Please try again."; the proposed rewording is removed (Sections 7, 11.2). (2) OQ-1 (NFR-6: factor 2.0 of the same-host 10-task baseline, 5 ms floor) and OQ-3 (reserved title `Not Found` rule accepted) marked RESOLVED (Sections 9.4, 11.2). (3) Reserved-title rule checked for consistency across Sections 4, 5.3, 6.3, 7, 9.2 and 11.2; no design change. (4) Note added, no design change: a stored title of exactly `Not Found` set outside the app loads and displays as-is, indistinguishable from the placeholder; an unchanged edit of it is rejected as `RESERVED` (Sections 5.3, 6.3, 11.1). (5) Docs-sync: header "Based on" set to requirements v4.1 and Version set to 4.1. (6) A-7 citation removed from Section 9.2 `performance.e2e.test.js` row and R-4; both now cite NFR-6 and requirements §9 entries 7 and 9 (measured run 1,000 tasks, G3; 10-task baseline unchanged). (7) A-15 reserved-title reference added to Section 12 rows FR-1, FR-2 and FR-10. (8) Section 7 reserved-title message set to `Task title cannot be "Not Found".` (OI-11); OQ-3 marked RESOLVED with OI-11 (no separate OI-11 row existed). (9) Q-1 decided fallback stated in Sections 8, 9.3 and R-9; OQ-2 RESOLVED to that decision; spike remains a gate. | Human decisions on OQ-1, OQ-3 and OQ-4 (DR-23 original wording); human decision on stored `Not Found` titles; docs-sync conflicts (A-7 withdrawn, OI-11, Q-1 and OQ-2 launch fallback) |
