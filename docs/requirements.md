# Requirements — Develop a Simple To-Do Application

Source: JIRA EPMCDMETST-77147 (text pasted by user, extracted to `user-story/_extracted.md`; Jira not reachable from the agent)   Version: 1   Status: Draft

## 1. User Story
Source status: Type: Story | Priority: High | Resolution: Unresolved

**User story:** As a user, I want to create and manage my daily to-do tasks so that I can organize my activities and track my work efficiently.

**Functional requirements (as stated in source):**
- Users should be able to add new tasks with a task title.
- Users should be able to view all their added tasks.
- Users should be able to mark tasks as completed.
- Users should be able to edit existing tasks.
- Users should be able to delete tasks.
- Users should be able to distinguish completed and pending tasks.

**Acceptance criteria (as stated in source):**
- AC1 – Add Task: Given the user is on the To-Do application, When the user enters a valid task title and clicks the Add button, Then the task should be added to the task list.
- AC2 – View Tasks: Given the user has added tasks, When the user opens the application, Then all existing tasks should be displayed.
- AC3 – Complete Task: Given a task is pending, When the user marks it as completed, Then the task status should be updated to completed.
- AC4 – Edit Task: Given a task already exists, When the user edits its title and saves the changes, Then the updated task title should be displayed.
- AC5 – Delete Task: Given a task exists in the task list, When the user clicks the Delete button, Then the task should be removed from the list.
- AC6 – Empty Task Validation: Given the user leaves the task title empty, When the user clicks the Add button, Then the application should display a validation message and should not add the task.

**Glossary:** *task* = one to-do item (title + status). *pending* = not completed. *completed* = marked done by the user. Only the term "task" is used in requirements.

## 2. Scope
In scope:
- Creating a task from a title (AC1).
- Viewing all tasks, including after the application is reopened (AC2).
- Marking a pending task as completed and telling completed and pending tasks apart (AC3, story FR-6).
- Editing a task title (AC4).
- Deleting a task (AC5).
- Rejecting empty and invalid titles with a validation message (AC6).
- Keeping tasks on the same device/browser between sessions (see A-3).

Out of scope:
- User accounts, login, multi-user access, sharing, or assignment of tasks.
- Synchronisation of tasks across devices or browsers.
- Due dates, reminders, notifications, priorities, categories, tags, subtasks, attachments, search and filtering.
- Undo of delete or edit; bulk actions; import/export.
- Any server-side API or database owned by this application (see A-4).
- Choice of framework, storage technology, or UI layout (design stage).

## 3. Functional Requirements

Notation: `[P]` positive scenario, `[N]` negative scenario, `[B]` boundary scenario. Titles are measured after leading and trailing whitespace is removed (A-1), in Unicode code points (A-2). Quoted message text is the proposed wording (A-6).

| ID | Requirement | Priority (MoSCoW) | Acceptance criteria (Given/When/Then) |
|----|-------------|-------------------|----------------------------------------|
| FR-1 | The system shall add a new task with a valid title to the task list when the user activates the Add button. A valid task has a title of 1 to 255 code points after trimming (see FR-3). Stored status of a new task is pending. | Must | [P] Given the user is on the To-Do application with no tasks, When the user enters "Buy milk" and activates Add, Then the task list shows one task titled "Buy milk" with status pending and the title input is empty.<br>[N] Given the user is on the application, When the user activates Add with a title that is valid but the task store rejects the write (see FR-14), Then no task is added to the list.<br>[B] Given the user enters a title of exactly 1 code point (e.g. "A"), When the user activates Add, Then the task is added with title "A".<br>[B] Given the user enters a title of exactly 255 code points, When the user activates Add, Then the task is added with the full 255-code-point title. |
| FR-2 | The system shall reject an add or edit request whose title is empty or contains only whitespace, shall display a validation message next to the title input, and shall not change the task list. | Must | [P] Given the title input is empty, When the user activates Add, Then the message "Task title is required." is shown next to the input and the task count is unchanged.<br>[N] Given the title input contains 3 space characters, When the user activates Add, Then the message "Task title is required." is shown and no task is added.<br>[N] Given the title input contains a tab and a newline only, When the user activates Add, Then no task is added and the message is shown.<br>[B] Given the title input contains 1 visible character preceded by 2 spaces (e.g. "  a"), When the user activates Add, Then the task is added with title "a" (validation passes). |
| FR-3 | The system shall reject a title longer than 255 code points (after trimming) on add and edit, shall display a validation message next to the title input, and shall not change the task list or the stored title. | Must | [P] Given a title of 100 code points, When the user activates Add, Then the task is added (see FR-1).<br>[N] Given a title of 256 code points, When the user activates Add, Then the message "Task title must be 255 characters or fewer." is shown and no task is added.<br>[N] Given an existing task is being edited to a 256-code-point title, When the user saves, Then the stored title is unchanged and the message is shown.<br>[B] Given a title of exactly 255 code points, When the user activates Add, Then the task is added. |
| FR-4 | The system shall display all stored tasks in the task list when the application is opened, and shall display the text "No tasks yet." when the list contains zero tasks. | Must | [P] Given the user has stored 3 tasks, When the user opens the application, Then all 3 tasks are displayed with their titles and statuses.<br>[N] Given the user has stored no tasks, When the user opens the application, Then the text "No tasks yet." is displayed and no task rows are displayed.<br>[B] Given 1 stored task, When the user opens the application, Then exactly 1 task row is displayed. |
| FR-5 | The system shall keep each task's title and status across application sessions on the same device and browser until the task is deleted. | Must | [P] Given the user added "Read chapter 4" and closed the application, When the user opens the application again, Then "Read chapter 4" is displayed as pending.<br>[N] Given the user deleted a task and reopens the application, When the list is shown, Then the deleted task is not displayed.<br>[B] Given the user has reloaded the application 5 times with 1 task stored, When the list is shown, Then the task is displayed once and unchanged. |
| FR-6 | The system shall show each task's status as either completed or pending, and the two states shall be distinguishable without relying on colour alone. | Must | [P] Given one completed and one pending task are stored, When the list is shown, Then the completed task shows the text "Completed" and the pending task shows the text "Pending".<br>[N] Given a task has no recognised status value in storage, When the list is shown, Then the task is shown as pending (unreadable-data handling is in NFR-5; the status default is this FR).<br>[B] Given a list containing 1 completed task and 0 pending tasks, When the list is shown, Then the completed task is distinguishable by text, and no pending label is shown. |
| FR-7 | The system shall change a pending task's status to completed when the user marks it as completed, and shall keep the title unchanged. | Must | [P] Given a pending task "Pay bills", When the user marks it as completed, Then the task shows status "Completed" and title "Pay bills".<br>[N] Given the task store rejects the status write (see FR-14), When the user marks the task as completed, Then the task still shows status "Pending".<br>[B] Given a task that is already completed, When the user marks it as completed again, Then the status remains "Completed" and no error is shown (idempotent). |
| FR-8 | *(Should — optional)* The system shall change a completed task's status back to pending when the user marks it as pending again. | Should (optional) | [P] Given a completed task "Pay bills", When the user marks it as pending, Then the task shows status "Pending".<br>[N] Given the task store rejects the write, When the user marks it as pending, Then the task still shows "Completed".<br>[B] Given a pending task, When the user marks it as pending, Then the status remains "Pending" with no error. |
| FR-9 | The system shall let the user change an existing task's title and shall display the updated title after the user saves. | Must | [P] Given a task "Call Sam", When the user changes the title to "Call Sam at 5pm" and saves, Then the task list shows "Call Sam at 5pm" and the status is unchanged.<br>[N] Given the user opens the edit view and cancels, When the list is shown, Then the title is still "Call Sam".<br>[B] Given a task whose title is 255 code points, When the user saves it with the same title, Then the task is unchanged and no error is shown. |
| FR-10 | The system shall apply the title rules of FR-2 and FR-3 to edits: an edited title that is empty, whitespace-only, or longer than 255 code points shall be rejected with a validation message, and the previously stored title shall be kept. | Must | [P] Given a task "Call Sam", When the user edits the title to "Call Lee" and saves, Then "Call Lee" is shown.<br>[N] Given a task "Call Sam", When the user clears the title and saves, Then the message "Task title is required." is shown and the task still shows "Call Sam".<br>[N] Given a task "Call Sam", When the user enters only spaces and saves, Then the message is shown and the title remains "Call Sam".<br>[B] Given a task, When the user edits its title to 256 code points and saves, Then the message "Task title must be 255 characters or fewer." is shown and the title is unchanged. |
| FR-11 | The system shall remove a task from the task list and from storage when the user activates its Delete button, without a confirmation step (see A-5). | Must | [P] Given a task "Old note" exists among 3 tasks, When the user activates Delete on "Old note", Then the list shows 2 tasks and "Old note" is not among them.<br>[N] Given the task store rejects the delete (see FR-14), When the user activates Delete, Then the task is still displayed and an error message is shown.<br>[B] Given exactly 1 task in the list, When the user deletes it, Then the list shows "No tasks yet." (see FR-4). |
| FR-12 | The system shall treat each task as a separate item, so two tasks may have identical titles. | Must | [P] Given a task "Gym" exists, When the user adds another task "Gym", Then both tasks are listed as separate rows.<br>[N] Given two tasks titled "Gym", When the user deletes one, Then the other remains with its status unchanged.<br>[B] Given two tasks with identical titles and different statuses, When the list is shown, Then both rows display their own status. |
| FR-13 | The system shall handle markup-like text in titles as plain text: the characters `<`, `>`, `&`, quotes and HTML/script fragments shall be displayed literally and shall not be executed or interpreted. | Must | [P] Given the user adds the title `Tom & Jerry`, When the list is shown, Then the title is displayed exactly as `Tom & Jerry`.<br>[N] Given the user adds the title `<img src=x onerror=alert(1)>`, When the list is shown, Then no script runs and the title is displayed as literal text.<br>[B] Given a title of 255 code points consisting of `<` characters, When added, Then the title is displayed literally and the list renders without error. |
| FR-14 | The system shall keep the last successfully saved task list when a write (add, edit, complete, delete) fails, shall show the message "Unable to save the task. Please try again." (see A-6), and shall keep the user's entered input so the action can be retried. | Must | [P] Given the store accepts writes, When any add, edit, complete or delete succeeds, Then no error message is shown.<br>[N] Given the store rejects a write during Add, When the user activates Add, Then the message is shown, the list is unchanged, and the title input still contains the entered text.<br>[B] Given the store rejects the first write after a successful write, When the user retries the same action after the store recovers, Then the action completes once and the list contains no duplicate. |
| FR-15 | *(Should — optional)* The system shall list tasks in the order they were created (oldest first). | Should (optional) | [P] Given tasks "A", "B", "C" were added in that order, When the list is shown, Then the rows appear as A, B, C.<br>[N] Given a task is completed, When the list is shown, Then its position does not change.<br>[B] Given a list of 1 task, When shown, Then the single row is displayed. |

### 3.1 Acceptance Criteria to Requirement Traceability

| Source AC | Covered by FR IDs | Notes |
|-----------|-------------------|-------|
| AC1 – Add Task | FR-1, FR-3, FR-12 | |
| AC2 – View Tasks | FR-4, FR-5 | Persistence across reopen is an assumption (A-3). |
| AC3 – Complete Task | FR-7, FR-6 | FR-8 (reopen) is optional. |
| AC4 – Edit Task | FR-9, FR-10 | |
| AC5 – Delete Task | FR-11 | |
| AC6 – Empty Task Validation | FR-2, FR-10 | Message wording is proposed (A-6). |
| Story FR – distinguish completed/pending | FR-6 | |
| Story FR – view / add / complete / edit / delete | FR-4 / FR-1 / FR-7 / FR-9 / FR-11 | |

## 4. Non-Functional Requirements

| ID | Category (security, performance, reliability, usability, maintainability, portability) | Requirement | Measurable target |
|----|----|----|----|
| NFR-1 | Security | The system shall render all task text as plain text, not as markup or script. | 0 script executions and 0 injected elements for the FR-13 test inputs; verified by automated test. |
| NFR-2 | Security | The system shall validate title input (empty, whitespace-only, length) before any write, on both add and edit. | 100% of invalid inputs in FR-2, FR-3 and FR-10 test cases rejected before a write; 0 invalid titles found in stored data after the test run. |
| NFR-3 | Security | The system shall not write secrets, credentials or task contents to logs or to the output of error messages, and shall not transmit task data to any external service (A-4). | 0 secrets or task titles in logs for the full test run; 0 outbound network requests carrying task data during the test run. |
| NFR-4 | Reliability | The system shall not lose stored tasks when a write fails or the application is closed during an action. | 0 tasks lost in 100 consecutive reload cycles; 0 changes to the stored list after a rejected write (FR-14 test cases). |
| NFR-5 | Reliability (error handling) | If stored task data is missing, empty or unreadable, the system shall start with the empty-list state, shall not stop the application, and shall show the notice "Saved tasks could not be read." (A-6). A stored task with a missing title shall be displayed with the text `Not Found` in place of the title. | Application reaches a usable state in 100% of corrupt-data test cases; 0 uncaught exceptions; `Not Found` shown for 100% of records with missing titles. |
| NFR-6 | Performance | The system shall reflect each add, edit, complete and delete action in the visible list. | Visible update within 200 ms (95th percentile) with 1,000 stored tasks on the reference test machine (A-7). |
| NFR-7 | Usability | Validation and error messages shall appear next to the field or action that caused them, without scrolling. | Message visible in the same viewport as the input in 100% of FR-2, FR-3, FR-10 and FR-14 test cases at a 1280×720 viewport. |
| NFR-8 | Usability (accessibility) | Every action (add, edit, save, cancel, complete, delete) shall be operable with the keyboard alone. | 100% of actions completed using Tab, Enter and Space with no pointer input. |
| NFR-9 | Usability (accessibility) | Completed and pending status shall have a text label and a colour contrast of at least 4.5:1 for text against its background. | 100% of status labels pass the contrast check; labels present in the DOM for every task. |
| NFR-10 | Portability | The system shall run in the latest stable release of Chrome, Edge, Firefox and Safari (A-8). | Acceptance test suite passes in all 4 browsers; 0 failures attributable to browser differences. |
| NFR-11 | Testability | Every FR scenario in section 3 shall be executable as an automated test without network access. | 100% of FR-1 to FR-15 scenarios have an automated test; full suite passes with network disabled. |
| NFR-12 | Maintainability (traceability) | Every FR and NFR shall be referenced by at least one test case, and every AC shall be referenced by at least one test case. | 100% of FR, NFR and AC IDs referenced in the test set; verified by a traceability check. |

## 5. Data & Interfaces

- **Inputs:** a task title typed by the user (text, single line). Actions: Add, Edit (save and cancel), Mark completed, Mark pending (FR-8, optional), Delete.
- **Outputs:** the task list (title and status per task), validation and error messages, and the empty-list message.
- **Task data (logical):** title (1–255 code points after trimming), status (`Pending` | `Completed`), and a unique identifier assigned on creation (the identifier is not shown to the user).
- **External systems / APIs:** none. No external service is required (A-4). Local persistence is required by FR-5; the mechanism is a design decision.
- **Formats:** plain text titles, UTF-8.
- **Missing-data rule:** a stored task title that is missing or unreadable is rendered as `Not Found` (NFR-5). Zero stored tasks is not missing data: it renders "No tasks yet." (FR-4).

## 6. Assumptions

| ID | Assumption | Owner to confirm | Impact if wrong |
|----|-----------|------------------|-----------------|
| A-1 | Leading and trailing whitespace is removed from titles before validation and before saving; internal spaces are kept. | Product owner | FR-2, FR-3, FR-10 boundary results change. |
| A-2 | Title length limit is 255 Unicode code points (after trimming). The story does not state a limit. | Product owner | Boundary tests in FR-1, FR-3, FR-10 and NFR-5 change. |
| A-3 | Tasks persist on the same device and browser across sessions until deleted. Persistence is implied by AC2 ("existing tasks displayed when the user opens the application") but its scope is not stated. No cross-device sync, no login. | Product owner | FR-5 and NFR-4 scope changes; may require a backend (new FRs). |
| A-4 | The application is client-only: no server API or database owned by the application, and no task data leaves the user's device. | Architect | NFR-3 and the security NFRs change; a server would add FRs. |
| A-5 | Delete is immediate with no confirmation dialog and no undo. | Product owner | Adds a new FR and changes FR-11 scenarios. |
| A-6 | Message wording is proposed: "Task title is required.", "Task title must be 255 characters or fewer.", "Unable to save the task. Please try again.", "Saved tasks could not be read.", "No tasks yet.". Status labels are "Pending" and "Completed". | Product owner / UX | Only text strings change; tests must match the confirmed text. |
| A-7 | Performance target assumes up to 1,000 tasks on a typical desktop browser. The story gives no volume figure. | Product owner | NFR-6 target changes. |
| A-8 | Supported browsers are the latest stable Chrome, Edge, Firefox and Safari on desktop. Mobile layout is not in scope. | Product owner | NFR-10 and NFR-7 test matrix change. |
| A-9 | Single user per device; no concurrent editing; duplicate titles are allowed (FR-12). | Product owner | FR-12 and FR-14 change. |
| A-10 | Mark completed (FR-7) is a one-way action in the Must scope; reopening is optional (FR-8, Should). | Product owner | Priority of FR-8 changes. |
| A-11 | Tasks are listed oldest first (FR-15, Should, optional). | Product owner | Only FR-15 changes. |
| A-12 | Edit is performed in place (or in an edit view) and "Cancel" discards unsaved changes; saving an unchanged title is allowed and is not an error. | UX | FR-9 scenarios change. |

## 7. Constraints

- The story and acceptance criteria are taken verbatim from the pasted source; the JIRA source could not be opened directly from the agent (SSO required).
- No secrets, credentials or personal data are required or stored by the requirements; none may be written to this document.
- Priorities use MoSCoW. Items marked "Should (optional)" (FR-8, FR-15) are not required for acceptance and may be dropped without affecting AC1–AC6.
- No technology, framework or storage choice is mandated here (design stage).

## 8. Open Items

No blocking questions. All gaps are recorded as assumptions A-1 to A-12 and should be confirmed by the owners listed before the design stage is closed.

| ID | Item | Owner | Status |
|----|------|-------|--------|
| OI-1 | Confirm title length limit of 255 code points (A-2). | Product owner | Open (assumed) |
| OI-2 | Confirm persistence scope: same device/browser only (A-3). | Product owner | Open (assumed) |
| OI-3 | Confirm client-only architecture, no data leaves the device (A-4). | Architect | Open (assumed) |
| OI-4 | Confirm no delete confirmation and no undo (A-5). | Product owner | Open (assumed) |
| OI-5 | Confirm proposed message wording and status labels (A-6). | Product owner / UX | Open (assumed) |
| OI-6 | Confirm performance volume of 1,000 tasks (A-7). | Product owner | Open (assumed) |
| OI-7 | Confirm supported browsers and desktop-only scope (A-8). | Product owner | Open (assumed) |
| OI-8 | Decide whether FR-8 (reopen) and FR-15 (ordering) are included (A-10, A-11). | Product owner | Open (optional) |

## 9. Clarification Log
| # | Question | Answer | Answered by | Date |
|---|----------|--------|-------------|------|
| 1 | None raised at this stage; all gaps recorded as assumptions A-1 to A-12 and open items OI-1 to OI-8. | — | — | 2026-12-10 |
