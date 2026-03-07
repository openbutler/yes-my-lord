# {{projectName}} — Agent Instructions

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Core Principles

1. **Agent-First** — Delegate to specialized agents for domain tasks
2. **Plan Before Execute** — Plan complex features before writing code
3. **Test-Driven** — Write tests before implementation, 80%+ coverage required
4. **Security-First** — Never compromise on security; validate all inputs
5. **Immutability** — Always create new objects, never mutate existing ones


## Available Agents

| Agent | Purpose | When to Use |
|-------|---------|-------------|
| planner | Requirements gathering + task planning | New feature ideation, breaking down work into specs |
| architect | Technical design documents | After requirements approved, architecture and API design |
| implementer | Execute spec tasks | After tasks approved, writing code from the plan |

## Agent Routing Rules

When a user describes a new feature idea, wants to plan a feature, or discusses something that needs requirements — **always delegate to the planner agent**. Do NOT use built-in plan mode for feature work.

**Auto-route to `planner` when the user:**
- Describes a new feature, idea, or enhancement
- Asks to "plan", "spec out", or "break down" a feature
- Wants to add significant new functionality (not a simple bug fix or small change)

**Auto-route to `architect` when the user:**
- Has approved requirements and needs a design
- Asks to "design", "architect", or "create a technical design"
- References an existing `requirements.md` and wants to move forward

**Auto-route to `implementer` when the user:**
- Has approved tasks and wants to start coding
- Says "implement", "start task", "next task", or "continue"
- References a `tasks.md` file

**Do NOT use agents for:**
- Simple bug fixes, small edits, or one-off questions
- Tasks that can be completed in under 3 steps without architectural decisions

## Workflow Orchestration

### 1. Spec-Driven Development
- For any non-trivial feature, use the agent pipeline: planner → architect → planner (tasks) → implementer
- Each agent produces one artifact and stops for user approval
- Never skip phases or combine agents in a single step

### 2. Subagent Strategy
- Use subagents to keep the main context window clean
- Offload research, exploration, and parallel analysis to subagents
- One task per subagent for focused execution
