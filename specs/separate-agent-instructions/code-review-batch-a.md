# Batch A code review

PASS — no CRITICAL/HIGH findings; two nonblocking coverage/edge-case findings.

## Findings

- **[MEDIUM] Header exclusion bypassed by plugin scanning**
  - **File:** `src/core/resolver.ts:149–150`
  - **Message:** The new `*.header.md` exclusion at line 171 does not cover the plugin branch, which copies files and continues before reaching that guard. A temporary template fixture containing `opencode/plugin/demo/example.header.md` resolves to `.opencode/plugin/demo/example.header.md`. This violates task 3's feature-scanning exclusion and the stated header-never-installed invariant, although the currently shipped vscode root header is correctly excluded.
  - **Suggested fix:** Apply the same suffix guard inside the plugin scan (or share a file-inclusion predicate), and add a temporary-fixture regression test covering plugin and ordinary feature headers.

- **[MEDIUM] Required regression assertions are incomplete**
  - **File:** `src/core/resolver.test.ts:8,34–38`
  - **Message:** The purported all-feature coverage uses a hardcoded list that omits the currently discovered `scripts` feature. The header test checks only the path suffix, so an empty/incorrect Copilot header still passes despite R5 requiring the exact `applyTo` frontmatter. The test name also claims both other IDEs have no header, but only checks Claude.
  - **Suggested fix:** Obtain the feature list through `discoverAllFeatures(IDES)`; read the resolved vscode header and assert `---\napplyTo: "**"\n---` at its start; assert OpenCode's header is undefined as well. These are read-only checks and require no home-directory writes.

## Verification and scope

- `bun test src/core/resolver.test.ts`: **8 pass, 0 fail**, 686 assertions.
- `bunx biome check src/core/resolver.ts src/core/resolver.test.ts`: **pass**.
- `bunx tsc --noEmit`: existing errors in `jsonc.ts` and the OpenCode plugin; **none in resolver or its tests**.
- Per-IDE destinations and shared-source fan-out are correct; repeated IDE selections remain deduplicated by destination.
- The shipped vscode header has the required frontmatter and is at the template root, so feature discovery is unaffected.
- Resolver tests only read repository templates; the supplemental reproduction writes exclusively beneath `/tmp/opencode` and cleans up. No real-home writes.
- The shared body differs from committed `common/AGENTS.md` in other pipeline content; attribution to this feature cannot be established given the pre-existing unrelated changes, so those differences are not findings.
- Global scope, dry-run filtering/logging, and installer composition/integration are deferred to tasks 4–7 and are not judged in this batch.
- No reviewed security defects found. Only this requested report was written; no source edits, commits, or subagents.

## Review Summary

| Severity | Count | Status |
|----------|-------|--------|
| CRITICAL | 0 | pass |
| HIGH | 0 | pass |
| MEDIUM | 2 | info |
| LOW | 0 | pass |

Verdict: PASS — no blocking findings; address the two MEDIUM findings for complete task coverage.
