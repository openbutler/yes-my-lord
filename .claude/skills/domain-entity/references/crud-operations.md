# CRUD Operations

Implementation patterns for entity CRUD operations.

## Function Wrapper

All operations use the `fn` utility for type-safe validation:

```typescript
import { fn } from "../utils/fn"

export const create = fn(
  inputSchema,  // Zod schema for input validation
  async (input) => {
    // Implementation
  }
)
```

## Create Operation

```typescript
export const create = fn(
  z.object({
    email: z.string().email().openapi({
      description: "The user's email address.",
      example: Examples.User.email,
    }),
    name: z.string().optional().openapi({
      description: "The user's name.",
      example: Examples.User.name,
    }),
  }),
  async (input) => {
    const id = createID("user")
    
    await createTransaction(async (tx) => {
      await tx.insert(userTable).values({
        id,
        email: input.email,
        name: input.name,
      })
      
      await afterTx(() =>
        bus.publish(Resource.Bus, Events.Created, { userID: id })
      )
    })
    
    return id
  }
)
```

**Key points:**
- Generate ID with `createID("{entity}")`
- Use `createTransaction` for writes
- Publish event with `afterTx`
- Return the created ID

## Find by ID Operation

```typescript
export const findByID = fn(
  Info.shape.id,
  async (id) => useTransaction((tx) =>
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

**Key points:**
- Use `Info.shape.id` as input schema
- Use `useTransaction` for reads
- Filter out soft-deleted records
- Return serialized entity or undefined

## Update Operation

```typescript
export const update = fn(
  Info.pick({ id: true }).merge(
    Info.pick({ name: true, email: true }).partial()
  ),
  async (input) => {
    await useTransaction(async (tx) => {
      await tx
        .update(userTable)
        .set({
          name: input.name,
          email: input.email,
        })
        .where(eq(userTable.id, input.id))
      
      await afterTx(() =>
        bus.publish(Resource.Bus, Events.Updated, { userID: input.id })
      )
    })
  }
)
```

**Key points:**
- Require `id`, make other fields optional with `.partial()`
- Use `useTransaction` (or `createTransaction` for complex updates)
- Publish event with `afterTx`

## Remove Operation (Soft Delete)

```typescript
export const remove = fn(
  Info.shape.id,
  async (id) => useTransaction(async (tx) => {
    await tx
      .update(userTable)
      .set({ timeDeleted: new Date() })
      .where(eq(userTable.id, id))
    
    await afterTx(() =>
      bus.publish(Resource.Bus, Events.Deleted, { userID: id })
    )
  })
)
```

**Key points:**
- Set `timeDeleted` instead of deleting
- Publish Deleted event
- Entity won't appear in normal queries

## List Operation

```typescript
import { createListParams } from "../utils/list"

export const list = fn(
  createListParams({
    name: z.string().optional(),
    email: z.string().optional(),
    status: z.enum(["active", "inactive"]).optional(),
  }),
  async (params) => {
    try {
      return await useTransaction(async (tx) => {
        const offset = (params.page - 1) * params.perPage

        // Build where conditions
        const where = and(
          isNull(userTable.timeDeleted),
          params.name ? ilike(userTable.name, `%${params.name}%`) : undefined,
          params.email ? ilike(userTable.email, `%${params.email}%`) : undefined,
          params.status ? eq(userTable.status, params.status) : undefined,
          params.timeCreated?.length === 2
            ? and(
                params.timeCreated[0]
                  ? gte(userTable.timeCreated, params.timeCreated[0])
                  : undefined,
                params.timeCreated[1]
                  ? lte(userTable.timeCreated, params.timeCreated[1])
                  : undefined,
              )
            : undefined,
        )

        // Build order by
        const orderBy =
          params.sort.length > 0
            ? params.sort.map((item) => {
                const column = userTable[item.id as keyof typeof userTable]
                if (column && typeof column === "object" && "dataType" in column) {
                  return item.desc ? desc(column) : asc(column)
                }
                return item.desc
                  ? desc(userTable.timeCreated)
                  : asc(userTable.timeCreated)
              })
            : [desc(userTable.timeCreated)]

        // Execute queries
        const { data, total } = await tx.transaction(async (innerTx) => {
          const data = await innerTx
            .select()
            .from(userTable)
            .limit(params.perPage)
            .offset(offset)
            .where(where)
            .orderBy(...orderBy)

          const total = await innerTx
            .select({ count: count() })
            .from(userTable)
            .where(where)
            .execute()
            .then((res) => res[0]?.count ?? 0)

          return { data, total }
        })

        const pageCount = Math.ceil(total / params.perPage)
        return { data: data.map(serialize), pageCount }
      })
    } catch (_err) {
      return { data: [], pageCount: 0 }
    }
  },
)
```

**Key points:**
- Use `createListParams` with entity-specific filters
- Default page size: 10, max: 100
- Offset-based pagination
- Filter out soft-deleted records
- Support text search with `ilike`
- Support date range filtering
- Flexible sorting
- Return `{ data, pageCount }`

## Additional Operations

### Find by Field

```typescript
export const findByEmail = fn(
  z.string().email(),
  async (email) => useTransaction((tx) =>
    tx
      .select()
      .from(userTable)
      .where(and(
        eq(userTable.email, email),
        isNull(userTable.timeDeleted)
      ))
      .then((rows) => rows.map(serialize).at(0))
  )
)
```

### Find Multiple

```typescript
export const findByIds = fn(
  z.array(Info.shape.id),
  async (ids) => useTransaction((tx) =>
    tx
      .select()
      .from(userTable)
      .where(and(
        inArray(userTable.id, ids),
        isNull(userTable.timeDeleted)
      ))
      .then((rows) => rows.map(serialize))
  )
)
```

### Domain-Specific Operation

```typescript
export const activate = fn(
  Info.shape.id,
  async (id) => {
    await useTransaction(async (tx) => {
      await tx
        .update(userTable)
        .set({ status: "active", activatedAt: new Date() })
        .where(eq(userTable.id, id))
      
      await afterTx(() =>
        bus.publish(Resource.Bus, Events.Activated, { userID: id })
      )
    })
  }
)
```

## Serialize Function

Transform DB row to Info type:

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

**Key points:**
- Private function (not exported)
- Handle nullable fields
- Transform types if needed (e.g., Decimal to number)

## Critical Rules

### All Functions Must Accept Parameters

```typescript
// ✅ Correct
export const list = fn(
  createListParams({ name: z.string().optional() }),
  async (params) => { /* ... */ }
)

// ❌ Wrong - no parameters
export const list = fn(
  async () => { /* ... */ }
)
```

### Always Use Transactions

```typescript
// ✅ Correct
export const findByID = fn(schema, async (id) =>
  useTransaction((tx) => tx.select()...)
)

// ❌ Wrong - direct db access
export const findByID = fn(schema, async (id) =>
  db.select()...
)
```

### Always Publish Events After Operations

```typescript
// ✅ Correct
await createTransaction(async (tx) => {
  await tx.insert(...)
  await afterTx(() => bus.publish(...))
})

// ❌ Wrong - event before operation
await bus.publish(...)
await tx.insert(...)
```

## Checklist

- [ ] All operations use `fn` wrapper
- [ ] All operations accept parameters
- [ ] Create uses `createTransaction` and returns ID
- [ ] Find operations filter out soft-deleted records
- [ ] Update uses partial schema for optional fields
- [ ] Remove sets `timeDeleted` (soft delete)
- [ ] List uses `createListParams` with pagination
- [ ] Events published with `afterTx`
- [ ] Serialize function handles all fields
