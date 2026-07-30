# Component Patterns for Vibe Coding

Patterns for building composable, testable components with shadcn/ui.

## Component Organization

```
components/
├── ui/                          # shadcn/ui components
│   ├── button.tsx
│   ├── card.tsx
│   └── input.tsx
├── features/                    # Feature-specific components
│   ├── users/
│   │   ├── user-card.tsx
│   │   ├── user-list.tsx
│   │   ├── user-form.tsx
│   │   └── index.ts
│   └── products/
│       ├── product-card.tsx
│       └── index.ts
└── layouts/                     # Layout components
    ├── dashboard-layout.tsx
    └── auth-layout.tsx
```

## Component Patterns

### 1. Feature Card Pattern

```typescript
// components/features/users/user-card.tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

interface UserCardProps {
  user: {
    id: string
    name: string
    email: string
    avatar?: string
  }
  onEdit?: (id: string) => void
  onDelete?: (id: string) => void
  disabled?: boolean
}

export const UserCard = ({ user, onEdit, onDelete, disabled }: UserCardProps) => (
  <Card className="w-full">
    <CardHeader className="flex flex-row items-center space-y-0 pb-2">
      <Avatar className="h-10 w-10">
        <AvatarImage src={user.avatar} />
        <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
      </Avatar>
      <div className="ml-4 space-y-1">
        <CardTitle className="text-sm font-medium">{user.name}</CardTitle>
        <p className="text-xs text-muted-foreground">{user.email}</p>
      </div>
    </CardHeader>
    <CardContent>
      <div className="flex space-x-2">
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
      </div>
    </CardContent>
  </Card>
)
```

### 2. Feature List Pattern

```typescript
// components/features/users/user-list.tsx
import { UserCard } from './user-card'
import { Skeleton } from '@/components/ui/skeleton'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

interface User {
  id: string
  name: string
  email: string
  avatar?: string
}

interface UserListProps {
  users: User[]
  onEdit?: (id: string) => void
  onDelete?: (id: string) => void
  isLoading?: boolean
  emptyMessage?: string
}

export const UserList = ({ 
  users, 
  onEdit, 
  onDelete, 
  isLoading, 
  emptyMessage = "No users found" 
}: UserListProps) => {
  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <UserCardSkeleton key={i} />
        ))}
      </div>
    )
  }

  if (users.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {users.map(user => (
        <UserCard
          key={user.id}
          user={user}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  )
}

const UserCardSkeleton = () => (
  <Card className="w-full">
    <CardHeader className="flex flex-row items-center space-y-0 pb-2">
      <Skeleton className="h-10 w-10 rounded-full" />
      <div className="ml-4 space-y-1">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-3 w-32" />
      </div>
    </CardHeader>
    <CardContent>
      <div className="flex space-x-2">
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-8 w-16" />
      </div>
    </CardContent>
  </Card>
)
```

### 3. Feature Form Pattern

```typescript
// components/features/users/user-form.tsx
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const userSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
})

type UserFormData = z.infer<typeof userSchema>

interface UserFormProps {
  initialData?: Partial<UserFormData>
  onSubmit: (data: UserFormData) => Promise<void>
  isSubmitting?: boolean
  title?: string
}

export const UserForm = ({ 
  initialData, 
  onSubmit, 
  isSubmitting, 
  title = "Create User" 
}: UserFormProps) => {
  const form = useForm<UserFormData>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      name: initialData?.name || '',
      email: initialData?.email || '',
    }
  })

  const handleSubmit = async (data: UserFormData) => {
    try {
      await onSubmit(data)
      form.reset()
    } catch (error) {
      // Error handling done by parent
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...form.register('name')} placeholder="Enter name" />
            {form.formState.errors.name && (
              <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...form.register('email')} placeholder="Enter email" />
            {form.formState.errors.email && (
              <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>
            )}
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Creating...' : 'Create User'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
```

### 4. Layout Pattern

```typescript
// components/layouts/dashboard-layout.tsx
import { Sidebar } from './sidebar'
import { Header } from './header'

interface DashboardLayoutProps {
  children: React.ReactNode
}

export const DashboardLayout = ({ children }: DashboardLayoutProps) => (
  <div className="min-h-screen bg-background">
    <Header />
    <div className="flex">
      <Sidebar />
      <main className="flex-1 p-6">
        {children}
      </main>
    </div>
  </div>
)
```

## Component Export Pattern

```typescript
// components/features/users/index.ts
export { UserCard } from './user-card'
export { UserList } from './user-list'
export { UserForm } from './user-form'

// components/features/index.ts
export * from './users'
export * from './products'

// components/index.ts
export * from './ui'
export * from './features'
export * from './layouts'
```

## Testing Components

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

test('disables buttons when disabled', () => {
  render(<UserCard user={mockUser} onEdit={vi.fn()} disabled />)
  expect(screen.getByText('Edit')).toBeDisabled()
})

test('hides buttons when handlers not provided', () => {
  render(<UserCard user={mockUser} />)
  expect(screen.queryByText('Edit')).not.toBeInTheDocument()
})
```

## Component Evolution

| Stage | Pattern | When |
|-------|---------|------|
| MVP | Single file | < 100 lines |
| Growth | Split sub-components | > 100 lines |
| Scale | Extract hooks | Complex logic |
| Optimize | Add memoization | Performance issues |

## Checklist

- [ ] Props interface defined with clear types
- [ ] Optional callbacks for actions (onEdit, onDelete)
- [ ] Loading state handled with skeletons
- [ ] Empty state handled with message
- [ ] Disabled state supported
- [ ] Exported from index.ts
- [ ] Tests for user interactions
