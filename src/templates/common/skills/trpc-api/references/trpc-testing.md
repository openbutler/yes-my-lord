# tRPC Testing Standards

Standards for writing tRPC API tests with proper authentication testing.

## File Location

Test files MUST be at: `packages/functions/tests/trpc/{entityName}.test.ts`

## Required Imports

```typescript
import { afterEach, describe, expect, it } from "bun:test"
import { db } from "@project-name/core/drizzle"
import { {entityName}Table } from "@project-name/core/{entityName}/{entityName}.sql"
import { inferProcedureInput } from "@trpc/server"
import { createCaller } from "../../src/trpc"
import type { AppRouter } from "../../src/trpc"
```

## Test Setup

### Type Definitions

```typescript
// Input types from router
type CreateInput = inferProcedureInput<AppRouter["{entityName}"]["create"]>
type UpdateInput = inferProcedureInput<AppRouter["{entityName}"]["update"]>
```

### Caller Helper

```typescript
// Helper to create a caller with specified user context
function createTestCaller(userContext?: { userID: string } | null | undefined) {
  return createCaller(userContext ? { user: userContext } : {})
}
```

### Test Users

```typescript
// Authenticated user
const authenticatedUser = { userID: "usr_test" }

// Unauthenticated user
const unauthenticatedUser = null
```

### Cleanup

```typescript
afterEach(async () => {
  await db.delete({entityName}Table)
})
```

## Test Structure

```typescript
describe("{EntityName} tRPC Router", () => {
  afterEach(async () => {
    await db.delete({entityName}Table)
  })

  const authenticatedUser = { userID: "usr_test" }
  const testData = { /* test entity data */ }

  describe("create", () => {
    it("creates entity with valid input", async () => { /* ... */ })
    it("requires authentication", async () => { /* ... */ })
  })

  describe("findById", () => {
    it("finds entity with valid ID", async () => { /* ... */ })
    it("returns undefined for non-existent", async () => { /* ... */ })
  })

  describe("update", () => {
    it("updates entity with valid input", async () => { /* ... */ })
    it("handles partial updates", async () => { /* ... */ })
    it("requires authentication", async () => { /* ... */ })
  })

  describe("remove", () => {
    it("soft deletes entity", async () => { /* ... */ })
    it("requires authentication", async () => { /* ... */ })
  })

  describe("list", () => {
    it("lists all entities", async () => { /* ... */ })
  })
})
```

## Test Patterns

### Create Operation

```typescript
describe("create", () => {
  it("creates entity with valid input", async () => {
    const caller = createTestCaller(authenticatedUser)
    const input: CreateInput = testProduct

    const id = await caller.product.create(input)

    // Verify ID format
    expect(id).toStartWith("prd_")

    // Verify entity was created
    const product = await caller.product.findById(id)
    expect(product).toBeDefined()
    expect(product?.name).toBe(input.name)
    expect(product?.price).toBe(input.price)
  })

  it("requires authentication", async () => {
    const unauthenticatedCaller = createTestCaller(null)

    await expect(
      unauthenticatedCaller.product.create(testProduct)
    ).rejects.toThrow()
  })
})
```

### Find Operation

```typescript
describe("findById", () => {
  it("finds entity with valid ID", async () => {
    const caller = createTestCaller(authenticatedUser)
    
    // Create entity first
    const id = await caller.product.create(testProduct)
    
    // Find by ID
    const product = await caller.product.findById(id)
    
    expect(product).toBeDefined()
    expect(product?.id).toBe(id)
    expect(product?.name).toBe(testProduct.name)
  })

  it("returns undefined for non-existent", async () => {
    const caller = createTestCaller(authenticatedUser)
    
    const product = await caller.product.findById("prd_nonexistent")
    
    expect(product).toBeUndefined()
  })

  // Only if findById is protected
  it("requires authentication", async () => {
    const authenticatedCaller = createTestCaller(authenticatedUser)
    const unauthenticatedCaller = createTestCaller(null)
    
    const id = await authenticatedCaller.product.create(testProduct)
    
    await expect(
      unauthenticatedCaller.product.findById(id)
    ).rejects.toThrow()
  })
})
```

### Update Operation

```typescript
describe("update", () => {
  it("updates entity with valid input", async () => {
    const caller = createTestCaller(authenticatedUser)
    
    // Create entity first
    const id = await caller.product.create(testProduct)
    
    // Update
    const updates: UpdateInput = {
      id,
      name: "Updated Product",
      price: 2999,
    }
    await caller.product.update(updates)
    
    // Verify updates
    const updated = await caller.product.findById(id)
    expect(updated?.name).toBe("Updated Product")
    expect(updated?.price).toBe(2999)
  })

  it("handles partial updates", async () => {
    const caller = createTestCaller(authenticatedUser)
    
    const id = await caller.product.create(testProduct)
    
    // Update only name
    await caller.product.update({ id, name: "Partial Update" })
    
    const product = await caller.product.findById(id)
    expect(product?.name).toBe("Partial Update")
    expect(product?.price).toBe(testProduct.price)  // Unchanged
  })

  it("requires authentication", async () => {
    const authenticatedCaller = createTestCaller(authenticatedUser)
    const unauthenticatedCaller = createTestCaller(null)
    
    const id = await authenticatedCaller.product.create(testProduct)
    
    await expect(
      unauthenticatedCaller.product.update({ id, name: "Unauthorized" })
    ).rejects.toThrow()
  })
})
```

### Remove Operation

```typescript
describe("remove", () => {
  it("soft deletes entity", async () => {
    const caller = createTestCaller(authenticatedUser)
    
    // Create entity
    const id = await caller.product.create(testProduct)
    
    // Verify exists
    const beforeDelete = await caller.product.findById(id)
    expect(beforeDelete).toBeDefined()
    
    // Delete
    await caller.product.remove(id)
    
    // Verify not found
    const afterDelete = await caller.product.findById(id)
    expect(afterDelete).toBeUndefined()
  })

  it("requires authentication", async () => {
    const authenticatedCaller = createTestCaller(authenticatedUser)
    const unauthenticatedCaller = createTestCaller(null)
    
    const id = await authenticatedCaller.product.create(testProduct)
    
    await expect(
      unauthenticatedCaller.product.remove(id)
    ).rejects.toThrow()
  })

  it("handles removing non-existent entity", async () => {
    const caller = createTestCaller(authenticatedUser)
    
    // Should not throw
    await caller.product.remove("prd_nonexistent")
  })
})
```

### List Operation

```typescript
describe("list", () => {
  it("lists all entities", async () => {
    const caller = createTestCaller(authenticatedUser)
    
    // Create several entities
    for (let i = 1; i <= 3; i++) {
      await caller.product.create({
        name: `Product ${i}`,
        price: 1000 + i,
      })
    }
    
    // List all
    const result = await caller.product.list({})
    
    expect(Array.isArray(result.data)).toBe(true)
    expect(result.data.length).toBeGreaterThanOrEqual(3)
  })

  // Only if list is protected
  it("requires authentication", async () => {
    const unauthenticatedCaller = createTestCaller(null)
    
    await expect(
      unauthenticatedCaller.product.list({})
    ).rejects.toThrow()
  })
})
```

## Complete Example

```typescript
import { afterEach, describe, expect, it } from "bun:test"
import { db } from "@project-name/core/drizzle"
import { productTable } from "@project-name/core/product/product.sql"
import { inferProcedureInput } from "@trpc/server"
import { createCaller } from "../../src/trpc"
import type { AppRouter } from "../../src/trpc"

type CreateInput = inferProcedureInput<AppRouter["product"]["create"]>
type UpdateInput = inferProcedureInput<AppRouter["product"]["update"]>

function createTestCaller(userContext?: { userID: string } | null | undefined) {
  return createCaller(userContext ? { user: userContext } : {})
}

describe("Product tRPC Router", () => {
  afterEach(async () => {
    await db.delete(productTable)
  })

  const authenticatedUser = { userID: "usr_test" }
  const testProduct = {
    name: "Test Product",
    price: 1999,
    sku: "TEST-TRPC-123",
  }

  describe("create", () => {
    it("creates product with valid input", async () => {
      const caller = createTestCaller(authenticatedUser)
      const input: CreateInput = testProduct

      const id = await caller.product.create(input)

      expect(id).toStartWith("prd_")

      const product = await caller.product.findById(id)
      expect(product).toBeDefined()
      expect(product?.name).toBe(input.name)
      expect(product?.price).toBe(input.price)
    })

    it("requires authentication", async () => {
      const unauthenticatedCaller = createTestCaller(null)

      await expect(
        unauthenticatedCaller.product.create(testProduct)
      ).rejects.toThrow()
    })
  })

  describe("findById", () => {
    it("finds product with valid ID", async () => {
      const caller = createTestCaller(authenticatedUser)
      const id = await caller.product.create(testProduct)

      const product = await caller.product.findById(id)

      expect(product).toBeDefined()
      expect(product?.id).toBe(id)
      expect(product?.name).toBe(testProduct.name)
    })

    it("returns undefined for non-existent", async () => {
      const caller = createTestCaller(authenticatedUser)

      const product = await caller.product.findById("prd_nonexistent")

      expect(product).toBeUndefined()
    })
  })

  describe("update", () => {
    it("updates product with valid input", async () => {
      const caller = createTestCaller(authenticatedUser)
      const id = await caller.product.create(testProduct)

      const updates: UpdateInput = { id, name: "Updated", price: 2999 }
      await caller.product.update(updates)

      const updated = await caller.product.findById(id)
      expect(updated?.name).toBe("Updated")
      expect(updated?.price).toBe(2999)
    })

    it("handles partial updates", async () => {
      const caller = createTestCaller(authenticatedUser)
      const id = await caller.product.create(testProduct)

      await caller.product.update({ id, name: "Partial Update" })

      const product = await caller.product.findById(id)
      expect(product?.name).toBe("Partial Update")
      expect(product?.price).toBe(testProduct.price)
    })

    it("requires authentication", async () => {
      const authenticatedCaller = createTestCaller(authenticatedUser)
      const unauthenticatedCaller = createTestCaller(null)

      const id = await authenticatedCaller.product.create(testProduct)

      await expect(
        unauthenticatedCaller.product.update({ id, name: "Unauthorized" })
      ).rejects.toThrow()
    })
  })

  describe("remove", () => {
    it("soft deletes product", async () => {
      const caller = createTestCaller(authenticatedUser)
      const id = await caller.product.create(testProduct)

      const beforeDelete = await caller.product.findById(id)
      expect(beforeDelete).toBeDefined()

      await caller.product.remove(id)

      const afterDelete = await caller.product.findById(id)
      expect(afterDelete).toBeUndefined()
    })

    it("requires authentication", async () => {
      const authenticatedCaller = createTestCaller(authenticatedUser)
      const unauthenticatedCaller = createTestCaller(null)

      const id = await authenticatedCaller.product.create(testProduct)

      await expect(
        unauthenticatedCaller.product.remove(id)
      ).rejects.toThrow()
    })
  })

  describe("list", () => {
    it("lists all products", async () => {
      const caller = createTestCaller(authenticatedUser)

      for (let i = 1; i <= 3; i++) {
        await caller.product.create({
          name: `Product ${i}`,
          price: 1000 + i,
          sku: `SKU-${i}`,
        })
      }

      const result = await caller.product.list({})

      expect(Array.isArray(result.data)).toBe(true)
      expect(result.data.length).toBeGreaterThanOrEqual(3)
    })
  })
})
```

## Running Tests

```bash
cd packages/functions
bun run test tests/trpc/{entityName}.test.ts
```

## Checklist

- [ ] Test file at `packages/functions/tests/trpc/{entityName}.test.ts`
- [ ] Type definitions for procedure inputs
- [ ] `createTestCaller` helper function
- [ ] Cleanup in `afterEach` hook
- [ ] Tests all CRUD procedures
- [ ] Tests authentication for protected procedures
- [ ] Tests partial updates
- [ ] Tests not-found scenarios
- [ ] All tests pass before proceeding
