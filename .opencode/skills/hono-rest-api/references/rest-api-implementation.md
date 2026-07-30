# REST API Implementation Standards

Standards for implementing REST API endpoints with Hono, OpenAPI documentation, and proper validation.

## File Location

Router files MUST be at: `packages/functions/src/api/routers/{entityName}.ts`

## Required Imports

```typescript
import { Hono } from "hono"
import { describeRoute } from "hono-openapi"
import { z } from "zod"

import { Examples } from "@project-name/core/examples"
import { {EntityName} } from "@project-name/core/{entityName}"

import { authRequired, ErrorResponses, Result, validator } from "../common"
```

## Router Structure

```typescript
export namespace {EntityName}Api {
  export const route = new Hono()
    .get("/", ...)        // List entities
    .get("/:id", ...)     // Get single entity
    .post("/", ...)       // Create entity
    .put("/:id", ...)     // Update entity
    .delete("/:id", ...)  // Delete entity
}
```

## Complete CRUD Implementation

### GET / - List Entities (Public)

```typescript
.get("/",
  describeRoute({
    tags: ["{EntityName}"],
    summary: "List {entityName}s",
    description: "List all {entityName}s in the system.",
    security: [],  // Public endpoint
    responses: {
      200: {
        content: {
          "application/json": {
            schema: Result(
              {EntityName}.Info.array().openapi({
                description: "A list of {entityName}s.",
                example: [Examples.{EntityName}],
              })
            ),
            example: { data: [Examples.{EntityName}] },
          },
        },
        description: "A list of {entityName}s.",
      },
      429: ErrorResponses[429],
      500: ErrorResponses[500],
      // NO 401 for public endpoints
    },
  }),
  async (c) => {
    const result = await {EntityName}.list({})  // {} required!
    return c.json({ data: result.data }, 200)
  }
)
```

### GET /:id - Get Single Entity (Public)

```typescript
.get("/:id",
  describeRoute({
    tags: ["{EntityName}"],
    summary: "Get {entityName} by ID",
    description: "Get a single {entityName} by its ID.",
    security: [],
    responses: {
      200: {
        content: {
          "application/json": {
            schema: Result(
              {EntityName}.Info.openapi({
                description: "The {entityName}.",
                example: Examples.{EntityName},
              })
            ),
            example: { data: Examples.{EntityName} },
          },
        },
        description: "The {entityName}.",
      },
      404: ErrorResponses[404],
      429: ErrorResponses[429],
      500: ErrorResponses[500],
    },
  }),
  validator("param", z.object({
    id: z.string().openapi({
      description: "{EntityName} ID",
      example: Examples.{EntityName}.id,
    }),
  })),
  async (c) => {
    const { id } = c.req.valid("param")
    const entity = await {EntityName}.findByID(id)
    
    if (!entity) {
      return c.json({
        type: "not_found",
        code: "resource_not_found",
        message: "{EntityName} not found"
      }, 404)
    }
    
    return c.json({ data: entity }, 200)
  }
)
```

### POST / - Create Entity (Protected)

```typescript
.post("/",
  describeRoute({
    tags: ["{EntityName}"],
    summary: "Create {entityName}",
    description: "Create a new {entityName}.",
    security: [{ Bearer: [] }],  // Protected endpoint
    responses: {
      201: {
        content: {
          "application/json": {
            schema: Result(
              {EntityName}.Info.openapi({
                description: "The created {entityName}.",
                example: Examples.{EntityName},
              })
            ),
            example: { data: Examples.{EntityName} },
          },
        },
        description: "The {entityName} was created successfully.",
      },
      400: ErrorResponses[400],
      401: ErrorResponses[401],  // Include for protected endpoints
      429: ErrorResponses[429],
      500: ErrorResponses[500],
    },
  }),
  authRequired,  // Add auth middleware
  validator("json", z.object({
    name: z.string().openapi({
      description: "The {entityName}'s name.",
      example: Examples.{EntityName}.name,
    }),
    // ... other fields
  })),
  async (c) => {
    const input = c.req.valid("json")
    const id = await {EntityName}.create(input)
    const entity = await {EntityName}.findByID(id)
    return c.json({ data: entity }, 201)
  }
)
```

### PUT /:id - Update Entity (Protected)

```typescript
.put("/:id",
  describeRoute({
    tags: ["{EntityName}"],
    summary: "Update {entityName}",
    description: "Update an existing {entityName}.",
    security: [{ Bearer: [] }],
    responses: {
      200: {
        content: {
          "application/json": {
            schema: Result(
              {EntityName}.Info.openapi({
                description: "The updated {entityName}.",
                example: Examples.{EntityName},
              })
            ),
            example: { data: Examples.{EntityName} },
          },
        },
        description: "The {entityName} was updated successfully.",
      },
      400: ErrorResponses[400],
      401: ErrorResponses[401],
      404: ErrorResponses[404],
      429: ErrorResponses[429],
      500: ErrorResponses[500],
    },
  }),
  authRequired,
  validator("param", z.object({
    id: z.string().openapi({ description: "{EntityName} ID" }),
  })),
  validator("json", z.object({
    name: z.string().optional().openapi({
      description: "The {entityName}'s name.",
    }),
    // ... other optional fields
  })),
  async (c) => {
    const { id } = c.req.valid("param")
    const input = c.req.valid("json")
    
    const existing = await {EntityName}.findByID(id)
    if (!existing) {
      return c.json({
        type: "not_found",
        code: "resource_not_found",
        message: "{EntityName} not found"
      }, 404)
    }
    
    await {EntityName}.update({ id, ...input })
    const entity = await {EntityName}.findByID(id)
    return c.json({ data: entity }, 200)
  }
)
```

### DELETE /:id - Delete Entity (Protected)

```typescript
.delete("/:id",
  describeRoute({
    tags: ["{EntityName}"],
    summary: "Delete {entityName}",
    description: "Delete a {entityName} by ID.",
    security: [{ Bearer: [] }],
    responses: {
      200: {
        content: {
          "application/json": {
            schema: z.object({
              success: z.boolean(),
            }),
            example: { success: true },
          },
        },
        description: "The {entityName} was deleted successfully.",
      },
      401: ErrorResponses[401],
      404: ErrorResponses[404],
      429: ErrorResponses[429],
      500: ErrorResponses[500],
    },
  }),
  authRequired,
  validator("param", z.object({
    id: z.string().openapi({ description: "{EntityName} ID" }),
  })),
  async (c) => {
    const { id } = c.req.valid("param")
    
    const existing = await {EntityName}.findByID(id)
    if (!existing) {
      return c.json({
        type: "not_found",
        code: "resource_not_found",
        message: "{EntityName} not found"
      }, 404)
    }
    
    await {EntityName}.remove(id)
    return c.json({ success: true }, 200)
  }
)
```

## Router Registration

Register in `packages/functions/src/api/routes.ts`:

```typescript
import { {EntityName}Api } from "./routers/{entityName}"

export const app = new Hono()
  .route("/{entityName}", {EntityName}Api.route)
  // ... other routers
```

## Error Response Format

All errors MUST use this format:

```typescript
return c.json({
  type: "not_found",           // Error category
  code: "resource_not_found",  // Specific error code
  message: "{EntityName} not found"  // Human-readable message
}, 404)
```

### Common Error Patterns

```typescript
// 404 Not Found
return c.json({
  type: "not_found",
  code: "resource_not_found",
  message: "{EntityName} not found"
}, 404)

// 400 Bad Request (custom validation)
return c.json({
  type: "validation",
  code: "invalid_parameter",
  message: "Invalid input provided"
}, 400)

// Note: 400 validation errors are handled automatically by validator middleware
// Note: 401 unauthorized errors are handled automatically by authRequired middleware
```

## OpenAPI Documentation Rules

### Field-Level Documentation

```typescript
validator("json", z.object({
  name: z.string().openapi({
    description: "The product name.",
    example: "Premium Widget",
  }),
  price: z.number().positive().openapi({
    description: "Price in cents.",
    example: 1999,
  }),
  tags: z.array(z.string()).optional().openapi({
    description: "Product tags for categorization.",
    example: ["electronics", "sale"],
  }),
}))
```

### Response Schema Documentation

```typescript
responses: {
  200: {
    content: {
      "application/json": {
        schema: Result(
          {EntityName}.Info.array().openapi({
            description: "A list of {entityName}s.",
            example: [Examples.{EntityName}],
          })
        ),
        example: { data: [Examples.{EntityName}] },
      },
    },
    description: "A list of {entityName}s.",
  },
}
```

## Authentication Patterns

### Public Endpoint

```typescript
describeRoute({
  security: [],  // Empty array = public
  responses: {
    200: { /* ... */ },
    // NO 401 response
  },
}),
// NO authRequired middleware
async (c) => { /* ... */ }
```

### Protected Endpoint

```typescript
describeRoute({
  security: [{ Bearer: [] }],  // Requires Bearer token
  responses: {
    200: { /* ... */ },
    401: ErrorResponses[401],  // Include 401
  },
}),
authRequired,  // Add middleware
async (c) => { /* ... */ }
```

## Complete Example

```typescript
import { Hono } from "hono"
import { describeRoute } from "hono-openapi"
import { z } from "zod"

import { Examples } from "@project-name/core/examples"
import { Product } from "@project-name/core/product"

import { authRequired, ErrorResponses, Result, validator } from "../common"

export namespace ProductApi {
  export const route = new Hono()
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
    .get("/:id",
      describeRoute({
        tags: ["Product"],
        summary: "Get product by ID",
        security: [],
        responses: {
          200: {
            content: {
              "application/json": {
                schema: Result(Product.Info),
                example: { data: Examples.Product },
              },
            },
            description: "The product.",
          },
          404: ErrorResponses[404],
          429: ErrorResponses[429],
          500: ErrorResponses[500],
        },
      }),
      validator("param", z.object({
        id: z.string().openapi({ description: "Product ID" }),
      })),
      async (c) => {
        const { id } = c.req.valid("param")
        const product = await Product.findByID(id)
        
        if (!product) {
          return c.json({
            type: "not_found",
            code: "resource_not_found",
            message: "Product not found"
          }, 404)
        }
        
        return c.json({ data: product }, 200)
      }
    )
    .post("/",
      describeRoute({
        tags: ["Product"],
        summary: "Create product",
        security: [{ Bearer: [] }],
        responses: {
          201: {
            content: {
              "application/json": {
                schema: Result(Product.Info),
                example: { data: Examples.Product },
              },
            },
            description: "Product created.",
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
        sku: z.string().optional().openapi({ description: "SKU code" }),
      })),
      async (c) => {
        const input = c.req.valid("json")
        const id = await Product.create(input)
        const product = await Product.findByID(id)
        return c.json({ data: product }, 201)
      }
    )
    .put("/:id",
      describeRoute({
        tags: ["Product"],
        summary: "Update product",
        security: [{ Bearer: [] }],
        responses: {
          200: {
            content: {
              "application/json": {
                schema: Result(Product.Info),
                example: { data: Examples.Product },
              },
            },
            description: "Product updated.",
          },
          400: ErrorResponses[400],
          401: ErrorResponses[401],
          404: ErrorResponses[404],
          429: ErrorResponses[429],
          500: ErrorResponses[500],
        },
      }),
      authRequired,
      validator("param", z.object({ id: z.string() })),
      validator("json", z.object({
        name: z.string().optional(),
        price: z.number().positive().optional(),
      })),
      async (c) => {
        const { id } = c.req.valid("param")
        const input = c.req.valid("json")
        
        const existing = await Product.findByID(id)
        if (!existing) {
          return c.json({
            type: "not_found",
            code: "resource_not_found",
            message: "Product not found"
          }, 404)
        }
        
        await Product.update({ id, ...input })
        const product = await Product.findByID(id)
        return c.json({ data: product }, 200)
      }
    )
    .delete("/:id",
      describeRoute({
        tags: ["Product"],
        summary: "Delete product",
        security: [{ Bearer: [] }],
        responses: {
          200: {
            content: {
              "application/json": {
                schema: z.object({ success: z.boolean() }),
                example: { success: true },
              },
            },
            description: "Product deleted.",
          },
          401: ErrorResponses[401],
          404: ErrorResponses[404],
          429: ErrorResponses[429],
          500: ErrorResponses[500],
        },
      }),
      authRequired,
      validator("param", z.object({ id: z.string() })),
      async (c) => {
        const { id } = c.req.valid("param")
        
        const existing = await Product.findByID(id)
        if (!existing) {
          return c.json({
            type: "not_found",
            code: "resource_not_found",
            message: "Product not found"
          }, 404)
        }
        
        await Product.remove(id)
        return c.json({ success: true }, 200)
      }
    )
}
```

## Checklist

- [ ] Router file at `packages/functions/src/api/routers/{entityName}.ts`
- [ ] Exported as `{EntityName}Api` namespace
- [ ] Registered in `routes.ts`
- [ ] All endpoints have `describeRoute` with OpenAPI docs
- [ ] Public endpoints: `security: []`, no 401 response
- [ ] Protected endpoints: `security: [{ Bearer: [] }]`, 401 response, `authRequired`
- [ ] All params/body validated with `validator` middleware
- [ ] Error responses use standard format
- [ ] Entity functions called with parameters: `Entity.list({})`
