# TanStack Router Patterns

File-based routing patterns for rapid MVP development.

## File Structure

```
routes/
├── __root.tsx                   # Root layout with providers
├── index.tsx                    # Home page (/)
├── login.tsx                    # Login page (/login)
├── register.tsx                 # Register page (/register)
└── _auth/                       # Protected routes
    ├── _auth.tsx               # Auth guard + layout
    ├── dashboard.tsx           # Dashboard (/dashboard)
    ├── users/
    │   ├── index.tsx          # Users list (/users)
    │   ├── create.tsx         # Create user (/users/create)
    │   └── $id.tsx            # User detail (/users/123)
    └── products/
        ├── index.tsx          # Products list (/products)
        └── $id.tsx            # Product detail (/products/123)
```

## Route Patterns

### 1. Root Layout

```typescript
// routes/__root.tsx
import { createRootRoute, Outlet } from '@tanstack/react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { trpc, trpcClient } from '@/lib/trpc'
import { Toaster } from '@/components/ui/sonner'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 1000 * 60 * 5, retry: 1 },
  },
})

export const Route = createRootRoute({
  component: () => (
    <QueryClientProvider client={queryClient}>
      <trpc.Provider client={trpcClient} queryClient={queryClient}>
        <div className="min-h-screen bg-background font-sans antialiased">
          <Outlet />
          <Toaster />
        </div>
      </trpc.Provider>
    </QueryClientProvider>
  ),
})
```

### 2. Public Route

```typescript
// routes/login.tsx
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { LoginForm } from '@/components/features/auth'
import { useAuth } from '@/hooks/use-auth'
import { toast } from 'sonner'

export const Route = createFileRoute('/login')({
  beforeLoad: ({ context }) => {
    if (context.auth?.user) {
      throw redirect({ to: '/dashboard' })
    }
  },
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const handleLogin = async (credentials: LoginCredentials) => {
    try {
      await login(credentials)
      navigate({ to: '/dashboard' })
    } catch (error) {
      toast.error('Login failed')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <LoginForm onSubmit={handleLogin} />
    </div>
  )
}
```

### 3. Protected Route Layout

```typescript
// routes/_auth.tsx
import { createFileRoute, redirect, Outlet } from '@tanstack/react-router'
import { DashboardLayout } from '@/components/layouts'

export const Route = createFileRoute('/_auth')({
  beforeLoad: ({ context }) => {
    if (!context.auth?.user) {
      throw redirect({ to: '/login', search: { redirect: location.href } })
    }
  },
  component: () => (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  ),
})
```

### 4. List Page

```typescript
// routes/_auth/users/index.tsx
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { trpc } from '@/lib/trpc'
import { UserList } from '@/components/features/users'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

export const Route = createFileRoute('/_auth/users/')({
  component: UsersPage,
})

function UsersPage() {
  const navigate = useNavigate()
  const { data, isLoading } = trpc.user.list.useQuery({})
  const deleteUser = trpc.user.remove.useMutation({
    onSuccess: () => {
      toast.success('User deleted')
      trpc.useUtils().user.list.invalidate()
    },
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

### 5. Detail Page with Data Loading

```typescript
// routes/_auth/users/$id.tsx
import { createFileRoute, notFound, useNavigate } from '@tanstack/react-router'
import { trpcClient } from '@/lib/trpc'
import { UserProfile } from '@/components/features/users'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/_auth/users/$id')({
  loader: async ({ params }) => {
    const user = await trpcClient.user.findById.query(params.id)
    if (!user) throw notFound()
    return { user }
  },
  component: UserDetailPage,
  notFoundComponent: () => <div>User not found</div>,
})

function UserDetailPage() {
  const { user } = Route.useLoaderData()
  const navigate = useNavigate()

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">User Profile</h1>
        <Button onClick={() => navigate({ to: '/users/$id/edit', params: { id: user.id } })}>
          Edit User
        </Button>
      </div>
      <UserProfile user={user} />
    </div>
  )
}
```

### 6. Create/Form Page

```typescript
// routes/_auth/users/create.tsx
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { trpc } from '@/lib/trpc'
import { UserForm } from '@/components/features/users'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

export const Route = createFileRoute('/_auth/users/create')({
  component: CreateUserPage,
})

function CreateUserPage() {
  const navigate = useNavigate()
  const createUser = trpc.user.create.useMutation({
    onSuccess: (id) => {
      toast.success('User created')
      navigate({ to: '/users/$id', params: { id } })
    },
    onError: (error) => toast.error(error.message),
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Button variant="ghost" onClick={() => navigate({ to: '/users' })}>
          ← Back
        </Button>
        <h1 className="text-3xl font-bold">Create User</h1>
      </div>
      
      <div className="max-w-md">
        <UserForm onSubmit={createUser.mutate} isSubmitting={createUser.isLoading} />
      </div>
    </div>
  )
}
```

### 7. Search and Filtering

```typescript
// routes/_auth/users/index.tsx with search
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'

const searchSchema = z.object({
  search: z.string().optional(),
  role: z.enum(['admin', 'user']).optional(),
  page: z.number().min(1).optional().default(1),
})

export const Route = createFileRoute('/_auth/users/')({
  validateSearch: searchSchema,
  component: UsersPage,
})

function UsersPage() {
  const { search, role, page } = Route.useSearch()
  const navigate = useNavigate()
  
  const { data, isLoading } = trpc.user.list.useQuery({ search, role, page, limit: 10 })

  const handleSearch = (newSearch: string) => {
    navigate({
      to: '/users',
      search: { ...Route.useSearch(), search: newSearch, page: 1 }
    })
  }

  return (
    <div className="space-y-6">
      <SearchFilters search={search} role={role} onSearchChange={handleSearch} />
      <UserList users={data?.data || []} isLoading={isLoading} />
      <Pagination
        currentPage={page}
        totalPages={data?.pageCount || 1}
        onPageChange={(p) => navigate({ to: '/users', search: { ...Route.useSearch(), page: p } })}
      />
    </div>
  )
}
```

## Navigation Helpers

```typescript
// lib/navigation.ts
import { useNavigate } from '@tanstack/react-router'

export const useAppNavigation = () => {
  const navigate = useNavigate()

  return {
    goToUsers: () => navigate({ to: '/users' }),
    goToUser: (id: string) => navigate({ to: '/users/$id', params: { id } }),
    goToCreateUser: () => navigate({ to: '/users/create' }),
    goToDashboard: () => navigate({ to: '/dashboard' }),
    goBack: () => window.history.back(),
  }
}
```

## Route Templates

### List Page Template

```typescript
export const Route = createFileRoute('/_auth/{entities}/')({
  component: {Entities}Page,
})

function {Entities}Page() {
  const navigate = useNavigate()
  const { data, isLoading } = trpc.{entity}.list.useQuery({})
  const delete{Entity} = trpc.{entity}.remove.useMutation({
    onSuccess: () => {
      toast.success('{Entity} deleted')
      trpc.useUtils().{entity}.list.invalidate()
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">{Entities}</h1>
        <Button onClick={() => navigate({ to: '/{entities}/create' })}>
          Create {Entity}
        </Button>
      </div>
      
      <{Entity}List
        {entities}={data?.data || []}
        onEdit={(id) => navigate({ to: '/{entities}/$id', params: { id } })}
        onDelete={delete{Entity}.mutate}
        isLoading={isLoading}
      />
    </div>
  )
}
```

### Detail Page Template

```typescript
export const Route = createFileRoute('/_auth/{entities}/$id')({
  loader: async ({ params }) => {
    const {entity} = await trpcClient.{entity}.findById.query(params.id)
    if (!{entity}) throw notFound()
    return { {entity} }
  },
  component: {Entity}DetailPage,
})

function {Entity}DetailPage() {
  const { {entity} } = Route.useLoaderData()
  const navigate = useNavigate()

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">{entity.name}</h1>
        <Button onClick={() => navigate({ to: '/{entities}/$id/edit', params: { id: {entity}.id } })}>
          Edit
        </Button>
      </div>
      <{Entity}Profile {entity}={{entity}} />
    </div>
  )
}
```

## Checklist

- [ ] Root layout with providers
- [ ] Auth guard in `_auth.tsx`
- [ ] List page with CRUD actions
- [ ] Detail page with data loader
- [ ] Create page with form
- [ ] Navigation helpers
- [ ] Search/filter support (if needed)
