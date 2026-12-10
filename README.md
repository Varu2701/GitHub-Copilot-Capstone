# Agentic SDLC Starter

Based on: Copilot-driven SDLC workflow   Version: 1   Status: Draft

## Purpose

This repository contains GitHub Copilot agents, instructions, prompts, skills, and a workspace hook for running a human-approved software delivery lifecycle from a user story.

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
- `docs/impl-plan.md` — implementation plan for the to-do application: planned tasks T-1 to T-47 in priority groups P0 to P3, approved at G4 (Stage 4). These are planned tasks; the code they describe does not exist yet.
- `docs/traceability.md` — matrix linking requirements, architecture, plan, code and tests.

## Repository contents

- `.github/agents/` — orchestrator and stage-specific agents
- `.github/hooks/` — post-tool hook configuration and its PowerShell script
- `.github/instructions/` — repository and path-specific rules
- `.github/prompts/` — reusable workflow prompts
- `.github/skills/` — domain guidance used by the agents
- `.vscode/` — MCP server configuration (`mcp.json`) and workspace settings
- `docs/` — generated requirements, architecture, design-review, implementation-plan and traceability documents (see [Documentation](#documentation))
- `user-story/` — local story inputs (git-ignored)
- `.sdlc/` — workflow state and retry log (`state.md`, `retry-log.md`)
- `README.md`, `.gitignore`, `.env.example` — repository setup, local-data exclusions and configuration template

The post-tool hook is currently configured for Windows PowerShell. It records workspace-relative file paths for `docs-sync`; it does not approve, commit, or publish changes.

## Validation

This starter has no application source code or test suite yet. The workflow will generate project artifacts based on the approved user story. Validate any generated implementation using the commands and tests specified by that story's implementation plan.

For the to-do application (architecture v4.1, §2, §8 and §9), the planned launch model is to open `index.html` directly from the file system (`file://`), with no web server. There is no CI yet; planned verification is a local Windows run on Node 22 LTS. These are design statements; the application code does not exist yet.
