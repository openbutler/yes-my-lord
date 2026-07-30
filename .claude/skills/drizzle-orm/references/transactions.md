# Drizzle Transactions

Patterns for safe database operations with transactions.

## Transaction Helpers

Import from `packages/core/src/drizzle/transaction`:

```typescript
import { createTransaction, useTransaction, afterTx } from "../drizzle/transaction"
```

| Helper | Purpose | Use Case |
|--------|---------|----------|
| `useTransaction` | Read operations | SELECT queries |
| `createTransaction` | Write operations | INSERT, UPDATE, DELETE |
| `afterTx` | Post-commit actions | Events, notifications |

## Read Operations

Use `useTransaction` for SELECT queries:

```typescript
// Single record
const user = await useTransaction((tx) =>
  tx
    .select()
    .from(userTable)
    .where(eq(userTable.id, id))
    .then((rows) => rows.at(0))
)

// Multiple records
const users = await useTransaction((tx) =>
  tx
    .select()
    .from(userTable)
    .where(isNull(userTable.timeDeleted))
)

// With joins
const ordersWithUsers = await useTransaction((tx) =>
  tx
    .select()
    .from(orderTable)
    .innerJoin(userTable, eq(orderTable.userId, userTable.id))
)
```

## Write Operations

Use `createTransaction` for INSERT, UPDATE, DELETE:

```typescript
// Insert
await createTransaction(async (tx) => {
  await tx.insert(userTable).values({
    id,
    email: input.email,
    name: input.name,
  })
})

// Update
await createTransaction(async (tx) => {
  await tx
    .update(userTable)
    .set({ name: input.name })
    .where(eq(userTable.id, input.id))
})

// Delete (soft delete)
await createTransaction(async (tx) => {
  await tx
    .update(userTable)
    .set({ timeDeleted: new Date() })
    .where(eq(userTable.id, id))
})
```

## Post-Commit Actions

Use `afterTx` for actions that should run after successful commit:

```typescript
await createTransaction(async (tx) => {
  // Database operation
  await tx.insert(userTable).values({ id, email })
  
  // This runs AFTER the transaction commits successfully
  await afterTx(() => 
    bus.publish(Resource.Bus, Events.Created, { userID: id })
  )
})
```

**Why `afterTx`?**
- Events should only publish if the transaction succeeds
- Prevents orphaned events if transaction rolls back
- Ensures data consistency

## Common Patterns

### Create with Event

```typescript
export const create = fn(schema, async (input) => {
  const id = createID("user")
  
  await createTransaction(async (tx) => {
    await tx.insert(userTable).values({ id, ...input })
    
    await afterTx(() =>
      bus.publish(Resource.Bus, Events.Created, { userID: id })
    )
  })
  
  return id
})
```

### Update with Event

```typescript
export const update = fn(schema, async (input) => {
  await useTransaction(async (tx) => {
    await tx
      .update(userTable)
      .set({ name: input.name, email: input.email })
      .where(eq(userTable.id, input.id))
    
    await afterTx(() =>
      bus.publish(Resource.Bus, Events.Updated, { userID: input.id })
    )
  })
})
```

### Find with Transform

```typescript
export const findByID = fn(schema, async (id) =>
  useTransaction((tx) =>
    tx
      .select()
      .from(userTable)
      .where(and(
        eq(userTable.id, id),
        isNull(userTable.timeDeleted)
      ))
      .then((rows) => rows.map(serialize).at(0))
  )
)
```

### List with Pagination

```typescript
export const list = fn(schema, async (params) => {
  return await useTransaction(async (tx) => {
    const offset = (params.page - 1) * params.perPage
    
    const where = and(
      isNull(userTable.timeDeleted),
      params.name ? ilike(userTable.name, `%${params.name}%`) : undefined,
    )
    
    const data = await tx
      .select()
      .from(userTable)
      .where(where)
      .limit(params.perPage)
      .offset(offset)
      .orderBy(desc(userTable.timeCreated))
    
    const total = await tx
      .select({ count: count() })
      .from(userTable)
      .where(where)
      .then((r) => r[0]?.count ?? 0)
    
    return {
      data: data.map(serialize),
      pageCount: Math.ceil(total / params.perPage),
    }
  })
})
```

### Nested Transaction

For complex operations that need both data and count:

```typescript
const { data, total } = await tx.transaction(async (innerTx) => {
  const data = await innerTx
    .select()
    .from(userTable)
    .where(where)
    .limit(params.perPage)
    .offset(offset)
  
  const total = await innerTx
    .select({ count: count() })
    .from(userTable)
    .where(where)
    .then((r) => r[0]?.count ?? 0)
  
  return { data, total }
})
```

## Query Helpers

Common Drizzle query helpers:

```typescript
import { eq, and, or, isNull, desc, asc, count, ilike, gte, lte } from "drizzle-orm"

// Equality
eq(userTable.id, id)

// Multiple conditions
and(
  eq(userTable.id, id),
  isNull(userTable.timeDeleted)
)

// OR conditions
or(
  eq(userTable.status, "active"),
  eq(userTable.status, "pending")
)

// Null check
isNull(userTable.timeDeleted)

// Sorting
desc(userTable.timeCreated)
asc(userTable.name)

// Count
count()

// Case-insensitive LIKE
ilike(userTable.name, `%${search}%`)

// Range
gte(userTable.timeCreated, startDate)
lte(userTable.timeCreated, endDate)
```

## Anti-Patterns

```typescript
// ❌ Wrong: Direct db access without transaction
const user = await db.select().from(userTable)

// ❌ Wrong: Event before transaction completes
await bus.publish(Events.Created, { userID: id })
await tx.insert(userTable).values({ id })

// ❌ Wrong: Using useTransaction for writes
await useTransaction(async (tx) => {
  await tx.insert(userTable).values({ id })  // Should use createTransaction
})
```

## Checklist

- [ ] Read operations use `useTransaction`
- [ ] Write operations use `createTransaction`
- [ ] Events published with `afterTx`
- [ ] Soft deletes use `timeDeleted`
- [ ] Queries filter out deleted records with `isNull(timeDeleted)`
