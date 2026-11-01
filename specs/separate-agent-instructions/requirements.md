# Requirements: separate-agent-instructions

Idea: [idea.md](./idea.md). Level 2, lightweight requirements.

## Goal

Stop the installer from writing `AGENTS.md` (it overwrote a project's own `AGENTS.md`). Ship the yes-my-lord instructions (today `src/templates/common/AGENTS.md`) as a dedicated per-IDE file that is wired into each tool through that tool's own include mechanism.

## Decisions

| Topic | Decision |
| --- | --- |
| Source | One shared body, `src/templates/common/yes-my-lord.md` (content of the old `common/AGENTS.md`). `common/AGENTS.md` is deleted. No per-IDE copies of the body. |
| OpenCode | Local: `.opencode/yes-my-lord.md`, referenced from `opencode.jsonc` `instructions`. Global: `~/.config/opencode/yes-my-lord.md`. |
| Claude Code | Local: `.claude/yes-my-lord.md`; global: `~/.claude/yes-my-lord.md`. Imported from `CLAUDE.md` with an `@` line. |
| Copilot (`vscode` id) | Local only: `.github/instructions/yes-my-lord.instructions.md` with `applyTo` frontmatter. No global file. |
| Existing `CLAUDE.md` | Append the `@` import line idempotently. Never overwrite, never prompt. |
| Migration | Out of scope (see below). |

## Requirements

### R1. Installer never touches a project's `AGENTS.md`
- No template resolves to a destination named `AGENTS.md` (any scope, any IDE).
- `common/AGENTS.md` is removed from `src/templates/`.
- A test asserts that `resolveTemplates` for all IDE/feature combinations returns no entry whose `dest` ends in `AGENTS.md`.

### R2. Dedicated instructions file per IDE
- The shared body is installed once per selected IDE to the paths in the Decisions table, rendered with `{{projectName}}`.
- Destination mapping is done in `resolver.ts` (`DEST_OVERRIDES` or equivalent), not special-cased in `installer.ts`.
- Fan-out: `DEST_OVERRIDES` is `Record<string,string>` keyed by template path, so a single `common/yes-my-lord.md` key cannot map to three dests. The resolver therefore processes this file once per selected IDE, emitting an entry with logical key `<ide>/yes-my-lord.md` (override lookup by that key, dest per R6) instead of the generic "common root file, emitted once, deduped by dest" step 0. The shared body is still the only source file.
- Consequence: the `sourceScope === "common"` branch in `installer.ts` `resolveDestinations` (fan-out of common root files) becomes dead; remove it unless another common root file still needs it (verify with a scan of `src/templates/common/`).
- The existing generic behavior is unchanged: `resolveDestinations` still works for every other template.
- Conflict handling (overwrite / one by one / skip) applies to the dedicated file like any other file; it is yes-my-lord's own file, so overwriting is acceptable.

### R3. OpenCode: `instructions` injection
- `processOpencodeConfig` adds the instructions file to the `instructions` array of the generated `opencode.jsonc`. It creates the array if missing and does not duplicate an existing entry (idempotent).
- Local scope: entry is `.opencode/yes-my-lord.md`. Relative paths in project config resolve against the project, so this is safe.
- Global scope: entry is an absolute path (`<homedir>/.config/opencode/yes-my-lord.md`). Reason: the OpenCode docs (rules, config) say nothing about how relative `instructions` paths resolve from `~/.config/opencode/opencode.json`. Absolute paths avoid depending on this unverified behavior.
- ~~`opencode.jsonc` template itself stays free of the entry; it is injected at install time, as `formatter` is today.~~ Changed after G4 at the human's request (2026-10-31): the template carries `"instructions": ["{{opencodeInstructionsPath}}"]`, filled with the local or global path; the install-time merge stays as a duplicate guard and the entry survives a JSON parse failure.
- If the user skips or declines overwriting an existing `opencode.jsonc`, the installer logs a warning with the exact line to add to `instructions`.
- `OPENCODE` does not read `CLAUDE.md` when `AGENTS.md` exists, so the OpenCode path must not depend on the Claude files.

### R4. Claude Code: `@` import in `CLAUDE.md`
- Template `claude/CLAUDE.md` replaces `@AGENTS.md` with `@.claude/yes-my-lord.md` (local) / `@~/.claude/yes-my-lord.md` (global; the `~/` form is documented by Claude Code). Its workflow line "Read this file and AGENTS.md" is reworded to not mention `AGENTS.md`.
- If `CLAUDE.md` does not exist at the destination, write the template as today.
- If it exists, the installer never overwrites it and never prompts for it: it appends the import line only if no line already equals it, preceded by a blank line. Re-running is a no-op.
- `CLAUDE.md` is excluded from the "already exist" conflict list, and `--force` does not overwrite it either. The append runs under every conflict strategy (`skip-all`, `one-by-one`, `overwrite-all`, `--force`): even `skip-all` must still ensure the import line.
- Log the appended/unchanged outcome.

### R5. Copilot: `.github/instructions/`
- `deriveDest` maps by `<ide>/<feature>/<file>` → `.<ide>/…`, and `vscode` would give `.vscode/…`. Add a `DEST_OVERRIDES` entry so the vscode instructions file lands at `.github/instructions/yes-my-lord.instructions.md`.
- The file name must end in `.instructions.md` and start with frontmatter `---\napplyTo: "**"\n---`, because Copilot only auto-applies `*.instructions.md` files that have `applyTo`. Frontmatter is added for this IDE only (not in the shared body).
- Frontmatter mechanism: `HEADER_FEATURES` only covers `agents`/`commands`, and a header file at `templates/vscode/yes-my-lord.md` would be picked up as a root file. Instead the resolver entry gets an optional `headerPath` pointing at `src/templates/vscode/yes-my-lord.header.md` (contains the frontmatter block). It lives at the vscode root, NOT in a subdirectory, because every subdir of `templates/vscode/` is treated as a feature by `discoverFeatures()` (it would appear in the wizard and be pruned from `.vscode/`). The `.header.md` file is explicitly excluded from root scanning, so it is never installed itself. The installer renders `header + body` for that entry.
- Global scope: `resolveDestinations` derives the IDE from the leading dest segment, so `.github` would resolve to `~/.github` (wrong). Vscode has no global instructions location (`~/.vscode` is not read by Copilot), so for `scope: global` this file is skipped for `vscode`, with a log line saying so. `resolveDestinations` must not produce a `~/.github/...` path. The skip also applies to dry-run, which calls `resolveDestinations` directly (it must not list the file, and should print the skip note).

### R6. Scope behavior summary
| IDE | Local | Global |
| --- | --- | --- |
| opencode | `.opencode/yes-my-lord.md` + `instructions` entry (relative) | `~/.config/opencode/yes-my-lord.md` + `instructions` entry (absolute) |
| claude | `.claude/yes-my-lord.md` + `@` in `./CLAUDE.md` | `~/.claude/yes-my-lord.md` + `@` in `~/.claude/CLAUDE.md` |
| vscode | `.github/instructions/yes-my-lord.instructions.md` | not installed (logged) |
- Common root files are no longer fanned out as `~/.claude/AGENTS.md`, `~/.vscode/AGENTS.md`, etc. Dry-run output reflects the same mapping.

### R7. Fix stale references (in scope)
Replace "AGENTS.md" references that point at content that moved with a reference to the yes-my-lord instructions file (`yes-my-lord.md`):
- `src/templates/claude/CLAUDE.md` (import and workflow line)
- `src/templates/common/agents/{butler,architect,ui-designer,design-system,ux-to-prompts,prd-clarifier}.md` ("Spec Index" section / index format)
- `src/templates/common/commands/create-agent.md` (registration step and checklist: "AGENTS.md — Add to agent routing table" now means `yes-my-lord.md`)
- The renamed body's own title/heading text if it calls itself AGENTS.md.
- `grep -rn "AGENTS.md" src/templates` must return only the legitimate project-AGENTS.md references listed in Out of scope.

### R8. Tests
- Add `src/core/resolver.test.ts` and `src/core/installer.test.ts` (Bun test, temp dirs / mocked `process.cwd` and `homedir`; no writes outside temp).
- Resolver: destination per IDE as in R6; no `AGENTS.md`; vscode override gives `.github/instructions/…instructions.md`; frontmatter present via `headerPath`; the header file is never emitted as an entry (no `.vscode/yes-my-lord.md`, no `*.header.md` dest); selecting claude+opencode+vscode yields exactly one `yes-my-lord` entry per IDE (fan-out by logical key, no duplicates).
- Installer: `opencode.jsonc` gets `instructions` (local relative, global absolute), no duplicate on re-run; existing `CLAUDE.md` content preserved and import appended once; `--force` does not overwrite `CLAUDE.md`; existing project `AGENTS.md` is byte-identical after install; global vscode produces no `~/.github` path, including in dry-run; `CLAUDE.md` import is appended under each of `skip-all`, `one-by-one`, `overwrite-all` and `--force`; global CLAUDE.md template contains `@~/.claude/yes-my-lord.md`.
- `bun test` and the repo's lint/typecheck pass.

## Technical constraints
- Bun + TypeScript, existing code style (tabs, Biome). No new dependencies.
- Template discovery stays file-drop based (`resolveTemplates` scans `templates/`); the exceptions go through `DEST_OVERRIDES`.
- `opencode.jsonc` is JSONC; injection reuses `stripJsonComments` / `stripTrailingCommas` as today (comments in the output are lost, as for `formatter`).
- The installer must never write to or overwrite a project's own `AGENTS.md`.

## Out of scope
- Migration: existing root `AGENTS.md` files generated by earlier yes-my-lord versions (including this repo's) are **not** detected or removed. Users delete them manually; this repo's `AGENTS.md` is left alone.
- `learn` commands and `claude/hooks/scripts/auto-learn.sh`, which deliberately read/append project `AGENTS.md` at runtime (user content, not installer output).
- Copilot `copilot-instructions.md`, user-level Copilot instructions, other IDEs.
- Changing the instructions' content beyond the reference fixes in R7.
- Verifying OpenCode relative-path resolution for global config (avoided by using an absolute path).

## Open questions
None blocking. For the human to confirm if they disagree: (a) vscode global scope installs no instructions file; (b) global `CLAUDE.md` is also append-only.
