---
name: bedrock-agents
description: Deploys AI agents using AWS Bedrock AgentCore with Pulumi in SST. Use when creating single containerized agents, implementing A2A multi-agent orchestration, setting up ECR deployment, or integrating with SST resource linking. Key capabilities - standalone agent deployment, A2A orchestration patterns, ECR integration for Docker images, SST Linkable wrapper for resource linking.
---

# Bedrock AgentCore

## Overview

Deploy AI agents using AWS Bedrock AgentCore with Pulumi in SST. Supports both standalone agents and multi-agent A2A (Agent-to-Agent) orchestration patterns.

**Tech Stack**: Pulumi AWS, Docker Build, SST, Bedrock AgentCore

## Quick references

- [single-agent.md](references/single-agent.md) - Standalone agent deployment
- [a2a-orchestration.md](references/a2a-orchestration.md) - Multi-agent communication patterns
- [docker-ecr.md](references/docker-ecr.md) - Container image building and ECR setup
- [sst-linkable.md](references/sst-linkable.md) - Wrapping Pulumi resources for SST

## File Location

Infrastructure: `infra/agents.ts`
Agent code: `packages/agents/{agent-name}/`

## Quick Start - Single Agent

```typescript
import * as aws from "@pulumi/aws"

// IAM Role
const agentRole = new aws.iam.Role("agentRole", {
  name: `${$app.name}-${$app.stage}-agent-role`,
  assumeRolePolicy: JSON.stringify({
    Version: "2012-10-17",
    Statement: [{
      Effect: "Allow",
      Action: "sts:AssumeRole",
      Principal: { Service: "bedrock-agentcore.amazonaws.com" }
    }]
  })
})

// Agent Runtime
const myAgent = new aws.bedrock.AgentcoreAgentRuntime("MyAgent", {
  agentRuntimeName: `${$app.name}_${$app.stage}_my_agent`.replace(/-/g, "_"),
  roleArn: agentRole.arn,
  agentRuntimeArtifact: {
    containerConfiguration: {
      containerUri: "your-ecr-repo:latest"
    }
  },
  networkConfiguration: { networkMode: "PUBLIC" },
  protocolConfiguration: { serverProtocol: "MCP" }, // or "A2A"
  environmentVariables: {
    PORT: "9000",
    API_URL: "https://api.example.com"
  }
})
```

## Quick Start - A2A Orchestration

```typescript
// Specialized agents
const invoiceAgent = new aws.bedrock.AgentcoreAgentRuntime("InvoiceAgent", {
  agentRuntimeName: `${$app.name}_${$app.stage}_invoice_agent`.replace(/-/g, "_"),
  roleArn: agentRole.arn,
  protocolConfiguration: { serverProtocol: "A2A" },
  // ...
})

// Orchestrator with agent ARNs
const orchestrator = new aws.bedrock.AgentcoreAgentRuntime("Orchestrator", {
  agentRuntimeName: `${$app.name}_${$app.stage}_orchestrator`.replace(/-/g, "_"),
  roleArn: agentRole.arn,
  protocolConfiguration: { serverProtocol: "A2A" },
  environmentVariables: {
    PORT: "9000",
    INVOICE_AGENT_ARN: invoiceAgent.agentRuntimeArn,
  }
}, { dependsOn: [invoiceAgent] })
```

## Naming Convention

Agent runtime names must use underscores (no hyphens):
```typescript
agentRuntimeName: `${$app.name}_${$app.stage}_agent_name`.replace(/-/g, "_")
```

## Required IAM Permissions

```typescript
const agentPermissions = {
  statements: [
    { actions: ["ecr:GetAuthorizationToken"], resources: ["*"] },
    { actions: ["ecr:BatchGetImage", "ecr:GetDownloadUrlForLayer"], resources: ["*"] },
    { actions: ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"], resources: ["*"] },
    { actions: ["bedrock-agentcore:InvokeAgentRuntime"], resources: ["*"] }, // For A2A
    { actions: ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"], resources: ["*"] }
  ]
}
```

---

**License:** MIT
