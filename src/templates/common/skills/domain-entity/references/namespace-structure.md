# Entity Namespace Structure

Organization pattern for domain entities.

## File Location

Entity namespaces MUST be at: `packages/core/src/{entityName}/index.ts`

**CRITICAL**: ALL business logic goes in `index.ts`. Never create `actions.ts` or `types.ts`.

## Required Imports

```typescript
import { z } from "zod"
import { extendZodWithOpenApi } from "zod-openapi"
import { defineEvent } from "../event"
import { fn } from "../utils/fn"
import { createID } from "../utils/id"
import { afterTx, createTransaction, useTransaction } from "../drizzle/transaction"
import { {entityName}Table } from "./{entityName}.sql"
import { bus } from "sst/aws/bus"
import { Resource } from "sst"
import { eq, and, isNull, desc, asc, count, ilike, gte, lte } from "drizzle-orm"
import { Common } from "../common"
import { Examples } from "../examples"
import { createListParams } from "../utils/list"

extendZodWithOpenApi(z)
```

## Namespace Structure

```typescript
export namespace {EntityName} {
  // 1. Info schema (with OpenAPI docs)
  export const Info = z.object({...}).openapi({...})

  // 2. Events
  export const Events = {...}

  // 3. CRUD Operations
  export const create = fn(...)
  export const findByID = fn(...)
  export const update = fn(...)
  export const remove = fn(...)
  export const list = fn(...)

  // 4. Additional domain operations
  export const findByEmail = fn(...)
  export const activate = fn(...)

  // 5. Private serialize function
  function serialize(...) {...}
}
```

## 1. Info Schema

Define with OpenAPI documentation for all fields:

```typescript
export const Info = z.object({
  id: z.string().openapi({
    description: Common.IdDescription,
    example: Examples.User.id,
  }),
  name: z.string().nullable().openapi({
    description: "Name of the user.",
    example: Examples.User.name,
  }),
  email: z.string().openapi({
    description: "Email address of the user.",
    example: Examples.User.email,
  }),
  status: z.enum(["active", "inactive"]).openapi({
    description: "Current status.",
    example: "active",
  }),
  createdAt: z.date().openapi({
    description: "When the entity was created.",
  }),
}).openapi({
  ref: "User",
  description: "A user in the system.",
  example: Examples.User,
})
```

## 2. Events

Define domain events using `defineEvent`:

```typescript
export const Events = {
  Created: defineEvent(
    "user.created",
    z.object({ userID: Info.shape.id })
  ),
  Updated: defineEvent(
    "user.updated",
    z.object({ userID: Info.shape.id })
  ),
  Deleted: defineEvent(
    "user.deleted",
    z.object({ userID: Info.shape.id })
  ),
  // Domain-specific events
  Activated: defineEvent(
    "user.activated",
    z.object({ userID: Info.shape.id })
  ),
}
```

## 3. Operations

All operations use the `fn` wrapper:

```typescript
export const create = fn(
  z.object({
    email: z.string().email().openapi({ description: "Email address" }),
    name: z.string().optional().openapi({ description: "User name" }),
  }),
  async (input) => {
    const id = createID("user")
    await createTransaction(async (tx) => {
      await tx.insert(userTable).values({ id, ...input })
      await afterTx(() => bus.publish(Resource.Bus, Events.Created, { userID: id }))
    })
    return id
  }
)
```

## 4. Serialize Function

Private function to transform DB row to Info type:

```typescript
function serialize(
  input: typeof userTable.$inferSelect
): z.infer<typeof Info> {
  return {
    id: input.id,
    name: input.name,
    email: input.email,
    status: input.status ?? "active",
    createdAt: input.timeCreated,
  }
}
```

## Complete Example

```typescript
import { z } from "zod"
import { extendZodWithOpenApi } from "zod-openapi"
import { defineEvent } from "../event"
import { fn } from "../utils/fn"
import { createID } from "../utils/id"
import { afterTx, createTransaction, useTransaction } from "../drizzle/transaction"
import { productTable } from "./product.sql"
import { bus } from "sst/aws/bus"
import { Resource } from "sst"
import { eq, and, isNull, desc, count, ilike } from "drizzle-orm"
import { Common } from "../common"
import { Examples } from "../examples"
import { createListParams } from "../utils/list"

extendZodWithOpenApi(z)

export namespace Product {
  // 1. Info schema
  export const Info = z.object({
    id: z.string().openapi({ description: Common.IdDescription }),
    name: z.string().openapi({ description: "Product name" }),
    price: z.number().openapi({ description: "Price in cents" }),
    inStock: z.boolean().openapi({ description: "Availability" }),
  }).openapi({ ref: "Product" })

  // 2. Events
  export const Events = {
    Created: defineEvent("product.created", z.object({ productID: Info.shape.id })),
    Updated: defineEvent("product.updated", z.object({ productID: Info.shape.id })),
    Deleted: defineEvent("product.deleted", z.object({ productID: Info.shape.id })),
  }

  // 3. CRUD Operations
  export const create = fn(
    z.object({
      name: z.string(),
      price: z.number().positive(),
      inStock: z.boolean().default(true),
    }),
    async (input) => {
      const id = createID("product")
      await createTransaction(async (tx) => {
        await tx.insert(productTable).values({ id, ...input })
        await afterTx(() => bus.publish(Resource.Bus, Events.Created, { productID: id }))
      })
      return id
    }
  )

  export const findByID = fn(Info.shape.id, async (id) =>
    useTransaction((tx) =>
      tx.select().from(productTable)
        .where(and(eq(productTable.id, id), isNull(productTable.timeDeleted)))
        .then((rows) => rows.map(serialize).at(0))
    )
  )

  export const update = fn(
    Info.pick({ id: true }).merge(Info.omit({ id: true }).partial()),
    async (input) => {
      await useTransaction(async (tx) => {
        await tx.update(productTable).set(input).where(eq(productTable.id, input.id))
        await afterTx(() => bus.publish(Resource.Bus, Events.Updated, { productID: input.id }))
      })
    }
  )

  export const remove = fn(Info.shape.id, async (id) =>
    useTransaction(async (tx) => {
      await tx.update(productTable).set({ timeDeleted: new Date() }).where(eq(productTable.id, id))
      await afterTx(() => bus.publish(Resource.Bus, Events.Deleted, { productID: id }))
    })
  )

  export const list = fn(
    createListParams({ name: z.string().optional() }),
    async (params) => {
      return await useTransaction(async (tx) => {
        const offset = (params.page - 1) * params.perPage
        const where = and(
          isNull(productTable.timeDeleted),
          params.name ? ilike(productTable.name, `%${params.name}%`) : undefined,
        )

        const data = await tx.select().from(productTable)
          .where(where).limit(params.perPage).offset(offset)
          .orderBy(desc(productTable.timeCreated))

        const total = await tx.select({ count: count() })
          .from(productTable).where(where)
          .then((r) => r[0]?.count ?? 0)

        return { data: data.map(serialize), pageCount: Math.ceil(total / params.perPage) }
      })
    }
  )

  // 4. Serialize
  function serialize(input: typeof productTable.$inferSelect): z.infer<typeof Info> {
    return {
      id: input.id,
      name: input.name,
      price: Number(input.price),
      inStock: input.inStock ?? true,
    }
  }
}
```

## Checklist

- [ ] File at `packages/core/src/{entity}/index.ts`
- [ ] Uses namespace pattern
- [ ] Info schema with OpenAPI docs on all fields
- [ ] Events defined (Created, Updated, Deleted)
- [ ] All operations use `fn` wrapper
- [ ] All functions accept parameters
- [ ] Private `serialize` function implemented
- [ ] No separate `actions.ts` or `types.ts` files
