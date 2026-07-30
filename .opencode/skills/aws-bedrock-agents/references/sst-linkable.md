---
inclusion: manual
---

# SST Linkable Integration

Wrap Pulumi Bedrock AgentCore resources for SST resource linking.

## Why Linkable?

SST's `link` feature automatically:
- Grants IAM permissions to invoke the agent
- Injects agent ARN as environment variable
- Manages dependencies

## Wrapping AgentcoreAgentRuntime

```typescript
sst.Linkable.wrap(aws.bedrock.AgentcoreAgentRuntime, (agent) => ({
  properties: {
    arn: agent.agentRuntimeArn,
    region: process.env.AWS_REGION || "eu-west-1",
  },
  include: [
    sst.aws.permission({
      actions: ["bedrock-agentcore:InvokeAgentRuntime"],
      resources: [agent.agentRuntimeArn],
    }),
  ],
}))
```

## Using Linked Agents

### In SST Function

```typescript
import { orchestratorAgent } from "./agents"

const api = new sst.aws.Function("Api", {
  handler: "./packages/functions/src/api.handler",
  link: [orchestratorAgent],
})
```

### In Function Code

```typescript
import { Resource } from "sst"

// Access linked agent properties
const agentArn = Resource.OrchestratorAgent.arn
const region = Resource.OrchestratorAgent.region
```

## Multiple Agent Links

Link multiple agents to a function:

```typescript
import { 
  orchestratorAgent, 
  invoiceAgent, 
  dealAgent 
} from "./agents"

const api = new sst.aws.Function("Api", {
  handler: "./packages/functions/src/api.handler",
  link: [orchestratorAgent, invoiceAgent, dealAgent],
})
```

Access in code:
```typescript
import { Resource } from "sst"

const orchestratorArn = Resource.OrchestratorAgent.arn
const invoiceArn = Resource.InvoiceAgent.arn
const dealArn = Resource.DealAgent.arn
```

## Custom Linkable Properties

Add custom properties beyond ARN:

```typescript
sst.Linkable.wrap(aws.bedrock.AgentcoreAgentRuntime, (agent) => ({
  properties: {
    arn: agent.agentRuntimeArn,
    region: process.env.AWS_REGION || "eu-west-1",
    name: agent.agentRuntimeName,
    // Add any custom properties
  },
  include: [
    sst.aws.permission({
      actions: ["bedrock-agentcore:InvokeAgentRuntime"],
      resources: [agent.agentRuntimeArn],
    }),
  ],
}))
```

## Linkable with Additional Permissions

If agent needs extra permissions (e.g., S3 access):

```typescript
sst.Linkable.wrap(aws.bedrock.AgentcoreAgentRuntime, (agent) => ({
  properties: {
    arn: agent.agentRuntimeArn,
    region: process.env.AWS_REGION || "eu-west-1",
  },
  include: [
    sst.aws.permission({
      actions: ["bedrock-agentcore:InvokeAgentRuntime"],
      resources: [agent.agentRuntimeArn],
    }),
    sst.aws.permission({
      actions: ["s3:GetObject", "s3:PutObject"],
      resources: ["arn:aws:s3:::my-bucket/*"],
    }),
  ],
}))
```

## Complete Example

```typescript
// infra/agents.ts
import * as aws from "@pulumi/aws"

// Define agent
export const orchestratorAgent = new aws.bedrock.AgentcoreAgentRuntime(
  "OrchestratorAgent",
  {
    agentRuntimeName: `${$app.name}_${$app.stage}_orchestrator`.replace(/-/g, "_"),
    roleArn: agentRole.arn,
    // ...
  }
)

// Make it linkable
sst.Linkable.wrap(aws.bedrock.AgentcoreAgentRuntime, (agent) => ({
  properties: {
    arn: agent.agentRuntimeArn,
    region: process.env.AWS_REGION || "eu-west-1",
  },
  include: [
    sst.aws.permission({
      actions: ["bedrock-agentcore:InvokeAgentRuntime"],
      resources: [agent.agentRuntimeArn],
    }),
  ],
}))

// infra/api.ts
import { orchestratorAgent } from "./agents"

export const api = new sst.aws.Function("Api", {
  handler: "./packages/functions/src/api.handler",
  link: [orchestratorAgent],
})

// packages/functions/src/api.ts
import { Resource } from "sst"
import { BedrockAgentRuntimeClient } from "@aws-sdk/client-bedrock-agent-runtime"

const client = new BedrockAgentRuntimeClient({
  region: Resource.OrchestratorAgent.region,
})

// Use Resource.OrchestratorAgent.arn to invoke
```

## Note on Wrap Placement

The `sst.Linkable.wrap` call should be placed AFTER the agent is defined but can be in the same file. It only needs to be called once per resource type.
