---
name: domain-entity
description: Builds domain entities using the namespace pattern with type-safe Info schemas, domain events, CRUD operations, and serialization. Use when creating new entities, implementing CRUD operations, setting up domain events, or organizing business logic. Key capabilities - Info schema with Zod and OpenAPI docs, domain event definitions, type-safe CRUD operations, serialization functions, fn wrapper for validated operations.
---

# Domain Entity Pattern

## Overview

Build domain entities using the namespace pattern with type-safe Info schemas, domain events, CRUD operations, and serialization. This power provides the structure for organizing business logic in a clean, maintainable way.

**Tech Stack**: TypeScript, Zod, OpenAPI, SST Events

## Quick references

- [namespace-structure.md](references/namespace-structure.md) - Overall namespace organization
- [crud-operations.md](references/crud-operations.md) - CRUD implementation patterns
- [event-publishing.md](references/event-publishing.md) - Domain events with SST bus

## Project Structure

```
packages/core/src/{entity}/
├── {entity}.sql.ts    # Drizzle schema (see drizzle-orm power)
└── index.ts           # Entity namespace (this power)
```

## Quick Start

### Entity Namespace

```typescript
// packages/core/src/user/index.ts
import { z } from "zod"
import { extendZodWithOpenApi } from "zod-openapi"
import { defineEvent } from "../event"
import { fn } from "../utils/fn"
import { createID } from "../utils/id"
import { createTransaction, useTransaction, afterTx } from "../drizzle/transaction"
import { userTable } from "./user.sql"
import { eq, and, isNull } from "drizzle-orm"
import { bus } from "sst/aws/bus"
import { Resource } from "sst"

extendZodWithOpenApi(z)

export namespace User {
  // 1. Info schema with OpenAPI docs
  export const Info = z.object({
    id: z.string().openapi({ description: "Unique identifier" }),
    name: z.string().nullable().openapi({ description: "User name" }),
    email: z.string().openapi({ description: "Email address" }),
  }).openapi({ ref: "User" })

  // 2. Domain events
  export const Events = {
    Created: defineEvent("user.created", z.object({ userID: Info.shape.id })),
    Updated: defineEvent("user.updated", z.object({ userID: Info.shape.id })),
    Deleted: defineEvent("user.deleted", z.object({ userID: Info.shape.id })),
  }

  // 3. CRUD operations
  export const create = fn(
    z.object({ email: z.string().email(), name: z.string().optional() }),
    async (input) => {
      const id = createID("user")
      await createTransaction(async (tx) => {
        await tx.insert(userTable).values({ id, ...input })
        await afterTx(() => bus.publish(Resource.Bus, Events.Created, { userID: id }))
      })
      return id
    }
  )

  export const findByID = fn(Info.shape.id, async (id) =>
    useTransaction((tx) =>
      tx.select().from(userTable)
        .where(and(eq(userTable.id, id), isNull(userTable.timeDeleted)))
        .then((rows) => rows.map(serialize).at(0))
    )
  )

  export const update = fn(
    Info.pick({ id: true }).merge(Info.omit({ id: true }).partial()),
    async (input) => {
      await useTransaction(async (tx) => {
        await tx.update(userTable).set(input).where(eq(userTable.id, input.id))
        await afterTx(() => bus.publish(Resource.Bus, Events.Updated, { userID: input.id }))
      })
    }
  )

  export const remove = fn(Info.shape.id, async (id) =>
    useTransaction(async (tx) => {
      await tx.update(userTable).set({ timeDeleted: new Date() }).where(eq(userTable.id, id))
      await afterTx(() => bus.publish(Resource.Bus, Events.Deleted, { userID: id }))
    })
  )

  // 4. Private serialize function
  function serialize(input: typeof userTable.$inferSelect): z.infer<typeof Info> {
    return { id: input.id, name: input.name, email: input.email }
  }
}
```

## Namespace Structure

```typescript
export namespace {EntityName} {
  // 1. Info schema (with OpenAPI docs)
  export const Info = z.object({...}).openapi({...})

  // 2. Events
  export const Events = {
    Created: defineEvent(...),
    Updated: defineEvent(...),
    Deleted: defineEvent(...),
  }

  // 3. CRUD Operations
  export const create = fn(...)
  export const findByID = fn(...)
  export const update = fn(...)
  export const remove = fn(...)
  export const list = fn(...)

  // 4. Private serialize function
  function serialize(...) {...}
}
```

## Critical Rules

### All Functions Must Accept Parameters

```typescript
// ✅ Correct
export const list = fn(
  createListParams({ name: z.string().optional() }),
  async (params) => { /* ... */ }
)

export const findByID = fn(
  Info.shape.id,
  async (id) => { /* ... */ }
)

// ❌ Wrong - will cause linter errors
export const list = fn(
  async () => { /* ... */ }
)
```

### All Logic in index.ts

```typescript
// ✅ Correct - all in index.ts
// packages/core/src/user/index.ts
export namespace User {
  export const create = fn(...)
  export const findByID = fn(...)
}

// ❌ Wrong - don't create separate files
// packages/core/src/user/actions.ts  ❌
// packages/core/src/user/types.ts    ❌
```

## Best Practices

### ✅ Do:
- **Use `fn` wrapper** for all operations
- **Use transactions** for all database operations
- **Publish events with `afterTx`** after successful operations
- **Implement soft delete** with `timeDeleted`
- **Add OpenAPI docs** to all Info schema fields
- **Keep all logic in `index.ts`**

### ❌ Don't:
- **Don't create `actions.ts` or `types.ts`** files
- **Don't skip the `fn` wrapper**
- **Don't publish events before transaction commits**
- **Don't use hard delete** (use soft delete)

---

**License:** MIT
