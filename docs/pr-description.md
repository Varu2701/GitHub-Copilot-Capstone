# feat: add simple to-do app with browser-local storage

## 🤖 AI-Assisted Pull Request

This pull request was created with the assistance of an AI-driven SDLC workflow.

AI assistance was used for requirements analysis, planning, design, implementation and supporting documentation, as applicable to this PR.

**Human Review Required:**
All generated changes and supporting evidence must be reviewed and validated by a human before approval and merging.

## Summary
This PR adds a single-page to-do app that runs by opening `index.html` directly in a browser, with no server and no build step. Users can add, view, complete, edit and delete tasks, and tasks are kept in browser storage between sessions. It implements Jira story EPMCDMETST-77147 (AC1 to AC6) and requirements FR-1 to FR-16 and NFR-1 to NFR-13 in `docs/requirements.md` (v4.1).

Verification status is **BLOCKED**, not PASS: all automated suites pass on Node 22.24.0. Two human items remain open: the Safari and Edge runs (T-46) and the `.env`/token confirmation (T-4). The human reported both as PASS at gate G8, but no evidence record has been supplied yet. Both are therefore **Human-reported PASS; evidence record pending (architecture §9.5)**, and this PR does not verify them. See Known Limitations and the Reviewer Checklist.

## Changes Made
Every file in `git diff --stat main...HEAD` is listed. Files are grouped by area; the reason column cites the task (T-xx) and requirement (FR-x / NFR-x) from `docs/impl-plan.md` and `docs/requirements.md`.

**Project configuration and launch**
- `package.json` — added — scripts `test`, `test:e2e`, `check:trace`; `engines` node >=22; only dev dependency `playwright` 1.65.2 (T-1, NFR-10, NFR-11)
- `package-lock.json` — added — lockfile for the pinned dev dependency (T-1, NFR-11)
- `.gitattributes` — added — `* text=auto eol=lf` line endings (T-2, NFR-3)
- `.env.example` — added — placeholder comment only; the app needs no variables or secrets (T-3, NFR-3)
- `index.html` — added — page shell, exact CSP meta tag, classic script tags in fixed order, no inline script or handlers (T-6, T-26, NFR-1, NFR-3, NFR-13)
- `src/styles.css` — added — focus outlines, status colours at 4.5:1 contrast, message layout at 1280×720 (T-27, FR-6, NFR-7, NFR-8, NFR-9)
- `README.md` — modified — run steps (`npm ci`, `npm test`, `npm run test:e2e`, `npm run check:trace`), `file:` storage-origin note (R-3), manual Safari/Edge note (T-43, NFR-10, NFR-13)
- `scripts/check-test-ids.js` — added — checks that every FR, NFR and AC id appears in a test name (T-39, NFR-12)

**Application code (`src/`)**
- `src/js/namespace.js` — added — single global `SimpleTodo` namespace; loaded first (T-5, NFR-13)
- `src/js/messages.js` — added — exact user-visible message strings (T-11, FR-2, FR-3, FR-4, FR-6, FR-14, NFR-5)
- `src/js/domain/title-validator.js` — added — trim, 1 to 255 code point rule, reserved `Not Found` rule (T-9, FR-1, FR-2, FR-3, FR-10, NFR-2)
- `src/js/domain/task-state.js` — added — pure add, rename, complete and delete operations (T-12, FR-1, FR-7, FR-8, FR-9, FR-11, FR-12, FR-15, FR-16)
- `src/js/domain/task-codec.js` — added — JSON envelope encode and decode with per-record rules (T-14, FR-4, FR-5, FR-6, FR-12, FR-16, NFR-5)
- `src/js/storage/storage-adapter.js` — added — only code that touches `localStorage`; never throws (T-16, FR-5, FR-14, NFR-3, NFR-4, NFR-5)
- `src/js/storage/task-repository.js` — added — load and save with first-only unreadable-data backup (T-18, FR-4, FR-5, FR-7, FR-11, FR-14, FR-16, NFR-4, NFR-5)
- `src/js/controller/task-controller.js` — added — validate, re-read, compute, save, then update memory (T-20, FR-1 to FR-3, FR-5, FR-7 to FR-11, FR-14, FR-16, NFR-2, NFR-4)
- `src/js/ui/task-view-model.js` — added — maps tasks to rows, labels and `Not Found` display (T-22, FR-4, FR-6, FR-13, FR-15, NFR-1, NFR-5, NFR-9)
- `src/js/ui/task-list-renderer.js` — added — builds rows with `textContent` only; keyboard-operable controls (T-25, FR-1, FR-4, FR-6 to FR-9, FR-11 to FR-13, NFR-1, NFR-6, NFR-8)
- `src/js/ui/feedback-view.js` — added — messages next to the control they belong to, and the page notice area (T-24, FR-2, FR-3, FR-10, FR-11, FR-14, NFR-5, NFR-7)
- `src/js/app.js` — added — composition root; calls `load` first, handles edit-mode state, re-renders after each action (T-26, FR-1, FR-7, FR-9, FR-14, NFR-3, NFR-4, NFR-8, NFR-13)

**Unit tests (`tests/unit/`)**
- `tests/unit/title-validator.test.js` — added — boundary and reserved-title cases (T-10, FR-1 to FR-3, FR-10, NFR-2)
- `tests/unit/task-state.test.js` — added — state operations and `updatedAt` rules (T-13, FR-1, FR-7 to FR-9, FR-11, FR-12, FR-15, FR-16)
- `tests/unit/task-codec.test.js` — added — envelope round trip and invalid-record rules (T-15, FR-4 to FR-6, FR-12, FR-16, NFR-5)
- `tests/unit/storage-adapter.test.js` — added — key scope, one write per save, never throws (T-17, FR-5, FR-14, NFR-3 to NFR-5)
- `tests/unit/task-repository.test.js` — added — load and save, backup rules, id assignment (T-19, FR-4, FR-5, FR-14, FR-16, NFR-4, NFR-5)
- `tests/unit/task-controller.test.js` — added — invalid input makes no save; failed save keeps the re-read list (T-21, FR-1 to FR-3, FR-7, FR-9 to FR-11, FR-14, FR-16, NFR-2, NFR-4)
- `tests/unit/task-view-model.test.js` — added — labels, empty flag, `Not Found` display (T-23, FR-4, FR-6, FR-13, FR-15, NFR-5, NFR-9)
- `tests/unit/module-loading.test.js` — added — script order, no `import`/`export`, banned-API and inline-script checks (T-7, T-28, NFR-1, NFR-3, NFR-11 to NFR-13)
- `tests/unit/namespace.test.js` — added — namespace define and use rules (T-5, NFR-13)
- `tests/unit/check-test-ids.test.js` — added — whole-id matching and missing-id reporting for the trace check (T-39, NFR-12)

**End-to-end tests (`tests/e2e/`, Chromium and Firefox)**
- `tests/e2e/launch.e2e.test.js` — added — opens `index.html` by `file:` URL; CSP and console checks (T-8, T-33, NFR-3, NFR-10, NFR-13)
- `tests/e2e/add-view.e2e.test.js` — added — add and view flows (T-29, AC1, FR-1, FR-4, FR-12, FR-15, FR-16)
- `tests/e2e/status.e2e.test.js` — added — complete, Completed/Pending text, contrast (T-30, AC3, FR-6 to FR-8, NFR-9)
- `tests/e2e/edit-delete.e2e.test.js` — added — edit, cancel, delete flows (T-31, AC4, AC5, FR-9 to FR-11)
- `tests/e2e/validation.e2e.test.js` — added — validation messages and no storage write (T-32, AC6, FR-2, FR-3, FR-10, NFR-2, NFR-7)
- `tests/e2e/persistence.e2e.test.js` — added — reload and reopen, 100 reload cycles (T-35, AC2, FR-5, NFR-4)
- `tests/e2e/safety.e2e.test.js` — added — markup-like titles shown literally (T-36, FR-13, NFR-1, NFR-3)
- `tests/e2e/failure.e2e.test.js` — added — failed writes keep list and input; storage read failures (T-37, FR-11, FR-14, FR-16, NFR-4, NFR-5, NFR-7)
- `tests/e2e/keyboard.e2e.test.js` — added — keyboard-only operation and focus (T-38, NFR-8)
- `tests/e2e/performance.e2e.test.js` — added — NFR-6 relative p95 measurement (T-40, NFR-6)

**Test support and fixtures (`tests/support/`, `tests/fixtures/`)**
- `tests/support/load-app.js` — added — runs `src/js` in `index.html` order in a `vm` context (T-7, NFR-13)
- `tests/support/browser.js` — added — starts Chromium and Firefox through Playwright (T-8, NFR-10)
- `tests/support/fakes.js` — added — fake storage adapter, repository, clock and id factory (T-19, NFR-4, NFR-5)
- `tests/support/contrast.js` — added — WCAG contrast from computed styles (T-30, NFR-9)
- `tests/support/app-page.js` — added — shared page helper for the e2e suites (T-29 to T-38)
- `tests/support/fixtures.js` — added — fixture loader (T-34)
- `tests/fixtures/unreadable.json` — added — non-envelope text for the unreadable-data path (T-34, NFR-5)
- `tests/fixtures/missing-title.json` — added — missing, empty and non-text titles (T-34, NFR-5)
- `tests/fixtures/over-length-title.json` — added — one stored 256-code-point title, shown as stored (T-34, D-4)
- `tests/fixtures/tasks-1000.json` — added — 1,000 valid records for NFR-6 (T-34, NFR-6)

**Project documentation (`docs/`)**
- `docs/requirements.md` — added — requirements v4.1, FR-1 to FR-16, NFR-1 to NFR-13, AC1 to AC6 (Stage 1 to 3)
- `docs/architecture.md` — added — architecture v4.1 (Stage 2 to 3)
- `docs/design-review.md` — added — design review rounds 1 and 2 (Stage 3)
- `docs/impl-plan.md` — added — task plan T-1 to T-47 (Stage 4)
- `docs/traceability.md` — added — requirement-to-code and requirement-to-test links (T-43, NFR-12)
- `docs/verification-report.md` — added — G7 verification record for this branch (Stage 7)
- `CHANGELOG.md` — added — first release entry, 0.1.0 (T-44)
- `docs/pr-description.md` — added — this PR body (T-44)

## Test Evidence
Source: `docs/verification-report.md` (branch `feature/simple-todo-app`; automated run at HEAD `e9fcad4`; later commits `ba3184d` and `3126089` change docs only). Verdict: **BLOCKED**, pending the human evidence records for T-46 and T-4. Those two items are Human-reported PASS; evidence record pending (architecture §9.5). They are not verified.

| Command / run | Result |
|---------------|--------|
| `npm ci` | Exit 0; "added 2 packages"; "found 0 vulnerabilities" |
| `npm test` (`node --test "tests/unit/**/*.test.js"`) | Exit 0; **100 pass, 0 fail, 0 skipped** |
| `npm run test:e2e` (`node --test --test-concurrency=1 "tests/e2e/**/*.e2e.test.js"`) | Exit 0; **132 pass, 0 fail, 0 skipped**; Chromium build 159.0.8154.6, Firefox build 159.0 |
| `npm run check:trace` (`node scripts/check-test-ids.js`) | Exit 0; "35 ids checked, 168 test names scanned"; **0 missing** |
| `npm audit` | Exit 0; **found 0 vulnerabilities** |
| Node 22.24.0 rerun (spec Q-6), unit and e2e | Unit **100 pass, 0 fail**; e2e **132 pass, 0 fail** |
| Node 26.13.1 run (unit and e2e) | **Not Found:** `docs/verification-report.md` records no test run on Node 26.13.1. Only Node 22.24.0 is evidenced. Node 26.13.1 is not verified. |
| Offline check (T-42) | Approximation only: run with a proxy pointed at a dead port to block network access, recorded at G5 P2. It is not a true network-disabled run. A release re-run is on the release checklist. |
| Coverage | **Not Found:** no coverage tool or script in `package.json`. |
| Safari (macOS) and Edge (Windows) | **Not run by automation** (Safari needs a macOS host). Human-reported PASS; evidence record pending (architecture §9.5). **Not verified.** (T-46) |

NFR-6 (performance, relative threshold 2.0 times the 10-task baseline, 5 ms floor): ratio **1.12** in Chromium and **1.63** in Firefox (both within the limit of 2).

Trimmed raw output (unit, e2e tail, trace check, audit), as recorded:
```
> node --test "tests/unit/**/*.test.js"
ℹ tests 100
ℹ pass 100
ℹ fail 0
ℹ skipped 0
EXIT=0

> node --test --test-concurrency=1 "tests/e2e/**/*.e2e.test.js"
ℹ browser Chromium build 159.0.8154.6
ℹ baseline p95 32.70 ms; 1,000-task p95 36.70 ms; ratio 1.12 (limit 2, floor 5 ms)
ℹ browser Firefox build 159.0
ℹ baseline p95 32.00 ms; 1,000-task p95 52.00 ms; ratio 1.63 (limit 2, floor 5 ms)
ℹ tests 132
ℹ pass 132
ℹ fail 0
ℹ skipped 0
EXIT=0

> node scripts/check-test-ids.js
check-test-ids: 35 ids checked, 168 test names scanned.
check-test-ids: 0 missing.
EXIT=0

> npm audit
found 0 vulnerabilities
EXIT=0
```

Traceability spot-check: 17 of 17 sampled rows in `docs/traceability.md` resolve to real files and test names (by hand). `check:trace` checks ID presence only, not file links.

## Known Limitations
- **Safari (macOS) and Edge (Windows) — T-46 [HUMAN, MANUAL]: Human-reported PASS; evidence record pending (architecture §9.5). Not verified.** No automated run exists for either browser. Safari needs a macOS host, which is Not Found on the test host. NFR-10 is verified by automation only for Chromium and Firefox. The verdict stays BLOCKED until the per-browser evidence records are filed (D-7, R-1).
- **`.env` and token confirmation — T-4 [HUMAN]: Human-reported PASS; evidence record pending (architecture §9.5). Not verified.** The human must record the git-ignore check and the token rotation in the release record. No `.env` value was read for this PR. Release-only; it does not gate code.
- **T-47 [HUMAN] is open.** The release re-check of the Playwright pin and browser versions (R-2) is Todo and not yet due.
- **Shared `file://` storage origin (R-3, Q-3).** Every `file://` page may share one browser storage origin, so other local HTML files could read or overwrite the task key. Moving the project folder may hide saved tasks. Accepted by a human decision (Q-3); documented in README.
- **No CI (Q-6).** Tests run locally on Windows with Node 22 LTS. No CI run exists for this PR.
- **Dev-only `playwright` pin 1.65.2 (D-1, R-2).** This is the only dependency added. It is pinned exactly and is used only by tests. Re-confirmation at release is T-47 [HUMAN].
- **OI-11 documentation conflict.** `docs/requirements.md` §8 lists OI-11 (reserved-title rule and message wording) as Open (assumed). `docs/architecture.md` §11.2 records it as resolved, and the message `Task title cannot be "Not Found".` is implemented and tested. Product owner to confirm the wording (verification defect D-V1).
- Offline check (T-42, recorded at G5 P2): a proxy pointed at a dead port was used to block network access. This is an approximation, not a true network-disabled run. A release re-run is on the release checklist and is not part of the verification run.
- No dedicated secret-leakage test. The app stores no credentials; related NFR-3 console and request checks pass.
- Over-length stored titles (more than 255 code points) are shown as stored, with no display cap (D-4, Q-4).
- No coverage tool is configured (Not Found).
- Node 26.13.1: no test run is recorded in the verification report (see Test Evidence). Not verified.

## Reviewer Checklist
- [ ] Requirements in docs/requirements.md are met (FR/NFR table checked)
- [ ] Architecture matches docs/architecture.md; deviations are documented
- [ ] No secrets/tokens in code, config, fixtures, logs, or output
- [ ] Input validation and error handling reviewed (API failure, missing file, empty input)
- [ ] Tests cover happy path and Not Found / missing-field cases; all pass
- [ ] Dependencies reviewed; no known-vulnerable versions
- [ ] Docs in sync: README, CHANGELOG, traceability.md, .env.example
- [ ] Known limitations acceptable

Human gates (open at drafting time):
- [x] G8: human approved pushing the branch and opening a draft PR (push_draft)
- [ ] T-46 [HUMAN, MANUAL]: Safari (macOS) and Edge evidence records per `docs/architecture.md` §9.5 are filed (human-reported PASS; evidence record pending)
- [ ] T-4 [HUMAN]: `.env` git-ignore check and token rotation are recorded in the release record (human-reported PASS; evidence record pending)
- [ ] T-47 [HUMAN]: release re-check of the Playwright pin (R-2) (Todo, open)
