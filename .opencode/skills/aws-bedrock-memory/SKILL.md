---
name: bedrock-memory
description: Builds context-aware AI agents with persistent memory using AWS Bedrock AgentCore Memory. Use when implementing short-term conversation storage, setting up long-term memory extraction, configuring memory strategies, or organizing memory with namespaces. Key capabilities - short-term working memory for sessions, long-term intelligent memory for insights and preferences, memory strategies (semantic, summary, user preferences), hierarchical namespaces for access control.
---

# Bedrock AgentCore Memory

## Overview

Build context-aware AI agents with persistent memory using AWS Bedrock AgentCore Memory. Supports short-term working memory (conversation context) and long-term intelligent memory (preferences, facts, summaries).

**Tech Stack**: Pulumi AWS, SST, Bedrock AgentCore Memory

## Quick references

- [memory-resource.md](references/memory-resource.md) - Infrastructure setup with Pulumi
- [short-term-memory.md](references/short-term-memory.md) - Events, sessions, and conversation storage
- [long-term-memory.md](references/long-term-memory.md) - Memory strategies and extraction
- [sdk-usage.md](references/sdk-usage.md) - Python/TypeScript SDK patterns

## File Location

Infrastructure: `infra/memory.ts`

## Quick Start - Infrastructure

```typescript
import * as aws from "@pulumi/aws"

// IAM Role for memory strategies
const memoryRole = new aws.iam.Role("bedrockMemoryRole", {
  name: `${$app.name}_${$app.stage}_memory_role`.replace(/-/g, "_"),
  assumeRolePolicy: JSON.stringify({
    Version: "2012-10-17",
    Statement: [{
      Effect: "Allow",
      Action: "sts:AssumeRole",
      Principal: { Service: "bedrock-agentcore.amazonaws.com" }
    }]
  })
})

// Attach managed policy
new aws.iam.RolePolicyAttachment("memoryRolePolicy", {
  role: memoryRole.name,
  policyArn: "arn:aws:iam::aws:policy/AmazonBedrockAgentCoreMemoryBedrockModelInferenceExecutionRolePolicy"
})

// Memory Resource
export const memory = new aws.bedrock.AgentcoreMemory("AppMemory", {
  name: `${$app.name}_${$app.stage}_memory`.replace(/-/g, "_"),
  description: "Memory for context-aware agents",
  eventExpiryDuration: 30, // Days to retain events
  memoryExecutionRoleArn: memoryRole.arn,
})
```

## Quick Start - SDK Usage

```python
import boto3

client = boto3.client('bedrock-agentcore-memory')

# Store a conversation event
client.create_event(
    memoryId="mem-123",
    actorId="user-456",
    sessionId="session-789",
    eventTimestamp=int(time.time() * 1000),
    payload=[{
        "conversational": {
            "content": {"text": "I prefer detailed explanations"},
            "role": "USER"
        }
    }]
)

# Retrieve memories
memories = client.retrieve_memory_records(
    memoryId="mem-123",
    namespace="user-456/preferences",
    searchCriteria={
        "searchQuery": "user preferences",
        "topK": 5
    }
)
```

## Memory Types

| Type | Purpose | Retention |
|------|---------|-----------|
| Short-term | Raw conversation events | Configurable (up to 365 days) |
| Long-term | Extracted insights/preferences | Persistent |

## Memory Strategies

| Strategy | Extracts | Example |
|----------|----------|---------|
| Semantic | Facts and knowledge | "Company has 500 employees" |
| Summary | Conversation summaries | "Discussed pricing and timeline" |
| User Preferences | Choices and styles | "Prefers Python over JavaScript" |
| Custom | Domain-specific | Your custom extraction logic |

---

**License:** MIT
