# Implementation Plan: separate-agent-instructions

**Requirements:** [requirements.md](./requirements.md)
**Phase 0:** Architect NOT needed — change stays inside `resolver.ts`, `installer.ts` and templates; no new stack, infra or data model. No `technical-design.md`.

## Ground rules for the implementer
- The working tree already has ~96 unrelated uncommitted changes. Touch ONLY the files listed per task. **Never commit**, never `git add`, never run `biome --write .` / `bun run lint` (it rewrites the whole repo). Use `bunx biome check <listed files>` only.
- Tabs, Biome style, no new dependencies. Tests use temp dirs + mocked `process.cwd` / `os.homedir` (e.g. `spyOn(process, "cwd")`, `HOME` env override, since `homedir()` honors `$HOME` on Linux); no writes outside temp.
- `p.select`/`p.confirm` from `@clack/prompts` must be mocked in installer tests (`mock.module("@clack/prompts", …)` or `spyOn`).

## Baseline (before any change, recorded 2026-10-31)
| Check | Command | Result |
| --- | --- | --- |
| Tests | `bun test` | 6 pass, 0 fail (only `src/core/jsonc.test.ts`) |
| Typecheck | `bunx tsc --noEmit` | **Fails pre-existing**: 13 lines of errors — `src/core/jsonc.ts(85,44) TS2345` and the rest in `src/templates/opencode/plugin/copilot-force-agent-header/index.ts` (TS7006/TS18046/TS2552). Success criterion = no NEW errors: filter with `bunx tsc --noEmit 2>&1 \| grep -E "src/core/(resolver\|installer)"` → empty (and total stays ≤ 13 lines, plus test files must add none). |
| Lint | `bunx biome check src/core` | Passes with 2 pre-existing warnings in `jsonc.test.ts` (noUselessEscape); no errors. No `typecheck` script in package.json; scripts are `test`, `lint` (writes!), `build`, `dev`. |

---

## Batch A — Template move + resolver (tests first)

- [x] 1. Write failing resolver tests
  - Create `src/core/resolver.test.ts`. Cover: for all IDE/feature combos no entry `dest` ends in `AGENTS.md`; per-IDE `yes-my-lord` entry dest (opencode `.opencode/yes-my-lord.md`, claude `.claude/yes-my-lord.md`, vscode `.github/instructions/yes-my-lord.instructions.md`); vscode entry has `headerPath` ending `vscode/yes-my-lord.header.md`; no entry with `*.header.md` dest and no `.vscode/yes-my-lord.md`; claude+opencode+vscode → exactly one entry per IDE with key `<ide>/yes-my-lord.md`; `common/AGENTS.md` no longer on disk.
  - _Requirements: R1, R2, R5, R8_
  - _Files: src/core/resolver.test.ts_
  - _Verify: `bun test src/core/resolver.test.ts` runs and FAILS for the expected reasons (red)_

- [x] 2. Move shared body and add vscode header template
  - `git mv`-free: create `src/templates/common/yes-my-lord.md` with the content of `common/AGENTS.md` (fix its own title if it names AGENTS.md); delete `src/templates/common/AGENTS.md`; create `src/templates/vscode/yes-my-lord.header.md` (vscode ROOT, not a subdir — subdirs of `templates/vscode/` become features via `discoverFeatures()`, showing in the wizard and being pruned from `.vscode/`) containing `---\napplyTo: "**"\n---`. First `ls src/templates/common` and confirm `yes-my-lord.md` is the only root file left (confirms installer's common fan-out can be removed in task 5).
  - _Requirements: R1, R2, R5, R7 (body title)_
  - _Files: src/templates/common/AGENTS.md (delete), src/templates/common/yes-my-lord.md (new), src/templates/vscode/yes-my-lord.header.md (new)_
  - _Verify: `test ! -e src/templates/common/AGENTS.md && test -f src/templates/common/yes-my-lord.md && ls src/templates/common` shows only `yes-my-lord.md` + dirs_

- [x] 3. Implement resolver fan-out, overrides, header exclusion
  - In `resolver.ts`: add `DEST_OVERRIDES` entries `opencode/yes-my-lord.md → .opencode/yes-my-lord.md`, `claude/yes-my-lord.md → .claude/yes-my-lord.md`, `vscode/yes-my-lord.md → .github/instructions/yes-my-lord.instructions.md`. Replace step 0 (generic common root files) with: for each selected IDE emit one entry `{key: "<ide>/yes-my-lord.md", dest: deriveDest(key), srcPath: common/yes-my-lord.md}`, plus `headerPath` for vscode when `templates/vscode/yes-my-lord.header.md` exists. Drop the generic common-root-file step 0 entirely (no other common root file exists; consistent with task 5 removing the installer's `sourceScope === "common"` branch). Exclude `*.header.md` from root scanning of `templates/<ide>/` (the header sits at the vscode root; ensure `statSync().isFile()` filter plus `.header.md` guard) and from feature scanning. Dedupe by dest still applies.
  - _Requirements: R1, R2, R5, R6_
  - _Files: src/core/resolver.ts_
  - _Verify: `bun test src/core/resolver.test.ts` all green; `bunx biome check src/core/resolver.ts src/core/resolver.test.ts` clean; `bunx tsc --noEmit 2>&1 | grep "src/core/resolver"` empty_

## Batch B — Installer behavior (tests first)

- [x] 4. Write failing installer tests
  - Create `src/core/installer.test.ts` (temp cwd + temp `$HOME`, mocked clack prompts; build `UserConfig` objects — check `src/types.ts`-equivalent for the type via `grep -rn "interface UserConfig" src`). Cases: opencode.jsonc `instructions` local = `[".opencode/yes-my-lord.md"]`, global = absolute `<home>/.config/opencode/yes-my-lord.md`, re-run no duplicate, existing `instructions` array entries preserved; skipped existing `opencode.jsonc` → warn logged with exact line; existing `CLAUDE.md` content preserved + import appended once (`@.claude/yes-my-lord.md`, blank line before), idempotent re-run; same append under `skip-all`, `one-by-one`, `overwrite-all` and `force`; `CLAUDE.md` not in the conflicts list/prompt; missing `CLAUDE.md` → template written; existing project `AGENTS.md` byte-identical after install; global claude template yields `@~/.claude/yes-my-lord.md` and appends into `~/.claude/CLAUDE.md`; global vscode: no `~/.github` path written, skip log emitted, and dry-run does not list the file and prints skip note; local vscode writes frontmatter + body at `.github/instructions/yes-my-lord.instructions.md`.
  - _Requirements: R2–R6, R8_
  - _Files: src/core/installer.test.ts_
  - _Verify: `bun test src/core/installer.test.ts` runs and fails for the expected reasons (red)_

- [x] 5. Installer: destinations, vscode global skip, remove dead fan-out
  - In `resolveDestinations`: return `[]` for global scope when `dest` starts with `.github/` (vscode instructions); log the skip note once (in `install`, covering both dry-run and real path, e.g. a helper that collects skipped entries). Remove the `sourceScope === "common"` branch (task 2 confirms no common root file remains; task 3 dropped the generic step). Dry-run return count must not count skipped entries. Keep all other behavior.
  - _Requirements: R2, R5, R6_
  - _Files: src/core/installer.ts_
  - _Verify: `bun test src/core/installer.test.ts -t "vscode"` green; `grep -n 'sourceScope === "common"' src/core/installer.ts` empty_

- [x] 6. Installer: opencode `instructions` injection
  - Extend `processOpencodeConfig` (add params: scope, home-resolved instruction path) to add the entry to `config.instructions` (create array if missing, no duplicate). Local → `.opencode/yes-my-lord.md`; global → `join(resolveBase("opencode","global"), "yes-my-lord.md")`. When the user keeps an existing `opencode.jsonc` (skip / declined overwrite), log `p.log.warn` with the exact line to add; detect via `existsSync(dest) && !written` after the write loop for that entry. Template `opencode.jsonc` unchanged.
  - _Requirements: R3_
  - _Files: src/core/installer.ts_
  - _Verify: `bun test src/core/installer.test.ts -t "opencode"` green_

- [x] 7. Installer: CLAUDE.md append-only import
  - Compute `CLAUDE.md` destinations via `resolveDestinations` (claude `CLAUDE.md` entry, key `claude/CLAUDE.md`); exclude them from the conflicts list; never pass through `safeWrite` when existing (even with `--force`). If missing → write the rendered template. If existing → read, and unless a line (trimmed) equals the import line (`@.claude/yes-my-lord.md` local / `@~/.claude/yes-my-lord.md` global), append `\n` + line (ensure trailing newline, blank line before). Runs under every strategy including `skip-all`. Log appended/unchanged. Count only actual writes in `written`. Also add the `instructionsImport` template var in `vars` in `installer.ts` (local `.claude/yes-my-lord.md`, global `~/.claude/yes-my-lord.md`) and change `src/templates/claude/CLAUDE.md` to import `@{{instructionsImport}}` (replacing `@AGENTS.md`); the append logic uses the same value. Tests: global CLAUDE.md template contains `@~/.claude/yes-my-lord.md`.
  - _Requirements: R4_
  - _Files: src/core/installer.ts, src/templates/claude/CLAUDE.md_
  - _Verify: `bun test src/core/installer.test.ts` fully green; `bunx biome check src/core/installer.ts src/core/installer.test.ts` clean; `bunx tsc --noEmit 2>&1 | grep -E "src/core/(installer|resolver)"` empty_

## Batch C — Template reference fixes

- [x] 8. Claude template: workflow line wording
  - `src/templates/claude/CLAUDE.md`: the `{{instructionsImport}}` import and var were done in task 7; here reword "Read this file and AGENTS.md" so the template names no AGENTS.md. Confirm the existing global-import test still passes.
  - _Requirements: R4, R7, R8_
  - _Files: src/templates/claude/CLAUDE.md_
  - _Verify: `bun test src/core/installer.test.ts -t "CLAUDE"` green; `grep -n "AGENTS.md" src/templates/claude/CLAUDE.md` empty_

- [x] 9. Fix stale AGENTS.md references in agent and command templates
  - Replace "AGENTS.md" with `yes-my-lord.md` (Spec Index section/index format, registration step/checklist) in `src/templates/common/agents/{butler,architect,ui-designer,design-system,ux-to-prompts,prd-clarifier}.md` and `src/templates/common/commands/create-agent.md`. Do NOT touch `learn` commands or `claude/hooks/scripts/auto-learn.sh`. Content otherwise unchanged. Check `src/templates/*/agents/` header files too, via grep.
  - _Requirements: R7_
  - _Files: src/templates/common/agents/butler.md, architect.md, ui-designer.md, design-system.md, ux-to-prompts.md, prd-clarifier.md; src/templates/common/commands/create-agent.md_
  - _Verify: `grep -rn "AGENTS.md" src/templates` returns only `learn` command(s) and `auto-learn.sh` lines_

## Batch D — Final gate

- [x] 10. Full verification
  - No new edits unless a failure is found in files above. Run everything; compare typecheck against the baseline (13 pre-existing lines); confirm `git status` shows no changes beyond the listed files plus pre-existing noise (do not commit).
  - _Requirements: R1–R8_
  - _Files: none_
  - _Verify: `bun test` (all pass, ≥ 6 + new); `bunx biome check src/core` (no errors; only the 2 baseline warnings); `bunx tsc --noEmit 2>&1 | wc -l` ≤ 13 and `bunx tsc --noEmit 2>&1 | grep -E "src/core/(installer|resolver)"` empty; `grep -rn "AGENTS.md" src/templates` as in task 9_
