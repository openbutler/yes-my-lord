---
inclusion: manual
---

# Docker & ECR Setup

Build and push container images to ECR for Bedrock AgentCore agents.

## ECR Repository

```typescript
import * as aws from "@pulumi/aws"

const repo = new aws.ecr.Repository("agents-repo", {
  forceDelete: true, // Set false for production
})

// Get auth token for pushing images
const ecrAuthToken = repo.registryId.apply((registryId) =>
  aws.ecr.getAuthorizationTokenOutput({ registryId })
)
```

## Docker Image Build

Using `@pulumi/docker-build` for multi-platform builds:

```typescript
import { Image, Platform } from "@pulumi/docker-build"
import { all, interpolate, secret } from "@pulumi/pulumi"

const agentImage = new Image("myAgentImage", {
  // Build context (where Dockerfile and code are)
  context: {
    location: "../../packages/agents/my-agent",
  },
  // Dockerfile location
  dockerfile: {
    location: "../../packages/agents/my-agent/Dockerfile",
  },
  // ARM64 for better price/performance on AWS
  platforms: [Platform.Linux_arm64],
  // Push to ECR
  push: true,
  // Tag with repo URL
  tags: [interpolate`${repo.repositoryUrl}:my-agent-latest`],
  // ECR authentication
  registries: all([repo.repositoryUrl, ecrAuthToken]).apply(([repoUrl, auth]) => [
    {
      address: repoUrl.split("/")[0],
      username: auth.userName,
      password: secret(auth.password),
    },
  ]),
})
```

## Multiple Agent Images

Build multiple images from same ECR repo:

```typescript
// Invoice Agent
const invoiceAgentImage = new Image("invoiceAgentImage", {
  context: { location: "../../packages/agents/invoice-agent" },
  dockerfile: { location: "../../packages/agents/invoice-agent/Dockerfile" },
  platforms: [Platform.Linux_arm64],
  push: true,
  tags: [interpolate`${repo.repositoryUrl}:invoice-latest`],
  registries: /* same auth */,
})

// Deal Agent
const dealAgentImage = new Image("dealAgentImage", {
  context: { location: "../../packages/agents/deal-agent" },
  dockerfile: { location: "../../packages/agents/deal-agent/Dockerfile" },
  platforms: [Platform.Linux_arm64],
  push: true,
  tags: [interpolate`${repo.repositoryUrl}:deal-latest`],
  registries: /* same auth */,
})

// Orchestrator Agent
const orchestratorAgentImage = new Image("orchestratorAgentImage", {
  context: { location: "../../packages/agents/orchestrator" },
  dockerfile: { location: "../../packages/agents/orchestrator/Dockerfile" },
  platforms: [Platform.Linux_arm64],
  push: true,
  tags: [interpolate`${repo.repositoryUrl}:orchestrator-latest`],
  registries: /* same auth */,
})
```

## Agent Dockerfile Template

### Python Agent

```dockerfile
FROM python:3.11-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy agent code
COPY . .

# Port 9000 required for Bedrock AgentCore
EXPOSE 9000

CMD ["python", "main.py"]
```

### Node.js Agent

```dockerfile
FROM node:20-slim

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy agent code
COPY . .

# Port 9000 required for Bedrock AgentCore
EXPOSE 9000

CMD ["node", "index.js"]
```

## Project Structure

```
packages/
  agents/
    orchestrator/
      Dockerfile
      main.py
      requirements.txt
    invoice-agent/
      Dockerfile
      main.py
      requirements.txt
    deal-agent/
      Dockerfile
      main.py
      requirements.txt
```

## Tagging Strategy

Use descriptive tags for versioning:

```typescript
// Latest tag (for dev)
tags: [interpolate`${repo.repositoryUrl}:my-agent-latest`]

// Version tag (for production)
tags: [
  interpolate`${repo.repositoryUrl}:my-agent-latest`,
  interpolate`${repo.repositoryUrl}:my-agent-v1.0.0`,
]

// Git SHA tag (for traceability)
tags: [
  interpolate`${repo.repositoryUrl}:my-agent-${process.env.GIT_SHA}`,
]
```

## Platform Options

```typescript
// ARM64 (recommended - better price/performance)
platforms: [Platform.Linux_arm64]

// AMD64 (x86)
platforms: [Platform.Linux_amd64]

// Multi-platform (larger image, slower build)
platforms: [Platform.Linux_arm64, Platform.Linux_amd64]
```

## Referencing Images in Agent Runtime

```typescript
const myAgent = new aws.bedrock.AgentcoreAgentRuntime("MyAgent", {
  agentRuntimeArtifact: {
    containerConfiguration: {
      containerUri: interpolate`${repo.repositoryUrl}:my-agent-latest`,
    },
  },
  // ...
}, {
  dependsOn: [myAgentImage], // Wait for image to be pushed
})
```

## Outputs

```typescript
export const outputs = {
  repoUrl: repo.repositoryUrl,
}
```
