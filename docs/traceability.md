# Traceability Matrix — Develop a Simple To-Do Application

Maintained by `docs-sync`. Rebuilt from the current artifacts on each run.

Sources: `user-story/_extracted.md` (AC1–AC6, unnumbered story functional requirements), `docs/requirements.md` (FR-1–FR-15, NFR-1–NFR-12, A-1–A-12), `docs/architecture.md` §12 (Requirement Coverage).

Stage status: Stage 1 (Requirements) complete. Stage 2 (Architecture) artifact present: the Architecture column of §3 and §4 is copied from `docs/architecture.md` §12. `docs/impl-plan.md`, source code and tests do not exist yet, so the Plan, Code and Test cells are `Not Found`.

## 1. Source acceptance criteria → functional requirements

| Source AC | Covered by FR IDs | Source of mapping | Status |
|-----------|-------------------|-------------------|--------|
| AC1 – Add Task | FR-1, FR-3, FR-12 | `requirements.md` §3.1 | Specified (downstream Not Found) |
| AC2 – View Tasks | FR-4, FR-5 | `requirements.md` §3.1 | Specified (downstream Not Found) |
| AC3 – Complete Task | FR-7, FR-6 (FR-8 optional) | `requirements.md` §3.1 | Specified (downstream Not Found) |
| AC4 – Edit Task | FR-9, FR-10 | `requirements.md` §3.1 | Specified (downstream Not Found) |
| AC5 – Delete Task | FR-11 | `requirements.md` §3.1 | Specified (downstream Not Found) |
| AC6 – Empty Task Validation | FR-2, FR-10 | `requirements.md` §3.1 | Specified (downstream Not Found) |

## 2. Story functional requirements → FR IDs

The source story lists six functional requirements without numbers. They are identified here by their wording.

| Story requirement (source wording) | Covered by FR IDs | Status |
|------------------------------------|-------------------|--------|
| Add new tasks with a task title | FR-1 | Specified (downstream Not Found) |
| View all added tasks | FR-4 | Specified (downstream Not Found) |
| Mark tasks as completed | FR-7 | Specified (downstream Not Found) |
| Edit existing tasks | FR-9 | Specified (downstream Not Found) |
| Delete tasks | FR-11 | Specified (downstream Not Found) |
| Distinguish completed and pending tasks | FR-6 | Specified (downstream Not Found) |

## 3. Functional requirements

| Requirement ID | Source AC / story requirement | Architecture component | Plan task(s) | Code file(s) | Test(s) | Status |
|----------------|-------------------------------|------------------------|--------------|--------------|---------|--------|
| FR-1 | AC1 | `app.js`; `task-controller.js`; `title-validator.js`; `task-state.js`; `task-repository.js`; `storage-adapter.js`; `task-list-renderer.js` | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| FR-2 | AC6 | `title-validator.js`; `task-controller.js`; `feedback-view.js`; `messages.js` | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| FR-3 | AC1 | `title-validator.js`; `task-controller.js`; `feedback-view.js`; `messages.js` | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| FR-4 | AC2 | `task-repository.js`; `task-codec.js`; `task-view-model.js`; `task-list-renderer.js`; `messages.js` | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| FR-5 | AC2 | `storage-adapter.js`; `task-repository.js`; `task-codec.js` | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| FR-6 | AC3; story "distinguish completed and pending" | `task-view-model.js`; `task-list-renderer.js`; `index.html`, `styles.css`; `messages.js` | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| FR-7 | AC3 | `app.js`; `task-controller.js`; `task-state.js`; `task-repository.js`; `task-list-renderer.js` | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| FR-8 (Should) | AC3 note only (optional) | `task-controller.js`; `task-state.js` (same operation as FR-7 with `completed:false`); `task-list-renderer.js` (checkbox) | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| FR-9 | AC4 | `app.js` (edit-mode state); `task-list-renderer.js`; `task-controller.js`; `task-state.js`; `title-validator.js` | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| FR-10 | AC4, AC6 | `title-validator.js`; `task-controller.js`; `feedback-view.js` | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| FR-11 | AC5 | `task-list-renderer.js`; `task-controller.js`; `task-state.js`; `task-repository.js`; `feedback-view.js` (save error) | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| FR-12 | AC1 | `task-state.js` (identity by id); `task-codec.js` (id normalisation); `task-list-renderer.js` | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| FR-13 | Not Found (no AC mapping in `requirements.md` §3.1) | `task-list-renderer.js` (`textContent`); `index.html` (CSP); `task-view-model.js` (no escaping, no HTML) | Not Found | Not Found | Not Found | Architecture mapped; no source AC; downstream Not Found |
| FR-14 | Not Found (no AC mapping in `requirements.md` §3.1) | `task-controller.js` (commit after save); `task-repository.js`; `storage-adapter.js`; `feedback-view.js`; `messages.js` | Not Found | Not Found | Not Found | Architecture mapped; no source AC; downstream Not Found |
| FR-15 (Should) | Not Found (no AC mapping in `requirements.md` §3.1; assumption A-11) | `task-state.js` (append; no sorting); `task-view-model.js` (keeps order) | Not Found | Not Found | Not Found | Architecture mapped; no source AC; downstream Not Found |

## 4. Non-functional requirements

NFRs are not linked to a source AC in the story. The NFR-12 check requires every NFR to be referenced by a test.

| Requirement ID | Source AC | Architecture component | Plan task(s) | Code file(s) | Test(s) | Status |
|----------------|-----------|------------------------|--------------|--------------|---------|--------|
| NFR-1 | N/A (NFR) | `task-list-renderer.js`; `index.html` (CSP); `task-view-model.js` | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| NFR-2 | N/A (NFR) | `title-validator.js`; `task-controller.js`; `task-codec.js` | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| NFR-3 | N/A (NFR) | `index.html` (`connect-src 'none'`); `app.js` (no network, no logging); `storage-adapter.js`; `messages.js` (no task text in messages) | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| NFR-4 | N/A (NFR) | `task-controller.js` (commit after save); `storage-adapter.js` (single `setItem`); `task-repository.js` (write blocking on read failure) | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| NFR-5 | N/A (NFR) | `task-repository.js`; `task-codec.js`; `task-view-model.js`; `feedback-view.js`; `messages.js` | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| NFR-6 | N/A (NFR) | `task-list-renderer.js`; `task-controller.js` (synchronous update); `storage-adapter.js` (synchronous write); `performance.e2e.test.js` | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| NFR-7 | N/A (NFR) | `feedback-view.js`; `index.html`, `styles.css`; `messages.js` | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| NFR-8 | N/A (NFR) | `index.html` (native form, buttons, checkbox); `task-list-renderer.js`; `styles.css` (focus); `app.js` (Enter submits) | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| NFR-9 | N/A (NFR) | `task-view-model.js` (label in every row); `styles.css` (colours); `status.e2e.test.js` | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| NFR-10 | N/A (NFR) | `index.html`, `styles.css` (standard features only); `scripts/serve.js`; browser tests under `tests/e2e/` (R-1, R-2) | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| NFR-11 | N/A (NFR) | `tests/unit/`; `tests/e2e/`; `scripts/check-test-ids.js` | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |
| NFR-12 | N/A (NFR) | `scripts/check-test-ids.js`; test names in `tests/unit/` and `tests/e2e/` | Not Found | Not Found | Not Found | Architecture mapped; downstream Not Found |

## 5. Summary

| Measure | Count |
|---------|-------|
| Source ACs | 6 (AC1–AC6), all mapped to at least one FR |
| Story functional requirements | 6, all mapped to at least one FR |
| Functional requirements | 15 (FR-1–FR-15); 12 mapped to a source AC; 3 with no AC mapping (FR-13, FR-14, FR-15) |
| Non-functional requirements | 12 (NFR-1–NFR-12) |
| FR/NFR rows with architecture link (from `architecture.md` §12) | 27 of 27 (15 FR, 12 NFR) |
| Rows with plan, code or test link | 0 (`impl-plan.md`, source and tests not yet created) |
