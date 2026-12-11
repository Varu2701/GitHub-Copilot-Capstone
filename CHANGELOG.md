# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [0.1.0] - 2026-12-11

Known limitations in this release:
- Browser coverage: Chromium and Firefox are tested automatically. Safari and Edge are checked by a manual checklist only. A human reported PASS for both; the evidence record is pending, so this is not verified.
- Dev-only dependency: `playwright` is pinned to exactly 1.65.2 and is used only by the tests. The application does not use it.

### Added
- Add a task from a title. Leading and trailing spaces are removed; titles of 1 to 255 characters are accepted (FR-1).
- Empty, spaces-only and reserved `Not Found` titles are rejected with a message next to the input (FR-2).
- Titles longer than 255 characters are rejected on add and on edit, including an unchanged title (FR-3).
- All saved tasks are listed when the app opens; "No tasks yet." is shown when the list is empty (FR-4).
- Tasks stay on the same device and browser after the app is closed and reopened, until deleted (FR-5).
- Each task shows its status as text: "Completed" or "Pending" (FR-6).
- Mark a task as completed, and mark a completed task as pending again (FR-7, FR-8).
- Edit a task's title and save it; cancel discards the change (FR-9).
- Edit validation uses the same title rules as add (FR-10).
- Delete a task without a confirmation step (FR-11).
- Tasks with the same title are listed as separate tasks (FR-12).
- Titles with markup-like text, such as `<` or `&`, are shown exactly as typed (FR-13).
- If a save fails, the last saved list and the typed text are kept, and a message is shown (FR-14).
- Tasks are listed oldest first (FR-15).
- Each task records created and updated times. The times are stored but not shown (FR-16).
- Open the app by double-clicking `index.html`. No web server or build step is needed (NFR-13).

### Security
- Task text is shown as plain text, so markup and scripts in a title do not run (FR-13, NFR-1).
- The page makes no network requests and uses a strict Content Security Policy (NFR-3).
