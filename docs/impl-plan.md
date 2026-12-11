# Implementation Plan — Simple To-Do Application (EPMCDMETST-77147)

Based on: architecture.md v4.1, requirements.md v4.1 (design-review.md round 2, decisions Q-1 to Q-8 and D-1 to D-7 applied)

Priority groups (planner template): **P0** foundation and gate, **P1** core features with paired unit and e2e tests, **P2** hardening and edge cases, **P3** docs, manual checks and release verification. A task depends only on tasks in the same or an earlier group. The table order is the execution order.

File paths follow architecture.md §10 (project structure); architecture.md §12 names components only, not paths, so each task maps its files to a §12 component. Test names carry the requirement ID as a whole token (for example `FR-3 rejects 256 code points`), so `npm run check:trace` can match them.

## 1. Task List

| ID | Group | Title | Description / done-when | Covers | Component | Depends on | Status | Blocked? |
|----|-------|-------|--------------------------|--------|-----------|------------|--------|----------|
| T-1 | P0 | Scaffold package.json and lockfile | Files: `package.json`, `package-lock.json`. Engines `node >=22`. Only dev dependency: `playwright` pinned to `1.65.2` (no `^` or `~`). No runtime dependencies. Scripts: `test` = `node --test "tests/unit/**/*.test.js"`, `test:e2e` = `node --test "tests/e2e/**/*.e2e.test.js"`, `check:trace` = `node scripts/check-test-ids.js`. Done when: `npm ci` succeeds on Node 22 and the scripts and pin match this row. | NFR-10, NFR-11 | — | — | Done | No |
| T-2 | P0 | Line endings and ignore rules | Files: `.gitattributes` (create), `.gitignore` (verify; edit only if a rule is missing). Done when: `.gitattributes` contains `* text=auto eol=lf`, and `.gitignore` ignores `node_modules/` and `.env`. | NFR-3 | — | — | Done | No |
| T-3 | P0 | Secrets placeholder file | Files: `.env.example` (create; not listed in architecture.md §10, see section 6 of this plan). Holds a comment only: the app needs no variables and no secret values. Done when: the file contains no value that looks like a credential, and `git check-ignore .env` reports `.env` as ignored once it exists. | NFR-3 | — | T-2 | Done | No |
| T-4 | P0 | [HUMAN] Confirm `.env` and token status (R-6) | A human confirms, in writing, that any workspace `.env` is git-ignored and that a live-looking token found in the workspace has been rotated. No code task depends on this. Done when: the confirmation is recorded in the release record. | NFR-3 | — | — | Human-reported Pass; evidence pending | Yes, for release only (does not gate code) |
| T-5 | P0 | Namespace module | Files: `src/js/namespace.js`. Creates the only global, `SimpleTodo`, with `define(name, exports)` (each name defined once) and `use(name)` (throws a developer error for an unknown name). No `import` or `export`. Done when: loaded alone, it defines `SimpleTodo` and no other global. | NFR-13 | namespace | — | Done | No |
| T-6 | P0 | Page shell and base stylesheet | Files: `index.html`, `src/styles.css`. `index.html` sets the exact CSP from architecture.md §8 in a meta tag, has one `<script src="src/js/namespace.js">` (later tasks add their tags in architecture.md §10 order), no inline script and no inline event attribute, a form with no `action` attribute, the list container, and the notice area. It links `src/styles.css`. Done when: the CSP string matches architecture.md §8 character for character and every script element has a `src`. | NFR-1, NFR-3, NFR-10, NFR-13 | index.html, styles.css | T-5 | Done | No |
| T-7 | P0 | Module-loading helper and static load test | Files: `tests/support/load-app.js` (runs the `src/js` files in `index.html` order in a `vm` context), `tests/unit/module-loading.test.js` (static part). Test names: `NFR-13 loads scripts in index.html order`, `NFR-13 has no import or export in src/js`, `NFR-11 every script element has a src`, `NFR-12 no dependency cycle`. Done when: all pass with only namespace.js listed. | NFR-11, NFR-12, NFR-13 | tests/support | T-6 | Done | No |
| T-8 | P0 | [GATE] CSP and file:// spike | Files: `tests/support/browser.js` (starts Chromium and Firefox through Playwright 1.65.2), `tests/e2e/launch.e2e.test.js` (spike cases only). Opens `index.html` by its `file:` URL with the architecture.md §8 CSP and only namespace.js. Asserts: `SimpleTodo` is defined, no CSP violation is reported, and `src/styles.css` applies. Runs in Chromium and Firefox. Browsers must be installed first (`npx playwright install chromium firefox`). Done when: the test passes in both browsers and the output is kept with the run record. If it fails, all tasks after T-8 wait for a human decision (OQ-2, R-9). No server is added. | NFR-10, NFR-13 | launch (spike) | T-1, T-7 | Done | Conditional: blocked only if the spike fails; a human decides the fallback |
| T-9 | P1 | Title validator | Files: `src/js/domain/title-validator.js`. Pure. Owns `MAX_TITLE_LENGTH = 255`. Trims the title, counts code points (`for...of`), and returns `{ ok:true, title }` or `{ ok:false, reason }` with `REQUIRED`, `TOO_LONG` (carries `limit: 255`) or `RESERVED` (trimmed text exactly `Not Found`, case-sensitive). Non-text input is rejected without throwing. Done when: all rules in architecture.md §6.3 are implemented and the file has no dependency on messages.js. | FR-1, FR-2, FR-3, FR-9, FR-10, NFR-2 | title-validator | T-8 | Done | No |
| T-10 | P1 | Title validator tests | Files: `tests/unit/title-validator.test.js`. Node test with `node:assert/strict`. Names include: `FR-1 accepts 1 and 255 code points`, `FR-3 rejects 256 code points`, `FR-2 rejects empty, spaces, tab and newline`, `FR-2 accepts "  a" as "a"`, `FR-2 rejects Not Found after trim`, `FR-2 accepts not found in lower case`, `FR-10 applies the same rules to edits`, `NFR-2 non-text input is rejected without throwing`. Astral characters count as one. Done when all pass. | FR-1, FR-2, FR-3, FR-10, NFR-2 | title-validator | T-9 | Done | No |
| T-11 | P1 | User-visible messages | Files: `src/js/messages.js`. Exports exact constants: `Task title is required.`; `Task title cannot be "Not Found".`; `Unable to save the task. Please try again.` (the one text for both SAVE_FAILED and NOT_FOUND, per architecture.md §7 and resolved OQ-4; this is the only place the reason-to-text mapping is stated); `Saved tasks could not be read.`; `No tasks yet.`; labels `Completed` and `Pending`; display text `Not Found`. Exports `titleTooLongMessage(limit)`, which returns `Task title must be 255 characters or fewer.` for 255. No task text and no storage key in any message. Done when: strings match exactly and `index.html` lists messages.js after namespace.js. | FR-2, FR-3, FR-4, FR-6, FR-14, NFR-3, NFR-5, NFR-7 | messages | T-8 | Done | No |
| T-12 | P1 | Task state operations | Files: `src/js/domain/task-state.js`. Pure and immutable. `createTask` appends a pending task with `createdAt` and `updatedAt` set to `now`. `renameTask`, `setCompleted` and `removeTask` return a new array. Identity is by id. Unknown id returns `{ ok:false, reason:'NOT_FOUND' }`; the text shown for NOT_FOUND is mapped in T-11 only. Same status or same title returns the same array with `updatedAt` unchanged (DR-36). No sorting. Done when: no storage access in the file. | FR-1, FR-7, FR-8, FR-9, FR-11, FR-12, FR-15, FR-16 | task-state | T-8 | Done | No |
| T-13 | P1 | Task state tests | Files: `tests/unit/task-state.test.js`. Names: `FR-1 appends a pending task`, `FR-7 completes without changing the title`, `FR-8 reopens a completed task`, `FR-9 rename keeps status`, `FR-11 removes one of three tasks`, `FR-12 duplicate titles get distinct ids`, `FR-15 keeps order after a status change`, `FR-16 updatedAt is not earlier after a change`, `FR-16 a no-op leaves updatedAt unchanged`, `FR-11 unknown id returns NOT_FOUND`. Done when all pass. | FR-1, FR-7, FR-8, FR-9, FR-11, FR-12, FR-15, FR-16 | task-state | T-12 | Done | No |
| T-14 | P1 | Task codec | Files: `src/js/domain/task-codec.js`. Pure. `encode(tasks)` writes the envelope in architecture.md §6.1. `decode(text)` returns `{ ok:true, tasks }` or `{ ok:false, reason:'UNREADABLE' }` (not JSON, wrong shape, non-array top level). Per record: missing, non-text or empty-after-trim title becomes `null`; a title over 255 code points is kept as stored (D-4); invalid `completed` becomes `false`; invalid timestamp becomes `null`; an id that does not match `^[0-9a-f]{32}$`, or repeats an earlier id, becomes `id: null` (the first valid id is kept). The codec creates no ids. Done when: each rule above is implemented. | FR-4, FR-5, FR-6, FR-12, FR-16, NFR-5 | task-codec | T-8 | Done | No |
| T-15 | P1 | Task codec tests | Files: `tests/unit/task-codec.test.js`. Names: `FR-5 round trip keeps title and status`, `FR-4 empty list decodes without error`, `FR-6 invalid completed becomes false`, `FR-12 duplicate ids become null`, `FR-16 invalid timestamp becomes null`, `FR-16 createdAt and updatedAt survive a round trip`, `NFR-5 missing title becomes null`, `NFR-5 non-JSON text is UNREADABLE`, `NFR-5 over-length stored title is kept as stored`. Done when all pass. | FR-4, FR-5, FR-6, FR-12, FR-16, NFR-5 | task-codec | T-14 | Done | No |
| T-16 | P1 | Storage adapter | Files: `src/js/storage/storage-adapter.js`. The only code that calls the storage object. Receives a getter and calls it only inside `try/catch`. Reads and writes only the key names it is given (the app key is `simple-todo.tasks`). One `setItem` per save. Returns `{ ok:true, raw }`, `{ ok:true }` or `{ ok:false, reason }` with `UNAVAILABLE`, `QUOTA` or `WRITE_FAILED`. Never throws. Done when: no exception escapes from a throwing getter, `getItem` or `setItem`. | FR-5, FR-14, NFR-3, NFR-4, NFR-5, NFR-6 | storage-adapter | T-8 | Done | No |
| T-17 | P1 | Storage adapter tests | Files: `tests/unit/storage-adapter.test.js` (scripted fake getter and storage). Names: `NFR-3 reads and writes only the given key`, `NFR-4 one setItem per save`, `FR-14 QUOTA and WRITE_FAILED map to results`, `NFR-5 a throwing getter returns UNAVAILABLE`, `NFR-5 the adapter never throws`. Done when all pass with the network disabled. | FR-5, FR-14, NFR-3, NFR-4, NFR-5 | storage-adapter | T-16 | Done | No |
| T-18 | P1 | Task repository | Files: `src/js/storage/task-repository.js`. `loadTasks()` reads raw text through the adapter, decodes it, and returns `{ ok, tasks, notice }`. A read failure returns `ok:false`. An empty store is not an error. An UNREADABLE envelope gives an empty list, and its raw text is kept until the next save. `saveTasks(tasks)`: if the backup key is empty, copies the raw text to `simple-todo.tasks.unreadable-backup` (first backup only, DR-8); if that backup write fails, the save is blocked; assigns ids from the injected factory to `id: null` records; writes the envelope; returns `{ ok:true }` only after the write succeeds, otherwise `{ ok:false, reason }`. Done when: no write happens after a failed read. | FR-4, FR-5, FR-7, FR-11, FR-14, FR-16, NFR-4, NFR-5 | task-repository | T-14, T-16 | Done | No |
| T-19 | P1 | Repository tests and test fakes | Files: `tests/support/fakes.js` (fake adapter that returns results and never throws; fake repository; fixed clock and id factory), `tests/unit/task-repository.test.js`. Names: `FR-4 zero tasks is not an error`, `FR-5 saved list loads back`, `FR-14 rejected write leaves caller state unchanged`, `NFR-4 failed read makes no write`, `NFR-5 unreadable envelope is backed up on first save only`, `NFR-5 backup write failure blocks the save`, `FR-16 null ids are assigned on save`. Done when all pass. | FR-4, FR-5, FR-14, FR-16, NFR-4, NFR-5 | task-repository | T-18 | Done | No |
| T-20 | P1 | Task controller | Files: `src/js/controller/task-controller.js`. Factory with injected repository, id factory and clock. Actions: `load`, `addTask`, `renameTask`, `setCompleted`, `deleteTask`, `getTasks`. For each change, in order: validate (invalid input makes no repository call, including an unchanged over-length title on edit, DR-7); re-read through `loadTasks` (DR-6); compute the next array with task-state, with `updatedAt` = later of `clock()` and the previous value; save; replace the in-memory list only after a successful save. On save failure, set memory to the re-read list (DR-3). If the re-read fails, return `SAVE_FAILED` and leave the list unchanged. If the task-state step returns `NOT_FOUND` (the target row is gone), do not save; re-render from the re-read list and return `NOT_FOUND` (architecture.md §5.3, §7). `load` is required before any change (DR-2). Done when: `loadTasks` runs before `saveTasks` in every change. | FR-1, FR-2, FR-3, FR-5, FR-7, FR-8, FR-9, FR-10, FR-11, FR-14, FR-16, NFR-2, NFR-4, NFR-6 | task-controller | T-9, T-12, T-18 | Done | No |
| T-21 | P1 | Controller tests | Files: `tests/unit/task-controller.test.js` (fake repository from T-19). Names: `NFR-2 invalid input never calls save`, `FR-2 blank add leaves the list unchanged`, `FR-3 over-length edit is rejected even when unchanged`, `FR-10 failed edit keeps the old title`, `FR-14 failed save restores the re-read list`, `FR-14 retry after failure adds once`, `NFR-4 memory is unchanged after a failed save`, `FR-16 updatedAt never moves backwards`, `FR-7 completing keeps the title`, `FR-11 delete removes one task`. Done when all pass. | FR-1, FR-2, FR-3, FR-7, FR-9, FR-10, FR-11, FR-14, FR-16, NFR-2, NFR-4 | task-controller | T-19, T-20 | Done | No |
| T-22 | P1 | Task view model | Files: `src/js/ui/task-view-model.js`. Pure. Maps tasks to rows: title as stored, or `Not Found` when the title is `null`; status label `Completed` or `Pending` (default `Pending`); `completed` flag; `isEmpty` flag for `No tasks yet.`. Keeps array order. No escaping and no HTML. Done when: every row has a label. | FR-4, FR-6, FR-13, FR-15, NFR-1, NFR-5, NFR-9 | task-view-model | T-11 | Done | No |
| T-23 | P1 | View model tests | Files: `tests/unit/task-view-model.test.js` (table-driven). Names: `FR-6 labels are Completed and Pending`, `FR-4 empty flag is set for zero rows`, `FR-13 title is passed through unchanged`, `FR-15 order is kept`, `NFR-5 null title shows Not Found`, `NFR-5 over-length stored title is shown as stored`, `NFR-9 label is present in every row`. Done when all pass. | FR-4, FR-6, FR-13, FR-15, NFR-5, NFR-9 | task-view-model | T-22 | Done | No |
| T-24 | P1 | Feedback view | Files: `src/js/ui/feedback-view.js`. Shows and clears messages next to the add input, next to an edited row, and in the page notice area (unreadable data, save failure). Uses `role="alert"` and `textContent`. Done when: each message sits next to the control it belongs to and clearing removes it. Paired tests: T-32 (validation) and T-37 (failure). No unit test file (architecture.md §9.1). | FR-2, FR-3, FR-10, FR-11, FR-14, NFR-5, NFR-7 | feedback-view | T-6, T-11 | Done | No |
| T-25 | P1 | Task list renderer | Files: `src/js/ui/task-list-renderer.js`. Builds rows with `createElement` and `textContent` only. Each row has a checkbox whose accessible name comes from `aria-labelledby` pointing at its title and status elements (DR-22), the title text, and Edit and Delete buttons. Edit mode shows a text input with Save and Cancel. Restores focus to the target that app.js passes in (DR-12). Receives callbacks; does not import the controller. Done when: the file has no `innerHTML`. Paired tests: T-29 to T-31 and T-38 (no unit test file, architecture.md §9.1). | FR-1, FR-4, FR-6, FR-7, FR-8, FR-9, FR-11, FR-12, FR-13, NFR-1, NFR-6, NFR-8 | task-list-renderer | T-6, T-22 | Done | No |
| T-26 | P1 | App composition root and page script list | Files: `src/js/app.js`, `index.html` (add the script tags for every module in architecture.md §10 order, with `app.js` last). `app.js` creates the storage adapter with getter `() => globalThis.localStorage`, the repository, the controller, the renderer and the feedback view. The id factory makes 32 lowercase hex characters with `crypto.getRandomValues`. Calls `controller.load()` before wiring DOM events. Form submit calls `preventDefault`; Enter submits. Holds edit-mode state and the edit draft; a `null` title starts with an empty draft (DR-33). Re-renders from `controller.getTasks()` after every action. Console output is a reason code only (Q-8). No network and no other logging. Done when: an empty store shows `No tasks yet.`, and `index.html` loads all modules in architecture.md §10 order. | FR-1, FR-7, FR-9, FR-14, NFR-3, NFR-4, NFR-8, NFR-13 | app | T-20, T-24, T-25 | Done | No |
| T-27 | P1 | Stylesheet | Files: `src/styles.css`. Visible focus outline on every control. Status colours with text contrast of at least 4.5:1. Message styling that keeps messages next to the input in a 1280×720 viewport. Done when: the stylesheet is in place and the NFR-9 contrast check in T-30 (which owns `tests/support/contrast.js`) passes against it. | FR-6, NFR-7, NFR-8, NFR-9 | styles.css | T-25 | Done | No |
| T-28 | P1 | Static safety checks | Files: `tests/unit/module-loading.test.js` (extend the file from T-7). Adds: no inline `<script>` and no `on*` attribute in `index.html`; every `SimpleTodo.use(name)` is defined earlier in the order; no `innerHTML`, `insertAdjacentHTML`, `eval`, `new Function`, `fetch`, `XMLHttpRequest`, `WebSocket` or `sendBeacon` in `src/js/`. Names: `NFR-1 no innerHTML or eval in src/js`, `NFR-3 no network API in src/js`, `NFR-11 no inline script or handler in index.html`, `NFR-12 every use() is defined earlier`. Done when all pass. | NFR-1, NFR-3, NFR-11, NFR-12 | tests/support | T-7, T-26 | Done | No |
| T-29 | P1 | Add and view e2e | Files: `tests/e2e/add-view.e2e.test.js`. Uses `tests/support/browser.js`; opens `index.html` by `file:` URL; runs in Chromium and Firefox. Names: `AC1 adds a task`, `FR-1 adds Buy milk as pending and clears the input`, `FR-4 shows No tasks yet. for zero tasks`, `FR-4 shows one row for one task`, `FR-12 duplicate titles are separate rows`, `FR-15 keeps creation order`, `FR-16 timestamps are stored and not shown`. Done when all pass in both browsers. | AC1, FR-1, FR-4, FR-12, FR-15, FR-16 | app | T-8, T-26 | Done | No |
| T-30 | P1 | Status e2e and contrast helper | Files: `tests/e2e/status.e2e.test.js`, `tests/support/contrast.js` (WCAG contrast from computed styles). Names: `AC3 completes a task`, `FR-6 shows Completed and Pending text`, `FR-7 completing keeps the title`, `FR-8 reopens a completed task`, `NFR-9 status label contrast is at least 4.5:1`, `NFR-9 label is in the DOM for every row`. Done when all pass in both browsers. | AC3, FR-6, FR-7, FR-8, NFR-9 | app | T-26, T-27 | Done | No |
| T-31 | P1 | Edit and delete e2e | Files: `tests/e2e/edit-delete.e2e.test.js`. Names: `AC4 edits a title and saves`, `FR-9 cancel discards the change`, `FR-9 saved title shows and status is unchanged`, `FR-10 empty edit shows the message and keeps the title`, `FR-10 edit to Not Found is rejected`, `AC5 deletes without a confirmation step`, `FR-11 deleting the last task shows No tasks yet.`, `FR-11 a Not Found row opens edit with an empty input`. Focus after each action follows architecture.md §5.3 (DR-12). Done when all pass in both browsers. | AC4, AC5, FR-9, FR-10, FR-11 | app | T-26 | Done | No |
| T-32 | P1 | Validation e2e | Files: `tests/e2e/validation.e2e.test.js`. Names: `AC6 empty title shows the message`, `FR-2 spaces-only add is rejected`, `FR-2 tab and newline add is rejected`, `FR-2 Not Found add is rejected with the reserved message`, `FR-2 not found in lower case is accepted`, `FR-3 256 code points are rejected on add`, `FR-3 255 code points are accepted`, `FR-3 over-length edit is rejected even when unchanged`, `FR-10 Not Found edit is rejected`, `NFR-2 invalid add and edit make no storage write` (write spy), `NFR-7 message is visible in a 1280×720 viewport`. Done when all pass in both browsers. | AC6, FR-2, FR-3, FR-10, NFR-2, NFR-7 | feedback-view | T-24, T-26 | Done | No |
| T-33 | P1 | Launch e2e (full) | Files: `tests/e2e/launch.e2e.test.js` (extends the spike cases from T-8). Names: `NFR-13 page opens from a file URL and the list renders`, `NFR-10 launch passes in Chromium and Firefox`, `NFR-13 CSP smoke test runs in every e2e run`, `NFR-13 reopening the same file path shows saved tasks` (R-3), `NFR-3 page writes no console output except reason codes` (Q-8). Done when all pass in both browsers. | NFR-3, NFR-10, NFR-13 | app | T-8, T-26 | Done | No |
| T-34 | P2 | Test fixtures | Files: `tests/fixtures/unreadable.json` (text that is not an envelope), `tests/fixtures/missing-title.json` (records with a missing, empty and non-text title), `tests/fixtures/over-length-title.json` (one stored 256-code-point title, D-4), `tests/fixtures/tasks-1000.json` (1,000 valid records). Fake values only; no personal data and no secrets. Done when: each file has the expected decode result asserted in T-37 and T-40. | FR-4, NFR-5, NFR-6 | tests/fixtures | T-14 | Done | No |
| T-35 | P2 | Persistence e2e | Files: `tests/e2e/persistence.e2e.test.js`. Names: `AC2 shows saved tasks after reload`, `FR-5 a task survives reopen`, `FR-5 a deleted task stays deleted after reopen`, `NFR-4 100 reload cycles lose no task`, `NFR-4 page closed during a write leaves the full old or the full new list` (DR-10, DR-35), `FR-5 second page keeps the first page change` (DR-6, R-10). Done when all pass in both browsers. | AC2, FR-5, NFR-4 | repository | T-26 | Done | No |
| T-36 | P2 | Safety e2e | Files: `tests/e2e/safety.e2e.test.js`. Names: `FR-13 Tom & Jerry is shown exactly`, `FR-13 img onerror text is literal and no script runs`, `FR-13 255 less-than characters render`, `NFR-1 no injected elements for FR-13 inputs`, `NFR-3 no request other than the page's own file: files`. Done when all pass in both browsers. | FR-13, NFR-1, NFR-3 | task-list-renderer | T-26 | Done | No |
| T-37 | P2 | Failure e2e | Files: `tests/e2e/failure.e2e.test.js`. Uses the fixtures from T-34. Failed writes are simulated with an init script that replaces `setItem`. Names: `FR-14 failed add keeps the list and the input`, `FR-14 failed edit keeps the old title and the draft`, `FR-14 failed complete reverts the checkbox` (DR-3), `FR-11 failed delete keeps the task and shows an error`, `FR-14 retry after recovery adds once`, `FR-16 failed edit leaves timestamps unchanged`, `NFR-4 rejected write changes no stored data`, `NFR-5 unreadable data shows the notice and an empty list`, `NFR-5 missing title shows Not Found`, `NFR-5 over-length stored title is shown as stored`, `NFR-5 throwing localStorage getter still starts the page` (DR-4), `NFR-7 error is visible in a 1280×720 viewport`. Done when all pass in both browsers. | FR-11, FR-14, FR-16, NFR-4, NFR-5, NFR-7 | failure paths | T-24, T-26, T-34 | Done | No |
| T-38 | P2 | Keyboard e2e | Files: `tests/e2e/keyboard.e2e.test.js`. Names: `NFR-8 add, edit, save, cancel, complete and delete work by keyboard`, `NFR-8 Enter in the add form adds the task with no CSP error` (DR-40), `NFR-8 focus after each action follows architecture.md §5.3` (DR-12). Uses Tab, Enter and Space only. Done when all pass in both browsers. | NFR-8 | task-list-renderer | T-26, T-27 | Done | No |
| T-39 | P2 | Traceability check and its tests | Files: `scripts/check-test-ids.js` (stdlib only), `tests/unit/check-test-ids.test.js`. The script reads the FR, NFR and AC IDs from `docs/requirements.md`, scans test names (not file headers) in `tests/unit` and `tests/e2e` for whole-token matches (`(?<![A-Za-z0-9])FR-1(?![0-9])`), reports missing IDs, and exits non-zero if any are missing. Test names: `NFR-12 FR-1 is not matched by FR-10 alone`, `NFR-12 NFR-1 is not matched by NFR-10 alone`, `NFR-12 AC1 is not matched by AC10 alone`, `NFR-12 a missing ID is reported`. Done when the unit tests pass and `npm run check:trace` runs. Full pass is checked in T-45. | NFR-11, NFR-12 | scripts/check-test-ids | T-1 | Done | No |
| T-40 | P2 | Performance measurement (NFR-6) | Files: `tests/e2e/performance.e2e.test.js`. Method in architecture.md §9.4: same host, browser and session. Runs the 10-task baseline, then the 1,000-task run (`tests/fixtures/tasks-1000.json`), back to back. Discards 3 warm-up actions. Measures 50 actions in order: 20 adds, 10 status changes, 10 renames, 10 deletes. Timer starts at `performance.now()` at event dispatch and stops after two `requestAnimationFrame` callbacks. Statistic: p95 by nearest rank (48th of 50). Baseline floor 5 ms. Pass when T ≤ 2.0 × max(B, 5). Chromium and Firefox are measured separately. Names: `NFR-6 1,000-task p95 is within 2.0 times the baseline in Chromium`, `NFR-6 ... in Firefox`. Records the ratio, both p95 values, host CPU and RAM, and browser builds with the run output. | NFR-6, NFR-11 | app | T-26, T-34 | Done | No |
| T-41 | P2 | Error-path review | Files: none (review of `src/js/**` and `tests/**`; fixes go back to the owning task). Done when: every error path in the error table in architecture.md §7 is covered by a named test in T-17, T-19, T-21, T-29 to T-32 or T-37; the message strings in architecture.md §7 match `messages.js`; `console.` appears in `src/js/` only in `app.js` and only with a reason code; no stack trace, path, storage key or task text reaches a message or the console. | FR-14, NFR-3, NFR-5 | all | T-33, T-37 | Done | No |
| T-42 | P2 | Security and offline verification | Run `npm audit` and record the result (any finding is raised to a human before release). Run `npm test` and `npm run test:e2e` with the network disabled. Run the banned-API grep on `src/` and record that it returns no matches (see T-28 for the automated form). Done when the three results are recorded with the run output. | NFR-3, NFR-11 | all | T-28, T-35, T-36 | Partial: npm audit 0 vulnerabilities and banned-API grep clean; offline run moved to release checklist (G5 P2) | No |
| T-43 | P3 | README | Files: `README.md`. Covers: double-click `index.html` (no server, no build); the `file:` origin limitation (R-3, Q-3: all `file://` pages share one browser storage origin, and moving the folder may hide saved tasks); `npm ci`; `npx playwright install chromium firefox`; `npm test`; `npm run test:e2e`; `npm run check:trace`; a link to the architecture.md §9.5 checklist, and a note that Safari and Edge are checked by hand. Done when every command exists in `package.json` and the steps match architecture.md §9.3 and §9.5 (DR-17). | NFR-10, NFR-13 | docs | T-39, T-33 | Done | No |
| T-44 | P3 | CHANGELOG entry (owner: pr-creator, Stage 8) | Files: none in this plan. Not an implementation task; no task writes `CHANGELOG.md`. Owner: pr-creator, Stage 8 (the PR task). The PR adds one entry for the first release: the features FR-1 to FR-16 (FR-8 included); Chromium and Firefox automated; Safari and Edge verified by hand (known limitation, D-7); the `playwright` 1.65.2 dev-only pin (D-1). Done when the Stage 8 PR contains the entry and the entry lists the limitation and the pin. | NFR-10 | docs | T-43 | Todo | No |
| T-45 | P3 | Final automated verification | On Windows with Node 22: `npm ci`; `npm test`; `npm run test:e2e` (Chromium and Firefox); `npm run check:trace` (zero missing IDs across FR-1 to FR-16, NFR-1 to NFR-13, AC1 to AC6). Records the output and the browser versions (R-2). Done when all four commands pass and the output is kept with the run record. | NFR-10, NFR-11, NFR-12 | all | T-10, T-13, T-15, T-17, T-19, T-21, T-23, T-28, T-29, T-30, T-31, T-32, T-33, T-35, T-36, T-37, T-38, T-39, T-40, T-41, T-42 | Done | No |
| T-46 | P3 | [HUMAN, MANUAL] Safari and Edge checklist (architecture.md §9.5) | Not automated. A tester runs the architecture.md §9.5 checklist in Safari on macOS and in Edge on Windows: step 0 (double-click `index.html`, no CSP error in the console), then steps 1 to 11. Each browser has an evidence record: release, date, tester, browser version, OS version, host label (never a hostname), step results, defect IDs. Done when all steps pass in both browsers with 0 browser-attributable defects (NFR-10). | NFR-1, NFR-8, NFR-9, NFR-10, FR-1, FR-2, FR-3, FR-5, FR-6, FR-7, FR-8, FR-9, FR-11, FR-13, AC1, AC2, AC3, AC4, AC5, AC6 | manual | T-45 | Human-reported Pass; evidence pending | Yes: until T-45 passes and a tester has a macOS host with Safari, a Windows host with Edge, and a host label (R-1) |
| T-47 | P3 | [HUMAN] Release browser and Playwright re-check (R-2) | At release, a human confirms that `playwright` 1.65.2 is still the approved pin (D-1). The pin changes only by a new decision. Records the browser build numbers from T-45. Done when the confirmation and build numbers are in the release record. | NFR-10 | release | T-45 | Todo | Yes: at release |

## 2. Dependency Graph

```mermaid
flowchart TD
  T-1 --> T-8
  T-2 --> T-3
  T-5 --> T-6 --> T-7 --> T-8
  T-7 --> T-28
  T-8 --> T-9 --> T-10
  T-8 --> T-11 --> T-22 --> T-23
  T-11 --> T-24
  T-6 --> T-24
  T-6 --> T-25
  T-22 --> T-25
  T-8 --> T-12 --> T-13
  T-8 --> T-14 --> T-15
  T-8 --> T-16 --> T-17
  T-14 --> T-18
  T-16 --> T-18
  T-18 --> T-19 --> T-21
  T-9 --> T-20
  T-12 --> T-20
  T-18 --> T-20 --> T-21
  T-20 --> T-26
  T-24 --> T-26
  T-25 --> T-26
  T-25 --> T-27 --> T-30
  T-26 --> T-28
  T-8 --> T-29
  T-26 --> T-29
  T-26 --> T-30
  T-26 --> T-31
  T-24 --> T-32
  T-26 --> T-32
  T-8 --> T-33
  T-26 --> T-33
  T-14 --> T-34
  T-26 --> T-35
  T-26 --> T-36
  T-24 --> T-37
  T-26 --> T-37
  T-34 --> T-37
  T-27 --> T-38
  T-26 --> T-38
  T-1 --> T-39
  T-26 --> T-40
  T-34 --> T-40
  T-33 --> T-41
  T-37 --> T-41
  T-28 --> T-42
  T-35 --> T-42
  T-36 --> T-42
  T-39 --> T-43
  T-33 --> T-43
  T-43 --> T-44
  T-10 --> T-45
  T-13 --> T-45
  T-15 --> T-45
  T-17 --> T-45
  T-19 --> T-45
  T-21 --> T-45
  T-23 --> T-45
  T-28 --> T-45
  T-29 --> T-45
  T-30 --> T-45
  T-31 --> T-45
  T-32 --> T-45
  T-33 --> T-45
  T-35 --> T-45
  T-36 --> T-45
  T-37 --> T-45
  T-38 --> T-45
  T-39 --> T-45
  T-40 --> T-45
  T-41 --> T-45
  T-42 --> T-45
  T-45 --> T-46
  T-45 --> T-47
```

Tasks T-4 and T-47 are human tasks that do not have code dependencies beyond the list above. T-4 gates release only.

## 3. Blocked Tasks

| Task | Blocked until | Reason |
|------|---------------|--------|
| T-8 (GATE, conditional) | Only if the spike fails: a human chooses a new launch option (OQ-2, R-9). Before the spike runs, Chromium and Firefox must be installed (`npx playwright install chromium firefox`). | The architecture gates implementation on this spike (architecture.md §9.3). A server is not added without a new decision. |
| T-4 [HUMAN] | A human confirms that `.env` is git-ignored and that any live-looking token has been rotated. | R-6. Gates release, not code. |
| T-46 [HUMAN, MANUAL] | T-45 passes; a tester has a macOS host with Safari, a Windows host with Edge, and a host label. | R-1 and D-7: Safari cannot run on the Windows test host. |
| T-47 [HUMAN] | Release: a human confirms the Playwright pin and records browser builds. | R-2 and D-1. |

No automated task is blocked by an open question. OQ-1 to OQ-4 and D-1 to D-7 are resolved or carry a default (architecture.md §11.2).

## 4. Critical Path

T-5 → T-6 → T-7 → T-8 (gate) → T-16 → T-18 → T-19 → T-20 → T-26 → T-37 → T-41 → T-45 → T-46

Thirteen tasks in sequence. The longest gate is the spike (T-8): nothing in P1 can start until it passes. The manual Safari and Edge checklist (T-46) is the last step and cannot be shortened by parallel work.

## 5. Test Strategy per Task Group

- **P0 (foundation):** no feature tests. Static checks only: module-loading test (T-7), scaffold and lockfile (T-1), ignore rules (T-2). The spike (T-8) is an e2e gate in Chromium and Firefox.
- **P1 (core):** each domain and storage module has a node:test file in `tests/unit/` (T-10, T-13, T-15, T-17, T-19, T-21, T-23). Unit tests use fakes and never touch the network. The UI modules and `app.js` have no unit files, so they are tested through the e2e files (T-29 to T-33). Every AC1 to AC6 has an e2e case in Chromium and Firefox.
- **P2 (hardening):** persistence, safety, failure and keyboard e2e (T-35 to T-38). The NFR-6 performance run (T-40) follows the architecture.md §9.4 method. Error paths, security and offline checks (T-41, T-42).
- **P3 (docs and release):** the traceability check runs in full (T-45). Manual Safari and Edge checks (T-46) use the architecture.md §9.5 checklist and evidence format. They are not automated.
- Test independence: each e2e test creates its own storage state. Fixtures hold fake values only.

## 6. Risks to Delivery

- **R-9 / spike failure (T-8):** if `file://` with the architecture.md §8 CSP fails in Chromium or Firefox, all of P1 waits for a human decision. This is the largest schedule risk.
- **R-1 Safari and Edge (T-46):** Safari cannot run on the Windows test host. Results depend on a tester with a macOS host and a label for it.
- **R-5 / NFR-6 (T-40):** a full re-render may exceed the relative threshold on slow hosts. The first mitigation (update only the changed row) is not built and is not planned until T-40 shows a failure.
- **R-3 (T-33):** the reopen test depends on the same `file:` path. Moving the folder may hide saved tasks, so the README must say so (T-43).
- **R-10 (T-35):** two-tab last-write-wins is accepted. The test covers only the stated window.
- **R-4:** the quota is not a risk at 1,000 tasks. FR-14 handles a quota failure (T-37).

Gaps found in the architecture (one line each):
- architecture.md §10 has no `.env.example` or secrets component; T-3 adds it under NFR-3.
- No unit test file is named for `task-list-renderer.js`, `feedback-view.js`, `app.js` or `messages.js`; they are tested through e2e only.
- `tests/support/` helpers are named only as "fakes and helpers"; this plan names `load-app.js`, `fakes.js`, `browser.js` and `contrast.js`.
- `tests/fixtures/` file names are not given; this plan names them (T-34).
- "Verification report" is cited in architecture.md §9.3 and §9.5 but no location is defined; this plan keeps the output with the run record.
- The id factory has no named component in architecture.md §10; this plan places it in `app.js` (T-26).
- The minimum Node runtime for Playwright 1.65.2 is not stated; T-1 verifies on Node 22.
- The spike outcome has no owner beyond "a human decides" (T-8).
- The reopen check in `launch.e2e` (R-3) does not say how the same `file:` path is kept across runs.

## 7. Requirement → Task Coverage

Every FR (16), NFR (13) and AC (6) maps to at least one task. The only evidence-only item is the Safari and Edge part of NFR-10 (T-46, manual), which is recorded as a known limitation (D-7).

| Requirement | Tasks |
|-------------|-------|
| FR-1 | T-9, T-10, T-12, T-13, T-20, T-21, T-25, T-26, T-29, T-46 |
| FR-2 | T-9, T-10, T-11, T-20, T-21, T-24, T-32, T-46 |
| FR-3 | T-9, T-10, T-11, T-20, T-21, T-24, T-32, T-46 |
| FR-4 | T-11, T-14, T-15, T-18, T-19, T-22, T-23, T-25, T-29, T-34 |
| FR-5 | T-14, T-15, T-16, T-17, T-18, T-19, T-20, T-35, T-46 |
| FR-6 | T-11, T-14, T-15, T-22, T-23, T-25, T-27, T-30, T-46 |
| FR-7 | T-12, T-13, T-18, T-20, T-21, T-25, T-26, T-30, T-46 |
| FR-8 | T-12, T-13, T-20, T-25, T-30, T-46 |
| FR-9 | T-9, T-12, T-13, T-20, T-21, T-25, T-26, T-31, T-46 |
| FR-10 | T-9, T-10, T-20, T-21, T-24, T-31, T-32 |
| FR-11 | T-12, T-13, T-18, T-20, T-21, T-24, T-25, T-31, T-37, T-46 |
| FR-12 | T-12, T-13, T-14, T-15, T-25, T-29 |
| FR-13 | T-22, T-23, T-25, T-36, T-46 |
| FR-14 | T-11, T-16, T-17, T-18, T-19, T-20, T-21, T-24, T-26, T-37, T-41 |
| FR-15 | T-12, T-13, T-22, T-23, T-29 |
| FR-16 | T-12, T-13, T-14, T-15, T-18, T-19, T-20, T-21, T-29, T-37 |
| NFR-1 | T-6, T-22, T-25, T-28, T-36, T-46 |
| NFR-2 | T-9, T-10, T-20, T-21, T-32 |
| NFR-3 | T-2, T-3, T-4, T-6, T-11, T-16, T-17, T-26, T-28, T-33, T-36, T-41, T-42 |
| NFR-4 | T-16, T-17, T-18, T-19, T-20, T-21, T-26, T-35, T-37 |
| NFR-5 | T-11, T-14, T-15, T-16, T-17, T-18, T-19, T-22, T-23, T-24, T-34, T-37, T-41 |
| NFR-6 | T-16, T-20, T-25, T-34, T-40 |
| NFR-7 | T-11, T-24, T-27, T-32, T-37 |
| NFR-8 | T-25, T-26, T-27, T-38, T-46 |
| NFR-9 | T-22, T-23, T-27, T-30, T-46 |
| NFR-10 | T-1, T-6, T-8, T-33, T-43, T-44, T-45, T-46 (manual), T-47 |
| NFR-11 | T-1, T-7, T-28, T-39, T-40, T-42, T-45 |
| NFR-12 | T-7, T-28, T-39, T-45 |
| NFR-13 | T-5, T-6, T-7, T-8, T-26, T-33, T-43 |
| AC1 | T-29, T-46 |
| AC2 | T-35, T-46 |
| AC3 | T-30, T-46 |
| AC4 | T-31, T-46 |
| AC5 | T-31, T-46 |
| AC6 | T-32, T-46 |

Summary: 16 of 16 FR, 13 of 13 NFR and 6 of 6 AC are covered. Tasks per group: P0 = 8, P1 = 25, P2 = 9, P3 = 5 (47 in total).
