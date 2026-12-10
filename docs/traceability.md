# Traceability Matrix — Develop a Simple To-Do Application

Maintained by `docs-sync`. Rebuilt from the current artifacts on each run.

Sources: `user-story/_extracted.md` (AC1–AC6, unnumbered story functional requirements), `docs/requirements.md` (FR-1–FR-15, NFR-1–NFR-12, A-1–A-12).

Stage status: Stage 1 (Requirements) complete. `docs/architecture.md`, `docs/impl-plan.md`, source code and tests do not exist yet, so every downstream cell is `Not Found`.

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
| FR-1 | AC1 | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| FR-2 | AC6 | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| FR-3 | AC1 | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| FR-4 | AC2 | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| FR-5 | AC2 | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| FR-6 | AC3; story "distinguish completed and pending" | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| FR-7 | AC3 | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| FR-8 (Should) | AC3 note only (optional) | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| FR-9 | AC4 | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| FR-10 | AC4, AC6 | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| FR-11 | AC5 | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| FR-12 | AC1 | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| FR-13 | Not Found (no AC mapping in `requirements.md` §3.1) | Not Found | Not Found | Not Found | Not Found | Specified — no source AC |
| FR-14 | Not Found (no AC mapping in `requirements.md` §3.1) | Not Found | Not Found | Not Found | Not Found | Specified — no source AC |
| FR-15 (Should) | Not Found (no AC mapping in `requirements.md` §3.1; assumption A-11) | Not Found | Not Found | Not Found | Not Found | Specified — no source AC |

## 4. Non-functional requirements

NFRs are not linked to a source AC in the story. The NFR-12 check requires every NFR to be referenced by a test.

| Requirement ID | Source AC | Architecture component | Plan task(s) | Code file(s) | Test(s) | Status |
|----------------|-----------|------------------------|--------------|--------------|---------|--------|
| NFR-1 | N/A (NFR) | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| NFR-2 | N/A (NFR) | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| NFR-3 | N/A (NFR) | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| NFR-4 | N/A (NFR) | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| NFR-5 | N/A (NFR) | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| NFR-6 | N/A (NFR) | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| NFR-7 | N/A (NFR) | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| NFR-8 | N/A (NFR) | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| NFR-9 | N/A (NFR) | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| NFR-10 | N/A (NFR) | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| NFR-11 | N/A (NFR) | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |
| NFR-12 | N/A (NFR) | Not Found | Not Found | Not Found | Not Found | Specified (downstream Not Found) |

## 5. Summary

| Measure | Count |
|---------|-------|
| Source ACs | 6 (AC1–AC6), all mapped to at least one FR |
| Story functional requirements | 6, all mapped to at least one FR |
| Functional requirements | 15 (FR-1–FR-15); 12 mapped to a source AC; 3 with no AC mapping (FR-13, FR-14, FR-15) |
| Non-functional requirements | 12 (NFR-1–NFR-12) |
| Rows with architecture, plan, code or test link | 0 (artifacts not yet created) |
