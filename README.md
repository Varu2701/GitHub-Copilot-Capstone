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

## Repository contents

- `.github/agents/` — orchestrator and stage-specific agents
- `.github/hooks/` — post-tool hook configuration and its PowerShell script
- `.github/instructions/` — repository and path-specific rules
- `.github/prompts/` — reusable workflow prompts
- `.github/skills/` — domain guidance used by the agents
- `README.md` and `.gitignore` — repository setup and local-data exclusions

The post-tool hook is currently configured for Windows PowerShell. It records workspace-relative file paths for `docs-sync`; it does not approve, commit, or publish changes.

## Validation

This starter has no application source code or test suite yet. The workflow will generate project artifacts based on the approved user story. Validate any generated implementation using the commands and tests specified by that story's implementation plan.
