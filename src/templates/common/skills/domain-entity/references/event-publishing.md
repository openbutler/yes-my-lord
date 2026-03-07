# Event Publishing

Domain events with SST EventBus.

## Event Definition

Define events using `defineEvent`:

```typescript
import { defineEvent } from "../event"
import { z } from "zod"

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
}
```

## Event Naming Convention

Format: `{entity}.{action}`

| Event | Name |
|-------|------|
| Entity created | `user.created` |
| Entity updated | `user.updated` |
| Entity deleted | `user.deleted` |
| Domain action | `order.shipped` |
| Status change | `subscription.activated` |

## Publishing Events

Always publish events with `afterTx` to ensure they only fire after successful transaction:

```typescript
import { bus } from "sst/aws/bus"
import { Resource } from "sst"
import { afterTx, createTransaction } from "../drizzle/transaction"

export const create = fn(schema, async (input) => {
  const id = createID("user")
  
  await createTransaction(async (tx) => {
    // Database operation
    await tx.insert(userTable).values({ id, ...input })
    
    // Event published AFTER transaction commits
    await afterTx(() =>
      bus.publish(Resource.Bus, Events.Created, { userID: id })
    )
  })
  
  return id
})
```

## Why afterTx?

```typescript
// ✅ Correct - event fires only if transaction succeeds
await createTransaction(async (tx) => {
  await tx.insert(userTable).values({ id, ...input })
  await afterTx(() => bus.publish(Resource.Bus, Events.Created, { userID: id }))
})

// ❌ Wrong - event fires even if transaction fails
await bus.publish(Resource.Bus, Events.Created, { userID: id })
await tx.insert(userTable).values({ id, ...input })  // If this fails, event already sent!

// ❌ Wrong - event fires before commit
await createTransaction(async (tx) => {
  await tx.insert(userTable).values({ id, ...input })
  await bus.publish(Resource.Bus, Events.Created, { userID: id })  // Transaction might still rollback!
})
```

## Standard Events

Every entity should have these events:

```typescript
export const Events = {
  // Lifecycle events
  Created: defineEvent("{entity}.created", z.object({ {entity}ID: Info.shape.id })),
  Updated: defineEvent("{entity}.updated", z.object({ {entity}ID: Info.shape.id })),
  Deleted: defineEvent("{entity}.deleted", z.object({ {entity}ID: Info.shape.id })),
}
```

## Domain-Specific Events

Add events for important domain actions:

```typescript
export const Events = {
  // Standard lifecycle
  Created: defineEvent("order.created", z.object({ orderID: Info.shape.id })),
  Updated: defineEvent("order.updated", z.object({ orderID: Info.shape.id })),
  Deleted: defineEvent("order.deleted", z.object({ orderID: Info.shape.id })),
  
  // Domain-specific
  Submitted: defineEvent("order.submitted", z.object({ 
    orderID: Info.shape.id,
    totalAmount: z.number(),
  })),
  Shipped: defineEvent("order.shipped", z.object({ 
    orderID: Info.shape.id,
    trackingNumber: z.string(),
  })),
  Delivered: defineEvent("order.delivered", z.object({ 
    orderID: Info.shape.id,
    deliveredAt: z.date(),
  })),
  Cancelled: defineEvent("order.cancelled", z.object({ 
    orderID: Info.shape.id,
    reason: z.string().optional(),
  })),
}
```

## Event Payloads

Keep payloads minimal - include only what's needed:

```typescript
// ✅ Good - minimal payload
Created: defineEvent("user.created", z.object({ 
  userID: Info.shape.id 
}))

// ✅ Good - includes relevant data for the action
Shipped: defineEvent("order.shipped", z.object({ 
  orderID: Info.shape.id,
  trackingNumber: z.string(),
}))

// ❌ Avoid - too much data in payload
Created: defineEvent("user.created", z.object({ 
  userID: Info.shape.id,
  name: z.string(),
  email: z.string(),
  createdAt: z.date(),
  // ... entire entity
}))
```

## Publishing in Operations

### Create

```typescript
export const create = fn(schema, async (input) => {
  const id = createID("user")
  await createTransaction(async (tx) => {
    await tx.insert(userTable).values({ id, ...input })
    await afterTx(() => bus.publish(Resource.Bus, Events.Created, { userID: id }))
  })
  return id
})
```

### Update

```typescript
export const update = fn(schema, async (input) => {
  await useTransaction(async (tx) => {
    await tx.update(userTable).set(input).where(eq(userTable.id, input.id))
    await afterTx(() => bus.publish(Resource.Bus, Events.Updated, { userID: input.id }))
  })
})
```

### Remove

```typescript
export const remove = fn(schema, async (id) => {
  await useTransaction(async (tx) => {
    await tx.update(userTable).set({ timeDeleted: new Date() }).where(eq(userTable.id, id))
    await afterTx(() => bus.publish(Resource.Bus, Events.Deleted, { userID: id }))
  })
})
```

### Domain Action

```typescript
export const ship = fn(
  z.object({ 
    id: Info.shape.id, 
    trackingNumber: z.string() 
  }),
  async (input) => {
    await useTransaction(async (tx) => {
      await tx
        .update(orderTable)
        .set({ status: "shipped", trackingNumber: input.trackingNumber })
        .where(eq(orderTable.id, input.id))
      
      await afterTx(() => 
        bus.publish(Resource.Bus, Events.Shipped, { 
          orderID: input.id,
          trackingNumber: input.trackingNumber,
        })
      )
    })
  }
)
```

## Checklist

- [ ] Events defined with `defineEvent`
- [ ] Event names follow `{entity}.{action}` format
- [ ] Standard events: Created, Updated, Deleted
- [ ] Domain-specific events for important actions
- [ ] All events published with `afterTx`
- [ ] Payloads are minimal (ID + relevant data)
