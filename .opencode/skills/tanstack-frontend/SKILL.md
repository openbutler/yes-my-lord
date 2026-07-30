---
name: tanstack-frontend
description: Builds modern React frontends with TanStack Router, tRPC, shadcn/ui, and Tailwind. Use when creating React routes, building UI components with shadcn/ui, implementing type-safe API calls, or setting up file-based routing. Key capabilities - file-based routing with TanStack Router, direct tRPC usage without abstractions, composable UI components, high testability patterns.
---

# TanStack Frontend Patterns

## Overview

Build modern React frontends optimized for rapid MVP development. This power provides patterns for file-based routing with TanStack Router, type-safe API calls with tRPC, and composable UI with shadcn/ui.

**Tech Stack**: React, TanStack Router, tRPC, shadcn/ui, Tailwind CSS, Vitest

## Quick references

- [architecture.md](references/architecture.md) - Vibe coding architecture overview
- [component-patterns.md](references/component-patterns.md) - Component design and composition
- [routing-patterns.md](references/routing-patterns.md) - TanStack Router file-based routing
- [testing-patterns.md](references/testing-patterns.md) - High-ROI testing strategies

## Project Structure

```
packages/www/src/
├── routes/                      # TanStack Router (file = route)
│   ├── __root.tsx              # Root layout with providers
│   ├── index.tsx               # Home page (/)
│   ├── login.tsx               # Login (/login)
│   └── _auth/                  # Protected routes
│       ├── _auth.tsx           # Auth guard + layout
│       ├── dashboard.tsx       # Dashboard (/dashboard)
│       └── users/
│           ├── index.tsx       # Users list (/users)
│           ├── create.tsx      # Create user (/users/create)
│           └── $id.tsx         # User detail (/users/123)
├── components/
│   ├── ui/                     # shadcn/ui components
│   ├── features/               # Feature-specific components
│   │   └── users/
│   │       ├── user-card.tsx
│   │       ├── user-list.tsx
│   │       └── user-form.tsx
│   └── layouts/                # Layout components
├── hooks/                      # Custom hooks (minimal)
└── lib/                        # Utilities
    ├── trpc.ts                # tRPC client
    └── utils.ts               # General utilities
```

## Quick Start

### 1. Create Route with Data

```typescript
// routes/_auth/users/index.tsx
import { createFileRoute } from '@tanstack/react-router'
import { trpc } from '@/lib/trpc'
import { UserList } from '@/components/features/users'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/_auth/users/')({
  component: UsersPage,
})

function UsersPage() {
  const navigate = useNavigate()
  const { data, isLoading } = trpc.user.list.useQuery({})
  const deleteUser = trpc.user.remove.useMutation({
    onSuccess: () => trpc.useUtils().user.list.invalidate(),
  })

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Users</h1>
        <Button onClick={() => navigate({ to: '/users/create' })}>
          Create User
        </Button>
      </div>
      
      <UserList
        users={data?.data || []}
        onEdit={(id) => navigate({ to: '/users/$id', params: { id } })}
        onDelete={deleteUser.mutate}
        isLoading={isLoading}
      />
    </div>
  )
}
```

### 2. Create Feature Component

```typescript
// components/features/users/user-card.tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface UserCardProps {
  user: { id: string; name: string; email: string }
  onEdit?: (id: string) => void
  onDelete?: (id: string) => void
  disabled?: boolean
}

export const UserCard = ({ user, onEdit, onDelete, disabled }: UserCardProps) => (
  <Card>
    <CardHeader>
      <CardTitle>{user.name}</CardTitle>
      <p className="text-sm text-muted-foreground">{user.email}</p>
    </CardHeader>
    <CardContent className="flex gap-2">
      {onEdit && (
        <Button variant="outline" size="sm" onClick={() => onEdit(user.id)} disabled={disabled}>
          Edit
        </Button>
      )}
      {onDelete && (
        <Button variant="destructive" size="sm" onClick={() => onDelete(user.id)} disabled={disabled}>
          Delete
        </Button>
      )}
    </CardContent>
  </Card>
)
```

### 3. Write Tests

```typescript
// components/features/users/user-card.test.tsx
import { render, screen, fireEvent } from '@testing-library/react'
import { vi } from 'vitest'
import { UserCard } from './user-card'

const mockUser = { id: '1', name: 'John Doe', email: 'john@example.com' }

test('renders user information', () => {
  render(<UserCard user={mockUser} />)
  expect(screen.getByText('John Doe')).toBeInTheDocument()
  expect(screen.getByText('john@example.com')).toBeInTheDocument()
})

test('calls onEdit when clicked', () => {
  const mockOnEdit = vi.fn()
  render(<UserCard user={mockUser} onEdit={mockOnEdit} />)
  fireEvent.click(screen.getByText('Edit'))
  expect(mockOnEdit).toHaveBeenCalledWith('1')
})
```

## Core Principles

### 1. Direct tRPC Usage

```typescript
// ✅ Good - direct usage in pages
function UsersPage() {
  const { data, isLoading } = trpc.user.list.useQuery({})
  const deleteUser = trpc.user.remove.useMutation()
  return <UserList users={data} onDelete={deleteUser.mutate} />
}

// ❌ Avoid - unnecessary abstractions
const useUsers = () => {
  const query = trpc.user.list.useQuery({})
  const mutation = trpc.user.remove.useMutation()
  return { ...query, deleteUser: mutation.mutate }
}
```

### 2. File-Based Mental Model

```
routes/_auth/users/index.tsx     → /users
routes/_auth/users/create.tsx    → /users/create
routes/_auth/users/$id.tsx       → /users/123
```

### 3. Component Composition

```typescript
// Page orchestrates, components render
function UsersPage() {
  const { data } = trpc.user.list.useQuery({})
  const deleteUser = trpc.user.remove.useMutation()
  
  return <UserList users={data} onDelete={deleteUser.mutate} />
}

// Component is pure and testable
const UserList = ({ users, onDelete }) => (
  <div className="grid gap-4">
    {users.map(user => (
      <UserCard key={user.id} user={user} onDelete={onDelete} />
    ))}
  </div>
)
```

## Route Patterns

### Protected Route Layout

```typescript
// routes/_auth.tsx
import { createFileRoute, redirect, Outlet } from '@tanstack/react-router'
import { DashboardLayout } from '@/components/layouts'

export const Route = createFileRoute('/_auth')({
  beforeLoad: ({ context }) => {
    if (!context.auth?.user) {
      throw redirect({ to: '/login' })
    }
  },
  component: () => (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  ),
})
```

### Data Loading

```typescript
// routes/_auth/users/$id.tsx
import { createFileRoute, notFound } from '@tanstack/react-router'
import { trpcClient } from '@/lib/trpc'

export const Route = createFileRoute('/_auth/users/$id')({
  loader: async ({ params }) => {
    const user = await trpcClient.user.findById.query(params.id)
    if (!user) throw notFound()
    return { user }
  },
  component: UserDetailPage,
})

function UserDetailPage() {
  const { user } = Route.useLoaderData()
  return <UserProfile user={user} />
}
```

## Component Patterns

### Feature Card

```typescript
interface EntityCardProps {
  entity: Entity
  onEdit?: (id: string) => void
  onDelete?: (id: string) => void
  disabled?: boolean
}

export const EntityCard = ({ entity, onEdit, onDelete, disabled }: EntityCardProps) => (
  <Card>
    <CardHeader>
      <CardTitle>{entity.name}</CardTitle>
    </CardHeader>
    <CardContent className="flex gap-2">
      {onEdit && <Button variant="outline" onClick={() => onEdit(entity.id)} disabled={disabled}>Edit</Button>}
      {onDelete && <Button variant="destructive" onClick={() => onDelete(entity.id)} disabled={disabled}>Delete</Button>}
    </CardContent>
  </Card>
)
```

### Feature List

```typescript
interface EntityListProps {
  entities: Entity[]
  onEdit?: (id: string) => void
  onDelete?: (id: string) => void
  isLoading?: boolean
  emptyMessage?: string
}

export const EntityList = ({ entities, onEdit, onDelete, isLoading, emptyMessage = "No items found" }: EntityListProps) => {
  if (isLoading) return <EntityListSkeleton />
  if (entities.length === 0) return <EmptyState message={emptyMessage} />
  
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {entities.map(entity => (
        <EntityCard key={entity.id} entity={entity} onEdit={onEdit} onDelete={onDelete} />
      ))}
    </div>
  )
}
```

## Testing Strategy

### Priority 1: Component Interactions

```typescript
test('calls onEdit when edit button clicked', () => {
  const mockOnEdit = vi.fn()
  render(<UserCard user={mockUser} onEdit={mockOnEdit} />)
  fireEvent.click(screen.getByText('Edit'))
  expect(mockOnEdit).toHaveBeenCalledWith('1')
})
```

### Priority 2: Form Validation

```typescript
test('validates required fields', async () => {
  render(<UserForm onSubmit={mockOnSubmit} />)
  await userEvent.click(screen.getByText('Create'))
  expect(await screen.findByText(/required/i)).toBeInTheDocument()
  expect(mockOnSubmit).not.toHaveBeenCalled()
})
```

### Priority 3: Loading/Error States

```typescript
test('shows loading skeleton', () => {
  render(<UserList users={[]} isLoading />)
  expect(screen.getAllByTestId('skeleton')).toHaveLength(6)
})

test('shows empty message', () => {
  render(<UserList users={[]} />)
  expect(screen.getByText('No users found')).toBeInTheDocument()
})
```

## Best Practices

### ✅ Do:
- **Use file-based routing** - file path = URL path
- **Use tRPC directly** in pages - no wrapper hooks
- **Create composable components** - props in, callbacks out
- **Test user interactions** - clicks, form submissions
- **Handle loading/error states** - skeletons, error messages

### ❌ Don't:
- **Don't create unnecessary abstractions** - keep it simple
- **Don't put business logic in components** - use entity namespaces
- **Don't skip loading states** - always show feedback
- **Don't test implementation details** - test behavior

## When to Add Complexity

| Scenario | Solution | Threshold |
|----------|----------|-----------|
| Repeated tRPC logic | Extract to custom hook | 3+ components |
| Complex form validation | Create form hook | 5+ fields |
| Global UI state | Add Zustand store | Cross-page state |
| Complex data transforms | Create utility functions | 3+ transforms |

---

**License:** MIT
