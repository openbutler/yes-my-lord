---
inclusion: manual
---

# Single Agent Deployment

Deploy a standalone Bedrock AgentCore agent with container, IAM, and optional SST linking.

## Complete Single Agent Setup

### 1. ECR Repository

```typescript
import * as aws from "@pulumi/aws"
import { Image, Platform } from "@pulumi/docker-build"
import { interpolate, secret } from "@pulumi/pulumi"

const repo = new aws.ecr.Repository("agents-repo", {
  forceDelete: true, // For dev environments
})

const ecrAuthToken = repo.registryId.apply((registryId) =>
  aws.ecr.getAuthorizationTokenOutput({ registryId })
)
```

### 2. Docker Image Build & Push

```typescript
const agentImage = new Image("myAgentImage", {
  context: {
    location: "../../packages/agents/my-agent",
  },
  dockerfile: {
    location: "../../packages/agents/my-agent/Dockerfile",
  },
  platforms: [Platform.Linux_arm64],
  push: true,
  tags: [interpolate`${repo.repositoryUrl}:my-agent-latest`],
  registries: all([repo.repositoryUrl, ecrAuthToken]).apply(([repoUrl, auth]) => [
    {
      address: repoUrl.split("/")[0],
      username: auth.userName,
      password: secret(auth.password),
    },
  ]),
})
```

### 3. IAM Role & Policy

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
    // CloudWatch Logs
    {
      actions: ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"],
      effect: "Allow",
      resources: ["*"],
    },
  ],
})

const agentRole = new aws.iam.Role("agentRole", {
  name: `${$app.name}-${$app.stage}-agent-role`,
  assumeRolePolicy: assumeRole.then((doc) => doc.json),
})

const agentRolePolicy = new aws.iam.RolePolicy("agentRolePolicy", {
  role: agentRole.id,
  policy: agentPermissions.then((doc) => doc.json),
})
```

### 4. Agent Runtime

```typescript
export const myAgent = new aws.bedrock.AgentcoreAgentRuntime("MyAgent", {
  agentRuntimeName: `${$app.name}_${$app.stage}_my_agent`.replace(/-/g, "_"),
  roleArn: agentRole.arn,
  agentRuntimeArtifact: {
    containerConfiguration: {
      containerUri: interpolate`${repo.repositoryUrl}:my-agent-latest`,
    },
  },
  networkConfiguration: {
    networkMode: "PUBLIC",
  },
  protocolConfiguration: {
    serverProtocol: "MCP", // Use "MCP" for single agent, "A2A" for multi-agent
  },
  environmentVariables: {
    PORT: "9000",
    API_URL: urls.properties.api,
    AWS_REGION: process.env.AWS_REGION || "eu-west-1",
  },
}, {
  dependsOn: [agentImage],
})
```

## Protocol Options

### MCP (Model Context Protocol)
For standalone agents that don't communicate with other agents:
```typescript
protocolConfiguration: {
  serverProtocol: "MCP",
}
```

### A2A (Agent-to-Agent)
For agents that participate in multi-agent orchestration:
```typescript
protocolConfiguration: {
  serverProtocol: "A2A",
}
```

## Network Modes

### PUBLIC
Agent accessible from public internet:
```typescript
networkConfiguration: {
  networkMode: "PUBLIC",
}
```

### VPC (Private)
Agent in private VPC:
```typescript
networkConfiguration: {
  networkMode: "VPC",
  vpcConfiguration: {
    subnetIds: ["subnet-xxx"],
    securityGroupIds: ["sg-xxx"],
  },
}
```

## SST Linkable Wrapper

Make the agent linkable to other SST resources:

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

Then link to functions:
```typescript
const api = new sst.aws.Function("Api", {
  handler: "./src/api.handler",
  link: [myAgent],
})
```

## Agent Dockerfile Template

```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Port 9000 required for Bedrock AgentCore
EXPOSE 9000

CMD ["python", "main.py"]
```

## Environment Variables

Standard environment variables for agents:

| Variable | Description | Required |
|----------|-------------|----------|
| `PORT` | Must be `9000` for AgentCore | Yes |
| `API_URL` | Backend API URL | Optional |
| `AWS_REGION` | AWS region | Yes |

## Outputs

Export agent ARN for reference:
```typescript
export const outputs = {
  myAgentArn: myAgent.agentRuntimeArn,
}
```
