---
inclusion: manual
---

# Entity Unit Testing Patterns

## Test File Structure

Location: `packages/core/tests/{entityName}.test.ts`

### Required Imports

```typescript
import { describe, it, expect, beforeEach, afterEach } from "bun:test"
import { {EntityName} } from "../src/{entityName}"
import { db } from "../src/drizzle"
import { {entityName}Table } from "../src/{entityName}/{entityName}.sql"
import { eq } from "drizzle-orm"
```

## Test Organization

### Main Structure

```typescript
describe("{EntityName} Domain", () => {
  // Required cleanup after each test
  afterEach(async () => {
    await db.delete({entityName}Table)
  })

  describe("create", () => {
    it("should create with all fields", async () => {...})
    it("should create with minimal fields", async () => {...})
    it("should create with optional fields", async () => {...})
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
    it("should verify timeDeleted is set", async () => {...})
  })

  describe("list", () => {
    it("should list all entities", async () => {...})
    it("should filter by criteria", async () => {...})
  })
})
```

## Required Test Coverage

### Create Operation Tests

```typescript
describe("create", () => {
  it("should create a user with all fields", async () => {
    const id = await User.create({
      email: "test@example.com",
      name: "Test User",
    })

    const user = await User.findByID(id)
    expect(user).toBeDefined()
    expect(user?.email).toBe("test@example.com")
    expect(user?.name).toBe("Test User")
    expect(user?.id).toStartWith("usr_")
  })

  it("should create a user with minimal fields", async () => {
    const id = await User.create({})
    const user = await User.findByID(id)
    
    expect(user).toBeDefined()
    expect(user?.email).toBeNull()
    expect(user?.name).toBeNull()
  })

  it("should create with optional fields", async () => {
    const id = await User.create({ email: "test@example.com" })
    const user = await User.findByID(id)
    
    expect(user).toBeDefined()
    expect(user?.email).toBe("test@example.com")
    expect(user?.name).toBeNull()
  })
})
```

### Find Operation Tests

```typescript
describe("findByID", () => {
  it("should find existing entity", async () => {
    const id = await User.create({ email: "test@example.com" })
    const user = await User.findByID(id)
    
    expect(user).toBeDefined()
    expect(user?.id).toBe(id)
  })

  it("should return undefined for non-existent", async () => {
    const user = await User.findByID("usr_nonexistent")
    expect(user).toBeUndefined()
  })
})

describe("findByEmail", () => {
  it("should find users by email", async () => {
    await User.create({ email: "test@example.com" })
    await User.create({ email: "test@example.com" })
    
    const users = await User.findByEmail("test@example.com")
    expect(users).toHaveLength(2)
  })

  it("should return empty array for no matches", async () => {
    const users = await User.findByEmail("nonexistent@example.com")
    expect(users).toHaveLength(0)
  })
})
```

### Update Operation Tests

```typescript
describe("update", () => {
  it("should update all fields", async () => {
    const id = await User.create({ email: "initial@example.com" })

    await User.update({
      id,
      name: "Updated Name",
      email: "updated@example.com",
    })

    const user = await User.findByID(id)
    expect(user?.name).toBe("Updated Name")
    expect(user?.email).toBe("updated@example.com")
  })

  it("should update partial fields", async () => {
    const id = await User.create({ 
      email: "test@example.com",
      name: "Original Name"
    })

    await User.update({ id, name: "New Name" })

    const user = await User.findByID(id)
    expect(user?.name).toBe("New Name")
    expect(user?.email).toBe("test@example.com") // unchanged
  })
})
```

### Remove Operation Tests (Soft Delete)

```typescript
describe("remove", () => {
  it("should soft delete entity", async () => {
    const id = await User.create({ email: "test@example.com" })
    await User.remove(id)

    // Verify not found in normal queries
    const user = await User.findByID(id)
    expect(user).toBeUndefined()
  })

  it("should verify timeDeleted is set", async () => {
    const id = await User.create({ email: "test@example.com" })
    await User.remove(id)

    // Direct DB query to verify soft delete
    const [deletedUser] = await db
      .select()
      .from(userTable)
      .where(eq(userTable.id, id))
    
    expect(deletedUser).toBeDefined()
    expect(deletedUser?.timeDeleted).toBeDefined()
  })

  it("should not appear in findByEmail after removal", async () => {
    const id = await User.create({ email: "test@example.com" })
    await User.remove(id)

    const users = await User.findByEmail("test@example.com")
    expect(users).toHaveLength(0)
  })
})
```

### List Operation Tests

```typescript
describe("list", () => {
  it("should list all entities", async () => {
    await User.create({ email: "user1@example.com" })
    await User.create({ email: "user2@example.com" })
    await User.create({ email: "user3@example.com" })

    const users = await User.list()
    expect(users).toHaveLength(3)
  })

  it("should not include soft-deleted entities", async () => {
    const id1 = await User.create({ email: "user1@example.com" })
    await User.create({ email: "user2@example.com" })
    await User.remove(id1)

    const users = await User.list()
    expect(users).toHaveLength(1)
  })
})
```

## Assertion Standards

### Entity Existence
```typescript
expect(entity).toBeDefined()
expect(entity).toBeUndefined()
```

### ID Format
```typescript
expect(id).toStartWith("usr_")  // User
expect(id).toStartWith("org_")  // Organization
expect(id).toStartWith("prj_")  // Project
```

### Field Equality
```typescript
expect(entity.field).toBe(value)
expect(entity.email).toBe("test@example.com")
```

### Array Length
```typescript
expect(results).toHaveLength(expected)
expect(users).toHaveLength(3)
```

### Null Checks
```typescript
expect(entity.field).toBeNull()
expect(entity.optionalField).toBeNull()
```

### Date Checks
```typescript
expect(entity.timeCreated).toBeDefined()
expect(entity.timeUpdated).toBeDefined()
expect(entity.timeDeleted).toBeDefined()
```

## Complete Example

```typescript
import { describe, it, expect, afterEach } from "bun:test"
import { User } from "../src/user"
import { db } from "../src/drizzle"
import { userTable } from "../src/user/user.sql"
import { eq } from "drizzle-orm"

describe("User Domain", () => {
  afterEach(async () => {
    await db.delete(userTable)
  })

  describe("create", () => {
    it("should create a user with email", async () => {
      const email = "test@example.com"
      const id = await User.create({ email })

      const user = await User.findByID(id)
      expect(user).toBeDefined()
      expect(user?.email).toBe(email)
      expect(user?.id).toStartWith("usr_")
    })

    it("should create a user without email", async () => {
      const id = await User.create({})
      const user = await User.findByID(id)
      expect(user).toBeDefined()
      expect(user?.email).toBeNull()
    })
  })

  describe("update", () => {
    it("should update user name and email", async () => {
      const id = await User.create({ email: "initial@example.com" })

      await User.update({
        id,
        name: "Test User",
        email: "updated@example.com",
      })

      const user = await User.findByID(id)
      expect(user?.name).toBe("Test User")
      expect(user?.email).toBe("updated@example.com")
    })
  })

  describe("remove", () => {
    it("should soft delete a user", async () => {
      const id = await User.create({ email: "test@example.com" })
      await User.remove(id)

      // Verify not found in normal queries
      const usersByEmail = await User.findByEmail("test@example.com")
      expect(usersByEmail).toHaveLength(0)

      // Verify exists with timeDeleted
      const [deletedUser] = await db
        .select()
        .from(userTable)
        .where(eq(userTable.id, id))
      expect(deletedUser?.timeDeleted).toBeDefined()
    })
  })
})
```

## Anti-Patterns to Avoid

### ❌ Missing Cleanup
```typescript
// WRONG: No afterEach cleanup
describe("User", () => {
  it("should create", async () => {
    await User.create({})
  })
})
```

### ❌ Poor Test Names
```typescript
// WRONG: Vague test name
it("test create", () => {...})

// CORRECT: Descriptive test name
it("should create a user with email", () => {...})
```

### ❌ Multiple Operations in One Test
```typescript
// WRONG: Testing multiple things
it("should perform CRUD", async () => {
  const id = await User.create({})
  await User.update({ id })
  await User.remove(id)
})

// CORRECT: One operation per test
it("should create a user", async () => {...})
it("should update a user", async () => {...})
it("should remove a user", async () => {...})
```

### ❌ Insufficient Assertions
```typescript
// WRONG: Only checking truthy
expect(result).toBeTruthy()

// CORRECT: Specific assertions
expect(user).toBeDefined()
expect(user?.email).toBe("test@example.com")
expect(user?.id).toStartWith("usr_")
```

### ❌ Missing Async/Await
```typescript
// WRONG: Missing async
it("should create", () => {
  const result = User.create({})
})

// CORRECT: Proper async handling
it("should create", async () => {
  const id = await User.create({})
})
```

## Running Tests

```bash
cd packages/core

# Run single entity tests
bun run test tests/user.test.ts

# Run all tests
bun run test

# Run with watch mode
bun run test --watch
```
