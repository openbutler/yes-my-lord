# Batch B code review

NEEDS_WORK — one HIGH finding.

## Findings

- **[HIGH] CLAUDE.md write is not awaited**
  - **File:** `src/core/installer.ts:81–87,191–194`
  - **Message:** `appendClaudeImport` discards the promise returned by `Bun.write` and immediately reports success. A failed write produces an unhandled rejection instead of rejecting `install` through the CLI's error handler; the installer logs/counts an append that failed. It also does not guarantee completion before a caller reads the file, starts another install, or removes the temporary test directory. Passing small-file tests does not establish this completion/error-handling contract.
  - **Fix:** Make the helper return `Promise<boolean>`, await `Bun.write`, and await the helper at its call site. Log/count only after successful completion. Add a mocked rejected-write regression asserting that `install` rejects rather than reporting a successful append.

## Verification and scope

- Reviewed only the requested source/test/template changes; surrounding helpers and the CLI call site were read for context. No source edits, commits, subagents, or ad-hoc installer executions.
- `bun test`: **30 pass, 0 fail**, 737 assertions across 3 files. Lint/typecheck were not run under the requested command restriction.
- Both Batch A MEDIUM findings are fixed: the shared header predicate now covers plugin and ordinary scans with a temporary fixture test; resolver assertions use discovered features, inspect Copilot frontmatter, and check both Claude and OpenCode lack headers.
- Existing CLAUDE.md bypasses conflict prompts and replacement under all four strategies, including force; exact trimmed-line detection makes successful appends idempotent. Missing files render the local/global import correctly. The outstanding workflow wording belongs to Batch C task 8, not this batch.
- OpenCode injection uses relative local and absolute global paths, preserves existing array entries, and avoids adding the same path twice. Both skip-all and declined per-file overwrite reach the kept-config warning.
- Global VS Code instructions are filtered at destination resolution, including dry-run, with a single skip note. Current templates resolve no AGENTS.md destination; the existing project AGENTS.md preservation test passes.
- Test isolation is sound for the reviewed execution paths: `paths.ts` is mocked before dynamically importing the installer, every global base uses the per-test temporary home, and a guard rejects an unset/non-temporary base. `process.cwd` is mocked for local destinations; no production `homedir()` call is used for installer writes. The unawaited append above remains a completion/cleanup defect, not a real-home routing leak.
- Exporting the pure config processor and adding a defaulted optional templates directory are reasonable test seams; existing production calls retain their defaults and no new dependencies are introduced.

## Review Summary

| Severity | Count | Status |
|----------|-------|--------|
| CRITICAL | 0 | pass |
| HIGH | 1 | warn |
| MEDIUM | 0 | pass |
| LOW | 0 | pass |

Verdict: NEEDS_WORK — WARNING; resolve the HIGH write-completion/error-handling issue before merge.
