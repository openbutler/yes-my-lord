# {{projectName}} — Agent Instructions

## Workflow Orchestration

### 1. Plan First
- Enter plan mode for any non-trivial task (3+ steps or architectural decisions)
- If something goes sideways, STOP and re-plan immediately
- Write detailed specs upfront to reduce ambiguity
- Use plan mode for verification steps, not just building

### 2. Subagent Strategy
- Use subagents to keep the main context window clean
- Offload research, exploration, and parallel analysis to subagents
- One task per subagent for focused execution

### 3. Self-Improvement Loop
- After any correction from the user: update `tasks/lessons.md`
- Write rules that prevent the same mistake twice
- Review lessons at session start

### 4. Verify Before Done
- Never mark a task complete without proving it works
- Run tests, check logs, demonstrate correctness
- Ask: "Would a senior engineer approve this?"

### 5. Demand Elegance (Balanced)
- For non-trivial changes: pause and consider a cleaner approach
- Skip this for simple, obvious fixes
- Challenge your own work before presenting it

### 6. Autonomous Problem Solving
- When given a bug: just fix it
- Point at logs, errors, failing tests — then resolve them
- Minimize context switching for the user

## Task Management

1. **Plan**: Write plan to `tasks/todo.md` with checkable items
2. **Confirm**: Check in before starting implementation
3. **Track**: Mark items complete as you go
4. **Explain**: High-level summary at each step
5. **Document**: Add review section to `tasks/todo.md`
6. **Learn**: Update `tasks/lessons.md` after corrections

## Core Principles

- **Simplicity First**: Make every change as simple as possible. Minimal code impact.
- **No Shortcuts**: Find root causes. No temporary fixes. Senior developer standards.
- **Minimal Blast Radius**: Changes touch only what's necessary. Avoid introducing bugs.
- **Prove It Works**: Tests, logs, or demonstrations before marking done.
