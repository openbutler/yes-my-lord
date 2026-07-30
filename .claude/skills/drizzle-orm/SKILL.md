---
name: drizzle-orm
description: Builds type-safe database schemas and manages migrations with Drizzle ORM for PostgreSQL. Use when defining database tables, running migrations, managing transactions, or working with JSON fields. Key capabilities - type-safe table definitions with pgTable, proper column type usage (varchar, text, integer, json), Zod schemas for JSON fields with $type annotations, transaction helpers for safe database operations.
---

# Drizzle ORM Patterns

## Overview

Build type-safe database schemas and manage migrations with Drizzle ORM. This power provides patterns for PostgreSQL table definitions, column types, JSON fields, and transaction management.

**Tech Stack**: Drizzle ORM, PostgreSQL, Zod, TypeScript

## Quick references

- [schema-patterns.md](references/schema-patterns.md) - Table definitions, column types, JSON fields
- [migrations.md](references/migrations.md) - Migration commands and workflows
- [transactions.md](references/transactions.md) - Transaction helpers and patterns

## Quick Start

### Define a Table

```typescript
// packages/core/src/user/user.sql.ts
import { pgTable, varchar, text, json, boolean } from "drizzle-orm/pg-core"
import { id, timestamps } from "../drizzle/types"
import { z } from "zod"

// Optional: JSON field schema (define BEFORE table)
export const UserSettings = z.object({
  theme: z.enum(["light", "dark"]).default("light"),
  notifications: z.boolean().default(true),
})
export type UserSettings = z.infer<typeof UserSettings>

export const userTable = pgTable("user", {
  ...id,           // Provides: id with prefix
  ...timestamps,   // Provides: timeCreated, timeUpdated, timeDeleted
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 255 }).notNull().unique(),
  bio: text("bio"),
  isActive: boolean("is_active").default(true),
  settings: json("settings").$type<UserSettings>().default({}),
})
```

### Run Migrations

```bash
cd packages/core

# Generate migration from schema changes
bun run db:generate

# Apply migrations to database
bun run db:push
```

### Use Transactions

```typescript
import { createTransaction, useTransaction, afterTx } from "../drizzle/transaction"

// Read operation
const user = await useTransaction((tx) =>
  tx.select().from(userTable).where(eq(userTable.id, id))
)

// Write operation with event
await createTransaction(async (tx) => {
  await tx.insert(userTable).values({ id, email })
  await afterTx(() => publishEvent())  // Runs after commit
})
```

## Column Types Reference

| Type | Drizzle | Example |
|------|---------|---------|
| String (limited) | `varchar("name", { length: 255 })` | Names, emails |
| String (unlimited) | `text("description")` | Long text |
| Integer | `integer("count")` | Counts, quantities |
| Decimal | `decimal("price", { precision: 10, scale: 2 })` | Money |
| Boolean | `boolean("is_active")` | Flags |
| Timestamp | `timestamp("published_at")` | Dates |
| JSON | `json("data").$type<T>().default({})` | Structured data |

## Best Practices

### ✅ Do:
- **Always spread `...id` and `...timestamps`** in tables
- **Use singular table names** (`user` not `users`)
- **Define JSON schemas before tables** with Zod
- **Use `$type<>` and `.default({})` for JSON** fields
- **Run migrations separately** (generate, then push)

### ❌ Don't:
- **Don't use plural table names**
- **Don't skip the JSON schema** for json fields
- **Don't chain migration commands** (run separately)
- **Don't use uppercase column names**

---

**License:** MIT
