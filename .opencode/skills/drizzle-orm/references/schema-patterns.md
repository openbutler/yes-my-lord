# Drizzle Schema Patterns

Standards for creating type-safe database schemas with Drizzle ORM.

## File Location

Schema files: `packages/core/src/{entity}/{entity}.sql.ts`

## Required Imports

```typescript
import { pgTable, varchar, text, integer, boolean, decimal, json, timestamp } from "drizzle-orm/pg-core"
import { id, timestamps } from "../drizzle/types"
import { z } from "zod"  // Only if using JSON fields
```

## Base Types

Always spread these in every table:

```typescript
export const userTable = pgTable("user", {
  ...id,           // Provides: id (varchar with prefix generation)
  ...timestamps,   // Provides: timeCreated, timeUpdated, timeDeleted
  // Your columns here
})
```

## Column Types

### String Types

```typescript
// Limited length (use for most strings)
name: varchar("name", { length: 255 }),
email: varchar("email", { length: 255 }).notNull().unique(),
status: varchar("status", { length: 20 }).notNull().default("active"),

// Unlimited length (use for long text)
description: text("description"),
bio: text("bio"),
notes: text("notes"),
```

### Numeric Types

```typescript
// Integers
age: integer("age"),
quantity: integer("quantity").default(0),
sortOrder: integer("sort_order").notNull(),

// Decimals (for money, precise values)
price: decimal("price", { precision: 10, scale: 2 }).notNull(),
taxRate: decimal("tax_rate", { precision: 5, scale: 4 }),
```

### Boolean Type

```typescript
isActive: boolean("is_active").default(true),
isVerified: boolean("is_verified").default(false),
isPublished: boolean("is_published"),
```

### Timestamp Type

```typescript
// Beyond the base timestamps
publishedAt: timestamp("published_at"),
expiresAt: timestamp("expires_at"),
lastLoginAt: timestamp("last_login_at"),
```

### JSON Type

JSON fields require a Zod schema defined BEFORE the table:

```typescript
// 1. Define Zod schema
export const UserSettings = z.object({
  theme: z.enum(["light", "dark"]).default("light"),
  language: z.string().default("en"),
  notifications: z.object({
    email: z.boolean().default(true),
    push: z.boolean().default(false),
  }).optional(),
})
export type UserSettings = z.infer<typeof UserSettings>

// 2. Use in table with $type and default
export const userTable = pgTable("user", {
  ...id,
  ...timestamps,
  settings: json("settings").$type<UserSettings>().default({}),
})
```

## Naming Conventions

| Element | Convention | Example |
|---------|------------|---------|
| Table name | Singular, lowercase | `user`, `product`, `order` |
| Table constant | `{entity}Table` | `userTable`, `productTable` |
| Column name | Lowercase, snake_case in DB | `customer_name`, `is_active` |
| JSON schema | PascalCase | `UserSettings`, `ProductFlags` |

## Complete Examples

### Simple Entity

```typescript
// packages/core/src/product/product.sql.ts
import { pgTable, varchar, text, decimal, integer, boolean } from "drizzle-orm/pg-core"
import { id, timestamps } from "../drizzle/types"

export const productTable = pgTable("product", {
  ...id,
  ...timestamps,
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  sku: varchar("sku", { length: 50 }).unique(),
  inStock: boolean("in_stock").default(true),
  quantity: integer("quantity").default(0),
})
```

### Entity with JSON Fields

```typescript
// packages/core/src/user/user.sql.ts
import { pgTable, varchar, text, json } from "drizzle-orm/pg-core"
import { id, timestamps } from "../drizzle/types"
import { z } from "zod"

// JSON schemas (define BEFORE table)
export const UserSettings = z.object({
  theme: z.enum(["light", "dark"]).default("light"),
  language: z.string().default("en"),
})
export type UserSettings = z.infer<typeof UserSettings>

export const UserFlags = z.object({
  admin: z.boolean().optional(),
  verified: z.boolean().optional(),
  beta: z.boolean().optional(),
})
export type UserFlags = z.infer<typeof UserFlags>

export const userTable = pgTable("user", {
  ...id,
  ...timestamps,
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 255 }).notNull().unique(),
  bio: text("bio"),
  settings: json("settings").$type<UserSettings>().default({}),
  flags: json("flags").$type<UserFlags>().default({}),
})
```

### Entity with References

```typescript
// packages/core/src/order/order.sql.ts
import { pgTable, varchar, decimal, text } from "drizzle-orm/pg-core"
import { id, timestamps } from "../drizzle/types"

export const orderTable = pgTable("order", {
  ...id,
  ...timestamps,
  // Reference to user (validated in application layer, not DB foreign key)
  userId: varchar("user_id", { length: 255 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  notes: text("notes"),
})
```

## Constraints

```typescript
// NOT NULL
email: varchar("email", { length: 255 }).notNull(),

// UNIQUE
sku: varchar("sku", { length: 50 }).unique(),

// DEFAULT
isActive: boolean("is_active").default(true),
quantity: integer("quantity").default(0),
status: varchar("status", { length: 20 }).default("pending"),

// Combined
email: varchar("email", { length: 255 }).notNull().unique(),
```

## Anti-Patterns

```typescript
// ❌ Wrong: Plural table name
export const usersTable = pgTable("users", { ... })

// ❌ Wrong: Missing base types
export const userTable = pgTable("user", {
  id: varchar("id"),  // Should use ...id
  // Missing ...timestamps
})

// ❌ Wrong: Uppercase column names
Name: varchar("Name", { length: 255 }),

// ❌ Wrong: JSON without schema
settings: json("settings"),  // Missing $type and default

// ❌ Wrong: JSON schema after table
export const userTable = pgTable("user", { ... })
export const UserSettings = z.object({ ... })  // Should be BEFORE table
```

## Checklist

- [ ] File at `packages/core/src/{entity}/{entity}.sql.ts`
- [ ] Table name is singular lowercase
- [ ] Table constant is `{entity}Table`
- [ ] Spreads `...id` and `...timestamps`
- [ ] All column names are lowercase
- [ ] JSON fields have Zod schema defined BEFORE table
- [ ] JSON fields use `$type<>` and `.default({})`
