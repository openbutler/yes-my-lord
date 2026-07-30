# Infrastructure Patterns

## SST Components Reference

### sst.aws.Function

Lambda function with automatic bundling and linking.

```typescript
const myFunction = new sst.aws.Function("MyFunction", {
  handler: "./packages/functions/src/handler.handler",
  link: [bucket, bus, ...allSecrets],
  url: true,                    // Enable function URL
  streaming: !$dev,             // Response streaming (disable in dev)
  timeout: "30 seconds",
  memory: "512 MB",
  permissions: [
    { actions: ["s3:*"], resources: ["*"] },
  ],
  environment: {
    CUSTOM_VAR: "value",
  },
})
```

### sst.aws.Router

API Gateway HTTP API with custom domain and routing.

```typescript
const router = new sst.aws.Router("Api", {
  domain: { name: `api.${domain}` },
  routes: {
    "/trpc/*": trpcApi.url,
    "/webhook/*": webhookHandler.url,
    "/*": restApi.url,
  },
})
```

### sst.aws.Auth

OpenAuth authentication with custom issuer.

```typescript
const auth = new sst.aws.Auth("Auth", {
  issuer: {
    handler: "./packages/functions/src/auth.handler",
    link: [bus, ...allSecrets],
    url: true,
    permissions: [{ actions: ["ses:*"], resources: ["*"] }],
  },
  domain: { name: `auth.${domain}` },
  forceUpgrade: "v2",
})
```

### sst.aws.Bucket

S3 bucket with CORS and public access.

```typescript
const bucket = new sst.aws.Bucket("Assets", {
  cors: {
    allowOrigins: [`https://${domain}`, "http://localhost:3000"],
    allowHeaders: ["*"],
    allowMethods: ["DELETE", "GET", "HEAD", "POST", "PUT"],
  },
  public: true,
})
```

### sst.aws.Bus

EventBridge bus for event-driven architecture.

```typescript
const bus = new sst.aws.Bus("Bus")

// Subscribe to events
bus.subscribe("user.created", {
  handler: "./packages/functions/src/subscribers/user-created.handler",
  link: [bucket, ...allSecrets],
})
```

### sst.aws.StaticSite

Static site deployment (Vite, React, etc.).

```typescript
const web = new sst.aws.StaticSite("Web", {
  path: "packages/www",
  build: { command: "bun run build", output: "dist" },
  domain: { name: `www.${domain}` },
  environment: {
    VITE_API_URL: `https://api.${domain}`,
  },
})
```

### sst.aws.Astro

Astro site with SSR support.

```typescript
const landing = new sst.aws.Astro("Landing", {
  path: "packages/landing",
  buildCommand: "bun run build",
  link: [restApi, auth],
  domain: { name: domain },
})
```

### sst.aws.Nextjs

Next.js with full SSR support.

```typescript
const nextjs = new sst.aws.Nextjs("Nextjs", {
  path: "packages/nextjs",
  link: [auth, trpcApi, ...allSecrets],
  domain: { name: `app.${domain}` },
})
```

### sst.Secret

Encrypted secrets management.

```typescript
// Define secrets
const dbPassword = new sst.Secret("DatabasePassword")

// With default from env
const stripeKey = new sst.Secret("StripeSecret", process.env.STRIPE_API_KEY)

// Set via CLI
// sst secret set DatabasePassword "my-password"
```

### sst.Linkable

Custom linkable resources for type-safe access.

```typescript
const config = new sst.Linkable("Config", {
  properties: {
    apiUrl: `https://api.${domain}`,
    environment: $app.stage,
    featureFlags: {
      newDashboard: $app.stage !== "prod",
    },
  },
})
```

## Resource Linking

### In Functions

```typescript
// packages/functions/src/api/index.ts
import { Resource } from "sst"

// Access linked resources
const bucketName = Resource.Assets.name
const authUrl = Resource.Auth.url
const dbHost = Resource.DatabaseHost.value
```

### Link Dependencies

```typescript
// Always link what the function needs
const api = new sst.aws.Function("Api", {
  handler: "./packages/functions/src/api/index.handler",
  link: [
    bucket,           // S3 access
    bus,              // Event publishing
    auth,             // Auth verification
    ...allSecrets,    // Database, API keys
    urls,             // Custom linkable
  ],
})
```

## Stage-Based Configuration

```typescript
// Different behavior per stage
const removal = $app.stage === "prod" ? "retain" : "remove"

// Stage-specific domains
const domain = {
  prod: "myapp.com",
  staging: "staging.myapp.com",
}[$app.stage] || `${$app.stage}.myapp.com`

// Dev-only features
const streaming = !$dev  // Disable streaming in dev mode
const localUrl = $dev ? "http://localhost:3000" : `https://${domain}`
```

## Common Patterns

### Multi-Region Setup

```typescript
// sst.config.ts
providers: {
  aws: { region: "eu-west-1" },
  "aws.us": { region: "us-east-1" },  // For CloudFront certs
}
```

### Cron Jobs

```typescript
new sst.aws.Cron("DailyCleanup", {
  schedule: "rate(1 day)",
  job: {
    handler: "./packages/functions/src/cron/cleanup.handler",
    link: [...allSecrets],
  },
})
```

### Queue Processing

```typescript
const queue = new sst.aws.Queue("EmailQueue")

queue.subscribe({
  handler: "./packages/functions/src/queue/email.handler",
  link: [email, ...allSecrets],
})