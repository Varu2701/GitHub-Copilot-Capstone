# Verification Report — Develop a Simple To-Do Application

Date: 2026-12-11   Status: BLOCKED

Branch `feature/simple-todo-app`, HEAD `e9fcad4`. Verdict reason: all automated suites pass and AC1–AC6 pass on Chromium and Firefox, but Safari and Edge (T-46, NFR-10) were not run and T-4 is an open human item. Both are BLOCKED, not PASS (see "Human-blocked items"). No test or production file was changed in this run; `git status` shows only the untracked `.sdlc/` folder, which was already present.

**Dated note, 2026-12-11 (human status at gate G8):** The human reported T-46 (Safari on macOS and Edge checks) as PASS, and T-4 (`.env` ignored and token rotation) as PASS. No evidence record was supplied. Both are therefore recorded as **Human-reported PASS; evidence record pending (architecture §9.5)**. They are not verified by this report. The verdict was BLOCKED only because of these two items. The Status line above is unchanged, because the evidence records are still missing. The automated results in this report are unchanged and were not re-run for this note. No `.env` value was read.

## Commands Run
| Command | Result | Duration |
|---------|--------|----------|
| `npm.cmd ci` | Exit 0; "added 2 packages"; "found 0 vulnerabilities" | 1.2 s |
| `npm.cmd test` (`node --test "tests/unit/**/*.test.js"`) | Exit 0; 100 pass, 0 fail, 0 skipped | 0.6 s |
| `npm.cmd run test:e2e` (`node --test --test-concurrency=1 "tests/e2e/**/*.e2e.test.js"`) | Exit 0; 132 pass, 0 fail, 0 skipped | 187.7 s |
| `npm.cmd run check:trace` (`node scripts/check-test-ids.js`) | Exit 0; "35 ids checked, 168 test names scanned", "0 missing" | 0.4 s |
| Node 22.24.0 rerun (spec Q-6) of unit and e2e suites | Unit 100 pass, 0 fail; e2e 132 pass, 0 fail | — |
| `npm.cmd audit` | Exit 0; "found 0 vulnerabilities" | 0.8 s |
| `npm.cmd ls playwright` | `playwright@1.65.2` (dev dependency) | — |

## Test Results
Unit: 100 passed / 0 failed / 0 skipped    Integration: Not Found: no separate integration suite in `package.json` (browser tests under `tests/e2e/` are the integration layer: 132 passed / 0 failed / 0 skipped)    Coverage: Not Found: tool (no coverage script or tool in `package.json`)

Browser versions (as printed by the e2e harness):
- Chromium build 159.0.8154.6
- Firefox build 159.0
- Safari: not run (Not Found: macOS host; T-46)
- Edge: not run (T-46)

## Acceptance Criteria Coverage
Browser scope: Chromium and Firefox. Safari and Edge are human items (see below).

| Requirement | Test(s) | Result |
|-------------|---------|--------|
| AC1 – Add Task | e2e `AC1 adds a task in chromium`, `AC1 adds a task in firefox` (asserts the row list is `['Buy bread']`); unit `FR-1 a valid add appends a pending task with a generated id` (`tests/unit/task-controller.test.js`) | PASS |
| AC2 – View Tasks | e2e `AC2 shows saved tasks after reload in chromium` / `... in firefox` (adds two tasks, reloads, asserts both rows in order); e2e `FR-5 a task survives reopen in chromium` / `firefox`; unit `FR-5 a saved list loads back` (`tests/unit/task-repository.test.js`) | PASS |
| AC3 – Complete Task | e2e `AC3 completes a task in chromium` / `firefox` (checks the checkbox, asserts `isChecked()` is true); e2e `FR-6 shows Completed and Pending text` (both browsers); unit `FR-7 completing a task keeps its title` (`tests/unit/task-state.test.js`) | PASS |
| AC4 – Edit Task | e2e `AC4 edits a title and saves in chromium` / `firefox` (asserts one row with the new title `Buy oat milk`); unit `FR-9 rename keeps the status and createdAt` (`tests/unit/task-state.test.js`) | PASS |
| AC5 – Delete Task | e2e `AC5 deletes without a confirmation step in chromium` / `firefox` (asserts the row is gone and zero dialogs appeared); unit `FR-11 deleting removes one task and saves the rest` (`tests/unit/task-controller.test.js`) | PASS |
| AC6 – Empty Task Validation | e2e `AC6 empty title shows the message in chromium` / `firefox` (asserts the add-message text equals the required message); the "not added" part is covered by unit `FR-2 a blank add leaves the list unchanged` and e2e `NFR-2 invalid add and edit make no storage write` | PASS |

## Requirements-to-Test Traceability
Spot-check of 17 rows from `docs/traceability.md` (FR, NFR and AC). Each cited file was confirmed to exist, and each cited test name was confirmed to exist in the test sources.

| Requirement | Scenario (positive/negative/boundary/edge) | Test | Result |
|-------------|--------------------------------------------|------|--------|
| AC1 | positive | `tests/e2e/add-view.e2e.test.js` `AC1 adds a task` | PASS |
| AC2 | positive | `tests/e2e/persistence.e2e.test.js` `AC2 shows saved tasks after reload` | PASS |
| AC3 | positive | `tests/e2e/status.e2e.test.js` `AC3 completes a task` | PASS |
| AC4 | positive | `tests/e2e/edit-delete.e2e.test.js` `AC4 edits a title and saves` | PASS |
| AC5 | positive | `tests/e2e/edit-delete.e2e.test.js` `AC5 deletes without a confirmation step` | PASS |
| AC6 | negative | `tests/e2e/validation.e2e.test.js` `AC6 empty title shows the message` | PASS |
| FR-1 | positive | `tests/unit/task-state.test.js` `FR-1 appends a pending task...`; `tests/e2e/add-view.e2e.test.js` `FR-1 adds Buy milk...` | PASS |
| FR-2 | negative | `tests/e2e/validation.e2e.test.js` `FR-2 spaces-only add is rejected` | PASS |
| FR-3 | boundary | `tests/unit/title-validator.test.js` `FR-3 accepts a title of exactly 255 code points`; `FR-3 rejects a title of 256 code points as TOO_LONG` | PASS |
| FR-5 | positive | `tests/e2e/persistence.e2e.test.js` `FR-5 a task survives reopen` | PASS |
| FR-6 | positive | `tests/e2e/status.e2e.test.js` `FR-6 shows Completed and Pending text`; `tests/unit/task-view-model.test.js` `FR-6 labels are Completed and Pending` | PASS |
| FR-7 | positive | `tests/unit/task-state.test.js` `FR-7 completing a task keeps its title` | PASS |
| FR-9 | positive | `tests/e2e/edit-delete.e2e.test.js` `FR-9 cancel discards the change` | PASS |
| FR-11 | negative | `tests/e2e/failure.e2e.test.js` `FR-11 failed delete keeps the task and shows an error`; `tests/unit/task-state.test.js` `FR-11 an unknown id returns NOT_FOUND...` | PASS |
| FR-13 | edge (HTML-like input) | `tests/e2e/safety.e2e.test.js` `FR-13 img onerror text is literal and no script runs` | PASS |
| FR-16 | edge (invalid timestamp) | `tests/unit/task-codec.test.js` `FR-16 invalid timestamp becomes null` | PASS |
| NFR-1 | security | `tests/e2e/safety.e2e.test.js` `NFR-1 no injected elements for FR-13 inputs`; `tests/unit/module-loading.test.js` `NFR-1 no innerHTML or eval in src/js` | PASS |
| NFR-3 | security | `tests/unit/module-loading.test.js` `NFR-3 index.html sets the exact CSP...`; `tests/e2e/launch.e2e.test.js` `NFR-3 page writes no console output except reason codes` | PASS |
| NFR-6 | performance | `tests/e2e/performance.e2e.test.js` `NFR-6 1,000-task p95 is within 2.0 times the baseline` (Chromium ratio 1.12; Firefox ratio 1.63; limit 2) | PASS |
| NFR-8 | keyboard | `tests/e2e/keyboard.e2e.test.js` `NFR-8 add, edit, save, cancel, complete and delete work by keyboard` | PASS |
| NFR-10 | portability (Chromium, Firefox only) | `tests/e2e/launch.e2e.test.js` `NFR-10 launch passes`; Safari and Edge: T-46 | PARTIAL: Chromium and Firefox PASS; Safari and Edge BLOCKED |
| NFR-13 | portability (file://) | `tests/e2e/launch.e2e.test.js` `NFR-13 page opens from a file URL and the list renders`; `tests/unit/module-loading.test.js` `NFR-13 loads scripts in index.html order` | PASS |
| A-15 | edge (reserved title) | `tests/unit/title-validator.test.js` `DR-33 rejects exactly "Not Found" after trim as RESERVED` | PASS |

Traceability link check: 17 of 17 spot-checked rows resolve to real files and real test names. No broken links found. Note: `check:trace` checks only that each requirement ID appears in some test name (35 IDs, 0 missing); it does not check the file links in `docs/traceability.md`. The link check above was done by hand.

## Regression Check
Test count now vs previous run: unit 100 now vs 100 recorded by docs-sync on 2026-12-11 (`docs/traceability.md`); e2e 132 now vs no earlier recorded e2e count. Skipped/removed/weakened tests: none. No test files were edited in this run.

## Edge-case Matrix
| Case | Test | Result |
|------|------|--------|
| Happy path | `AC1 adds a task`, `AC2 shows saved tasks after reload`, `AC3 completes a task`, `AC4 edits a title and saves`, `AC5 deletes without a confirmation step` (chromium and firefox) | PASS |
| Missing field / Not Found | `NFR-5 missing title shows Not Found in chromium` / `firefox`; unit `NFR-5 missing, empty, blank and non-text titles become null` | PASS |
| Storage / API failure | `FR-14 failed add keeps the list and the input`; `FR-14 failed complete reverts the checkbox`; `FR-11 failed delete keeps the task and shows an error` (both browsers) | PASS |
| Storage throws on read | `NFR-5 throwing localStorage getter still starts the page` (both browsers); unit `NFR-5 a throwing getter returns UNAVAILABLE on read` | PASS |
| Timeout | Not Found: no timeout path exists. The app makes no network calls (`NFR-3 no network API in src/js`), so there is no API timeout to test. | Not Found (N/A) |
| Missing file / absent key | unit `NFR-5 an absent key reads as raw null, not as an error`; e2e `NFR-13 reopening the same file path shows saved tasks` | PASS |
| Empty repo / zero tasks | `FR-4 shows No tasks yet. for zero tasks` (both browsers); unit `FR-4 zero tasks is not an error` | PASS |
| Malformed input | unit `NFR-5 a non-JSON text is UNREADABLE`; `NFR-5 a wrong envelope shape is UNREADABLE`; e2e `NFR-5 unreadable data shows the notice and an empty list` | PASS |
| Boundary (length) | `FR-3 256 code points are rejected on add`; `FR-3 255 code points are accepted` (both browsers) | PASS |
| Secret leakage | No test asserts absence of secret-like values. The app stores no credentials. Related checks: `NFR-3 page writes no console output except reason codes` (both browsers) and `NFR-3 no request other than the page's own file: files` | PARTIAL (no dedicated secret-scan test) |

## Output Document Quality Check
The app's runtime output is the task list in the browser, not a generated document. The checks below were applied to this report and to the traceability links instead.

| Check | Result | Evidence |
|-------|--------|----------|
| Required sections present | PASS | Every section of the verification-report template is present. |
| Absent data shown as `Not Found` (not blank, null, TBD) | PASS | Coverage and integration rows and the Safari/Edge rows use `Not Found: <reason>`. |
| No absolute local paths | PASS | This file uses repo-relative paths only. |
| No secrets, tokens or `.env` values | PASS | No `.env` file was read. Only task T-4 status (`Todo`) is mentioned. |
| No stack traces | PASS | None in the captured command output. |
| Valid Markdown (tables, code fences closed) | PASS | Tables and code spans are closed. |
| Factual accuracy (spot-check of at least 5 values against source) | PASS | Unit count 100 and e2e count 132 match the runner output. Chromium 159.0.8154.6 and Firefox 159.0 match the harness output. NFR-6 ratios 1.12 and 1.63 match the harness output. `check:trace` 35 IDs and 0 missing match the runner output. Playwright 1.65.2 matches `npm ls`. |
| Consistent terminology | PASS | "Not Found" is used consistently for absent data. |
| No duplicated sections | PASS | Each section appears once. |

## Raw Test Output (trimmed)
```
> simple-todo-app@0.1.0 test
> node --test "tests/unit/**/*.test.js"
ℹ tests 100
ℹ suites 0
ℹ pass 100
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 180.3587
EXIT=0

> simple-todo-app@0.1.0 test:e2e
> node --test --test-concurrency=1 "tests/e2e/**/*.e2e.test.js"
ℹ browser Chromium build 159.0.8154.6; CPU: Intel(R) Core(TM) Ultra 7 356H (16 logical); RAM: 31.5 GB
ℹ baseline p95 32.70 ms; 1,000-task p95 36.70 ms; ratio 1.12 (limit 2, floor 5 ms)
ℹ browser Firefox build 159.0; CPU: Intel(R) Core(TM) Ultra 7 356H (16 logical); RAM: 31.5 GB
ℹ baseline p95 32.00 ms; 1,000-task p95 52.00 ms; ratio 1.63 (limit 2, floor 5 ms)
ℹ tests 132
ℹ suites 0
ℹ pass 132
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 187284.4632
EXIT=0

> simple-todo-app@0.1.0 check:trace
> node scripts/check-test-ids.js
check-test-ids: 35 ids checked, 168 test names scanned.
check-test-ids: 0 missing.
EXIT=0

> npm audit
found 0 vulnerabilities
EXIT=0
```

## Human-blocked items
| Item | Status | Reason |
|------|--------|--------|
| T-46 [HUMAN, MANUAL]: Safari and Edge run (NFR-10, D-7) | BLOCKED (not run) | Safari cannot run on this Windows host: Not Found: macOS host with Safari. Edge was not run by an automated or manual step in this session. Requires a tester with a macOS host and an Edge manual run recorded per the checklist. |
| T-4 [HUMAN]: Confirm `.env` and token status (R-6) | BLOCKED (not run) | Human item. Status was `Todo` when this run was made. The human later reported it as PASS (see the dated note at the top): Human-reported PASS; evidence record pending (architecture §9.5). It is for release only and does not gate code. No `.env` value was read. |

Dated note, 2026-12-11: the table above is the state at the verification run. The human reported T-46 and T-4 as PASS at gate G8. Both are Human-reported PASS; evidence record pending (architecture §9.5). Neither is verified by this report.

## Defects Found
| ID | Severity | Description | Repro | Suggested owner |
|----|----------|-------------|-------|-----------------|
| D-V1 | Low (documentation) | OI-11 (reserved-title wording) is "Open" in `docs/requirements.md` §8 but "resolved" in `docs/architecture.md` §11.2. The traceability matrix already notes this conflict. | Compare `docs/requirements.md` §8 with `docs/architecture.md` §11.2. | docs-sync; product owner to confirm the wording |

No failing tests. No production defects found in the acceptance criteria.

## Not Verified / Limitations
- Safari and Edge were not run in this verification (T-46). The human reported them as PASS at G8, with the evidence record pending (architecture §9.5). NFR-10 is verified by automation only for Chromium and Firefox.
- T-4 (`.env` and token status) is a human item. It was not checked in this run. The human reported it as PASS at G8, with the evidence record pending.
- No coverage tool is configured (Not Found: tool).
- No dedicated secret-leakage test exists; the app holds no secrets.
- No timeout test exists because the app makes no network calls.
- The traceability link check was spot-checked (17 rows), not exhaustive.
- The Playwright browser binaries were used as installed by the harness. Browser versions come from the harness output and were not checked separately.
