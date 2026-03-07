---
inclusion: manual
---

# A2A Multi-Agent Orchestration

Deploy multiple agents that communicate using Bedrock AgentCore's A2A (Agent-to-Agent) protocol.

## Architecture Pattern

```
┌─────────────────┐
│   Orchestrator  │
│     Agent       │
└────────┬────────┘
         │ A2A calls
    ┌────┴────┬────────┬────────┐
    ▼         ▼        ▼        ▼
┌───────┐ ┌───────┐ ┌───────┐ ┌───────┐
│Invoice│ │ Deal  │ │Commit │ │Escrow │
│ Agent │ │ Agent │ │ Agent │ │ Agent │
└───────┘ └───────┘ └───────┘ └───────┘
```

## Complete A2A Setup

### 1. Shared IAM Role with A2A Permissions

```typescript
const agentPermissions = aws.iam.getPolicyDocument({
  statements: [
    // ECR permissions
    {
      actions: ["ecr:GetAuthorizationToken"],
      effect: "Allow",
      resources: ["*"],
    },
    {
      actions: ["ecr:BatchGetImage", "ecr:GetDownloadUrlForLayer"],
      effect: "Allow",
      resources: ["*"],
    },
    // Bedrock model access
    {
      actions: ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"],
      effect: "Allow",
      resources: ["*"],
    },
    // A2A communication - REQUIRED for multi-agent
    {
      actions: ["bedrock-agentcore:InvokeAgentRuntime"],
      effect: "Allow",
      resources: ["*"], // Allow agents to invoke each other
    },
    // CloudWatch Logs
    {
      actions: ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"],
      effect: "Allow",
      resources: ["*"],
    },
  ],
})
```

### 2. Specialized Agents (Define First)

```typescript
// Invoice Agent
export const invoiceAgent = new aws.bedrock.AgentcoreAgentRuntime("InvoiceAgent", {
  agentRuntimeName: `${$app.name}_${$app.stage}_invoice_agent`.replace(/-/g, "_"),
  roleArn: agentRole.arn,
  agentRuntimeArtifact: {
    containerConfiguration: {
      containerUri: interpolate`${repo.repositoryUrl}:invoice-latest`,
    },
  },
  networkConfiguration: { networkMode: "PUBLIC" },
  protocolConfiguration: { serverProtocol: "A2A" },
  environmentVariables: {
    PORT: "9000",
    API_URL: urls.properties.api,
    AWS_REGION: process.env.AWS_REGION || "eu-west-1",
  },
}, { dependsOn: [invoiceAgentImage] })

// Deal Agent
export const dealAgent = new aws.bedrock.AgentcoreAgentRuntime("DealAgent", {
  agentRuntimeName: `${$app.name}_${$app.stage}_deal_agent`.replace(/-/g, "_"),
  roleArn: agentRole.arn,
  agentRuntimeArtifact: {
    containerConfiguration: {
      containerUri: interpolate`${repo.repositoryUrl}:deal-latest`,
    },
  },
  networkConfiguration: { networkMode: "PUBLIC" },
  protocolConfiguration: { serverProtocol: "A2A" },
  environmentVariables: {
    PORT: "9000",
    API_URL: urls.properties.api,
    AWS_REGION: process.env.AWS_REGION || "eu-west-1",
  },
}, { dependsOn: [dealAgentImage] })

// Add more specialized agents as needed...
```

### 3. Orchestrator Agent (Define Last)

The orchestrator must be defined AFTER all specialized agents to reference their ARNs:

```typescript
export const orchestratorAgent = new aws.bedrock.AgentcoreAgentRuntime("OrchestratorAgent", {
  agentRuntimeName: `${$app.name}_${$app.stage}_orchestrator_agent`.replace(/-/g, "_"),
  roleArn: agentRole.arn,
  agentRuntimeArtifact: {
    containerConfiguration: {
      containerUri: interpolate`${repo.repositoryUrl}:orchestrator-latest`,
    },
  },
  networkConfiguration: { networkMode: "PUBLIC" },
  protocolConfiguration: { serverProtocol: "A2A" },
  environmentVariables: {
    PORT: "9000",
    API_URL: urls.properties.api,
    AWS_REGION: process.env.AWS_REGION || "eu-west-1",
    // Pass ARNs of all specialized agents
    INVOICE_AGENT_ARN: invoiceAgent.agentRuntimeArn,
    DEAL_AGENT_ARN: dealAgent.agentRuntimeArn,
    // Add more agent ARNs...
  },
}, {
  dependsOn: [
    orchestratorAgentImage,
    invoiceAgent,
    dealAgent,
    // Add all specialized agents...
  ],
})
```

## Agent Communication Pattern

### Orchestrator Code (Python Example)

```python
import boto3
import os

bedrock_agent = boto3.client('bedrock-agent-runtime')

def invoke_agent(agent_arn: str, input_text: str) -> str:
    """Invoke a specialized agent via A2A protocol."""
    response = bedrock_agent.invoke_agent(
        agentAliasId='TSTALIASID',  # or your alias
        agentId=agent_arn.split('/')[-1],
        sessionId='session-id',
        inputText=input_text
    )
    
    # Process streaming response
    result = ""
    for event in response['completion']:
        if 'chunk' in event:
            result += event['chunk']['bytes'].decode()
    return result

# Use environment variables for agent ARNs
INVOICE_AGENT_ARN = os.environ['INVOICE_AGENT_ARN']
DEAL_AGENT_ARN = os.environ['DEAL_AGENT_ARN']

# Route to appropriate agent
def handle_request(intent: str, data: dict):
    if intent == "invoice":
        return invoke_agent(INVOICE_AGENT_ARN, json.dumps(data))
    elif intent == "deal":
        return invoke_agent(DEAL_AGENT_ARN, json.dumps(data))
```

## Dependency Order

Critical: Define resources in correct order to avoid circular dependencies:

1. **ECR Repository** - First
2. **Docker Images** - Depend on ECR
3. **IAM Role & Policy** - Independent
4. **Specialized Agents** - Depend on images + role
5. **Orchestrator Agent** - Depends on ALL specialized agents

```typescript
// Correct dependency chain
{
  dependsOn: [
    orchestratorAgentImage,  // Image must be built
    invoiceAgent,            // Agent must exist for ARN
    dealAgent,
    commitmentAgent,
    escrowAgent,
  ],
}
```

## Adding a New Specialized Agent

1. Create agent code in `packages/agents/{agent-name}/`
2. Add Dockerfile
3. Add image build:
```typescript
const newAgentImage = new Image("newAgentImage", {
  context: { location: "../../packages/agents/new-agent" },
  dockerfile: { location: "../../packages/agents/new-agent/Dockerfile" },
  platforms: [Platform.Linux_arm64],
  push: true,
  tags: [interpolate`${repo.repositoryUrl}:new-agent-latest`],
  registries: /* same as others */,
})
```

4. Add agent runtime:
```typescript
export const newAgent = new aws.bedrock.AgentcoreAgentRuntime("NewAgent", {
  agentRuntimeName: `${$app.name}_${$app.stage}_new_agent`.replace(/-/g, "_"),
  // ... same pattern
}, { dependsOn: [newAgentImage] })
```

5. Add ARN to orchestrator's environment variables:
```typescript
environmentVariables: {
  // ...existing ARNs
  NEW_AGENT_ARN: newAgent.agentRuntimeArn,
}
```

6. Add to orchestrator's dependsOn:
```typescript
dependsOn: [
  // ...existing
  newAgent,
]
```

## SST Linkable for All Agents

Wrap each agent type for SST linking:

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

## Outputs

Export all agent ARNs:

```typescript
export const outputs = {
  orchestratorAgentArn: orchestratorAgent.agentRuntimeArn,
  invoiceAgentArn: invoiceAgent.agentRuntimeArn,
  dealAgentArn: dealAgent.agentRuntimeArn,
  // ... all agents
}
```
