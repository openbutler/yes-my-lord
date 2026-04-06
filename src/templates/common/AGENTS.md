# {{projectName}} — Agent Instructions

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Core Principles

1. **Agent-First** — Delegate to specialized agents for domain tasks
2. **Plan Before Execute** — Plan complex features before writing code
3. **Test-Driven** — Write tests before implementation, 80%+ coverage required
4. **Security-First** — Never compromise on security; validate all inputs
5. **Immutability** — Always create new objects, never mutate existing ones

## Available Agents

### Coordinator (Entry Point)

| Agent | Purpose | When to Use |
|-------|---------|-------------|
| **coordinator** | Orchestrates the full pipeline — gossip loops, prototype validation, implementation | **Any non-trivial feature work** |

### Specialized Agents (Spawned by Coordinator)

| Agent | Purpose | Phase |
|-------|---------|-------|
| ux-researcher | Transforms ideas into structured product definitions — personas, use cases, scope | Vision |
| prd-clarifier | Interactive Q&A to refine and clarify PRD through structured questioning | Vision |
| planner | Requirements gathering (EARS format) + task planning from approved designs | Gossip / Architecture |
| ui-designer | 6-pass UX methodology — mental model, IA, affordances, cognitive load, states, flow | Gossip |
| design-system | Design tokens — colors, typography, spacing, component variants | Gossip |
| ux-to-prompts | Converts UX specs into build-order prompts for v0/Figma/Stitch | Prototype |
| prototype-builder | Generates self-contained HTML prototypes with mock data, per-screen files | Prototype |
| architect | Technical design documents — architecture, data models, API contracts | Architecture |
| implementer | Executes tasks from tasks.md — delegates coding, runs reviews | Implementation |
| code-reviewer | Reviews code changes for security, quality, and performance | Implementation |
| database-reviewer | Reviews schema changes, migrations, and query performance | Implementation |

## Agent Routing Rules

### Route to `coordinator` when the user:
- Describes a new feature, idea, app concept, or enhancement
- Asks to "plan", "spec out", "design", or "build" something non-trivial
- Wants the full pipeline: research → design → prototype → architecture → implementation
- Says "start a new project" or "I have an idea"
- Wants agents to discuss/gossip about a feature autonomously

**The coordinator will automatically detect which pipeline to use:**
- **UX Pipeline** (6 phases): For features with UI/UX components (screens, layouts, user-facing interfaces)
- **Traditional Pipeline** (4 phases): For backend/API work, CLI tools, infrastructure, libraries without UI

**You can override the detection:**
- Say "skip UX/design" or "just the spec" → coordinator uses Traditional Pipeline
- Say "this needs UI" or "design this" → coordinator uses UX Pipeline

### Route to individual agents ONLY when the user:
- Explicitly names an agent ("run the architect agent")
- Wants to re-run a specific phase without the full pipeline
- Is debugging or iterating on a single spec document

### Do NOT use agents for:
- Simple bug fixes, small edits, or one-off questions
- Tasks that can be completed in under 3 steps without architectural decisions

## Pipeline Overview

Two pipelines are available. The coordinator automatically routes based on the feature type:

### UX Pipeline (for UI/UX features)

Use this for features with screens, layouts, visual components, or user-facing UI.

```
Phase 1: VISION (human interactive)
  coordinator → ux-researcher → prd-clarifier → planner (STORIES) → human approves

Phase 2: GOSSIP (autonomous — agents critique each other, delegate visual work to Kimi)
  coordinator → ui-designer → design-system → planner (FULL REQUIREMENTS)
  → critique loop until consensus (max 3 rounds)

Phase 3: PROTOTYPE (autonomous generation + human review)
  coordinator → design-system (refine) → ux-to-prompts → prototype-builder (via Kimi)
  → Karpathy improvement loop (automated eval, max 5 rounds)
  → human reviews in browser for taste/feel

Phase 4: ARCHITECTURE (autonomous + human gate)
  coordinator → architect → planner (TASKS)
  → human validates technical design

Phase 5: IMPLEMENTATION (fully autonomous)
  coordinator → implementer (per task, via Kimi) → code-reviewer
  → Karpathy loop (tests/typecheck/lint, max 3 rounds per task)

Phase 6: LESSONS (automatic)
  coordinator → extracts lessons to ~/.yes-my-lord/agents/
```

### Traditional Pipeline (for non-UI features)

Use this for backend features, APIs, CLI tools, infrastructure, and libraries without UI components.

```
Phase T1: REQUIREMENTS (human interactive)
  coordinator → planner (writes requirements.md directly)
  → human approves

Phase T2: ARCHITECTURE (autonomous + human gate)
  coordinator → architect → planner critiques once
  → human approves design

Phase T3: TASKS (human interactive)
  coordinator → planner (TASKS mode)
  → human approves tasks

Phase T4: IMPLEMENTATION (fully autonomous)
  coordinator → implementer (Karpathy improvement loop)

Phase T5: LESSONS (automatic)
  coordinator → extracts lessons to ~/.yes-my-lord/agents/
```

## Key Files

| File | Purpose |
|------|---------|
| `specs/index.md` | Table of contents for all specs — includes pipeline type (UX or Traditional) |
| `specs/{feature}/ux-research.md` | UX research output (UX Pipeline only) |
| `specs/{feature}/user-stories.md` | User stories + scenarios (UX Pipeline only) |
| `specs/{feature}/requirements.md` | Full requirements with EARS criteria (both pipelines) |
| `specs/{feature}/ui-design.md` | 6-pass UX + visual design spec (UX Pipeline only) |
| `specs/{feature}/design-tokens.md` | Design system tokens (UX Pipeline only) |
| `specs/{feature}/design.md` | Technical architecture (both pipelines) |
| `specs/{feature}/tasks.md` | Implementation task list (both pipelines) |
| `specs/{feature}/gossip-state.md` | Gossip loop tracking (UX Pipeline only) |
| `specs/{feature}/*.critique.md` | Agent critiques of each other's work |
| `prototype/{feature}/` | HTML prototype files — UX Pipeline only (one per screen per state) |
| `~/.yes-my-lord/` | Global knowledge — user prefs, agent lessons, patterns |

## Workflow Principles

### 1. Coordinator-First
- For any non-trivial feature, always start with the coordinator
- The coordinator manages the pipeline, gossip loops, and handoffs
- Never manually chain agents — let the coordinator orchestrate

### 2. Gossip Loop (Agents Critique Each Other)
- After initial spec generation, agents review upstream work
- Critiques are written to `{doc}.critique.md` files
- Coordinator reads verdicts (ACCEPT/REVISE) and decides next step
- Max 3 rounds — if not converged, human reviews

### 3. Karpathy Improvement Loop
- Prototypes and code are evaluated with objective metrics
- Fix lowest-scoring category, re-evaluate, keep or revert
- Prevents regressions — score must improve to keep changes

### 4. Global Learning
- After each project, lessons extracted to `~/.yes-my-lord/agents/`
- Agents read past lessons before starting new projects
- Patterns that appear across agents promoted to `~/.yes-my-lord/patterns/`
