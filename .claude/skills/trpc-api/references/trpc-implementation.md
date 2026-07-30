# tRPC Implementation Standards

Standards for implementing tRPC routers that expose entity namespace methods.

## File Location

Router files MUST be at: `packages/functions/src/trpc/routers/{entityName}.ts`

## Required Imports

```typescript
import { {EntityName} } from "@project-name/core/{entityName}"
import { t } from "../createRouter"
import { privateMutation, privateQuery, publicQuery, publicMutation } from "../utils"

// Optional: For role-based access
import { UserRole } from "@project-name/core/user/user.types"
```

## Router Structure

```typescript
export const {entityName}Router = t.router({
  // Public queries
  list: publicQuery({EntityName}.list),
  findById: publicQuery({EntityName}.findByID),
  
  // Protected mutations
  create: privateMutation({EntityName}.create),
  update: privateMutation({EntityName}.update),
  remove: privateMutation({EntityName}.remove),
  
  // Domain-specific operations
  // ... expose ALL entity namespace methods
})
```

## Procedure Wrappers

### Public Query (No Auth)

```typescript
// Anyone can call this
list: publicQuery({EntityName}.list),
findById: publicQuery({EntityName}.findByID),
```

### Private Query (Auth Required)

```typescript
// Only authenticated users
findByUser: privateQuery({EntityName}.findByUser),
getSettings: privateQuery({EntityName}.getSettings),
```

### Private Mutation (Auth Required)

```typescript
// Only authenticated users can modify
create: privateMutation({EntityName}.create),
update: privateMutation({EntityName}.update),
remove: privateMutation({EntityName}.remove),
```

### Role-Based Access

```typescript
import { UserRole } from "@project-name/core/user/user.types"

// Single role required
remove: privateMutation({EntityName}.remove, UserRole.Admin),

// Multiple roles allowed (any of these)
markAsShipped: privateMutation(Order.markAsShipped, UserRole.Shipper, UserRole.Admin),
```

## Critical Rules

### Expose ALL Entity Methods

Don't limit to CRUD - expose all domain methods:

```typescript
// ✅ Correct - exposes all methods
export const orderRouter = t.router({
  // Standard CRUD
  create: privateMutation(Order.create),
  findById: privateQuery(Order.findByID),
  update: privateMutation(Order.update),
  remove: privateMutation(Order.remove),
  
  // Domain-specific operations
  checkout: privateMutation(Order.checkout),
  calculateTax: privateMutation(Order.calculateTax),
  applyPromoCode: privateMutation(Order.applyPromoCode),
  validateShippingAddress: privateMutation(Order.validateShippingAddress),
  findPending: privateQuery(Order.findPending),
  findByStatus: privateQuery(Order.findByStatus),
  markAsShipped: privateMutation(Order.markAsShipped, UserRole.Shipper, UserRole.Admin),
  cancelOrder: privateMutation(Order.cancelOrder),
  refundOrder: privateMutation(Order.refundOrder, UserRole.Admin),
  generateInvoice: privateMutation(Order.generateInvoice),
})

// ❌ Wrong - only CRUD, missing domain methods
export const orderRouter = t.router({
  create: privateMutation(Order.create),
  findById: privateQuery(Order.findByID),
  update: privateMutation(Order.update),
  remove: privateMutation(Order.remove),
  // Missing: checkout, calculateTax, etc.
})
```

### Reference Entity Methods Directly

Don't reimplement logic:

```typescript
// ✅ Correct - direct reference
create: privateMutation(Order.create),

// ❌ Wrong - reimplementing logic
create: privateMutation(
  z.object({ /* schema */ }),
  async ({ input }) => {
    // Don't reimplement - use Order.create
    const order = await findOrder(input.orderId)
    // ...
  }
),
```

### Don't Create New Handlers

The handler already exists in `src/api.ts`:

```typescript
// ❌ Wrong - don't create this
// packages/functions/src/trpc/handler.ts
export const trpcHandler = awsLambdaRequestHandler({
  router: appRouter,
  createContext,
})

// ✅ Correct - handler is already in src/api.ts
```

## Router Registration

Register in `packages/functions/src/trpc/index.ts`:

```typescript
import { {entityName}Router } from "./routers/{entityName}"

export const appRouter = t.router({
  {entityName}: {entityName}Router,
  // ... other routers
})

export type AppRouter = typeof appRouter

// Export caller for testing
export { createCaller } from "./createRouter"
```

## Complete Example

```typescript
// packages/functions/src/trpc/routers/product.ts
import { Product } from "@project-name/core/product"
import { UserRole } from "@project-name/core/user/user.types"
import { t } from "../createRouter"
import { privateMutation, privateQuery, publicQuery } from "../utils"

export const productRouter = t.router({
  // Public queries - anyone can view products
  list: publicQuery(Product.list),
  findById: publicQuery(Product.findByID),
  findBySku: publicQuery(Product.findBySku),
  search: publicQuery(Product.search),
  
  // Protected mutations - authenticated users
  create: privateMutation(Product.create),
  update: privateMutation(Product.update),
  
  // Admin-only operations
  remove: privateMutation(Product.remove, UserRole.Admin),
  bulkUpdate: privateMutation(Product.bulkUpdate, UserRole.Admin),
  
  // Domain-specific operations
  updateStock: privateMutation(Product.updateStock),
  applyDiscount: privateMutation(Product.applyDiscount),
  findLowStock: privateQuery(Product.findLowStock),
  findByCategory: publicQuery(Product.findByCategory),
})
```

```typescript
// packages/functions/src/trpc/index.ts
import { userRouter } from "./routers/user"
import { productRouter } from "./routers/product"
import { orderRouter } from "./routers/order"
import { t } from "./createRouter"

export const appRouter = t.router({
  user: userRouter,
  product: productRouter,
  order: orderRouter,
})

export type AppRouter = typeof appRouter
export { createCaller } from "./createRouter"
```

## Checklist

- [ ] Router file at `packages/functions/src/trpc/routers/{entityName}.ts`
- [ ] Exported as `{entityName}Router`
- [ ] Registered in `index.ts`
- [ ] Exposes ALL entity namespace methods
- [ ] Uses correct procedure wrappers (public/private)
- [ ] Role-based access where needed
- [ ] References entity methods directly (no reimplementation)
- [ ] No new handler created (uses existing)
