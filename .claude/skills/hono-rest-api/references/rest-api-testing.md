# REST API Testing Standards

Standards for writing REST API tests using `validateOpenAPIRoute` helper.

## File Location

Test files MUST be at: `packages/functions/tests/api/{entityName}.test.ts`

## Required Imports

```typescript
import { afterAll, afterEach, describe, expect } from "bun:test"
import { db } from "@project-name/core/drizzle"
import { {EntityName} } from "@project-name/core/{entityName}"
import { {entityName}Table } from "@project-name/core/{entityName}/{entityName}.sql"
import { setupApiTest } from "./util"

const { test, validateOpenAPIRoute } = setupApiTest()
```

## Critical Warning: Avoid Redundant Testing

**`validateOpenAPIRoute` automatically tests:**
- ✅ Validation errors (400 responses)
- ✅ Authentication failures (401 responses) for protected endpoints
- ✅ OpenAPI schema compliance
- ✅ Request/response format validation

**You only need to test:**
- ✅ Business logic correctness
- ✅ Database state changes
- ✅ Response data accuracy
- ✅ Not-found scenarios (404) with non-existent IDs
- ✅ Entity-specific business rules

## Test Structure

```typescript
describe("REST API", () => {
  describe("{entityName}", () => {
    const testData = { /* test entity data */ }

    afterAll(async () => {
      await db.delete({entityName}Table)
    })

    test("GET /{entityName}", async () => { /* ... */ })
    test("GET /{entityName}/:id", async () => { /* ... */ })
    test("POST /{entityName}", async () => { /* ... */ })
    test("PUT /{entityName}/:id", async () => { /* ... */ })
    test("DELETE /{entityName}/:id", async () => { /* ... */ })
  })
})
```

## validateOpenAPIRoute Usage

```typescript
// GET list
const response = await validateOpenAPIRoute("get", "/{entityName}")

// GET by ID
const response = await validateOpenAPIRoute("get", "/{entityName}/:id", { id: entityId })

// POST create
const response = await validateOpenAPIRoute("post", "/{entityName}", undefined, requestBody)

// PUT update
const response = await validateOpenAPIRoute("put", "/{entityName}/:id", { id: entityId }, requestBody)

// DELETE
await validateOpenAPIRoute("delete", "/{entityName}/:id", { id: entityId })
```

## Test Patterns

### GET / - List Entities

```typescript
test("GET /product", async () => {
  // Create test data
  await Product.create({ name: "Product 1", price: 100 })
  await Product.create({ name: "Product 2", price: 200 })

  // Test endpoint
  const response = await validateOpenAPIRoute("get", "/product")

  // Verify response
  expect(Array.isArray(response.data)).toBe(true)
  expect(response.data.length).toBeGreaterThanOrEqual(2)
})
```

### GET /:id - Get Single Entity

```typescript
test("GET /product/:id", async () => {
  // Create test data
  const id = await Product.create({ name: "Test Product", price: 1999 })

  // Test endpoint
  const response = await validateOpenAPIRoute("get", "/product/:id", { id })

  // Verify response
  expect(response.data.id).toBe(id)
  expect(response.data.name).toBe("Test Product")
  expect(response.data.price).toBe(1999)
})
```

### POST / - Create Entity

```typescript
test("POST /product", async () => {
  const testProduct = { name: "New Product", price: 2999 }

  // Test endpoint
  const response = await validateOpenAPIRoute("post", "/product", undefined, testProduct)

  // Verify response
  expect(response.data.id).toStartWith("prd_")
  expect(response.data.name).toBe(testProduct.name)
  expect(response.data.price).toBe(testProduct.price)

  // Verify database state
  const created = await Product.findByID(response.data.id)
  expect(created).toBeDefined()
  expect(created?.name).toBe(testProduct.name)
})
```

### PUT /:id - Update Entity

```typescript
test("PUT /product/:id", async () => {
  // Create test data
  const id = await Product.create({ name: "Original", price: 1000 })
  const updates = { name: "Updated", price: 2000 }

  // Test endpoint
  const response = await validateOpenAPIRoute("put", "/product/:id", { id }, updates)

  // Verify response
  expect(response.data.id).toBe(id)
  expect(response.data.name).toBe(updates.name)
  expect(response.data.price).toBe(updates.price)

  // Verify database state
  const updated = await Product.findByID(id)
  expect(updated?.name).toBe(updates.name)
  expect(updated?.price).toBe(updates.price)
})
```

### DELETE /:id - Delete Entity

```typescript
test("DELETE /product/:id", async () => {
  // Create test data
  const id = await Product.create({ name: "To Delete", price: 100 })

  // Test endpoint
  await validateOpenAPIRoute("delete", "/product/:id", { id })

  // Verify database state (soft delete)
  const deleted = await Product.findByID(id)
  expect(deleted).toBeUndefined()
})
```

## What NOT to Test

### ❌ Don't Test Validation Errors

```typescript
// ❌ WRONG - validation errors are tested automatically
test("POST /product (validation error)", async () => {
  await expect(
    validateOpenAPIRoute("post", "/product", undefined, { invalid: "data" })
  ).rejects.toHaveProperty("status", 400)
})
```

### ❌ Don't Test Auth Errors

```typescript
// ❌ WRONG - auth errors are tested automatically for protected endpoints
test("POST /product (unauthorized)", async () => {
  // This is already tested by validateOpenAPIRoute
})
```

### ❌ Don't Test Basic 404 Scenarios

```typescript
// ❌ WRONG - basic 404 scenarios are tested automatically
test("GET /product/:id (not found)", async () => {
  await expect(
    validateOpenAPIRoute("get", "/product/:id", { id: "prd_nonexistent" })
  ).rejects.toHaveProperty("status", 404)
})
```

## Complete Example

```typescript
import { afterAll, describe, expect } from "bun:test"
import { db } from "@project-name/core/drizzle"
import { Product } from "@project-name/core/product"
import { productTable } from "@project-name/core/product/product.sql"
import { setupApiTest } from "./util"

const { test, validateOpenAPIRoute } = setupApiTest()

describe("REST API", () => {
  describe("product", () => {
    const testProduct = {
      name: "Test Product",
      price: 1999,
      sku: "TEST-123",
    }

    afterAll(async () => {
      await db.delete(productTable)
    })

    test("GET /product", async () => {
      // Create test data
      await Product.create({ name: "Product 1", price: 100 })
      await Product.create({ name: "Product 2", price: 200 })

      // Test endpoint
      const response = await validateOpenAPIRoute("get", "/product")

      // Verify response
      expect(Array.isArray(response.data)).toBe(true)
      expect(response.data.length).toBeGreaterThanOrEqual(2)
    })

    test("GET /product/:id", async () => {
      const id = await Product.create(testProduct)

      const response = await validateOpenAPIRoute("get", "/product/:id", { id })

      expect(response.data.id).toBe(id)
      expect(response.data.name).toBe(testProduct.name)
      expect(response.data.price).toBe(testProduct.price)
    })

    test("POST /product", async () => {
      const response = await validateOpenAPIRoute("post", "/product", undefined, testProduct)

      expect(response.data.id).toStartWith("prd_")
      expect(response.data.name).toBe(testProduct.name)
      expect(response.data.price).toBe(testProduct.price)

      // Verify database state
      const created = await Product.findByID(response.data.id)
      expect(created).toBeDefined()
    })

    test("PUT /product/:id", async () => {
      const id = await Product.create(testProduct)
      const updates = { name: "Updated Product", price: 2999 }

      const response = await validateOpenAPIRoute("put", "/product/:id", { id }, updates)

      expect(response.data.id).toBe(id)
      expect(response.data.name).toBe(updates.name)
      expect(response.data.price).toBe(updates.price)

      // Verify database state
      const updated = await Product.findByID(id)
      expect(updated?.name).toBe(updates.name)
    })

    test("DELETE /product/:id", async () => {
      const id = await Product.create(testProduct)

      await validateOpenAPIRoute("delete", "/product/:id", { id })

      // Verify soft delete
      const deleted = await Product.findByID(id)
      expect(deleted).toBeUndefined()
    })
  })
})
```

## Running Tests

```bash
cd packages/functions
bun run test tests/api/{entityName}.test.ts
```

## Checklist

- [ ] Test file at `packages/functions/tests/api/{entityName}.test.ts`
- [ ] Uses `setupApiTest()` and `validateOpenAPIRoute`
- [ ] Cleanup in `afterAll` hook
- [ ] Tests all CRUD endpoints
- [ ] Verifies response data accuracy
- [ ] Verifies database state changes
- [ ] Does NOT test validation errors (automatic)
- [ ] Does NOT test auth errors (automatic)
- [ ] All tests pass before proceeding
