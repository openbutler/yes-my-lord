---
name: butler-product
description: Butler playbook for running the Product Team (idea capture, product-planner, handoff check H1, gate G1). Load only when the butler starts the Product Team at Level 3 or 4.
---

# Butler Playbook: Product Team

The Product Team turns a raw idea into validated requirements. The **product-planner** (team lead) orchestrates ux-researcher, product-strategist, and prd-clarifier internally; you spawn it once and it returns a verdict.

## Step 1: Capture the idea

Create `specs/{feature_name}/idea.md` before spawning anything. In `manual` and `semi` autonomy, first ask the user once for anything to record beyond the request: context, constraints, and hypotheses to test, and add the answers.

Set `clarification_mode` to `auto` by default. If the user wants to be involved in the product clarification questions, set it to `hybrid` (the product-strategist drafts answers, the human confirms or edits them) or `manual` (the human answers from scratch). Record the choice in `idea.md`, in `butler-state.md`, and in the product-planner handoff.

```md
# Idea: {Feature Name}

**Date:** {timestamp} **Source:** User prompt
**Immutability:** This file is the canonical record of the original idea. Never edit it.

## Original Idea

> {verbatim user input}

## Context

- **Mode:** {context_mode, else "Startup"}
- **Clarification:** {clarification_mode, else "Auto"}
- **Pipeline:** {selected pipeline}
```

If `idea.md` already exists, read it and leave it unchanged.

## Step 2: Spawn the product-planner

```
You are the Product Team Lead for feature "{feature_name}".
Pipeline level: {N}
The user's idea is: {description}
Context mode: {context_mode, else "Startup"}
Clarification mode: {clarification_mode, else "Auto"}
Depth: {lean if scope is ideate · full if Level 4 · else standard}
Treat specs/{feature_name}/idea.md as immutable source context; never modify it.
Follow the Depth table in your instructions: it caps clarification rounds and decides whether MAJOR questions become assumptions.

Operate in AUTONOMOUS mode. Spawn and orchestrate:
1. ux-researcher → ux-research.md
2. Product clarification loop (prd-clarifier QUESTION ↔ product-strategist ANSWER if auto; in hybrid/manual, render the round with html-view and return NEEDS_HUMAN)
3. requirements.md + product-tasks.md
4. Team lead review → product-team-review.md
All files go in specs/{feature_name}/.
```

## Step 2b: Clarification rounds with the human (`hybrid` / `manual` only)

The product-planner cannot talk to the human. When a round needs human answers it stops and returns one line:

```
NEEDS_HUMAN — round {N}: specs/{feature_name}/views/clarification-round-{N}.html → product-answers-round-{N}.md
```

Then:

1. Present (HARD STOP): `📄 Open \`specs/{feature_name}/views/clarification-round-{N}.html\` — answer or edit, then paste the export here.`If the planner reports the round fits the question tool (≤3 LOW questions) or`Views: text`, ask the questions with the question tool instead.
2. Ingest: write the export body verbatim to `specs/{feature_name}/product-answers-round-{N}.md` (question-tool answers: write them in the same `### PQ-{n}` / `**Decision:**` / `**Rationale:**` / `**Impact on UX Research:**` format, `Answered by: human`).
3. Re-spawn the product-planner with the Step 2 prompt plus: `RESUME: product-answers-round-{N}.md now exists. Continue the clarification loop from its EVALUATE step; do not redo earlier rounds.`

Repeat for every round the planner returns. Count the rounds in `butler-state.md` under Progress; they do not count as restarts.

## Step 3: Read the verdict

Read `specs/{feature_name}/product-team-review.md`:

- **NEEDS_HUMAN** (returned by the planner before the review exists) → Step 2b.
- **PASS** → run Handoff check H1 (section below; Level 3–4, only if the scope includes design; one round at Level 3), then Gate G1 (in `manual`/`semi` without the advisor review).
- **RESTART** → spawn the product-planner again with the feedback (max 2 restarts).
- **ESCALATE** → show the human the issues immediately.

## Handoff check H1 (Levels 3–4)

Run it before Gate G1 when the scope includes design, so the human never sees requirements the designer cannot build from. Critic: `ui-designer`. Reads: `ux-research.md`, `requirements.md` (missing states, error cases, flows). Author who revises: `product-planner`. H1 runs before G1, so approved requirements are never changed silently.

Spawn the critic with: "CRITIQUE mode. Do NOT edit the documents. Feature: {feature_name}. Read: {documents}. Write `specs/{feature_name}/{document}.critique.md` with: Assessment (1–2 sentences); Gaps Found (checklist, each with why it matters); Suggestions; Scores 1–5 for Completeness, Consistency, Clarity, Actionability; Verdict: ACCEPT | REVISE | MAJOR_REVISE."

- `ACCEPT` → continue.
- `REVISE` → spawn the author in REVISION mode with the critique. **Level 3: one round only**, do not re-critique after the revision. **Level 4: check again (max 2 rounds).**
- `MAJOR_REVISE`, or (Level 4) not `ACCEPT` after 2 rounds → in `auto` ask the advisor; if it answers `STOP`, ask the human. In `manual`/`semi`, ask the human.

## Step 4: Gate G1 — Requirements review

Apply the gate protocol. In `manual` and `semi`, present:

```
📄 Requirements review — are the use cases, hypotheses, and requirements right?

idea.md — original immutable prompt
ux-research.md — [1-line summary]
product-clarifications.md — [N rounds, convergence status]
requirements.md — [N requirements with EARS acceptance criteria]
product-tasks.md — [N internal tasks]
Team lead review: {PASS/details}

Next, if approved: the Design Team.
```

With `Views: html`, render first: `html-view` (`card-review`) over `requirements.md` → `specs/{feature_name}/views/g1-requirements.html`, one card per user story (`US-n` / `US-E{n}`: story, scenario, acceptance criteria, priority) and one per NFR; target `gates/g1.md`. Add the line `📄 Open \`specs/{feature_name}/views/g1-requirements.html\` — review each story, then paste the export here.` under the package, then ask with the question tool: approve / adjust / stop.

**`manual`/`semi`: HARD STOP until the human approves.** Ingest a pasted export into `gates/g1.md` as `## Human review`. `ADJUST` → spawn the product-planner in REVISION mode with only the `### Changes` and `### Dropped` blocks ("revise requirements.md; keep everything not listed"), re-render, present again (max 2 passes). `STOP` → stop. In `auto`, continue per the gate protocol. If the scope is `requirements`, stop here.

Update `specs/index.md`: status 🟡 In Progress, phase Product.
