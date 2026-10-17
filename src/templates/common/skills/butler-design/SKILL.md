---
name: butler-design
description: Butler playbook for running the Design Team (design-planner, ui-designer, design-system, handoff check H2, ux-to-prompts, prototype directions, improvement loop, gate G2). Load only when the butler starts the Design Team at Level 3 or 4.
---

# Butler Playbook: Design Team

The Design Team creates visual and interaction design from approved requirements. Agents run sequentially. Every spawn prompt starts with "You are running in AUTONOMOUS mode as part of the Design Team. Do NOT stop for human approval." and includes the feature name.

## Steps

| # | Agent | Reads | Writes |
|---|-------|-------|--------|
| 1 | `design-planner` (include `Pipeline level: {N}`) | `requirements.md`, `ux-research.md` | `design-tasks.md` |
| 2 | `ui-designer` ("complete your full 6-pass design; you have creative authority within the requirements") | `ux-research.md`, `requirements.md` | `ui-design.md` |
| 3 | `design-system` ("extract and formalize all design tokens from the UI design") | `ui-design.md` | `design-tokens.md` |
| 4 | `ux-to-prompts` ("self-contained build prompts with tokens baked in") | `ui-design.md`, `design-tokens.md` | `build-prompts.md` |
| 5 | `prototype-builder`, one per direction (below) | `build-prompts.md` | `prototype/{feature_name}/direction-{a|b|c}/` |

**After step 3:** run Handoff Check H2 (Level 3–4, only if the scope includes architecture or implementation) before building prototypes.

### Step 5: prototype directions

Build several **directions** so the human (or the judge) can choose: **2 at Level 3, 3 at Level 4**. Spawn one `prototype-builder` per direction, in parallel:

```
You are running in AUTONOMOUS mode as part of the Design Team. Do NOT stop for human approval.
Feature: {feature_name}   Direction: {A | B | C}
Read: specs/{feature_name}/build-prompts.md
Output directory: prototype/{feature_name}/direction-{a|b|c}/
Output: screens/*.html there, plus direction.md (3 lines: what makes this direction different).
One HTML file per screen per state. Keep the screens, states, information architecture, and design tokens identical across directions. Make this direction a distinctly different interpretation: vary layout emphasis, density, and visual tone. Do not just change colors.
```

## Step 6: Team lead review

Spawn `design-planner` for its Phase 2 (Team Lead Review): "Feature: {feature_name}. Pipeline level: {N}. Review all Design Team deliverables, including every prototype direction, and write specs/{feature_name}/design-team-review.md." The planner uses its own review format and verdict logic. At Levels 1–3 the advisor verdict replaces its own review (see its instructions).

- **PASS** → step 7.
- **RESTART** → re-run the named agent in REVISION mode with the feedback, then repeat step 6 (max 2).
- **ESCALATE** → involve the human.

## Step 7: Prototype check loop

Measurable checks, not scores. For every direction (in parallel):

```
loop (max 3 rounds per direction):
  1. Spawn prototype-evaluator for the direction and round: it writes specs/{feature_name}/prototype-eval.md with pass/fail checks and screenshots
  2. 0 failures → stop
  3. Spawn prototype-builder in REVISION mode with the exact failing items from the report: fix ONLY those, change nothing else
  4. Re-evaluate. Failures decreased → continue. Same or more → stop and report; do not loop again
```

When the checks are done, consult the advisor (checkpoint DONE) for the visual judgment: send the paths of the screenshots in `specs/{feature_name}/prototype-eval/` and ask for hierarchy, polish, personality, and consistency with `ui-design.md` and `design-tokens.md`, naming concrete flaws. Apply its `ADJUST` fixes through one more builder revision and evaluation round if needed. If no advisor is available, leave visual judgment to the human at G2.

## Step 8: Gate G2 — Prototype choice

Apply the gate protocol and write the choice to `specs/{feature_name}/prototype-choice.md`. In `manual` and `semi`, present:

```
Design Team has completed their work:
📋 design-tasks.md — [N tasks]
🎨 ui-design.md — [summary of the design approach]
🎨 design-tokens.md — [N tokens]
🎨 build-prompts.md — [N screen prompts]
🖥️ prototype/{feature_name}/direction-{a|b|c}/ — [N screens, M states, checks: {failures} failing, what differs]
Team lead review: {PASS/details}

Please review the directions in your browser (run: bun serve prototype/) and choose one, or say what to change.
```

**`manual`/`semi`: HARD STOP until the human chooses.** In `auto`, the advisor judges and picks per the gate protocol. If the scope is `design`, stop here.

If the human gives feedback: turn it into specific action items, spawn the matching design agent with them, re-run the team lead review, and present again.

Update `specs/index.md`: status 🟡 In Progress, phase Design.
