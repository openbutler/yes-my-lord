# Drizzle Migrations

Commands and workflows for managing database migrations.

## Migration Commands

Run from `packages/core`:

| Command | Purpose |
|---------|---------|
| `bun run db:generate` | Generate migration from schema changes |
| `bun run db:push` | Apply migrations to database |
| `bun run db:seed` | Seed database with test data |
| `bun run db:clear` | Clear all data (use with caution!) |

## Workflow

### 1. Make Schema Changes

Edit your `{entity}.sql.ts` file:

```typescript
// Add a new column
export const userTable = pgTable("user", {
  ...id,
  ...timestamps,
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 255 }).notNull(),
  // NEW: Add phone column
  phone: varchar("phone", { length: 20 }),
})
```

### 2. Generate Migration

```bash
cd packages/core
bun run db:generate
```

This creates a migration file in `packages/core/migrations/`.

### 3. Apply Migration

```bash
bun run db:push
```

**Important**: Run each command separately, not chained.

## Adding ID Prefix

Before creating a new entity table, add its ID prefix to `packages/core/src/utils/id.ts`:

```typescript
export const prefixes = {
  order: "ord",
  product: "prd",
  user: "usr",
  // Add new prefix here (3 lowercase letters, alphabetical order)
} as const
```

## Migration Best Practices

### ✅ Do:

```bash
# Run commands separately
bun run db:generate
bun run db:push

# Check migration files before pushing
ls migrations/
```

### ❌ Don't:

```bash
# Don't chain commands
bun run db:generate && bun run db:push  # ❌

# Don't skip generate step
bun run db:push  # ❌ (without generate first)
```

## Common Scenarios

### Adding a Column

1. Add column to schema file
2. Run `bun run db:generate`
3. Run `bun run db:push`

### Adding a New Entity

1. Add ID prefix to `utils/id.ts`
2. Create `{entity}/{entity}.sql.ts`
3. Run `bun run db:generate`
4. Run `bun run db:push`

### Renaming a Column

1. Add new column to schema
2. Generate and push migration
3. Migrate data (UPDATE query)
4. Remove old column
5. Generate and push migration

### Removing a Column

1. Remove column from schema
2. Run `bun run db:generate`
3. Run `bun run db:push`

**Warning**: This is destructive! Data will be lost.

## Troubleshooting

### "relation already exists"

The table already exists. Use `IF NOT EXISTS` or check your migration.

### "column does not exist"

Schema and database are out of sync. Run:
```bash
bun run db:generate
bun run db:push
```

### Migration file not created

Check that your schema changes are valid TypeScript. Look for syntax errors.

## Package.json Scripts

These are defined in `packages/core/package.json`:

```json
{
  "scripts": {
    "db:generate": "sst shell -- bun drizzle-kit generate",
    "db:push": "sst shell -- bun drizzle-kit push --force",
    "db:seed": "sst shell -- bun tsx ./src/seed.ts",
    "db:clear": "sst shell -- bun run ./src/drizzle/cleardb.ts"
  }
}
```

## Checklist

- [ ] ID prefix added to `utils/id.ts` (for new entities)
- [ ] Schema changes made in `{entity}.sql.ts`
- [ ] `bun run db:generate` executed
- [ ] Migration file reviewed (optional)
- [ ] `bun run db:push` executed
- [ ] Database changes verified
