# Deployment Workflows

## Development Workflow

### Start Dev Mode

```bash
# Start SST dev with live reload
sst dev

# With specific stage
sst dev --stage dev-john

# With verbose logging
sst dev --verbose
```

Dev mode provides:
- Live Lambda reload (no redeploy needed)
- Local function invocation
- Real AWS resources
- Console access at localhost

### Local Testing

```bash
# Run tests with SST context
sst shell -- bun run test

# Run specific test
sst shell -- bun run test tests/user.test.ts

# Database operations
cd packages/core
sst shell -- bun run db:generate
sst shell -- bun run db:push
sst shell -- bun run db:seed
```

## Staging Deployment

### Deploy to Staging

```bash
# Deploy all resources
sst deploy --stage staging

# Check outputs
sst output --stage staging
```

### Staging Secrets

```bash
# Set staging secrets
sst secret set DatabaseHost staging-db.example.com --stage staging
sst secret set DatabasePassword staging-password --stage staging

# List secrets
sst secret list --stage staging
```

## Production Deployment

### Pre-Deployment Checklist

1. **Secrets configured**: All production secrets set
2. **Domain DNS**: DNS records pointing to AWS
3. **SSL certificates**: ACM certificates validated
4. **Database**: Production database ready
5. **Monitoring**: CloudWatch alarms configured

### Deploy to Production

```bash
# Deploy with production stage
sst deploy --stage prod

# Verify deployment
sst output --stage prod
```

### Production Secrets

```bash
# Set production secrets (use secure values!)
sst secret set DatabaseHost prod-db.example.com --stage prod
sst secret set DatabasePassword "secure-password" --stage prod
sst secret set StripeSecret sk_live_xxx --stage prod
sst secret set GoogleClientID xxx.apps.googleusercontent.com --stage prod
sst secret set GoogleClientSecret xxx --stage prod
```

## CI/CD Pipeline

### GitHub Actions Example

```yaml
name: Deploy

on:
  push:
    branches: [main, staging]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - uses: oven-sh/setup-bun@v1
      
      - name: Install dependencies
        run: bun install
      
      - name: Configure AWS
        uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: eu-west-1
      
      - name: Deploy
        run: |
          STAGE=${{ github.ref == 'refs/heads/main' && 'prod' || 'staging' }}
          bunx sst deploy --stage $STAGE
```

## Rollback Procedures

### Quick Rollback

```bash
# SST keeps previous versions
# Redeploy previous commit
git checkout HEAD~1
sst deploy --stage prod
```

### Database Rollback

```bash
# Drizzle doesn't auto-rollback
# Create reverse migration manually
cd packages/core
# Edit migration to reverse changes
sst shell -- bun run db:push
```

## Monitoring & Debugging

### View Logs

```bash
# Open SST console
sst console

# Or use AWS CLI
aws logs tail /aws/lambda/my-app-prod-RestApi --follow
```

### Common Issues

**Function timeout**
```typescript
// Increase timeout
new sst.aws.Function("Api", {
  timeout: "60 seconds",
  // ...
})
```

**Cold starts**
```typescript
// Use provisioned concurrency for critical functions
new sst.aws.Function("Api", {
  // Configure in AWS console or use Pulumi
})
```

**Memory issues**
```typescript
new sst.aws.Function("Api", {
  memory: "1024 MB",
  // ...
})
```

## Resource Cleanup

### Remove Stage

```bash
# Remove all resources for a stage
sst remove --stage dev-john

# Force remove (skip confirmation)
sst remove --stage dev-john --force
```

### Cleanup Orphaned Resources

```bash
# List all stacks
aws cloudformation list-stacks --stack-status-filter CREATE_COMPLETE

# Delete orphaned stack manually if needed
aws cloudformation delete-stack --stack-name orphaned-stack
```

## Cost Management

### Development Stages

- Use `removal: "remove"` for dev stages
- Clean up unused dev stages regularly
- Share dev resources when possible

### Production Optimization

- Right-size Lambda memory
- Use reserved concurrency for predictable workloads
- Enable S3 lifecycle policies
- Use CloudWatch Logs retention policies

```typescript
// Example: Set log retention
new sst.aws.Function("Api", {
  // Logs auto-expire after 30 days
  logging: { retention: "1 month" },
})
```