---
description: Run multiple feature specs in parallel using git worktrees. Each feature gets its own branch, worktree, and full pipeline (planner → architect → implementer).
---

You are orchestrating parallel feature development using git worktrees.

## Input

The user will provide one of:
1. A list of feature ideas/descriptions
2. A file with feature descriptions (one per section)
3. `$ARGUMENTS` containing feature descriptions

Parse the input into distinct features. Each feature needs a short kebab-case name.

## Process

For each feature:

### 1. Create worktree and branch

```bash
# Create branch and worktree
git worktree add worktrees/<feature-name> -b feature/<feature-name>
```

Ensure `worktrees/` is in `.gitignore`.

### 2. Launch agent in worktree

For each feature, spawn a subagent using the Agent tool with:
- `workingDirectory` set to the worktree path
- The full pipeline prompt below

**Pipeline prompt for each subagent:**

```
You are running the full spec-driven pipeline for feature "<feature-name>" in this worktree.

Feature description: <description>

Execute these phases in order, stopping for approval simulation between each:

Phase 1 - PLAN: Act as the planner agent. Create specs/<feature-name>/requirements.md with requirements in EARS format based on the feature description. Generate a complete initial version without asking questions.

Phase 2 - DESIGN: Act as the architect agent. Read the requirements, explore the codebase, and create specs/<feature-name>/design.md with architecture, data models, API contracts, and testing strategy.

Phase 3 - TASKS: Act as the planner agent (phase 2). Read both requirements.md and design.md, then create specs/<feature-name>/tasks.md with an actionable implementation plan as a numbered checkbox list.

Phase 4 - IMPLEMENT: Act as the implementer agent. Read all spec files, then execute each task in order. For each task:
  1. Delegate coding to Kimi via mcp__kimi-delegate__kimi_delegate
  2. Run the code-reviewer agent on the diff to check for CRITICAL/HIGH issues
  3. If the task touches DB schema or queries, also run the database-reviewer agent
  4. Fix any issues found by delegating back to Kimi
  5. Mark the task complete only after review passes

After all tasks are complete, create a PR for this feature branch using:
gh pr create --title "feat: <feature-name>" --body "Implements <feature-name> feature from parallel spec pipeline"
```

### 3. Run in parallel

Launch ALL subagents simultaneously — do not wait for one to finish before starting the next. Each operates in its own worktree so there are no git conflicts.

### 4. Report results

After all subagents complete, summarize:
- Which features succeeded/failed
- PR URLs for each feature
- Any issues encountered

## Cleanup

After PRs are merged, clean up worktrees:

```bash
git worktree remove worktrees/<feature-name>
git branch -d feature/<feature-name>
```

## Rules

- Never run two agents in the same worktree
- Each feature gets exactly one branch: `feature/<feature-name>`
- If a feature fails, report the error but don't block other features
- Keep the main worktree clean — all work happens in feature worktrees

$ARGUMENTS
