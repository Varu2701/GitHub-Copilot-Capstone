# Traceability Matrix — Develop a Simple To-Do Application

Maintained by `docs-sync`. Rebuilt from the current artifacts on each run.

Sources: `user-story/_extracted.md` (AC1–AC6, unnumbered story functional requirements), `docs/requirements.md` v4.1 (FR-1–FR-16, NFR-1–NFR-13, A-1–A-15; A-7 withdrawn; OI-1–OI-11; OI-6 withdrawn), `docs/architecture.md` v4.1 §12 (Requirement Coverage), `docs/design-review.md` (Round 2 verdict "Approve with changes"), `docs/impl-plan.md` (Stage 4, approved at G4; §1 Covers column is the source of the Plan cells).

Stage status: Stage 1 (Requirements) v4.1 present, with the G3 decisions in §9 entries 7–9 (NFR-6 relative threshold, A-15 reserved title, A-7 and OI-6 withdrawn). Stage 2 (Architecture) v4.1 present; the Architecture column in §3 and §4 is copied from `docs/architecture.md` v4.1 §12, and every row points to §12. Stage 3 (Design review) Round 2 present. Stage 4 (Implementation plan) `docs/impl-plan.md` approved at G4: 47 tasks, T-1–T-47. The Plan column in §3, §4 and §5 is filled from the plan's §1 Covers column. Source code and tests do not exist yet, so the Code and Test cells are `Not Found`.

## 1. Source acceptance criteria → functional requirements

| Source AC | Covered by FR IDs | Source of mapping | Status |
|-----------|-------------------|-------------------|--------|
| AC1 – Add Task | FR-1, FR-3, FR-12 (A-15 reserved title applies to FR-1) | `requirements.md` §3.1 | Specified; planned (T-29, T-46); code and tests Not Found |
| AC2 – View Tasks | FR-4, FR-5 | `requirements.md` §3.1 | Specified; planned (T-35, T-46); code and tests Not Found |
| AC3 – Complete Task | FR-7, FR-6 (FR-8 optional) | `requirements.md` §3.1 | Specified; planned (T-30, T-46); code and tests Not Found |
| AC4 – Edit Task | FR-9, FR-10 | `requirements.md` §3.1 | Specified; planned (T-31, T-46); code and tests Not Found |
| AC5 – Delete Task | FR-11 | `requirements.md` §3.1 | Specified; planned (T-31, T-46); code and tests Not Found |
| AC6 – Empty Task Validation | FR-2, FR-10 | `requirements.md` §3.1 | Specified; planned (T-32, T-46); code and tests Not Found |

## 2. Story functional requirements → FR IDs

The source story lists six functional requirements without numbers. They are identified here by their wording.

| Story requirement (source wording) | Covered by FR IDs | Status |
|------------------------------------|-------------------|--------|
| Add new tasks with a task title | FR-1 | Specified; planned (T-9, T-12, T-20, T-26, T-29); code and tests Not Found |
| View all added tasks | FR-4 | Specified; planned (T-14, T-18, T-22, T-25, T-29); code and tests Not Found |
| Mark tasks as completed | FR-7 | Specified; planned (T-12, T-20, T-26, T-30); code and tests Not Found |
| Edit existing tasks | FR-9 | Specified; planned (T-9, T-12, T-20, T-26, T-31); code and tests Not Found |
| Delete tasks | FR-11 | Specified; planned (T-12, T-18, T-20, T-31, T-37); code and tests Not Found |
| Distinguish completed and pending tasks | FR-6 | Specified; planned (T-14, T-22, T-25, T-27, T-30); code and tests Not Found |

## 3. Functional requirements

| Requirement ID | Source AC / story requirement | Architecture ref (every row: `architecture.md` v4.1 §12; components listed there) | Plan task(s) | Code file(s) | Test(s) | Status |
|----------------|-------------------------------|------------------------|--------------|--------------|---------|--------|
| FR-1 | AC1; A-15 (reserved `Not Found`, §9 entry 8) | §12; §6.3 (`RESERVED`, A-15): `app.js`; `task-controller.js`; `title-validator.js`; `task-state.js`; `task-repository.js`; `storage-adapter.js`; `task-list-renderer.js` | T-9, T-10, T-12, T-13, T-20, T-21, T-25, T-26, T-29, T-46 (manual) | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| FR-2 | AC6; A-15 (reserved `Not Found`) | §12; §6.3 (`RESERVED`): `title-validator.js`; `task-controller.js`; `feedback-view.js`; `messages.js` | T-9, T-10, T-11, T-20, T-21, T-24, T-32, T-46 (manual) | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| FR-3 | AC1 | `title-validator.js`; `task-controller.js`; `feedback-view.js`; `messages.js` | T-9, T-10, T-11, T-20, T-21, T-32, T-46 (manual) | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| FR-4 | AC2 | `task-repository.js`; `task-codec.js`; `task-view-model.js`; `task-list-renderer.js`; `messages.js` | T-11, T-14, T-15, T-18, T-19, T-22, T-23, T-25, T-29, T-34 | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| FR-5 | AC2 | `storage-adapter.js`; `task-repository.js`; `task-codec.js` | T-14, T-15, T-16, T-17, T-18, T-19, T-20, T-35, T-46 (manual) | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| FR-6 | AC3; story "distinguish completed and pending" | `task-view-model.js`; `task-list-renderer.js`; `index.html`, `styles.css`; `messages.js` | T-11, T-14, T-15, T-22, T-23, T-25, T-27, T-30, T-46 (manual) | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| FR-7 | AC3 | `app.js`; `task-controller.js`; `task-state.js`; `task-repository.js`; `task-list-renderer.js` | T-12, T-13, T-18, T-20, T-21, T-25, T-26, T-30, T-46 (manual) | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| FR-8 (Should) | AC3 note only (optional) | `task-controller.js`; `task-state.js` (same operation as FR-7 with `completed:false`); `task-list-renderer.js` (checkbox) | T-12, T-13, T-20, T-25, T-30, T-46 (manual) | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| FR-9 | AC4 | `app.js` (edit-mode state); `task-list-renderer.js`; `task-controller.js`; `task-state.js`; `title-validator.js` | T-9, T-12, T-13, T-20, T-21, T-25, T-26, T-31, T-46 (manual) | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| FR-10 | AC4, AC6; A-15 (reserved `Not Found`) | §12; §6.3 (`RESERVED`): `title-validator.js`; `task-controller.js`; `feedback-view.js` | T-9, T-10, T-20, T-21, T-24, T-31, T-32 | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| FR-11 | AC5 | `task-list-renderer.js`; `task-controller.js`; `task-state.js`; `task-repository.js`; `feedback-view.js` (save error) | T-12, T-13, T-18, T-20, T-21, T-24, T-25, T-31, T-37, T-46 (manual) | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| FR-12 | AC1 | `task-state.js` (identity by id); `task-codec.js` (id normalisation); `task-list-renderer.js` | T-12, T-13, T-14, T-15, T-25, T-29 | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| FR-13 | Not Found (no AC mapping in `requirements.md` §3.1) | `task-list-renderer.js` (`textContent`); `index.html` (CSP); `task-view-model.js` (no escaping, no HTML) | T-22, T-23, T-25, T-36, T-46 (manual) | Not Found | Not Found | Architecture and plan mapped; no source AC; code and tests Not Found |
| FR-14 | Not Found (no AC mapping in `requirements.md` §3.1) | `app.js` (re-render, edit draft); `task-controller.js` (commit after save; re-read before save); `task-repository.js`; `storage-adapter.js`; `feedback-view.js`; `messages.js` | T-11, T-16, T-17, T-18, T-19, T-20, T-21, T-24, T-26, T-37, T-41 | Not Found | Not Found | Architecture and plan mapped; no source AC; code and tests Not Found |
| FR-15 (Should) | Not Found (no AC mapping in `requirements.md` §3.1; assumption A-11) | `task-state.js` (append; no sorting); `task-view-model.js` (keeps order) | T-12, T-13, T-22, T-23, T-29 | Not Found | Not Found | Architecture and plan mapped; no source AC; code and tests Not Found |
| FR-16 | Not Found (no AC mapping in `requirements.md` §3.1; human-added data-model decision, A-13) | `task-state.js` (timestamps set on add, rename, status change); `task-controller.js` (clock input, `updatedAt` never backwards); `task-codec.js` (round trip, invalid value becomes `null`); `task-repository.js` | T-12, T-13, T-14, T-15, T-18, T-19, T-20, T-21, T-29, T-37 | Not Found | Not Found | Architecture and plan mapped; no source AC; code and tests Not Found |

## 4. Non-functional requirements

NFRs are not linked to a source AC in the story. The NFR-12 check requires every NFR to be referenced by a test.

| Requirement ID | Source AC | Architecture ref (every row: `architecture.md` v4.1 §12; components listed there) | Plan task(s) | Code file(s) | Test(s) | Status |
|----------------|-----------|------------------------|--------------|--------------|---------|--------|
| NFR-1 | N/A (NFR) | `task-list-renderer.js`; `index.html` (CSP); `task-view-model.js` | T-6, T-22, T-25, T-28, T-36, T-46 (manual) | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| NFR-2 | N/A (NFR) | `title-validator.js`; `task-controller.js` (no save on invalid input; re-read before save); `validation.e2e.test.js` (write spy) | T-9, T-10, T-16, T-20, T-21, T-32 | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| NFR-3 | N/A (NFR) | `index.html` (`connect-src 'none'`); `app.js` (no network, no logging); `storage-adapter.js`; `messages.js` (no task text in messages) | T-2, T-3, T-4, T-6, T-11, T-16, T-17, T-26, T-28, T-33, T-36, T-41, T-42 | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| NFR-4 | N/A (NFR) | `task-controller.js` (commit after save); `storage-adapter.js` (single `setItem`); `task-repository.js` (write blocking on read failure) | T-16, T-17, T-18, T-19, T-20, T-21, T-26, T-35, T-37 | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| NFR-5 | N/A (NFR) | `task-repository.js`; `task-codec.js`; `task-view-model.js`; `feedback-view.js`; `messages.js` | T-11, T-14, T-15, T-16, T-17, T-18, T-19, T-22, T-23, T-24, T-34, T-37, T-41 | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| NFR-6 | N/A (NFR); relative threshold `T ≤ 2.0 × max(B, 5 ms)`, 50 actions per browser, Chromium and Firefox separately (v4.1, §9 entries 7 and 9) | §12; §9.4 (method; 1,000-task run): `task-list-renderer.js`; `task-controller.js` (synchronous update); `storage-adapter.js` (synchronous write); `performance.e2e.test.js` | T-16, T-20, T-25, T-34, T-40 | Not Found | Not Found | Architecture and plan mapped (relative threshold); code and tests Not Found |
| NFR-7 | N/A (NFR) | `feedback-view.js`; `index.html`, `styles.css`; `messages.js` | T-11, T-24, T-27, T-32, T-37 | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| NFR-8 | N/A (NFR) | `index.html` (native form, buttons, checkbox); `task-list-renderer.js`; `styles.css` (focus); `app.js` (Enter submits) | T-25, T-26, T-27, T-38, T-46 (manual) | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| NFR-9 | N/A (NFR) | `task-view-model.js` (label in every row); `styles.css` (colours); `status.e2e.test.js` | T-22, T-23, T-27, T-30, T-46 (manual) | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| NFR-10 | N/A (NFR) | `index.html`, `styles.css` (standard features only); browser tests under `tests/e2e/`; `launch.e2e.test.js` (R-1, R-2, R-9) | T-1, T-6, T-8, T-33, T-43, T-44, T-45, T-46 (manual), T-47 (human) | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| NFR-11 | N/A (NFR) | `tests/unit/`; `tests/e2e/`; `scripts/check-test-ids.js` | T-1, T-7, T-28, T-39, T-40, T-42, T-45 | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| NFR-12 | N/A (NFR) | `scripts/check-test-ids.js`; test names in `tests/unit/` and `tests/e2e/` | T-7, T-28, T-39, T-45 | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |
| NFR-13 | N/A (NFR; human-added launch model, A-14) | `index.html` (loads `src/js/` classic scripts in order); `src/js/namespace.js`; `tests/support/load-app.js`; `module-loading.test.js`; `launch.e2e.test.js` (D-6, R-9) | T-5, T-6, T-7, T-8, T-26, T-33, T-43 | Not Found | Not Found | Architecture and plan mapped; code and tests Not Found |

## 5. Assumptions and open items affecting traceability

Whole-ID rows; withdrawn items are kept so the history stays visible.

| ID | Requirement text (summary) | Linked FR / NFR | Architecture ref | Plan task(s) | Code file(s) | Test(s) | Status |
|----|----------------------------|-----------------|------------------|--------------|--------------|---------|--------|
| A-15 | Reserved title: a typed title equal to `Not Found` (exact, case-sensitive, after trimming) is rejected on add and edit; stored empty or non-text titles still display as `Not Found` (v4.1, §9 entry 8) | FR-1, FR-2, FR-10; NFR-2, NFR-5 | §12 (FR-1, FR-2, FR-10 rows, which do not yet name A-15); §5.3, §6.3, §7 (`RESERVED`), §9.1 `title-validator.test.js`, §9.2 `validation.e2e.test.js`, `edit-delete.e2e.test.js` | T-9, T-10, T-11, T-31, T-32 | Not Found | Not Found | Specified; architecture and plan mapped; code and tests Not Found; message wording open (OI-11) |
| OI-11 | Confirm the reserved-title rule and proposed message wording (A-15) | FR-1, FR-2, FR-10 | §7 (`RESERVED` row) | T-11 (proposed wording planned; still open) | Not Found | Not Found | Open (assumed) |
| A-7 | Performance volume assumption | NFR-6 (superseded) | None current; §9.1 `performance.e2e` and §11.1 R-4 still cite A-7 (reported as drift) | Not Found | Not Found | Not Found | **Withdrawn** (G3; superseded by NFR-6 relative threshold; requirements §9 entry 9) |
| OI-6 | Open item for the A-7 volume assumption | NFR-6 (superseded) | None | Not Found | Not Found | Not Found | **Withdrawn** (G3; requirements §8 struck through) |

## 6. Summary

| Measure | Count |
|---------|-------|
| Source ACs | 6 (AC1–AC6), all mapped to at least one FR |
| Story functional requirements | 6, all mapped to at least one FR |
| Functional requirements | 16 (FR-1–FR-16); 12 mapped to a source AC (FR-1–FR-12, FR-8 optional); 4 with no AC mapping (FR-13, FR-14, FR-15, FR-16) |
| Non-functional requirements | 13 (NFR-1–NFR-13); NFR-6 uses the v4.1 relative threshold |
| Assumptions and open items tracked here | 4: A-15 (active), OI-11 (open), A-7 and OI-6 (withdrawn) |
| FR/NFR rows with architecture link (from `architecture.md` v4.1 §12) | 29 of 29 (16 FR, 13 NFR) |
| Rows with plan link (FR/NFR, from impl-plan §1 Covers) | 29 of 29 (16 FR, 13 NFR); AC1–AC6 linked in impl-plan §1 Covers (AC1 T-29, AC2 T-35, AC3 T-30, AC4 and AC5 T-31, AC6 T-32; all also T-46 manual) |
| Rows with code or test link | 0 (source and tests not yet created) |
