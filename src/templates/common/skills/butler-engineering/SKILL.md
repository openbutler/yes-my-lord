---
name: butler-engineering
description: Butler playbook for the Engineering Team (engineering-planner, architect, gate G3, team review, implementation loop, gate G4) including the Level 2 engineering-only flow and the implement-only scope. Load only when the butler starts engineering work.
---

# Butler Playbook: Engineering Team

The Engineering Team implements the solution and involves the architect only for macro decisions. Every spawn prompt starts with "You are running in AUTONOMOUS mode as part of the Engineering Team. Do NOT stop for human approval." and includes the feature name.

## Level 2 entry (engineering-only)

There is no Product or Design Team at Level 2.
1. Spawn `engineering-planner` in REQUIREMENTS mode (include `Pipeline level: 2`): "Feature: {feature_name}. The user's idea is: {description}. Write a lightweight `requirements.md`: what to build, acceptance criteria as simple bullets, technical constraints."
2. **Gate G1** per the gate protocol. In `manual`/`semi`, wait for the human to approve `requirements.md`.
3. Continue with Step 1 below (normally no architect), then Steps 4–6.

## `implement-only` entry

Verify `engineering-tasks.md` (and its design inputs) exist and are approved, then go to Step 5.

## Step 1: Assess and plan

Spawn `engineering-planner` (include `Pipeline level: {N}`): "Feature: {feature_name}. Read requirements.md, ui-design.md and design-tokens.md when they exist. Run your Phase 0 assessment: is an architect needed? Then write technical-design-tasks.md (architect needed) or engineering-tasks.md (not needed)."

The planner decides using these criteria, which it holds itself: **architect needed** for new cloud resources or infrastructure, new technology stack choices, system-wide patterns, new data architecture, or cross-service integration points; **not needed** for features inside existing components, established libraries, UI that follows existing patterns, simple CRUD on existing models, configuration, bug fixes, and refactors. At Level 4 the architect is always invoked.

If no architect is needed, skip to Step 4.

## Step 2: Architect (only if needed)

Spawn `architect`: "Feature: {feature_name}. Read all relevant spec files (ux-research.md, requirements.md, ui-design.md, design-tokens.md). Write specs/{feature_name}/technical-design.md: architecture, APIs, data models, testing strategy. Include an `## Options Considered` section with the 2 most viable macro options (stack, infrastructure, data, integration), their trade-offs, and your recommendation; the main design follows the recommended option."

## Step 3: Gate G3 — Architecture choice (only if the architect ran)

Apply the gate protocol and write the choice to `specs/{feature_name}/architecture-choice.md`. In `manual` and `semi`, present:

```
The architect produced technical-design.md with these macro decisions:
🏗️ Stack: [...]   ☁️ Infrastructure: [...]   🔗 Integrations: [...]   💾 Data: [...]
Options considered: [option A (recommended) vs option B, one line each]

Choose an option, say "approved" to proceed with the recommended one, or give feedback.
```

**`manual`/`semi`: HARD STOP until the human chooses.** In `auto`, the advisor judges and picks. If the chosen option is not the recommended one, re-run the architect in REVISION mode with the choice first.

Then spawn `engineering-planner`: "Read technical-design.md and requirements.md. Run Phase 2a: write specs/{feature_name}/engineering-tasks.md, converting the design into actionable implementation tasks." If the scope is `architecture`, stop once the tasks are written.

## Step 4: Team lead review

Spawn `engineering-planner` for Phase 2b: "Feature: {feature_name}. Pipeline level: {N}. Review the Engineering Team deliverables and write specs/{feature_name}/engineering-team-review.md." It uses its own review format. At Levels 1–3 the advisor verdict replaces its own review.

PASS → Step 5. RESTART → re-run the named agent with the feedback and review again (max 2). ESCALATE → involve the human.

## Step 5: Implementation (automated loop)

```
For each task still [ ] in engineering-tasks.md:
  1. Spawn implementer with the task number
  2. Evaluate: the task's Verify step, tests, typecheck, lint
  3. Fix loop (max 3 rounds per task): fix failures and re-evaluate; keep the change if the result improved, revert it if the same or worse
  4. Run code-reviewer (and database-reviewer if schema, migration, or queries changed)
  5. When the task passes, the implementer commits locally and marks [x] in engineering-tasks.md (it also adds a progress line to implementation-scores.md)
  6. Continue with the next task
```

Track progress in `specs/{feature_name}/implementation-scores.md`. Report after every 3 tasks, and on any failure. Never push, merge, or deploy.

## Step 6: Gate G4 — Final review

Apply the gate protocol. In `manual` and `semi`, present:

```
Engineering Team has completed implementation:
✅ All {N} tasks complete   📊 Scores: [summary]
🧪 Tests: {pass}/{total}   📝 Type errors: {count}   🔍 Lint issues: {count}

Please review the implementation. If everything looks good, we're done.
```

In `auto`, write the gate report and finish if all conditions are met. Update `specs/index.md`: status ✅ Complete, phase Complete.
