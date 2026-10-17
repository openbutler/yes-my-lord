# {{projectName}} — Agent Instructions

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Core Principles

1. **Agent-First** — Delegate to specialized agents for domain tasks
2. **Plan Before Execute** — Plan complex features before writing code
3. **Test-Driven** — Write tests before implementation, 80%+ coverage required
4. **Security-First** — Never compromise on security; validate all inputs
5. **Immutability** — Always create new objects, never mutate existing ones

## Available Agents

### Butler (Entry Point)

| Agent | Purpose | When to Use |
|-------|---------|-------------|
| **butler** | Orchestrates the team-based pipeline. Picks the complexity level, scope and autonomy mode, runs the teams, and handles human gates | **Any non-trivial feature work** |

### Team Leads (Spawned by Butler)

| Agent | Team | Purpose |
|-------|------|---------|
| product-planner | Product | Runs the Product Team, writes `requirements.md` |
| design-planner | Design | Plans design tasks and reviews design deliverables |
| engineering-planner | Engineering | Plans technical design and implementation tasks |

### Specialized Agents (Spawned by Butler or a Team Lead)

| Agent | Team | Purpose |
|-------|------|---------|
| ux-researcher | Product | Transforms ideas into structured product definitions — users, use cases, scope |
| prd-clarifier | Product | Product clarification questions in structured rounds |
| product-strategist | Product | Answers product clarification questions as the product owner |
| ui-designer | Design | 6-pass UX methodology, then visual specifications |
| design-system | Design | Design tokens — colors, typography, spacing, component variants |
| ux-to-prompts | Design | Converts UX specs into build-order prompts for v0/Figma/Stitch |
| prototype-builder | Design | Self-contained HTML prototypes with mock data, per-screen files |
| prototype-evaluator | Design | Runs measurable pass/fail checks and screenshots on prototype directions (OpenCode template) |
| architect | Engineering | Technical design documents — architecture, data models, API contracts |
| implementer | Engineering | Executes tasks from the task list |
| code-reviewer | Engineering | Reviews code changes for security, quality, and performance |
| database-reviewer | Engineering | Reviews schema changes, migrations, and query performance |
| advisor | Any | Silent senior reviewer at checkpoints (OpenCode template; Claude Code uses its built-in advisor tool) |

## Agent Routing Rules

### Route to `butler` when the user:
- Describes a new feature, idea, app concept, or enhancement
- Asks to "plan", "spec out", "design", or "build" something non-trivial
- Wants a fix, enhancement, or full feature at any size — the butler picks the right amount of process
- Says "start a new project" or "I have an idea"
- Wants to resume, re-run, or change the scope of a feature already in `specs/`

### Route to individual agents ONLY when the user:
- Explicitly names an agent ("run the architect agent")
- Wants to re-run a specific phase without the full pipeline
- Is debugging or iterating on a single spec document

### Do NOT use agents for:
- Simple bug fixes, small edits, or one-off questions
- Tasks that can be completed in under 3 steps without architectural decisions

## Pipeline Overview

The butler works from three independent settings. All three are stored in `specs/{feature}/butler-state.md` and can be changed at any time; a change takes effect at the next step boundary.

| Setting | Question it answers | Values |
|---------|--------------------|--------|
| **Level** | How rigorous? | 1 Direct fix · 2 Engineering-only · 3 Full (streamlined) · 4 Full (rigorous) |
| **Scope** | Which stages run? | `requirements` · `design` · `architecture` · `full` · `implement-only` |
| **Autonomy** | How much do you stay involved? | `manual` · `semi` · `auto` |

### Teams and Gates

```
Product Team   → G1 Requirements review
Design Team    → G2 Prototype choice
Engineering    → G3 Architecture choice (only if the architect is needed)
               → implementation (automated loops) → G4 Final review
```

| Autonomy | Behavior |
|----------|----------|
| `manual` | Stops at every gate and between steps |
| `semi` | Runs on its own between gates; stops at G1–G4. You spend your time on the idea, the clarification, and the requirements; design and code are automated |
| `auto` | Never waits at a gate. Writes a gate report and continues, using hard checks plus an independent review. Stops only when a check fails, a loop runs out of rounds, or the reviewer says STOP |

### Loops

- **Goal loops** — prototypes and code are evaluated with objective checks (scripted prototype checks, tests, typecheck, lint) and repeat until the check passes or the round cap is reached
- **Fresh-context review** — a reviewer that did not do the work judges plans, repeated failures, and completion
- **Handoff check** — before a gate, the next team's role reads the upstream document and reports gaps (max 2 rounds)

## Key Files

| File | Purpose |
|------|---------|
| `specs/index.md` | Table of contents for all specs — status, level, phase, documents |
| `specs/{feature}/butler-state.md` | Level, scope, autonomy, team progress, restart counts |
| `specs/{feature}/idea.md` | Immutable record of the user's original request |
| `specs/{feature}/ux-research.md` | UX research output |
| `specs/{feature}/requirements.md` | Requirements with acceptance criteria |
| `specs/{feature}/ui-design.md` | 6-pass UX + visual design spec |
| `specs/{feature}/design-tokens.md` | Design system tokens |
| `specs/{feature}/build-prompts.md` | Build-order prompts for prototyping |
| `prototype/{feature}/` | HTML prototypes (one per screen per state; one folder per direction when several are generated) |
| `specs/{feature}/prototype-eval.md` | Prototype check results (pass/fail per direction) and screenshots in `prototype-eval/` |
| `specs/{feature}/prototype-choice.md` | Which prototype direction was chosen, by whom, and why |
| `specs/{feature}/technical-design.md` | Technical architecture |
| `specs/{feature}/architecture-choice.md` | Which architecture option was chosen, by whom, and why |
| `specs/{feature}/engineering-tasks.md` | Implementation task list; each task ends with a `Verify:` line |
| `specs/{feature}/implementation-scores.md` | Per-task progress notes and verification results, read at the start of each implementer session |
| `specs/{feature}/*-team-review.md` | Team lead (or advisor) review per team |
| `specs/{feature}/gates/*.md` | Gate reports written at each gate |
| `specs/{feature}/*.critique.md` | Handoff-check critiques |
| `~/.yes-my-lord/` | Global knowledge — user prefs, agent lessons, patterns |

## Spec Index

`specs/index.md` is the table of contents for all specs. Any agent can read this one file to find specs and their current state.

When you create a new spec directory or add or complete a spec document, create or update `specs/index.md`:

```md
# Specs Index

| Feature | Description | Status | Level | Phase | Documents |
|---------|-------------|--------|-------|-------|-----------|
| [landing-page](./landing-page/) | SaaS product landing page with hero, pricing, and CTA sections | 🟡 In Progress | 3 | Design | [ux-research](./landing-page/ux-research.md), [requirements](./landing-page/requirements.md) |
| [payment-webhook](./payment-webhook/) | Handle Stripe webhooks for payment events | 🔵 Implementing | 2 | Implementation | [requirements](./payment-webhook/requirements.md), [tasks](./payment-webhook/engineering-tasks.md) |
```

**Description:** one sentence from the user/product perspective, taken from the problem statement or introduction.

**Status values:** 🟡 In Progress · 🟢 Ready (approved, ready to implement) · 🔵 Implementing · ✅ Complete

**Level values:** 1, 2, 3, or 4 (the butler's complexity level)

**Phase values:** Product, Design, Architecture, Implementation, Complete

**Rules:**
- Keep the status and phase columns current
- Link every document that exists for the spec
- If `specs/index.md` does not exist, create it with the header row and backfill every existing spec: list the subdirectories of `specs/`, infer status and phase from which documents are present (for example only `requirements.md` means Product phase; an `engineering-tasks.md` with unchecked items means Implementing), and read each spec's introduction to write the description

## Workflow Principles

### 1. Butler-First
- For any non-trivial feature, start with the butler
- The butler manages levels, scope, gates, restarts, and handoffs
- Never manually chain agents — let the butler orchestrate

### 2. Match Process to the Task
- A small fix does not need specs or design; a new product does
- Pick the level for rigor and the scope for how far to go; ask to change either at any time

### 3. Loops Need Stop Criteria
- Every loop has a measurable stop condition and a round cap
- Fix the lowest-scoring category, re-evaluate, keep or revert — a score must improve to keep a change

### 4. Independent Review
- Plans, repeated failures, and completion are checked by a reviewer with fresh context
- Never let the agent that did the work be the only one to judge it

### 5. Global Learning
- After each feature, lessons are extracted to `~/.yes-my-lord/agents/`
- Agents read past lessons before starting new work
- Patterns that appear across agents are promoted to `~/.yes-my-lord/patterns/`
