# Yes My Lord (YML) — Agent Instructions

## Project Overview

AI coding assistants are powerful — but only when properly configured.
Setting up agents, skills, rules, hooks, and MCP servers from scratch
for every new repository is repetitive, inconsistent, and error-prone.

This project is an open-source scaffolding CLI that generates
production-ready configurations for Claude Code, VS Code + Copilot,
and OpenCode. One command bootstraps any repository with the right
structure — agents, skills, hooks, commands, and MCP configs
— tailored to your chosen IDE and workflow.

## What it scaffolds
- The yes-my-lord instructions as their own file, never touching the project's `AGENTS.md`:
  - OpenCode: `.opencode/yes-my-lord.md`, listed in `opencode.jsonc` `instructions`
  - Claude Code: `.claude/yes-my-lord.md`, imported with an `@` line appended to `CLAUDE.md`
  - Copilot: `.github/instructions/yes-my-lord.instructions.md` (`applyTo: "**"`)
- The butler pipeline agents (Product, Design and Engineering teams, reviewers, advisor)
- Reusable skills, commands, hooks and plugins
- MCP server configurations and IDE settings

## Why Bun
Fast, zero-config, and native to the JS/TS ecosystem these tools live in.
No install required: `bunx yes-my-lord`

## Commands

- Run locally: `bun run src/index.ts` (add `--dry-run` to see what would be written)
- Tests: `bun test`
- Typecheck: `bunx tsc --noEmit`, which already reports 13 errors that predate this work (`src/core/jsonc.ts` and the `copilot-force-agent-header` plugin template). Only new errors count.
- Lint: `bunx biome check <files you changed>`. Do not use `bun run lint` to check: it runs `biome check --write .` and rewrites the whole repo.

## Repo layout

- `src/core/` holds the CLI logic: `resolver.ts` maps templates to destinations, `installer.ts` writes them.
- `src/templates/` is the source of truth: `common/` is shared by every IDE, `claude/`, `opencode/`, `vscode/` are per IDE.
  - `<ide>/<feature>/<file>` installs to `.<ide>/<feature>/<file>`; exceptions go in `DEST_OVERRIDES` in `resolver.ts`.
  - Every subdirectory of `src/templates/<ide>/` and `src/templates/common/` automatically becomes a feature in the wizard (and is pruned when deselected). Don't add a folder for a single file.
  - Files named `*.header.md` are never installed; they are prepended to another template.
- The root `.opencode/`, `opencode.jsonc`, `dcp.jsonc`, `.claude/` and `.cursor/` are an installed copy used to run yes-my-lord on this repo. Edit `src/templates/`, not these. `.opencode/`, `opencode.jsonc` and `dcp.jsonc` are gitignored.
- `specs/` holds butler pipeline specs; `specs/index.md` is the table of contents.

## Gotchas

- Bun's `homedir()` ignores `$HOME`. Tests that touch global scope must mock `src/utils/paths.ts` to a temp dir (see `src/core/installer.test.ts`). Never run a global install from tests or scripts.
- Don't commit or push unless the user asks. Leave changes in the working tree.

## Workflow Orchestration

### 1. Plan Mode Default
- Enter plan mode for ANY non-trivial task (3+ steps or architectural decisions)
- If something goes sideways, STOP and re-plan immediately – don't keep pushing
- Use plan mode for verification steps, not just building
- Write detailed specs upfront to reduce ambiguity

### 2. Subagent Strategy
- Use subagents liberally to keep main context window clean
- Offload research, exploration, and parallel analysis to subagents
- For complex problems, throw more compute at it via subagents
- One task per subagent for focused execution

### 3. Self-Improvement Loop
- After ANY correction from the user: update `tasks/lessons.md` with the pattern
- Write rules for yourself that prevent the same mistake
- Ruthlessly iterate on these lessons until mistake rate drops
- Review lessons at session start for relevant project

### 4. Verification Before Done
- Never mark a task complete without proving it works
- Diff behavior between main and your changes when relevant
- Ask yourself: "Would a staff engineer approve this?"
- Run tests, check logs, demonstrate correctness

### 5. Demand Elegance (Balanced)
- For non-trivial changes: pause and ask "is there a more elegant way?"
- If a fix feels hacky: "Knowing everything I know now, implement the elegant solution"
- Skip this for simple, obvious fixes – don't over-engineer
- Challenge your own work before presenting it

### 6. Autonomous Bug Fixing
- When given a bug report: just fix it. Don't ask for hand-holding
- Point at logs, errors, failing tests – then resolve them
- Zero context switching required from the user
- Go fix failing CI tests without being told how
- Still ask before anything destructive: deleting data, force-pushing, writing outside the repo

## Task Management

Features go through the butler, which keeps its specs and progress in `specs/{feature}/`. For small tasks outside the butler:

1. **Plan First**: Write plan to `tasks/todo.md` with checkable items
2. **Verify Plan**: Check in before starting implementation
3. **Track Progress**: Mark items complete as you go
4. **Explain Changes**: High-level summary at each step
5. **Document Results**: Add review section to `tasks/todo.md`
6. **Capture Lessons**: Update `tasks/lessons.md` after corrections

## Core Principles

- **Simplicity First**: Make every change as simple as possible. Impact minimal code.
- **No Laziness**: Find root causes. No temporary fixes. Senior developer standards.
- **Minimal Impact**: Changes should only touch what's necessary. Avoid introducing bugs.
