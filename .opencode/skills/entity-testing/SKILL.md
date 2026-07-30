---
name: entity-testing
description: Provides comprehensive unit testing patterns for domain entities with CRUD operations, error handling, and cleanup. Use when writing tests for entity namespaces, testing database operations, or implementing test isolation. Key capabilities - CRUD testing patterns, proper test isolation with afterEach hooks, assertions for entity state, edge case testing for not-found and soft-delete scenarios.
---

# Entity Unit Testing

## Overview

Write comprehensive unit tests for domain entities covering CRUD operations, error handling, and edge cases. This power provides patterns for testing entity namespaces with proper setup and cleanup.

**Tech Stack**: Bun Test, TypeScript

## Quick references

- [unit-testing.md](references/unit-testing.md) - Complete testing patterns and examples

## File Location

Test files: `packages/core/tests/{entityName}.test.ts`

## Quick Start

```typescript
import { describe, it, expect, afterEach } from "bun:test"
import { User } from "../src/user"
import { db } from "../src/drizzle"
import { userTable } from "../src/user/user.sql"

describe("User Domain", () => {
  afterEach(async () => {
    await db.delete(userTable)
  })

  describe("create", () => {
    it("should create a user with email", async () => {
      const id = await User.create({ email: "test@example.com" })
      const user = await User.findByID(id)
      
      expect(user).toBeDefined()
      expect(user?.id).toStartWith("usr_")
      expect(user?.email).toBe("test@example.com")
    })
  })

  describe("remove", () => {
    it("should soft delete a user", async () => {
      const id = await User.create({ email: "test@example.com" })
      await User.remove(id)
      
      const user = await User.findByID(id)
      expect(user).toBeUndefined()
    })
  })
})
```

## Test Structure

```typescript
describe("{EntityName} Domain", () => {
  afterEach(async () => {
    await db.delete({entityName}Table)
  })

  describe("create", () => {
    it("should create with all fields", async () => {...})
    it("should create with minimal fields", async () => {...})
  })

  describe("findByID", () => {
    it("should find existing entity", async () => {...})
    it("should return undefined for non-existent", async () => {...})
  })

  describe("update", () => {
    it("should update all fields", async () => {...})
    it("should update partial fields", async () => {...})
  })

  describe("remove", () => {
    it("should soft delete entity", async () => {...})
  })

  describe("list", () => {
    it("should list all entities", async () => {...})
    it("should filter by criteria", async () => {...})
  })
})
```

## Running Tests

```bash
cd packages/core

# Run single entity tests
bun run test tests/{entityName}.test.ts

# Run all tests
bun run test
```

## Best Practices

### ✅ Do:
- **Clean up after each test** with `afterEach`
- **Test one thing per test** - clear, focused tests
- **Use descriptive test names** - "should create with email"
- **Verify database state** - not just return values
- **Test edge cases** - not found, soft delete, partial update

### ❌ Don't:
- **Don't skip cleanup** - tests should be isolated
- **Don't test multiple operations** in one test
- **Don't use vague test names** - "test create"
- **Don't forget soft delete verification**

---

**License:** MIT
