# Component Variant Architecture

## CVA (Class Variance Authority) Pattern

Define component variants systematically:

```tsx
import { cva, type VariantProps } from 'class-variance-authority'

const buttonVariants = cva(
  // Base classes — always applied
  'inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        outline: 'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-9 px-3 text-sm',
        default: 'h-10 px-4 py-2',
        lg: 'h-11 px-8 text-lg',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)
```

## Component State Matrix

Every interactive component needs these states:

| State | Visual | Behavior |
|-------|--------|----------|
| Default | Base styles | Interactive |
| Hover | Subtle change (bg, shadow, scale) | Shows interactivity |
| Active/Pressed | Compressed (scale 0.98) | Confirms interaction |
| Focus | Ring outline (2px, primary) | Keyboard navigation |
| Disabled | Opacity 0.5 | No pointer events |
| Loading | Spinner, disabled | No interaction |
| Error | Red border/text | Shows validation |
| Success | Green indicator | Confirms completion |

## Token-Based Component Design

### Never Hardcode Values
```tsx
// Bad — hardcoded colors
<button className="bg-blue-500 text-white">

// Good — semantic tokens
<button className="bg-primary text-primary-foreground">
```

### Extend Variants, Don't Override
```tsx
// Bad — className override
<Button className="bg-gradient-to-r from-blue-500 to-purple-500">

// Good — new variant
const buttonVariants = cva('...', {
  variants: {
    variant: {
      hero: 'bg-gradient-to-r from-primary to-accent text-white shadow-lg hover:shadow-xl hover:scale-105',
    }
  }
})
<Button variant="hero">
```

## shadcn/ui Component Conventions

### Composition Pattern
```tsx
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
    <CardDescription>Description</CardDescription>
  </CardHeader>
  <CardContent>
    {/* Content */}
  </CardContent>
  <CardFooter className="flex justify-between">
    <Button variant="ghost">Cancel</Button>
    <Button>Submit</Button>
  </CardFooter>
</Card>
```

### Form Pattern
```tsx
<Form>
  <FormField
    control={form.control}
    name="email"
    render={({ field }) => (
      <FormItem>
        <FormLabel>Email</FormLabel>
        <FormControl>
          <Input placeholder="name@example.com" {...field} />
        </FormControl>
        <FormMessage />
      </FormItem>
    )}
  />
</Form>
```

## Design Token Integration with Tailwind

```ts
// tailwind.config.ts
export default {
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
}
```
