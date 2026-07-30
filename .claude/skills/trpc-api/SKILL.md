---
name: trpc-api
description: Builds type-safe tRPC APIs that expose entity namespace methods with proper authentication and testing. Use when creating tRPC routers, implementing API authentication, or writing tRPC tests. Key capabilities - type-safe procedures that expose entity methods, privateQuery/privateMutation wrappers for auth, role-based access control, comprehensive testing patterns with caller helpers.
---

# tRPC API Patterns

## Overview

Build type-safe tRPC APIs that expose entity namespace methods with proper authentication and testing. This power provides patterns for creating consistent, secure, and well-tested tRPC routers.

**Tech Stack**: tRPC, TypeScript, Bun

## Quick references

- [trpc-implementation.md](references/trpc-implementation.md) - Router implementation patterns
- [trpc-testing.md](references/trpc-testing.md) - Testing patterns with caller helpers

## Project Structure

```
packages/functions/
├── src/
│   └── trpc/
│       ├── index.ts               # Router registration & exports
│       ├── createRouter.ts        # Router creator
│       ├── utils.ts               # Procedure wrappers
│       └── routers/
│           └── {entity}.ts        # Entity router
└── tests/
    └── trpc/
        └── {entity}.test.ts       # Entity tRPC tests
```

## Quick Start

### 1. Create Router

```typescript
// packages/functions/src/trpc/routers/product.ts
import { Product } from "@project-name/core/product"
import { t } from "../createRouter"
import { privateMutation, privateQuery, publicQuery } from "../utils"

export const productRouter = t.router({
  // Public queries
  list: publicQuery(Product.list),
  findById: publicQuery(Product.findByID),
  
  // Protected mutations
  create: privateMutation(Product.create),
  update: privateMutation(Product.update),
  remove: privateMutation(Product.remove),
})
```

### 2. Register Router

```typescript
// packages/functions/src/trpc/index.ts
import { productRouter } from "./routers/product"

export const appRouter = t.router({
  product: productRouter,
  // ... other routers
})

export type AppRouter = typeof appRouter
```

### 3. Write Tests

```typescript
// packages/functions/tests/trpc/product.test.ts
import { afterEach, describe, expect, it } from "bun:test"
import { db } from "@project-name/core/drizzle"
import { productTable } from "@project-name/core/product/product.sql"
import { createCaller } from "../../src/trpc"

function createTestCaller(userContext?: { userID: string } | null) {
  return createCaller(userContext ? { user: userContext } : {})
}

describe("Product tRPC Router", () => {
  const authenticatedUser = { userID: "usr_test" }
  const testProduct = { name: "Test Product", price: 1999 }

  afterEach(async () => {
    await db.delete(productTable)
  })

  describe("create", () => {
    it("creates product with valid input", async () => {
      const caller = createTestCaller(authenticatedUser)
      
      const id = await caller.product.create(testProduct)
      
      expect(id).toStartWith("prd_")
      
      const product = await caller.product.findById(id)
      expect(product?.name).toBe(testProduct.name)
    })

    it("requires authentication", async () => {
      const unauthenticatedCaller = createTestCaller(null)
      
      await expect(
        unauthenticatedCaller.product.create(testProduct)
      ).rejects.toThrow()
    })
  })
})
```

## Procedure Wrappers

| Wrapper | Auth Required | Use Case |
|---------|---------------|----------|
| `publicQuery` | ❌ | Public read operations |
| `publicMutation` | ❌ | Public write operations (rare) |
| `privateQuery` | ✅ | Protected read operations |
| `privateMutation` | ✅ | Protected write operations |

### Role-Based Access

```typescript
import { UserRole } from "@project-name/core/user/user.types"

export const productRouter = t.router({
  // Admin-only operation
  remove: privateMutation(Product.remove, UserRole.Admin),
  
  // Multiple roles allowed
  markAsShipped: privateMutation(Order.markAsShipped, UserRole.Shipper, UserRole.Admin),
})
```

## Best Practices

### ✅ Do:
- **Expose ALL entity namespace methods** - not just CRUD
- **Use correct procedure wrappers** for security
- **Reference entity methods directly** - don't reimplement logic
- **Test both authenticated and unauthenticated** calls

### ❌ Don't:
- **Don't create new handlers** - handler exists in `src/api.ts`
- **Don't reimplement entity logic** - just expose namespace methods
- **Don't limit to CRUD** - expose all domain methods
- **Don't skip auth tests** - test both success and failure

## Troubleshooting

### "Cannot find module"
Ensure router is registered in `index.ts`:
```typescript
export const appRouter = t.router({
  product: productRouter,  // Must be registered
})
```

### Type errors with caller
Use proper type inference:
```typescript
import type { AppRouter } from "../../src/trpc"
import { inferProcedureInput } from "@trpc/server"

type CreateInput = inferProcedureInput<AppRouter["product"]["create"]>
```

---

**License:** MIT
