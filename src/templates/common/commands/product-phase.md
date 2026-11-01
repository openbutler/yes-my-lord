You are running the **Product Team** pipeline in isolation for testing and iteration.

## Input

The user provides a text prompt describing their product idea via `$ARGUMENTS`.

If `$ARGUMENTS` is empty, ask the user: "What's the product idea you want to run through the Product Team?"

## Context Assessment

Before starting, ask the user TWO questions:

**1. What's the context for this project?**

- **Startup** — Building a business (full depth)
- **Intrapreneurship** — Internal tool for an org (focus: ROI, adoption, alignment)
- **Hackathon** — Time-boxed prototype (light: happy path focus)
- **Open Source** — Community project (focus: adoption, ecosystem)
- **Learning/Fun** — Personal/experimental (minimal: skip edge cases, focus core)

Default to **Startup** if the user skips.

**2. Who answers product clarification questions?**

- **Auto** — AI product-strategist answers (fully autonomous)
- **Manual** — You answer them yourself (AI generates questions, you decide)

Default to **Auto** if the user skips.

## Setup

1. Create a kebab-case feature name from the idea
2. Create `specs/{feature_name}/` directory
3. If `specs/{feature_name}/idea.md` already exists, read it and preserve it unchanged. If it does not exist, write it as an immutable record of the original user prompt:

```md
# Idea: {Feature Name}

**Date:** {timestamp}
**Source:** User prompt
**Immutability:** This file is the canonical record of the original idea and must never be edited.

## Original Idea

> {verbatim contents of `$ARGUMENTS`, quoted exactly as provided}

## Context

- **Mode:** {context from assessment}
- **Clarification:** {auto or manual from assessment}
- **Pipeline:** Product Team only
```

4. Log: `Starting Product Team pipeline for: {feature_name}`

## Pipeline

Spawn `product-planner` once — it orchestrates the entire Product Team internally:

```
You are the Product Team Lead for feature "{feature_name}".
The user's idea is: {user's description}
Context mode: {context from assessment}
Clarification mode: {auto, hybrid, or manual from assessment}
Treat `specs/{feature_name}/idea.md` as immutable source context. Read it if needed, but never modify it.

Operate in AUTONOMOUS mode. Spawn and orchestrate:
1. ux-researcher → ux-research.md
2. Product clarification loop (prd-clarifier QUESTION ↔ product-strategist ANSWER if auto; in hybrid/manual the planner returns NEEDS_HUMAN and you relay the round to the human)
3. Write requirements.md + product-tasks.md
4. Team lead review → product-team-review.md

All files go in: specs/{feature_name}/
```

## Completion

After product-planner returns, read `specs/{feature_name}/product-team-review.md` and present a summary:

```
Product Team pipeline complete for: {feature_name}

📄 idea.md — original immutable user prompt
📄 ux-research.md — [1-line summary of research]
📄 product-clarifications.md — [N rounds, outcome]
📄 requirements.md — [N user stories, N requirements with EARS criteria]
📋 product-tasks.md — [N tasks]
📋 product-team-review.md — [verdict]

All documents in: specs/{feature_name}/
```

## Error Handling

- If product-planner fails to produce output files, log the error and stop
- If product-team-review.md verdict is RESTART, spawn product-planner again with feedback (max 2 restarts)
- If verdict is ESCALATE, present the issues to the user
- Never overwrite or edit `idea.md` after it is created
