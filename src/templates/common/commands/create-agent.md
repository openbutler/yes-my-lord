---
description: Create a new agent with IDE-specific headers and common body content following SEBASTIAN patterns
model: github-copilot/claude-opus-4.6
subtask: true
---

# 🤵 Create Agent Command

> **TL;DR:**  
> Scaffolds new agents for the spec-driven pipeline by generating IDE-specific headers and common body content.

## ✨ VERSION
**1.0.0**

## 🧠 CONTEXT
Agents in the YML scaffold system require:
1. **Common body** — Full instructions in `src/templates/common/agents/{name}.md`
2. **IDE headers** — Frontmatter for each supported IDE (Claude, OpenCode)

This command ensures consistent agent creation following SEBASTIAN patterns and clean architecture principles.

## 📋 REQUIREMENTS
- Agent name in kebab-case (e.g., "api-validator")
- Clear purpose and pipeline phase assignment
- Proper frontmatter for each IDE template
- No duplication with existing agents
- Follow clean architecture dependency rules

## 🏗️ AGENT STRUCTURE

### File Generation Pattern

When creating a new agent, this command generates:

```
src/templates/
├── common/agents/{agent-name}.md     # Full agent body (instructions)
├── claude/agents/{agent-name}.md     # Claude frontmatter header
└── opencode/agents/{agent-name}.md   # OpenCode frontmatter header
```

### Frontmatter Formats

**Claude Header:**
```yaml
---
name: {agent-name}
description: {one-line description}
model: {opus|sonnet|haiku}
tools: {comma-separated tools}
---
```

**OpenCode Header:**
```yaml
---
description: {one-line description}
mode: {primary|secondary}
model: {model-identifier}
---
```

## 🔄 CREATION PROCESS

### Step 1: Gather Specifications

Prompt for required information:
- **Name** — Kebab-case identifier (e.g., "security-auditor")
- **Purpose** — What does this agent produce? When is it used?
- **Phase** — Vision | Gossip | Prototype | Architecture | Implementation
- **Model** — Which model should run this agent?
- **Tools** — Required tool permissions (Read, Write, Bash, etc.)
- **Mode** (OpenCode) — primary or secondary

### Step 2: Validate Against Existing Agents

Check `src/templates/common/agents/` for duplicates:
- coordinator
- ux-researcher
- prd-clarifier
- planner
- ui-designer
- design-system
- ux-to-prompts
- prototype-builder
- architect
- implementer
- code-reviewer
- database-reviewer
- butler
- explore

**REJECT** if functionality overlaps with existing agents.

### Step 3: Generate Files

#### File 1: Common Agent Body
**Path:** `src/templates/common/agents/{agent-name}.md`

Template structure following SEBASTIAN conventions:

```markdown
# {PascalCaseAgentName} Agent

> **TL;DR:**  
> One-line summary of what this agent does.

## ✨ VERSION
**1.0.0**

## 🧠 OVERVIEW
Why this agent exists, what problem it solves, when to use it.

## 📋 REQUIREMENTS
- Specific requirement 1
- Specific requirement 2
- Specific requirement 3

## ⚠️ CRITICAL RULES
- Rule 1
- Rule 2
- Rule 3

## 🔄 PROCESS

### Step 1: [Action Name]

Detailed instructions...

### Step 2: [Action Name]

More detailed instructions...

## 📝 OUTPUT

What files does this agent produce?

## 📝 VERSION HISTORY
| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0.0 | YYYY-MM-DD | {AgentName} | Initial agent definition |
```

#### File 2: Claude Header
**Path:** `src/templates/claude/agents/{agent-name}.md`

```yaml
---
name: {agent-name}
description: {actionable description}
model: {model}
tools: {tools}
---
```

#### File 3: OpenCode Header  
**Path:** `src/templates/opencode/agents/{agent-name}.md`

```yaml
---
description: {actionable description}
mode: {mode}
model: {model}
---
```

### Step 4: Registration (Optional)

If requested, update:
- `AGENTS.md` — Add to agent routing table
- `opencode.jsonc` — Add agent configuration

## ✅ EXAMPLES

### Example: API Validator Agent

**Common Body:**
```markdown
# API Validator Agent

> **TL;DR:**  
> Validates API endpoints against OpenAPI specifications and requirements.

## ✨ VERSION
**1.0.0**

## 🧠 CONTEXT
Ensures API implementations match their specifications before deployment.

## 📋 REQUIREMENTS
- Read design.md for API specification
- Read requirements.md for acceptance criteria
- Validate each endpoint implementation
- Report findings without modifying code

## 🔄 PROCESS

### Step 1: Read Specifications

Read `specs/{feature}/design.md` and `specs/{feature}/requirements.md`.

### Step 2: Validate Endpoints

For each endpoint in the spec:
- Check URL and method match
- Verify request/response schemas
- Confirm error handling

### Step 3: Write Report

Produce `specs/{feature}/api-validation.md` with findings.

## 📝 OUTPUT

`specs/{feature}/api-validation.md` containing:
- Validation summary
- Per-endpoint compliance
- Missing endpoints
- Suggested fixes

## ⚠️ CRITICAL RULES
- ALWAYS check both design.md AND requirements.md
- NEVER modify code — only report
- Use specific line references

## 📝 VERSION HISTORY
| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0.0 | YYYY-MM-DD | API Validator | Initial agent definition |
```

**Claude Header:**
```yaml
---
name: api-validator
description: Validates API endpoints against OpenAPI specifications and requirements
model: sonnet
tools: Read, Write, Grep, Bash
---
```

**OpenCode Header:**
```yaml
---
description: Validates API endpoints against OpenAPI specifications and requirements
mode: secondary
model: github-copilot/claude-sonnet-4.5
---
```

## 🛠️ IMPLEMENTATION CHECKLIST

- [ ] Common body created at `src/templates/common/agents/{name}.md`
- [ ] Claude header created at `src/templates/claude/agents/{name}.md`
- [ ] OpenCode header created at `src/templates/opencode/agents/{name}.md`
- [ ] No duplicate functionality with existing agents
- [ ] Follows SEBASTIAN formatting conventions
- [ ] AGENTS.md updated (if requested)
- [ ] opencode.jsonc updated (if requested)

## 📝 VERSION HISTORY

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0.0 | 2025-04-06 | Create Agent | Initial command definition |
