---
inclusion: manual
---

# Memory Resource Infrastructure

Set up Bedrock AgentCore Memory with Pulumi in SST.

## Complete Setup

### 1. IAM Role for Memory Strategies

Required for custom memory strategies that invoke Bedrock models:

```typescript
import * as aws from "@pulumi/aws"

const assumeRole = aws.iam.getPolicyDocument({
  statements: [{
    effect: "Allow",
    actions: ["sts:AssumeRole"],
    principals: [{
      type: "Service",
      identifiers: ["bedrock-agentcore.amazonaws.com"],
    }],
  }],
})

const memoryRole = new aws.iam.Role("bedrockMemoryRole", {
  name: `${$app.name}_${$app.stage}_bedrock_memory_role`.replace(/-/g, "_"),
  assumeRolePolicy: assumeRole.then((doc) => doc.json),
})

// Attach AWS managed policy for Bedrock model inference
const memoryRolePolicyAttachment = new aws.iam.RolePolicyAttachment(
  "bedrockMemoryRolePolicyAttachment",
  {
    role: memoryRole.name,
    policyArn: "arn:aws:iam::aws:policy/AmazonBedrockAgentCoreMemoryBedrockModelInferenceExecutionRolePolicy",
  }
)
```

### 2. Memory Resource

```typescript
export const bedrockMemory = new aws.bedrock.AgentcoreMemory(
  "AppMemory",
  {
    name: `${$app.name}_${$app.stage}_app_memory`.replace(/-/g, "_"),
    description: "Memory for context-aware agents",
    eventExpiryDuration: 30, // Events expire after 30 days (max 365)
    memoryExecutionRoleArn: memoryRole.arn,
  },
  {
    dependsOn: [memoryRolePolicyAttachment],
  }
)
```

### 3. SST Linkable Wrapper

```typescript
sst.Linkable.wrap(aws.bedrock.AgentcoreMemory, (memory) => ({
  properties: {
    memoryArn: memory.memoryArn,
    memoryId: memory.memoryId,
    region: process.env.AWS_REGION || "eu-west-1",
  },
  include: [
    sst.aws.permission({
      actions: [
        "bedrock-memory:GetMemory",
        "bedrock-memory:CreateEvent",
        "bedrock-memory:ListEvents",
        "bedrock-memory:GetEvent",
        "bedrock-memory:RetrieveMemoryRecords",
        "bedrock-memory:CreateMemoryRecord",
        "bedrock-memory:UpdateMemoryRecord",
        "bedrock-memory:DeleteMemoryRecord",
      ],
      resources: [memory.memoryArn],
    }),
  ],
}))
```

### 4. Link to Functions

```typescript
import { bedrockMemory } from "./memory"

const api = new sst.aws.Function("Api", {
  handler: "./packages/functions/src/api.handler",
  link: [bedrockMemory],
})
```

## Configuration Options

### Event Expiry Duration

How long raw events are retained (1-365 days):

```typescript
eventExpiryDuration: 30,  // 30 days for support chats
eventExpiryDuration: 365, // 1 year for important records
eventExpiryDuration: 7,   // 1 week for temporary sessions
```

### Customer Managed KMS Key (Optional)

For enhanced security:

```typescript
export const bedrockMemory = new aws.bedrock.AgentcoreMemory("AppMemory", {
  name: `${$app.name}_${$app.stage}_memory`.replace(/-/g, "_"),
  description: "Memory with custom encryption",
  eventExpiryDuration: 30,
  memoryExecutionRoleArn: memoryRole.arn,
  encryptionKeyArn: "arn:aws:kms:us-east-1:123456789012:key/abcd1234-...",
})
```

## Naming Convention

Memory names must use underscores (no hyphens):

```typescript
name: `${$app.name}_${$app.stage}_memory_name`.replace(/-/g, "_")
```

## Outputs

```typescript
export const outputs = {
  memoryArn: bedrockMemory.memoryArn,
  memoryId: bedrockMemory.memoryId,
}
```

## Access in Function Code

```typescript
import { Resource } from "sst"

const memoryId = Resource.AppMemory.memoryId
const memoryArn = Resource.AppMemory.memoryArn
const region = Resource.AppMemory.region
```
