# {{projectName}} — Agent Instructions

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Core Principles

1. **Agent-First** — Delegate to specialized agents for domain tasks
2. **Plan Before Execute** — Plan complex features before writing code
3. **Test-Driven** — Write tests before implementation for backend and business logic, 80%+ coverage on that code; frontend gets a few behavior tests at the screen or user-flow level (not one test file per component) and a visual check instead of a coverage target
4. **Security-First** — Never compromise on security; validate all inputs. Never print or paste credentials into the session, in a command or in a prompt to another agent: credential files (`~/.docker/config.json`, `~/.azure/`, `~/.kube/config`, `.env`, private keys) and token values (`--query accessToken`, `cat` of a secret). To diagnose authentication, check that the file exists or use the tool's own status command (`docker info`, `az account show`). If a credential does appear, say so at once and tell the human which one to rotate
5. **Immutability** — Always create new objects, never mutate existing ones

## Available Agents

### Butler (Entry Point)

| Agent      | Purpose                                                                                                                            | When to Use                      |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| **butler** | Orchestrates the team-based pipeline. Picks the complexity level, scope and autonomy mode, runs the teams, and handles human gates | **Any non-trivial feature work** |

### Team Leads (Spawned by Butler)

| Agent               | Team        | Purpose                                            |
| ------------------- | ----------- | -------------------------------------------------- |
| product-planner     | Product     | Runs the Product Team, writes `requirements.md`    |
| design-planner      | Design      | Plans design tasks and reviews design deliverables |
| engineering-planner | Engineering | Plans technical design and implementation tasks    |

### Specialized Agents (Spawned by Butler or a Team Lead)

| Agent               | Team        | Purpose                                                                                                                                                                                                 |
| ------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ux-researcher       | Product     | Transforms ideas into structured product definitions — users, use cases, scope                                                                                                                          |
| prd-clarifier       | Product     | Product clarification questions in structured rounds                                                                                                                                                    |
| product-strategist  | Product     | Answers product clarification questions as the product owner                                                                                                                                            |
| inspiration-scout   | Design      | Gathers visual references (your own, saved taste, the best-known design it knows; no crawling or screenshots) into `inspiration.md` and proposes one reference cluster per direction                    |
| ui-designer         | Design      | 6-pass UX methodology, then visual specifications                                                                                                                                                       |
| design-system       | Design      | Design tokens — colors, typography, spacing, component variants                                                                                                                                         |
| ux-to-prompts       | Design      | Converts UX specs into build-order prompts for v0/Figma/Stitch                                                                                                                                          |
| prototype-builder   | Design      | HTML prototypes: a black-and-white wireframe per structure (WIREFRAME mode), a styled one-page board per direction (BOARD mode), then the full per-screen prototype of the chosen direction (FULL mode) |
| prototype-evaluator | Design      | Runs measurable pass/fail checks and screenshots on wireframes, boards and prototypes (OpenCode template)                                                                                               |
| architect           | Engineering | Technical design documents — architecture, data models, API contracts                                                                                                                                   |
| implementer         | Engineering | Executes tasks from the task list                                                                                                                                                                       |
| code-reviewer       | Engineering | Reviews code changes for security, quality, and performance                                                                                                                                             |
| database-reviewer   | Engineering | Reviews schema changes, migrations, and query performance                                                                                                                                               |
| advisor             | Any         | Silent senior reviewer at checkpoints (OpenCode template; Claude Code uses its built-in advisor tool)                                                                                                   |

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

The butler works from three independent settings (plus secondary ones such as Views, Clarification and Threat model). All are stored in `specs/{feature}/butler-state.md` and can be changed at any time; a change takes effect at the next step boundary. You never have to type the codes: describe what you want in plain words and the butler confirms the inferred settings with a short multiple-choice question before starting. In conversation it uses the human names (reviews are "Requirements review", "Direction choice", "Prototype review", "Architecture choice", "Final review"); the codes below are for files and tables.

| Setting           | Question it answers                              | Values                                                                                                                                                                                                                                                                                                 |
| ----------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Level**         | How rigorous?                                    | 1 Direct change · 2 Engineering-only · 3 Full (streamlined) · 4 Full (rigorous)                                                                                                                                                                                                                           |
| **Scope**         | Which stages run?                                | `requirements` (requirements only) · `ideate` (pick a visual direction, then stop) · `design` (design it) · `architecture` · `full` (build it) · `implement-only`                                                                                                                                      |
| **Autonomy**      | How much do you stay involved?                   | `manual` (stop at every step) · `semi` (stop at each review) · `auto` (run on its own)                                                                                                                                                                                                                 |
| **Design models** | Which models design the visual directions?       | one `provider/model` per direction, one per lab, 2–5 (default: recommended mix; changeable by saying so)                                                                                                                                                                                               |
| **Formats**       | Which screen formats are designed and checked?   | `both` (desktop and phone, default) · `desktop` · `phone`                                                                                                                                                                                                                                              |
| **Inspiration**   | What do the visual directions start from?        | your own references (sites, products, design languages like Apple or Notion, genres, anti-references) or `none` (the scout names well-known references from knowledge; saved taste in `~/.yes-my-lord/user/preferences.md` is always used); "more like {X}" at the direction choice redoes a direction |
| **Views**         | How are human touchpoints shown?                 | `html` (one disposable HTML page per gate or clarification round, with a copy-as-markdown export) · `text`                                                                                                                                                                                             |
| **Clarification** | Who answers the product clarification questions? | `auto` (product-strategist) · `hybrid` (strategist drafts, you confirm or edit) · `manual` (you answer)                                                                                                                                                                                                |
| **Threat model**  | How hard do reviews push hardening?              | `internal` (default; size caps and hostile-input limits are MEDIUM findings) · `public` (they are HIGH). Logic bugs keep their severity either way                                                                                                                                                     |

### Human touchpoints

Markdown is the record; HTML is the view. In `manual`/`semi` with `Views: html`, each human touchpoint renders the relevant markdown into `specs/{feature}/views/*.html` (`html-view` skill), the butler gives you the path, you open it (OpenCode web/desktop renders it in a panel; from the TUI open it in a browser), and you paste the page's export back into the chat. The butler writes the export to the markdown file it names and records the discrete decision with the question tool. Say "text only" to turn views off.

### Teams and Gates

```
Product Team   → G1 Requirements review
Design Team    → UX passes → black-and-white wireframes (5–6 layouts) → G2s Structure choice
               → style boards (2–5 static pages on the chosen layout, one per design model) → G2a Direction choice
               → visual spec, tokens, prompts, one full prototype → G2 Prototype review
Engineering    → G3 Architecture choice (only if the architect is needed)
               → implementation (automated loops) → G4 Final review
```

**Structure, then style:** before any full prototype, the Design Team first renders 5–6 structurally different layouts as black-and-white wireframes (`prototype/{feature}/structure-{x}/wireframe.html`; one designer, checked against a divergence matrix) and you pick one at G2s (Structure choice). It then renders that layout in each candidate style as one static HTML page (`prototype/{feature}/direction-{x}/board.html`: up to 4 key screens, default state, no JavaScript, its own palette). Each direction is designed and built by a different model (you choose them at kickoff; one per lab, up to 5, default a recommended mix), because rewording a prompt barely changes a model's design. You pick one at G2a; only that direction gets the visual spec, tokens, and the full multi-screen prototype. This keeps the look-and-feel decision cheap and early.

| Autonomy | Behavior                                                                                                                                                                                                                                                                           |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `manual` | Stop at every step: every review and between steps                                                                                                                                                                                                                                 |
| `semi`   | Stop at each review (Requirements, Structure choice, Direction choice, Prototype, Architecture, Final); runs on its own in between. You spend your time on the idea, the clarification, the requirements, and picking a visual direction; the rest of design and code is automated |
| `auto`   | Run on its own: never waits at a review. Writes a gate report and continues, using hard checks plus an independent review. Stops only when a check fails, a loop runs out of rounds, or the reviewer says STOP                                                                     |

### Loops

- **Goal loops** — prototypes and code are evaluated with objective checks (scripted prototype checks, tests, typecheck, lint) and repeat until the check passes or the round cap is reached
- **Fresh-context review** — a reviewer that did not do the work judges plans, repeated failures, and completion
- **Handoff check** — before a gate, the next team's role reads the upstream document and reports gaps (1 round at Level 3, max 2 at Level 4)

## Key Files

| File                                                | Purpose                                                                                                                                                                                        |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `specs/index.md`                                    | Table of contents for all specs — status, level, phase, documents                                                                                                                              |
| `specs/{feature}/butler-state.md`                   | Level, scope, autonomy, team progress, restart counts                                                                                                                                          |
| `specs/{feature}/idea.md`                           | Immutable record of the user's original request                                                                                                                                                |
| `specs/{feature}/ux-research.md`                    | UX research output                                                                                                                                                                             |
| `specs/{feature}/requirements.md`                   | Requirements with acceptance criteria                                                                                                                                                          |
| `specs/{feature}/ui-design.md`                      | 6-pass UX + visual design spec                                                                                                                                                                 |
| `specs/{feature}/design-tokens.md`                  | Design system tokens                                                                                                                                                                           |
| `specs/{feature}/build-prompts.md`                  | Build-order prompts for prototyping                                                                                                                                                            |
| `specs/{feature}/inspiration.md`                    | Visual references for the directions: kind, origin (human, preferences, scout), what to borrow, what to avoid, one cluster per direction                                                       |
| `specs/{feature}/structure-briefs/structure-{x}.md` | Short brief for one candidate layout (archetype, section order, navigation, density); input to its wireframe                                                                                   |
| `prototype/{feature}/structure-{x}/wireframe.html`  | One black-and-white static page per candidate layout (no colour, no JS) for the G2s choice; `structure.md` beside it                                                                           |
| `specs/{feature}/structure-choice.md`               | Which layout was chosen at G2s, by whom, and why                                                                                                                                               |
| `specs/{feature}/direction-briefs/direction-{x}.md` | Frozen style brief for one board (intent, style spec with seed tokens), written by that direction's design model; `shared-screens.md` holds the key screens, copy and frame plan common to all |
| `prototype/{feature}/direction-{x}/board.html`      | One static page per candidate direction (key screens, no JS) for the G2a choice; `direction.md` beside it                                                                                      |
| `prototype/{feature}/direction-{x}/`                | Full HTML prototype of the chosen direction (one file per screen per state, `shared/`, `index.html`)                                                                                           |
| `specs/{feature}/prototype-eval.md`                 | Prototype check results (board round, then full-prototype rounds) and screenshots in `prototype-eval/`                                                                                         |
| `specs/{feature}/prototype-choice.md`               | Which direction was chosen at G2a, by whom, and why                                                                                                                                            |
| `specs/{feature}/technical-design.md`               | Technical architecture                                                                                                                                                                         |
| `specs/{feature}/architecture-choice.md`            | Which architecture option was chosen, by whom, and why                                                                                                                                         |
| `specs/{feature}/engineering-tasks.md`              | Implementation task list; each task ends with a `Verify:` line                                                                                                                                 |
| `specs/{feature}/implementation-scores.md`          | Per-task progress notes and verification results, read at the start of each implementer session                                                                                                |
| `specs/{feature}/*-team-review.md`                  | Team lead (or advisor) review per team                                                                                                                                                         |
| `specs/{feature}/gates/*.md`                        | Gate reports written at each gate, with the human's review block when a view export was ingested                                                                                               |
| `specs/{feature}/views/*.html`                      | Disposable HTML views for human touchpoints (clarification rounds, G1–G4), rendered from markdown by the `html-view` skill; never read by agents, safe to delete                               |
| `specs/{feature}/*.critique.md`                     | Handoff-check critiques                                                                                                                                                                        |
| `~/.yes-my-lord/`                                   | Global knowledge — user prefs, agent lessons, patterns                                                                                                                                         |

## Spec Index

`specs/index.md` is the table of contents for all specs. Any agent can read this one file to find specs and their current state.

When you create a new spec directory or add or complete a spec document, create or update `specs/index.md`:

```md
# Specs Index

| Feature                               | Description                                                    | Status          | Level | Phase          | Documents                                                                                          |
| ------------------------------------- | -------------------------------------------------------------- | --------------- | ----- | -------------- | -------------------------------------------------------------------------------------------------- |
| [landing-page](./landing-page/)       | SaaS product landing page with hero, pricing, and CTA sections | 🟡 In Progress  | 3     | Design         | [ux-research](./landing-page/ux-research.md), [requirements](./landing-page/requirements.md)       |
| [payment-webhook](./payment-webhook/) | Handle Stripe webhooks for payment events                      | 🔵 Implementing | 2     | Implementation | [requirements](./payment-webhook/requirements.md), [tasks](./payment-webhook/engineering-tasks.md) |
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
