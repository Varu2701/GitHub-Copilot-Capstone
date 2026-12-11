# Agentic SDLC Starter

Based on: Copilot-driven SDLC workflow   Version: 1   Status: Draft

## Purpose

This repository contains GitHub Copilot agents, instructions, prompts, skills, and a workspace hook for running a human-approved software delivery lifecycle from a user story. The repository also contains a static Simple To-Do application (`index.html`, `src/`, `tests/`, `scripts/`), built through that workflow; see [To-do application](#to-do-application).

## Getting started

1. Open this workspace in Visual Studio Code with GitHub Copilot enabled.
2. Optionally configure an Atlassian/Jira MCP server in the Copilot host if you want the orchestrator to retrieve stories from Jira or Confluence. MCP setup and authentication are managed by the host, not this repository.
3. Run the `run-sdlc` prompt or select the `sdlc-orchestrator` agent. Provide a story file, paste the story, or include a Jira/Confluence key or URL.
4. Approve or request changes at each displayed human gate. The workflow must not continue without explicit approval.

On the first run, Stage 0 creates `user-story/` if it is missing. It also creates `.sdlc/state.md`, `.sdlc/retry-log.md`, and `docs/` after the story source and branch are agreed. If no story is available, the orchestrator pauses and asks you to provide one.

Supported file inputs are `.md`, `.txt`, `.docx`, and `.pdf`. Jira/Confluence retrieval works only when a compatible MCP tool is available and you provide its issue key or URL. Without that MCP tool, paste the story or add a file to `user-story/`.

## Workflow

The orchestrator delegates requirements, architecture, design review, implementation planning, implementation, code review, verification, and pull request preparation to the specialist agents. The `docs-sync` agent runs after each stage. The workflow pauses for human approval at its gates; no agent merges a pull request.

## Configuration

Copy `.env.example` to `.env` and replace the placeholder value. `.env` is git-ignored and must not be committed.

| Variable | Read by | Purpose |
|----------|---------|---------|
| `JIRA_PERSONAL_TOKEN` | Jira MCP server (`.vscode/mcp.json`, `envFile`) | Authentication for Jira retrieval. Optional; only needed if you use Jira retrieval. |

`JIRA_URL`, `READ_ONLY_MODE`, `TOOLSETS` and `MCP_VERBOSE` are set inline in `.vscode/mcp.json`, not in `.env`.

## Documentation

- `docs/requirements.md` — requirements v4.1 for the to-do application (Stage 1; G3 decisions in §9 entries 7–9).
- `docs/architecture.md` — architecture v4.1 for the to-do application, including requirement coverage (§12) and revision history (§13) (Stage 2).
- `docs/design-review.md` — design review rounds (Round 2 verdict: "Approve with changes") and agreed design decisions for the to-do application (Stage 3).
- `docs/impl-plan.md` — implementation plan for the to-do application: planned tasks T-1 to T-47 in priority groups P0 to P3, approved at G4 (Stage 4). Each task's status is in the Status column of that file. The code for these tasks is in `index.html`, `src/`, `tests/` and `scripts/`.
- `docs/traceability.md` — matrix linking requirements, architecture, plan, code and tests.
- `docs/verification-report.md` — verification report for the to-do application (Stage 7). Its automated results and verdict are recorded there.
- `docs/pr-description.md` — pull request description for the to-do application (Stage 8).

## Repository contents

- `.github/agents/` — orchestrator and stage-specific agents
- `.github/hooks/` — post-tool hook configuration and its PowerShell script
- `.github/instructions/` — repository and path-specific rules
- `.github/prompts/` — reusable workflow prompts
- `.github/skills/` — domain guidance used by the agents
- `.vscode/` — MCP server configuration (`mcp.json`) and workspace settings
- `docs/` — generated requirements, architecture, design-review, implementation-plan and traceability documents (see [Documentation](#documentation))
- `index.html`, `src/` — the to-do application: the page (`index.html`), styles (`src/styles.css`) and classic scripts (`src/js/`, loaded in `index.html` order)
- `tests/` — unit tests (`tests/unit/`), browser tests (`tests/e2e/`), shared helpers (`tests/support/`) and fixtures (`tests/fixtures/`)
- `scripts/` — `check-test-ids.js`, the FR/NFR/AC traceability check run by `npm run check:trace`
- `package.json`, `package-lock.json` — npm scripts and the locked dev dependency `playwright`
- `user-story/` — local story inputs (git-ignored)
- `.sdlc/` — workflow state and retry log (`state.md`, `retry-log.md`)
- `README.md`, `.gitignore`, `.env.example` — repository setup, local-data exclusions and configuration template

The post-tool hook is currently configured for Windows PowerShell. It records workspace-relative file paths for `docs-sync`; it does not approve, commit, or publish changes.

## To-do application

Open `index.html` by double-clicking it. The page runs from the `file://` address: there is no server and no build step.

**Storage limitation (R-3, Q-3):** all `file://` pages in one browser share one `localStorage` origin, so another local file-based app can read or change the saved tasks. Saved tasks are not shared between browsers. Moving the project folder may change the origin, and the saved tasks may then appear to be missing.

Commands (Node.js 22, run from the repository root; on Windows PowerShell use `npm.cmd` if `npm.ps1` is blocked):

```
npm ci
npx playwright install chromium firefox
npm test
npm run test:e2e
npm run check:trace
```

- `npm ci` installs the locked dev dependency `playwright` 1.65.2. There are no runtime dependencies.
- `npx playwright install chromium firefox` installs the two browsers used by the browser tests. Run it once per machine.
- `npm test` runs the unit tests. They do not use the network.
- `npm run test:e2e` runs the browser tests in Chromium and Firefox.
- `npm run check:trace` checks that every FR, NFR and AC ID appears in a test name.

Safari and Edge are not automated. They are checked by hand with the [manual browser checklist](docs/architecture.md#95-manual-browser-checklist-safari-on-macos-edge-on-windows-q-2-dr-31) in architecture §9.5. At gate G8 the human reported Safari on macOS and Edge as PASS (T-46) and `.env` and token status as PASS (T-4). No evidence record has been supplied, so both are **Human-reported PASS; evidence record pending (architecture §9.5)**. They are not verified. The automated verdict is in [`docs/verification-report.md`](docs/verification-report.md).

## Validation

The to-do application's checks are listed in [To-do application](#to-do-application). For generated work from other stories, validate using the commands and tests specified by that story's implementation plan. There is no CI; verification is a local Windows run on Node 22 LTS.
