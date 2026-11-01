# Idea: separate-agent-instructions

_Original request, captured 2026-10-31. Do not modify._

## Context

When yes-my-lord was installed on its own repo, the generated `AGENTS.md` overwrote the project's own `AGENTS.md` (77-line project guide, commit 4ef2abb → replaced in cf78a8b). The user asked:

> "i wonder if we should put our AGENTS.MD for yes my lord in a claude.md since opencode is compatible with it, and if a project have an AGENTS.md when we install with yes my lord it wont be overrided ?"

The butler checked the OpenCode docs (https://opencode.ai/docs/rules/): OpenCode reads `CLAUDE.md` only when no `AGENTS.md` exists ("if you have both AGENTS.md and CLAUDE.md, only AGENTS.md is used"), so moving the instructions to `CLAUDE.md` would silently drop them in exactly the projects that have their own `AGENTS.md`. OpenCode's `instructions` field in `opencode.json(c)` loads extra files **in addition to** `AGENTS.md`.

The user approved (answered "yes") the proposed approach:

- The installer writes the yes-my-lord instructions to a dedicated file (e.g. `.opencode/yes-my-lord.md`) and references it from the generated `opencode.jsonc` `instructions` array.
- The installer never writes or overwrites the project's own `AGENTS.md`.
- Equivalent for Claude Code (a dedicated file under `.claude/` imported from `CLAUDE.md` with an `@` line) and for Copilot (a file in `.github/instructions/`).

Settings chosen: Level 2 (engineering only), scope Build it, autonomy Stop at each review.
