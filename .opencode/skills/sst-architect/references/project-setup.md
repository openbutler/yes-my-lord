# Project Setup

## Initialize New SST Project

### Step 1: Create Project Structure

```bash
# Create root directory
mkdir my-app && cd my-app

# Initialize package.json
bun init -y

# Install SST
bun add sst@latest

# Create directory structure
mkdir -p infra packages/core/src packages/functions/src packages/www/src
```

### Step 2: Create sst.config.ts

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

### Step 3: Create Base Infrastructure

Create these files in order:

1. **infra/dns.ts** - Domain configuration
2. **infra/secrets.ts** - Secrets management
3. **infra/bus.ts** - Event bus
4. **infra/bucket.ts** - Storage
5. **infra/auth.ts** - Authentication
6. **infra/api.ts** - API endpoints
7. **infra/linkables.ts** - Custom linkables
8. **infra/web.ts** - Frontend deployments

### Step 4: Initialize Packages

```bash
# Core package
cd packages/core
bun init -y
bun add drizzle-orm postgres zod zod-openapi
bun add -d drizzle-kit @types/node typescript

# Functions package
cd ../functions
bun init -y
bun add hono @hono/zod-openapi @trpc/server sst
bun add -d @types/node typescript bun-types

# WWW package
cd ../www
bun create vite . --template react-ts
bun add @tanstack/react-router @trpc/client @trpc/react-query
```

### Step 5: First Deploy

```bash
# Set required secrets
sst secret set DatabaseHost your-db-host
sst secret set DatabasePassword your-db-password

# Deploy
sst deploy
```

## Adding New Features

### Add New Entity Domain

1. Create schema: `packages/core/src/{entity}/{entity}.sql.ts`
2. Create namespace: `packages/core/src/{entity}/index.ts`
3. Add ID prefix to `packages/core/src/utils/id.ts`
4. Generate migration: `cd packages/core && bun run db:generate`
5. Push migration: `bun run db:push`

### Add New Infrastructure Component

1. Create file in `infra/{component}.ts`
2. Export `outputs` object if needed
3. Import dependencies from other infra files
4. Link to functions that need access

### Add New Package

1. Create directory: `packages/{name}`
2. Initialize: `cd packages/{name} && bun init -y`
3. Add to root workspace in `package.json`
4. Create infra deployment in `infra/web.ts` if frontend