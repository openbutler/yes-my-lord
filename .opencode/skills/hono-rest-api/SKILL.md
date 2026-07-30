---
name: hono-rest-api
description: Builds production-ready REST APIs using Hono with automatic OpenAPI documentation, request validation, and comprehensive testing. Use when creating REST endpoints, implementing API documentation, adding request validation, or writing API tests. Key capabilities - auto-generated OpenAPI docs with describeRoute, Zod-based validation with validator middleware, authRequired middleware for protected endpoints, validateOpenAPIRoute helper for tests.
---

# Hono REST API Patterns

## Overview

Build production-ready REST APIs using Hono with automatic OpenAPI documentation, request validation, and comprehensive testing. This power provides patterns for creating consistent, secure, and well-documented API endpoints.

**Tech Stack**: Hono, Zod, OpenAPI, Bun

## Quick references

- [rest-api-implementation.md](references/rest-api-implementation.md) - Router implementation patterns
- [rest-api-testing.md](references/rest-api-testing.md) - Testing patterns with validateOpenAPIRoute

## Project Structure

```
packages/functions/
├── src/
│   └── api/
│       ├── routes.ts              # Router registration
│       ├── common.ts              # Shared utilities
│       └── routers/
│           └── {entity}.ts        # Entity router
└── tests/
    └── api/
        ├── util.ts                # Test utilities
        └── {entity}.test.ts       # Entity API tests
```

## Quick Start

### 1. Create Router

```typescript
// packages/functions/src/api/routers/product.ts
import { Hono } from "hono"
import { describeRoute } from "hono-openapi"
import { z } from "zod"

import { Examples } from "@project-name/core/examples"
import { Product } from "@project-name/core/product"

import { authRequired, ErrorResponses, Result, validator } from "../common"

export namespace ProductApi {
  export const route = new Hono()
    // GET /product - List products (public)
    .get("/",
      describeRoute({
        tags: ["Product"],
        summary: "List products",
        description: "List all products in the catalog.",
        security: [],
        responses: {
          200: {
            content: {
              "application/json": {
                schema: Result(Product.Info.array()),
                example: { data: [Examples.Product] },
              },
            },
            description: "A list of products.",
          },
          429: ErrorResponses[429],
          500: ErrorResponses[500],
        },
      }),
      async (c) => {
        const result = await Product.list({})
        return c.json({ data: result.data }, 200)
      }
    )
    
    // POST /product - Create product (protected)
    .post("/",
      describeRoute({
        tags: ["Product"],
        summary: "Create product",
        description: "Create a new product.",
        security: [{ Bearer: [] }],
        responses: {
          201: {
            content: {
              "application/json": {
                schema: Result(Product.Info),
                example: { data: Examples.Product },
              },
            },
            description: "Product created successfully.",
          },
          400: ErrorResponses[400],
          401: ErrorResponses[401],
          429: ErrorResponses[429],
          500: ErrorResponses[500],
        },
      }),
      authRequired,
      validator("json", z.object({
        name: z.string().openapi({ description: "Product name" }),
        price: z.number().positive().openapi({ description: "Price in cents" }),
      })),
      async (c) => {
        const input = c.req.valid("json")
        const id = await Product.create(input)
        const product = await Product.findByID(id)
        return c.json({ data: product }, 201)
      }
    )
}
```

### 2. Register Router

```typescript
// packages/functions/src/api/routes.ts
import { ProductApi } from "./routers/product"

export const app = new Hono()
  .route("/product", ProductApi.route)
  // ... other routers
```

### 3. Write Tests

```typescript
// packages/functions/tests/api/product.test.ts
import { afterAll, describe, expect } from "bun:test"
import { db } from "@project-name/core/drizzle"
import { Product } from "@project-name/core/product"
import { productTable } from "@project-name/core/product/product.sql"
import { setupApiTest } from "./util"

const { test, validateOpenAPIRoute } = setupApiTest()

describe("REST API", () => {
  describe("product", () => {
    const testProduct = { name: "Test Product", price: 1999 }

    afterAll(async () => {
      await db.delete(productTable)
    })

    test("GET /product", async () => {
      await Product.create(testProduct)
      
      const response = await validateOpenAPIRoute("get", "/product")
      
      expect(Array.isArray(response.data)).toBe(true)
      expect(response.data.length).toBeGreaterThanOrEqual(1)
    })

    test("POST /product", async () => {
      const response = await validateOpenAPIRoute("post", "/product", undefined, testProduct)
      
      expect(response.data.id).toStartWith("prd_")
      expect(response.data.name).toBe(testProduct.name)
    })
  })
})
```

## Endpoint Patterns

### Public Endpoints (No Auth)

```typescript
.get("/",
  describeRoute({
    tags: ["Entity"],
    summary: "List entities",
    security: [],  // Empty = public
    responses: {
      200: { /* success */ },
      429: ErrorResponses[429],
      500: ErrorResponses[500],
      // NO 401 for public endpoints
    },
  }),
  async (c) => {
    const result = await Entity.list({})
    return c.json({ data: result.data }, 200)
  }
)
```

### Protected Endpoints (Auth Required)

```typescript
.post("/",
  describeRoute({
    tags: ["Entity"],
    summary: "Create entity",
    security: [{ Bearer: [] }],  // Requires auth
    responses: {
      201: { /* success */ },
      400: ErrorResponses[400],
      401: ErrorResponses[401],  // Include 401 for protected
      429: ErrorResponses[429],
      500: ErrorResponses[500],
    },
  }),
  authRequired,  // Add middleware
  validator("json", createSchema),
  async (c) => {
    const input = c.req.valid("json")
    const id = await Entity.create(input)
    const entity = await Entity.findByID(id)
    return c.json({ data: entity }, 201)
  }
)
```

### Get by ID

```typescript
.get("/:id",
  describeRoute({
    tags: ["Entity"],
    summary: "Get entity by ID",
    security: [],
    responses: {
      200: { /* success */ },
      404: ErrorResponses[404],
      429: ErrorResponses[429],
      500: ErrorResponses[500],
    },
  }),
  validator("param", z.object({
    id: z.string().openapi({ description: "Entity ID" }),
  })),
  async (c) => {
    const { id } = c.req.valid("param")
    const entity = await Entity.findByID(id)
    
    if (!entity) {
      return c.json({
        type: "not_found",
        code: "resource_not_found",
        message: "Entity not found"
      }, 404)
    }
    
    return c.json({ data: entity }, 200)
  }
)
```

## Error Response Format

All errors MUST follow this format:

```typescript
return c.json({
  type: "not_found",           // Error type
  code: "resource_not_found",  // Specific code
  message: "Entity not found"  // Human-readable message
}, 404)
```

Common error types:
- `not_found` / `resource_not_found` - 404
- `validation` / `invalid_parameter` - 400
- `unauthorized` / `missing_token` - 401

## Best Practices

### ✅ Do:
- **Use `describeRoute`** for all endpoints
- **Include OpenAPI docs** on all schema fields
- **Use `Result` wrapper** for success responses
- **Use `validator` middleware** for params and body
- **Include appropriate error responses** in OpenAPI spec
- **Pass empty object** to entity functions: `Entity.list({})`

### ❌ Don't:
- **Don't include 401** for public endpoints
- **Don't forget `authRequired`** for protected endpoints
- **Don't use custom error formats** - use standard format
- **Don't call entity functions without params**: `Entity.list()` ❌

## Quick Reference

| Endpoint Type | Auth | Include 401 | Security Array |
|---------------|------|-------------|----------------|
| GET (public list) | ❌ | ❌ | `[]` |
| GET /:id (public) | ❌ | ❌ | `[]` |
| POST (create) | ✅ | ✅ | `[{ Bearer: [] }]` |
| PUT (update) | ✅ | ✅ | `[{ Bearer: [] }]` |
| DELETE (remove) | ✅ | ✅ | `[{ Bearer: [] }]` |

## Troubleshooting

### "Expected 1 arguments, but got 0"
```typescript
// ❌ Wrong
const items = await Entity.list()

// ✅ Correct
const items = await Entity.list({})
```

### Wrong error format
```typescript
// ❌ Wrong
return c.json({ error: "Not found" }, 404)

// ✅ Correct
return c.json({
  type: "not_found",
  code: "resource_not_found",
  message: "Entity not found"
}, 404)
```

---

**License:** MIT
