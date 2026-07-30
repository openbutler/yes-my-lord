# Bedrock AgentCore Patterns

## Overview

Deploy AI agents using AWS Bedrock AgentCore with Pulumi in SST. Supports standalone agents, multi-agent A2A orchestration, and persistent memory.

## File Locations

- Infrastructure: `infra/agents.ts`, `infra/memory.ts`
- Agent code: `packages/agents/{agent-name}/`

## ECR Repository Setup

```typescript
// infra/agents.ts
import * as aws from "@pulumi/aws"
import { Image, Platform } from "@pulumi/docker-build"
import { all, interpolate, secret } from "@pulumi/pulumi"

const repo = new aws.ecr.Repository("agents-repo", {
  forceDelete: true,
})

const ecrAuthToken = repo.registryId.apply((registryId) =>
  aws.ecr.getAuthorizationTokenOutput({ registryId })
)
```

## Build and Push Agent Image

```typescript
const myAgentImage = new Image("myAgentImage", {
  context: { location: "../../packages/agents/my-agent" },
  dockerfile: { location: "../../packages/agents/my-agent/Dockerfile" },
  platforms: [Platform.Linux_arm64],
  push: true,
  tags: [interpolate`${repo.repositoryUrl}:my-agent-latest`],
  registries: all([repo.repositoryUrl, ecrAuthToken]).apply(([repoUrl, auth]) => [{
    address: repoUrl.split("/")[0],
    username: auth.userName,
    password: secret(auth.password),
  }]),
})
```

## IAM Role for Agents

```typescript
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

const agentPermissions = aws.iam.getPolicyDocument({
  statements: [
    { actions: ["ecr:GetAuthorizationToken"], effect: "Allow", resources: ["*"] },
    { actions: ["ecr:BatchGetImage", "ecr:GetDownloadUrlForLayer"], effect: "Allow", resources: ["*"] },
    { actions: ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"], effect: "Allow", resources: ["*"] },
    { actions: ["bedrock-agentcore:InvokeAgentRuntime"], effect: "Allow", resources: ["*"] },
    { actions: ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"], effect: "Allow", resources: ["*"] },
  ],
})

const agentRole = new aws.iam.Role("agentRole", {
  name: `${$app.name}-${$app.stage}-bedrock-agentcore-runtime-role`,
  assumeRolePolicy: assumeRole.then((r) => r.json),
})

new aws.iam.RolePolicy("agentRolePolicy", {
  role: agentRole.id,
  policy: agentPermissions.then((p) => p.json),
})
```

## Single Agent Runtime

```typescript
export const myAgent = new aws.bedrock.AgentcoreAgentRuntime("MyAgent", {
  agentRuntimeName: `${$app.name}_${$app.stage}_my_agent`.replace(/-/g, "_"),
  roleArn: agentRole.arn,
  agentRuntimeArtifact: {
    containerConfiguration: {
      containerUri: interpolate`${repo.repositoryUrl}:my-agent-latest`,
    },
  },
  networkConfiguration: { networkMode: "PUBLIC" },
  protocolConfiguration: { serverProtocol: "MCP" }, // or "A2A"
  environmentVariables: {
    PORT: "9000",
    API_URL: urls.properties.api,
    AWS_REGION: process.env.AWS_REGION || "eu-west-1",
  },
}, { dependsOn: [myAgentImage] })
```

## A2A Multi-Agent Orchestration

```typescript
// 1. Specialized agents (defined first)
export const invoiceAgent = new aws.bedrock.AgentcoreAgentRuntime("InvoiceAgent", {
  agentRuntimeName: `${$app.name}_${$app.stage}_invoice_agent`.replace(/-/g, "_"),
  roleArn: agentRole.arn,
  protocolConfiguration: { serverProtocol: "A2A" },
  // ... container config
}, { dependsOn: [invoiceAgentImage] })

export const dealAgent = new aws.bedrock.AgentcoreAgentRuntime("DealAgent", {
  agentRuntimeName: `${$app.name}_${$app.stage}_deal_agent`.replace(/-/g, "_"),
  roleArn: agentRole.arn,
  protocolConfiguration: { serverProtocol: "A2A" },
  // ... container config
}, { dependsOn: [dealAgentImage] })

// 2. Orchestrator (defined last, references other agents)
export const orchestrator = new aws.bedrock.AgentcoreAgentRuntime("Orchestrator", {
  agentRuntimeName: `${$app.name}_${$app.stage}_orchestrator`.replace(/-/g, "_"),
  roleArn: agentRole.arn,
  protocolConfiguration: { serverProtocol: "A2A" },
  environmentVariables: {
    PORT: "9000",
    INVOICE_AGENT_ARN: invoiceAgent.agentRuntimeArn,
    DEAL_AGENT_ARN: dealAgent.agentRuntimeArn,
  },
  // ... container config
}, { dependsOn: [orchestratorImage, invoiceAgent, dealAgent] })
```

## SST Linkable Wrapper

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


## Bedrock Memory Setup

```typescript
// infra/memory.ts
import * as aws from "@pulumi/aws"

const memoryRole = new aws.iam.Role("bedrockMemoryRole", {
  name: `${$app.name}_${$app.stage}_bedrock_memory_role`.replace(/-/g, "_"),
  assumeRolePolicy: JSON.stringify({
    Version: "2012-10-17",
    Statement: [{
      Effect: "Allow",
      Action: "sts:AssumeRole",
      Principal: { Service: "bedrock-agentcore.amazonaws.com" },
    }],
  }),
})

new aws.iam.RolePolicyAttachment("memoryRolePolicy", {
  role: memoryRole.name,
  policyArn: "arn:aws:iam::aws:policy/AmazonBedrockAgentCoreMemoryBedrockModelInferenceExecutionRolePolicy",
})

export const memory = new aws.bedrock.AgentcoreMemory("AppMemory", {
  name: `${$app.name}_${$app.stage}_memory`.replace(/-/g, "_"),
  description: "Memory for context-aware agents",
  eventExpiryDuration: 30, // Days
  memoryExecutionRoleArn: memoryRole.arn,
})

// Linkable wrapper
sst.Linkable.wrap(aws.bedrock.AgentcoreMemory, (mem) => ({
  properties: {
    memoryArn: mem.memoryArn,
    memoryId: mem.memoryId,
    region: process.env.AWS_REGION || "eu-west-1",
  },
  include: [
    sst.aws.permission({
      actions: [
        "bedrock-memory:GetMemory",
        "bedrock-memory:PutKnowledge",
        "bedrock-memory:GetKnowledge",
        "bedrock-memory:SearchKnowledge",
      ],
      resources: [mem.memoryArn],
    }),
  ],
}))
```

## Memory SDK Usage

```python
import boto3

client = boto3.client('bedrock-agentcore-memory')

# Store conversation event
client.create_event(
    memoryId="mem-123",
    actorId="user-456",
    sessionId="session-789",
    eventTimestamp=int(time.time() * 1000),
    payload=[{
        "conversational": {
            "content": {"text": "User message here"},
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

## Agent Dockerfile Template

```dockerfile
# packages/agents/{agent-name}/Dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 9000

CMD ["python", "main.py"]
```

## Agent Directory Structure

```
packages/agents/{agent-name}/
├── Dockerfile
├── requirements.txt
├── main.py              # Entry point (port 9000)
├── agent.py             # Agent logic
├── tools/               # Agent tools/skills
│   ├── __init__.py
│   └── {tool}.py
└── prompts/             # System prompts
    └── system.txt
```

## Naming Conventions

- Agent runtime names: Use underscores, no hyphens
  ```typescript
  agentRuntimeName: `${$app.name}_${$app.stage}_agent_name`.replace(/-/g, "_")
  ```
- ECR tags: `{agent-name}-latest`
- IAM roles: `{app}-{stage}-bedrock-agentcore-runtime-role`

## Protocol Types

| Protocol | Use Case |
|----------|----------|
| `MCP` | Model Context Protocol - for tool-based agents |
| `A2A` | Agent-to-Agent - for multi-agent orchestration |

## Best Practices

### ✅ Do:
- **Use A2A protocol** for multi-agent communication
- **Pass agent ARNs** via environment variables
- **Use `dependsOn`** to ensure proper deployment order
- **Wrap with Linkable** for SST resource linking
- **Set PORT=9000** (required for Bedrock AgentCore)

### ❌ Don't:
- **Don't use hyphens** in agent runtime names
- **Don't hardcode ARNs** - use Pulumi interpolation
- **Don't skip IAM permissions** for A2A communication
- **Don't forget ECR auth** for image pulling