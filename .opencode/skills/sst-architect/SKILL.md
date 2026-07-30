---
name: sst-architect
description: Builds production-ready SST v3 serverless applications following the SST boilerplate architecture. Use when setting up new SST projects, configuring infrastructure components, managing deployments, or implementing Bedrock AgentCore AI agents. Key capabilities - infrastructure patterns for API, Auth, DNS, Secrets, Storage, Events, monorepo structure with Core/Functions/WWW packages, resource linking for type-safe connections, multi-environment stage-based deployments.
---

# SST Architect

## Overview

Build production-ready SST v3 serverless applications following the SST boilerplate architecture. This power provides infrastructure patterns, project organization, and full-stack development workflows.

**Tech Stack**: SST v3, AWS, Pulumi, Bedrock AgentCore, TypeScript, Drizzle ORM, TRPC, Hono

## Quick references

- [project-setup.md](references/project-setup.md) - Initialize new SST projects with boilerplate structure
- [infrastructure.md](references/infrastructure.md) - Infrastructure component patterns (API, Auth, DNS, etc.)
- [deployment.md](references/deployment.md) - Deployment workflows and stage management
- [agents.md](references/agents.md) - Bedrock AgentCore patterns, A2A orchestration, and memory

## MCP Integration

This power works with:
- **context7** - SST documentation lookup
- **awsknowledge** - AWS best practices
- **awspricing** - Cost estimation for resources
- **awsapi** - Direct AWS API access

## Project Structure

```
project-root/
├── sst.config.ts              # SST configuration
├── infra/                     # Infrastructure definitions
│   ├── api.ts                 # API Gateway + Lambda functions
│   ├── auth.ts                # OpenAuth authentication
│   ├── dns.ts                 # Domain configuration
│   ├── secrets.ts             # SST Secrets management
│   ├── bucket.ts              # S3 storage
│   ├── bus.ts                 # EventBridge bus
│   ├── web.ts                 # Frontend deployments
│   ├── linkables.ts           # Custom linkable resources
│   ├── agents.ts              # Bedrock AgentCore runtimes
│   ├── memory.ts              # Bedrock AgentCore memory
│   └── stripe.ts              # Payment integration
├── packages/
│   ├── core/                  # Business logic & database
│   │   ├── src/
│   │   │   ├── {entity}/      # Domain entities
│   │   │   ├── drizzle/       # DB connection & utilities
│   │   │   └── utils/         # Shared utilities
│   │   ├── migrations/        # Drizzle migrations
│   │   └── tests/             # Entity tests
│   ├── functions/             # Lambda handlers
│   │   ├── src/
│   │   │   ├── api/           # REST API (Hono)
│   │   │   ├── trpc/          # TRPC API
│   │   │   └── auth.ts        # Auth handler
│   │   └── tests/             # API tests
│   ├── agents/                # AI Agent containers
│   │   ├── orchestrator/      # Main orchestrator agent
│   │   └── {agent-name}/      # Specialized agents
│   ├── www/                   # Main web app (Vite + React)
│   ├── landing/               # Landing page (Astro)
│   └── nextjs/                # Next.js app (optional)
```

## Quick Start

### SST Configuration

```typescript
/// <reference path="./.sst/platform/config.d.ts" />

export default $config({
  app(input) {
    return {
      name: "my-app",
      stage: input?.stage || "dev",
      providers: {
        aws: { region: "eu-west-1" },
        random: true,
        "pulumi-stripe": true,
      },
      removal: input?.stage === "prod" ? "retain" : "remove",
      home: "aws",
    }
  },
  async run() {
    const outputs = {}
    const { readdirSync } = await import("node:fs")
    for (const value of readdirSync("./infra/")) {
      const result = await import(`./infra/${value}`)
      if (result.outputs) Object.assign(outputs, result.outputs)
    }
    return outputs
  },
})
```

## Infrastructure Patterns

### DNS Configuration

```typescript
// infra/dns.ts
export const domain =
  {
    prod: "myapp.com",
  }[$app.stage] || `${$app.stage}.myapp.com`
```

### Secrets Management

```typescript
// infra/secrets.ts
export const secret = {
  DatabaseHost: new sst.Secret("DatabaseHost"),
  DatabasePassword: new sst.Secret("DatabasePassword"),
  StripeSecret: new sst.Secret("StripeSecret", process.env.STRIPE_API_KEY),
  GoogleClientID: new sst.Secret("GoogleClientID"),
  GoogleClientSecret: new sst.Secret("GoogleClientSecret"),
}

export const allSecrets = Object.values(secret)
```

### API Setup

```typescript
// infra/api.ts
import { auth } from "./auth"
import { bus } from "./bus"
import { allSecrets } from "./secrets"

export const trpcApi = new sst.aws.Function("TrpcApi", {
  handler: "./packages/functions/src/trpc/index.handler",
  link: [bus, ...allSecrets, auth],
  url: true,
})

export const restApi = new sst.aws.Function("RestApi", {
  handler: "./packages/functions/src/api/index.handler",
  streaming: !$dev,
  link: [bus, ...allSecrets, auth],
  url: true,
})

export const router = new sst.aws.Router("Api", {
  domain: { name: `api.${domain}` },
  routes: {
    "/trpc/*": trpcApi.url,
    "/*": restApi.url,
  },
})
```

### Authentication

```typescript
// infra/auth.ts
import { bus } from "./bus"
import { domain } from "./dns"
import { allSecrets } from "./secrets"

export const authFingerprintKey = new random.RandomString("AuthFingerprintKey", {
  length: 32,
})

export const auth = new sst.aws.Auth("Auth", {
  issuer: {
    handler: "./packages/functions/src/auth.handler",
    link: [bus, ...allSecrets, authFingerprintKey],
    url: true,
    permissions: [{ actions: ["ses:*"], resources: ["*"] }],
  },
  domain: { name: `auth.${domain}` },
  forceUpgrade: "v2",
})
```

### Custom Linkables

```typescript
// infra/linkables.ts
import { domain } from "./dns"

export const urls = new sst.Linkable("Urls", {
  properties: {
    api: `https://api.${domain}`,
    auth: `https://auth.${domain}`,
    site: $dev ? "http://localhost:3000" : `https://www.${domain}`,
  },
})

export const logs = new sst.Linkable("Logs", {
  properties: {
    env: $app.stage,
    level: "debug",
    enableDatadog: false,
  },
})
```

### Web Deployments

```typescript
// infra/web.ts
import { domain } from "./dns"
import { trpcApi, restApi } from "./api"
import { auth } from "./auth"

export const web = new sst.aws.StaticSite("MyWeb", {
  path: "packages/www",
  build: { command: "bun run build", output: "dist" },
  environment: {
    VITE_REST_API_URL: `https://api.${domain}`,
    VITE_TRPC_API_URL: trpcApi.url,
    VITE_AUTH_URL: `https://auth.${domain}`,
  },
})

export const landing = new sst.aws.Astro("Landing", {
  path: "packages/landing",
  buildCommand: "bun run build",
  link: [restApi, auth],
})
```

## SST CLI Commands

```bash
# Development
sst dev                    # Start dev mode with live reload
sst dev --stage staging    # Dev with specific stage

# Deployment
sst deploy                 # Deploy to default stage
sst deploy --stage prod    # Deploy to production

# Secrets
sst secret set SecretName value    # Set a secret
sst secret list                    # List all secrets

# Shell access
sst shell                  # Open shell with SST context
sst shell -- bun run test  # Run command in SST context

# Utilities
sst console                # Open SST console
sst remove                 # Remove all resources
```

## AI Agents (Bedrock AgentCore)

### Quick Agent Setup

```typescript
// infra/agents.ts
import * as aws from "@pulumi/aws"
import { Image, Platform } from "@pulumi/docker-build"
import { interpolate } from "@pulumi/pulumi"

// ECR Repository
const repo = new aws.ecr.Repository("agents-repo", { forceDelete: true })

// Agent Runtime
export const myAgent = new aws.bedrock.AgentcoreAgentRuntime("MyAgent", {
  agentRuntimeName: `${$app.name}_${$app.stage}_my_agent`.replace(/-/g, "_"),
  roleArn: agentRole.arn,
  agentRuntimeArtifact: {
    containerConfiguration: {
      containerUri: interpolate`${repo.repositoryUrl}:my-agent-latest`,
    },
  },
  networkConfiguration: { networkMode: "PUBLIC" },
  protocolConfiguration: { serverProtocol: "A2A" },
  environmentVariables: {
    PORT: "9000",
    API_URL: urls.properties.api,
  },
})
```

### Memory Setup

```typescript
// infra/memory.ts
export const memory = new aws.bedrock.AgentcoreMemory("AppMemory", {
  name: `${$app.name}_${$app.stage}_memory`.replace(/-/g, "_"),
  eventExpiryDuration: 30,
  memoryExecutionRoleArn: memoryRole.arn,
})
```

See **agents.md** reference file for complete patterns including A2A orchestration, ECR setup, and SDK usage.

## Best Practices

### ✅ Do:
- **Use stage-based domains** for environment isolation
- **Link resources** instead of hardcoding ARNs
- **Export outputs** from infra files for cross-references
- **Use `$dev`** for development-specific behavior
- **Set removal policy** based on stage (retain for prod)
- **Group secrets** in a single file with `allSecrets` export
- **Use A2A protocol** for multi-agent orchestration
- **Pass agent ARNs** via environment variables

### ❌ Don't:
- **Don't hardcode AWS regions** - use provider config
- **Don't skip resource linking** - it provides type safety
- **Don't use `retain` removal** in dev stages
- **Don't put business logic** in infra files
- **Don't use hyphens** in agent runtime names (use underscores)

## Related Powers

- **domain-entity** - Entity namespace patterns
- **drizzle-orm** - Database schema and migrations
- **hono-rest-api** - REST API implementation
- **trpc-api** - TRPC API implementation
- **tanstack-frontend** - Frontend patterns

---

**License:** MIT
