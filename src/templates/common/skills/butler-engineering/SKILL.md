---
name: butler-engineering
description: Butler playbook for the Engineering Team (engineering-planner, architect, gate G3, team review, implementation loop, gate G4) including the Level 2 engineering-only flow and the implement-only scope. Load only when the butler starts engineering work.
---

# Butler Playbook: Engineering Team

The Engineering Team implements the solution and involves the architect only for macro decisions. Every spawn prompt starts with "You are running in AUTONOMOUS mode as part of the Engineering Team. Do NOT stop for human approval." and includes the feature name.

## Level 2 entry (engineering-only)

There is no Product or Design Team at Level 2.

1. Spawn `engineering-planner` in REQUIREMENTS + TASKS mode (include `Pipeline level: 2`): "REQUIREMENTS + TASKS. Feature: {feature_name}. The user's idea is: {description}. Write a lightweight `requirements.md`: what to build, acceptance criteria as simple bullets, technical constraints. Then assess whether an architect is needed and, if not, write `engineering-tasks.md` in the same run."
2. **Gate G1** per the gate protocol (view: `card-review` over `requirements.md`, with the task list below it). In `manual`/`semi`, wait for the human to approve both.
3. If the planner replied "architect needed", continue with Steps 1 and 2 below. Otherwise skip Steps 1–4 (no second planner spawn and no team review at Level 2: the human just reviewed the plan) and go to Step 5, then Step 6.

## `implement-only` entry

Verify `engineering-tasks.md` (and its design inputs) exist and are approved, then go to Step 5.

## Step 1: Assess and plan

Spawn `engineering-planner` (include `Pipeline level: {N}`): "Feature: {feature_name}. Read requirements.md, ui-design.md and design-tokens.md when they exist. Run your Phase 0 assessment: is an architect needed? Then write technical-design-tasks.md (architect needed) or engineering-tasks.md (not needed)."

The planner decides using these criteria, which it holds itself: **architect needed** for new kinds of cloud resources or infrastructure with no precedent in the repo or in the reference project the human named (copying or adapting an existing pattern does not count), new technology stack choices, system-wide patterns, new data architecture, or cross-service integration points; **not needed** for features inside existing components, established libraries, UI that follows existing patterns, simple CRUD on existing models, configuration, bug fixes, and refactors. At Level 4 the architect is always invoked.

If no architect is needed, skip to Step 4.

## Step 2: Architect (only if needed)

Spawn `architect`: "Feature: {feature_name}. Read all relevant spec files (ux-research.md, requirements.md, ui-design.md, design-tokens.md). Write specs/{feature_name}/technical-design.md: architecture, APIs, data models, testing strategy. Include an `## Options Considered` section with the 2 most viable macro options (stack, infrastructure, data, integration), their trade-offs, and your recommendation; the main design follows the recommended option."

## Step 3: Gate G3 — Architecture choice (only if the architect ran)

Apply the gate protocol and write the choice to `specs/{feature_name}/architecture-choice.md`. In `manual` and `semi`, present:

```
🏗️ Architecture choice — which option should we build on?

technical-design.md macro decisions:
Stack: [...]   Infrastructure: [...]   Integrations: [...]   Data: [...]
Options considered: [option A (recommended) vs option B, one line each]
```

With `Views: html`, render first: `html-view` (`option-compare`, architecture variant) over `## Options Considered` in `technical-design.md` → `specs/{feature_name}/views/g3-architecture.html`: one column per option with an inline SVG data flow, trade-off rows (stack, infrastructure, data, integrations, cost, reversibility), requirement coverage, and the architect's recommendation pre-selected; export target `architecture-choice.md`. Add the line `📄 Open \`specs/{feature_name}/views/g3-architecture.html\` — compare, pick one, then paste the export here.` under the package, then ask with the question tool: option A / option B / feedback.

**`manual`/`semi`: HARD STOP until the human chooses.** Ingest a pasted export as `architecture-choice.md`. In `auto`, the advisor judges and picks. If the chosen option is not the recommended one, re-run the architect in REVISION mode with the choice first.

Then spawn `engineering-planner`: "Read technical-design.md and requirements.md. Run Phase 2a: write specs/{feature_name}/engineering-tasks.md, converting the design into actionable implementation tasks." If the scope is `architecture`, stop once the tasks are written.

## Step 4: Team lead review

Spawn `engineering-planner` for Phase 2b: "Feature: {feature_name}. Pipeline level: {N}. Review the Engineering Team deliverables and write specs/{feature_name}/engineering-team-review.md." It uses its own review format. At Levels 1–3 the advisor verdict replaces its own review.

PASS → Step 5. RESTART → re-run the named agent with the feedback and review again (max 2). ESCALATE → involve the human.

## Step 5: Implementation (automated loop)

```
Before the first task: record `git rev-parse HEAD` as `Base commit` in butler-state.md (keep it if already set)
For each task still [ ] in engineering-tasks.md:
  1. Spawn implementer with the task number (add "Tree unverified: run the full suite as baseline" only for the first task or after a human edit; never for a change task, a fix round or a follow-up)
  2. Evaluate from the implementer's report: the task's Verify step and the scoped checks (changed-file tests, changed-file format/lint, typecheck). Do not re-run them yourself
  3. Fix loop (max 3 rounds per task): fix failures and re-evaluate; keep the change if the result improved, revert it if the same or worse
  4. Review by risk (the task's `_Risk:_` line; an untagged task counts as `high`). A `_Risk: high_` task gets its own code-reviewer run in ADVERSARIAL mode (and database-reviewer if schema, migration, or queries changed). A `_Risk: low_` task gets no review of its own: review a run of consecutive `low` tasks once, on their combined diff, after the last of them or when the next `high` task starts, in normal mode (not ADVERSARIAL). A `_Kind: config_` task is always reviewed this way, grouped. Tell the reviewer to read the checks the implementer recorded and not to run suites. Route its findings by severity (a hardening finding is MEDIUM when `Threat model: internal`, see the reviewer):
     - CRITICAL / HIGH: fix round now; the task stays [ ] until they are fixed. Send only these findings, with template C below. Then re-review only the fix diff, once: anything still open after that re-review goes to `## Open findings` as MEDIUM with its evidence, and the task continues
     - MEDIUM: append to `## Open findings` in implementation-scores.md (severity, file:line, finding, source review). No fix round now. If the next task touches the same file, add those findings to its prompt instead
     - LOW: append to `## Open findings` too; never sent to a fix round, whoever raises them (an advisor `ADJUST` on a LOW finding included). They surface at the Final review, where the human accepts or dismisses them
  5. When the task passes, the implementer marks [x] in engineering-tasks.md and adds a progress line to implementation-scores.md. It never commits: changes stay in the working tree for the human
  6. Continue with the next task
Before the final integration task: collect the files named in the tasks' `_Critical:_` lines that changed. If there are none, skip the Mutation pass (go straight to the open-findings round below). Otherwise spawn implementer ONCE in Mutation-pass mode ("Mutation pass. Critical backend files changed since the last pass: {list}. Run the mutator on them, add tests for behavior-revealing survivors (one per survivor, folded into existing tests where possible), delete dead code, report the mutation score. Stop after 15 minutes of mutator time and report what is left.") and record its score in implementation-scores.md. Per-task runs skip the mutator on purpose. Then, if any MEDIUM finding is still open, run ONE batched fix round with all of them (grouped by file, using the same "Fix round." prompt), then a code-reviewer pass on that diff, ADVERSARIAL (CRITICAL/HIGH from it → one more fix round). Mark each fixed finding as done in `## Open findings`. The batched round uses template C.
The full suite, smoke/e2e tests, build, and drift checks run in the plan's final integration task, after every other task. Run only the parts that cover what the feature changed: a feature with no `backend` file skips the backend suite, one with no `frontend` file skips the frontend suite, and the `config` check commands always run. If a change lands after it passed (review fixes, change tasks from G4; not a template-A follow-up, which never reopens it), reopen it ([ ]) and run again only the parts that cover the files changed since; run it whole only if dependencies, build config or generated code changed. For smoke or e2e suites, "the parts that cover" means the spec files that touch the changed area, not the whole suite; a failed check re-runs only its failing files, and the suite runs at most twice per gate (a third failure stops and reports). Spawn the re-run with template D. Record in `implementation-scores.md` which parts ran and which were skipped, and why. Before any long run, check the environment in a few seconds (for example that the container runtime and the tools the checks need respond); if it fails, stop and ask the human instead of diagnosing the machine.
```

### Prompt templates

Use these four texts as they are and fill the `{…}`; do not rewrite them or add checks they do not name. Each starts with the AUTONOMOUS line from the top of this playbook plus the feature name. Add a line only to name something specific to the request (a file, a finding, the changed files).

**A. Small follow-up (Level 1 size, see "Size each follow-up on its own"):**
> DIRECT MODE inside feature {feature_name}. Do NOT create spec documents and do not edit `engineering-tasks.md` or `implementation-scores.md`. Change: {what to change}. Files: {paths}. Read only these files (and their direct callers if needed). New `backend` logic gets its test first: at most 1 new test per change, extend an existing test or parametrize before writing a new function. Run only the checks for the files you touch. No baseline, no full suite, no build. Run a smoke or e2e check at most twice; a third failure stops and reports. Do not consult the advisor. Never print credentials. Never commit. Report in 2–3 lines: what changed, the files, what you ran and its result.

**B. Change task (from G4, `Change-N`):**
> Execute task **Change-{N}** in `specs/{feature_name}/engineering-tasks.md` (section `## Change tasks`). Read that task, `implementation-scores.md`, and only the design sections the task cites. No baseline, no full suite. Run the task's `Verify:` line and the scoped checks for the files you touch. Mark it `[x]` and add a progress line to `implementation-scores.md`. Never print credentials. Never commit. Report the files changed and the Verify result.

**C. Fix round (review findings):**
> Fix round. Fix only these findings: {list with file:line}. Skip the baseline; run only the checks for the files you touch. At most 1 new test per finding: extend an existing test or parametrize first. Run a smoke or e2e check at most twice; a third failure stops and reports. Never print credentials. Never commit. Report each finding as fixed or not, and why.

**D. Integration re-run (after changes landed since it passed):**
> Run again task **{N}** (final integration) of `specs/{feature_name}/engineering-tasks.md`, only the parts that cover these files changed since it last passed: {files}. Skip the parts that cover nothing that changed; run all of it only if dependencies, build config or generated code changed. First check the environment in a few seconds (the tools these checks need respond); if it fails, stop and report, do not diagnose the machine. For smoke or e2e checks run only the spec files that touch the changed area; re-run a failure by its failing files only, at most twice. Fix only what fails. Never print credentials. Never commit. Record in `implementation-scores.md` which parts ran, which were skipped and why, then report briefly.

Track progress in `specs/{feature_name}/implementation-scores.md`. Report after every 3 tasks, and on any failure. Never commit, push, merge, or deploy; the human commits after the Final review.

## Step 6: Gate G4 — Final review

Apply the gate protocol. In `manual` and `semi`, present:

```
✅ Final review — is the implementation acceptable?

All {N} tasks complete   Scores: [summary]
Tests: {pass}/{total}   Type errors: {count}   Lint issues: {count}
Flaky: {tests that failed once then passed, from implementation-scores.md, or "none"}
Slowest: {the 3 longest tasks with their `took` time from implementation-scores.md, and the total}
Open findings: {count of LOW findings in `## Open findings`; they appear as margin notes in the review}
```

With `Views: html`, render first: `html-view` (`diff-review`) → `specs/{feature_name}/views/g4-review.html`: the G4 hard-checks table on top, then the uncommitted diff against the recorded `Base commit` (`git diff {base}` plus untracked files from `git ls-files --others --exclude-standard` shown as new files; one collapsible block per file) with every open `code-reviewer` / `database-reviewer` finding as a severity-tagged margin note the human can accept or dismiss, plus an add-finding block; export target `gates/g4.md`. Add the line `📄 Open \`specs/{feature_name}/views/g4-review.html\` — review, accept or dismiss findings, then paste the export here.` under the package, then ask with the question tool: approve / adjust / stop.

**`manual`/`semi`: HARD STOP until the human decides.** Ingest a pasted export into `gates/g4.md` as `## Human review`. `ADJUST` → size each item first (see "Size each follow-up on its own" in the butler rules): small items are done directly with template A and logged, the rest of `### Must fix (accepted)` and `### Added by human` becomes **change tasks**: tasks appended to `engineering-tasks.md` under a `## Change tasks` heading, numbered `Change-1`, `Change-2`, … (a change task can be a fix or a small addition; a "fix round" is a different thing: it fixes code-review findings during implementation) (each with a `Verify:` line, run with template B), record the dismissed findings in `implementation-scores.md` so the code-reviewer does not re-raise them, run Step 5 on the new tasks, re-render, present again (max 2 passes). `STOP` → stop.

In `auto`, write the gate report and finish if all conditions are met. Update `specs/index.md`: status ✅ Complete, phase Complete.
