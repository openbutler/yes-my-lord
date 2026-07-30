# Frontend Testing Patterns

High-ROI testing strategies for rapid MVP development.

## Testing Priorities

| Priority | Test Type | ROI | Focus |
|----------|-----------|-----|-------|
| 1 | Component Interactions | 🟢 High | User clicks, callbacks |
| 2 | Form Validation | 🟢 High | Required fields, formats |
| 3 | Loading/Error States | 🟡 Medium | Skeletons, messages |
| 4 | Integration Flows | 🟡 Medium | Page-level journeys |

## Test Organization

```
__tests__/
├── setup.ts                    # Global test setup
├── test-utils.tsx              # Test utilities
└── mocks/
    ├── handlers.ts             # MSW handlers
    └── server.ts               # MSW server

components/features/users/
├── user-card.tsx
├── user-card.test.tsx          # Co-located tests
├── user-list.tsx
└── user-list.test.tsx
```

## Test Setup

### Global Setup

```typescript
// __tests__/setup.ts
import '@testing-library/jest-dom'
import { beforeAll, afterEach, afterAll, vi } from 'vitest'
import { server } from './mocks/server'

beforeAll(() => server.listen())
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})
```

### Test Utilities

```typescript
// __tests__/test-utils.tsx
import { render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { trpc, trpcClient } from '@/lib/trpc'

export const createTestWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <trpc.Provider client={trpcClient} queryClient={queryClient}>
        {children}
      </trpc.Provider>
    </QueryClientProvider>
  )
}

export const renderWithProviders = (ui: React.ReactElement) => {
  return render(ui, { wrapper: createTestWrapper() })
}

export * from '@testing-library/react'
export { renderWithProviders as render }
```

## Component Testing

### Card Component

```typescript
// components/features/users/user-card.test.tsx
import { render, screen, fireEvent } from '@testing-library/react'
import { vi } from 'vitest'
import { UserCard } from './user-card'

const mockUser = { id: '1', name: 'John Doe', email: 'john@example.com' }

describe('UserCard', () => {
  test('renders user information', () => {
    render(<UserCard user={mockUser} />)
    
    expect(screen.getByText('John Doe')).toBeInTheDocument()
    expect(screen.getByText('john@example.com')).toBeInTheDocument()
  })

  test('calls onEdit when edit button clicked', () => {
    const mockOnEdit = vi.fn()
    render(<UserCard user={mockUser} onEdit={mockOnEdit} />)
    
    fireEvent.click(screen.getByText('Edit'))
    expect(mockOnEdit).toHaveBeenCalledWith('1')
  })

  test('calls onDelete when delete button clicked', () => {
    const mockOnDelete = vi.fn()
    render(<UserCard user={mockUser} onDelete={mockOnDelete} />)
    
    fireEvent.click(screen.getByText('Delete'))
    expect(mockOnDelete).toHaveBeenCalledWith('1')
  })

  test('disables buttons when disabled prop is true', () => {
    render(<UserCard user={mockUser} onEdit={vi.fn()} onDelete={vi.fn()} disabled />)
    
    expect(screen.getByText('Edit')).toBeDisabled()
    expect(screen.getByText('Delete')).toBeDisabled()
  })

  test('hides buttons when handlers not provided', () => {
    render(<UserCard user={mockUser} />)
    
    expect(screen.queryByText('Edit')).not.toBeInTheDocument()
    expect(screen.queryByText('Delete')).not.toBeInTheDocument()
  })
})
```

### List Component

```typescript
// components/features/users/user-list.test.tsx
import { render, screen } from '@testing-library/react'
import { UserList } from './user-list'

const mockUsers = [
  { id: '1', name: 'John Doe', email: 'john@example.com' },
  { id: '2', name: 'Jane Smith', email: 'jane@example.com' },
]

describe('UserList', () => {
  test('renders list of users', () => {
    render(<UserList users={mockUsers} />)
    
    expect(screen.getByText('John Doe')).toBeInTheDocument()
    expect(screen.getByText('Jane Smith')).toBeInTheDocument()
  })

  test('shows empty message when no users', () => {
    render(<UserList users={[]} />)
    
    expect(screen.getByText('No users found')).toBeInTheDocument()
  })

  test('shows custom empty message', () => {
    render(<UserList users={[]} emptyMessage="No results" />)
    
    expect(screen.getByText('No results')).toBeInTheDocument()
  })

  test('shows loading skeletons', () => {
    render(<UserList users={[]} isLoading />)
    
    expect(screen.getAllByTestId('skeleton')).toHaveLength(6)
  })
})
```

### Form Component

```typescript
// components/features/users/user-form.test.tsx
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { UserForm } from './user-form'

describe('UserForm', () => {
  const mockOnSubmit = vi.fn()

  beforeEach(() => {
    mockOnSubmit.mockClear()
  })

  test('validates required fields', async () => {
    const user = userEvent.setup()
    render(<UserForm onSubmit={mockOnSubmit} />)
    
    await user.click(screen.getByText('Create User'))
    
    expect(await screen.findByText(/name must be at least/i)).toBeInTheDocument()
    expect(screen.getByText(/invalid email/i)).toBeInTheDocument()
    expect(mockOnSubmit).not.toHaveBeenCalled()
  })

  test('validates email format', async () => {
    const user = userEvent.setup()
    render(<UserForm onSubmit={mockOnSubmit} />)
    
    await user.type(screen.getByLabelText('Name'), 'John Doe')
    await user.type(screen.getByLabelText('Email'), 'invalid-email')
    await user.click(screen.getByText('Create User'))
    
    expect(await screen.findByText(/invalid email/i)).toBeInTheDocument()
    expect(mockOnSubmit).not.toHaveBeenCalled()
  })

  test('submits form with valid data', async () => {
    const user = userEvent.setup()
    render(<UserForm onSubmit={mockOnSubmit} />)
    
    await user.type(screen.getByLabelText('Name'), 'John Doe')
    await user.type(screen.getByLabelText('Email'), 'john@example.com')
    await user.click(screen.getByText('Create User'))
    
    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith({
        name: 'John Doe',
        email: 'john@example.com',
      })
    })
  })

  test('shows loading state during submission', () => {
    render(<UserForm onSubmit={mockOnSubmit} isSubmitting />)
    
    expect(screen.getByText('Creating...')).toBeInTheDocument()
    expect(screen.getByText('Creating...')).toBeDisabled()
  })

  test('populates form with initial data', () => {
    const initialData = { name: 'Jane Doe', email: 'jane@example.com' }
    render(<UserForm onSubmit={mockOnSubmit} initialData={initialData} />)
    
    expect(screen.getByDisplayValue('Jane Doe')).toBeInTheDocument()
    expect(screen.getByDisplayValue('jane@example.com')).toBeInTheDocument()
  })
})
```

## Hook Testing

```typescript
// hooks/use-auth.test.ts
import { renderHook, act } from '@testing-library/react'
import { vi } from 'vitest'
import { useAuth } from './use-auth'

const mockLocalStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
}
Object.defineProperty(window, 'localStorage', { value: mockLocalStorage })

describe('useAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  test('initializes with no user when no token', () => {
    mockLocalStorage.getItem.mockReturnValue(null)
    
    const { result } = renderHook(() => useAuth())
    
    expect(result.current.user).toBeNull()
    expect(result.current.isLoading).toBe(false)
  })

  test('logs out user and removes token', () => {
    const { result } = renderHook(() => useAuth())
    
    act(() => {
      result.current.logout()
    })
    
    expect(result.current.user).toBeNull()
    expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('auth-token')
  })
})
```

## Test Templates

### Component Test Template

```typescript
describe('{Component}', () => {
  const mock{Entity} = { id: '1', name: 'Test', /* ... */ }

  test('renders {entity} information', () => {
    render(<{Component} {entity}={mock{Entity}} />)
    expect(screen.getByText('Test')).toBeInTheDocument()
  })

  test('calls onEdit when clicked', () => {
    const mockOnEdit = vi.fn()
    render(<{Component} {entity}={mock{Entity}} onEdit={mockOnEdit} />)
    fireEvent.click(screen.getByText('Edit'))
    expect(mockOnEdit).toHaveBeenCalledWith('1')
  })

  test('disables buttons when disabled', () => {
    render(<{Component} {entity}={mock{Entity}} onEdit={vi.fn()} disabled />)
    expect(screen.getByText('Edit')).toBeDisabled()
  })
})
```

### Form Test Template

```typescript
describe('{Entity}Form', () => {
  const mockOnSubmit = vi.fn()

  beforeEach(() => mockOnSubmit.mockClear())

  test('validates required fields', async () => {
    const user = userEvent.setup()
    render(<{Entity}Form onSubmit={mockOnSubmit} />)
    
    await user.click(screen.getByText('Create'))
    
    expect(await screen.findByText(/required/i)).toBeInTheDocument()
    expect(mockOnSubmit).not.toHaveBeenCalled()
  })

  test('submits with valid data', async () => {
    const user = userEvent.setup()
    render(<{Entity}Form onSubmit={mockOnSubmit} />)
    
    await user.type(screen.getByLabelText('Name'), 'Test')
    await user.click(screen.getByText('Create'))
    
    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith({ name: 'Test' })
    })
  })
})
```

## Vitest Configuration

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/__tests__/setup.ts'],
    globals: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
```

## Running Tests

```bash
# Run all tests
bun run test

# Run specific file
bun run test user-card.test.tsx

# Run with coverage
bun run test --coverage

# Watch mode
bun run test --watch
```

## Checklist

- [ ] Test setup with providers
- [ ] Component interaction tests
- [ ] Form validation tests
- [ ] Loading state tests
- [ ] Empty state tests
- [ ] Disabled state tests
- [ ] Hook tests (if complex logic)
