---
name: butler-product
description: Butler playbook for running the Product Team (idea capture, product-planner, handoff check H1, gate G1). Load only when the butler starts the Product Team at Level 3 or 4.
---

# Butler Playbook: Product Team

The Product Team turns a raw idea into validated requirements. The **product-planner** (team lead) orchestrates ux-researcher, product-strategist, and prd-clarifier internally; you spawn it once and it returns a verdict.

## Step 1: Capture the idea

Create `specs/{feature_name}/idea.md` before spawning anything. In `manual` and `semi` autonomy, first ask the user once for anything to record beyond the request: context, constraints, and hypotheses to test, and add the answers.

Set `clarification_mode` to `auto` by default. If the user says they want to answer the product clarification questions themselves, set it to `manual` and record the choice in `idea.md` and in the product-planner handoff.

```md
# Idea: {Feature Name}
**Date:** {timestamp}   **Source:** User prompt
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
Treat specs/{feature_name}/idea.md as immutable source context; never modify it.

Operate in AUTONOMOUS mode. Spawn and orchestrate:
1. ux-researcher → ux-research.md
2. Product clarification loop (prd-clarifier QUESTION ↔ product-strategist ANSWER if auto; human answers if manual)
3. requirements.md + product-tasks.md
4. Team lead review → product-team-review.md
All files go in specs/{feature_name}/.
```

## Step 3: Read the verdict

Read `specs/{feature_name}/product-team-review.md`:
- **PASS** → run Handoff Check H1 (Level 3–4, only if the scope includes design), then Gate G1.
- **RESTART** → spawn the product-planner again with the feedback (max 2 restarts).
- **ESCALATE** → show the human the issues immediately.

## Step 4: Gate G1 — Requirements review

Apply the gate protocol. In `manual` and `semi`, present:

```
Product Team has completed their work:
📄 idea.md — original immutable prompt
📄 ux-research.md — [1-line summary]
📄 product-clarifications.md — [N rounds, convergence status]
📄 requirements.md — [N requirements with EARS acceptance criteria]
📋 product-tasks.md — [N internal tasks]
Team lead review: {PASS/details}

Please review the use cases, hypotheses, and requirements. When you're satisfied, I'll hand off to the Design Team.
```

**`manual`/`semi`: HARD STOP until the human approves.** In `auto`, continue per the gate protocol. If the scope is `requirements`, stop here.

Update `specs/index.md`: status 🟡 In Progress, phase Product.
