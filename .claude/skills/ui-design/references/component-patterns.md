# Component Design Patterns

## Component Specification Template

When specifying a component, include:

```md
### {Component Name}
- **Purpose:** What it does
- **Variants:** Visual variations (primary, secondary, ghost)
- **Sizes:** sm, md, lg
- **States:** default, hover, active, focus, disabled, loading, error
- **Props:** Data it receives
- **Responsive:** How it adapts
- **Accessibility:** ARIA roles, keyboard interaction
```

## Common Component Patterns

### Buttons
| Variant | Usage | Visual |
|---------|-------|--------|
| Primary | Main action per section | Solid, brand color |
| Secondary | Supporting actions | Solid, muted color |
| Outline | Tertiary actions | Border only |
| Ghost | Inline/menu actions | No background |
| Destructive | Dangerous actions | Red/destructive |
| Link | Navigation-style | Underlined text |

**States for all variants:**
- Default → Hover (scale 1.02, shadow) → Active (scale 0.98) → Focus (ring)
- Disabled (opacity 0.5, no interaction)
- Loading (spinner replaces text, no interaction)

### Cards
- **Container:** Background, border-radius, optional border/shadow
- **Header:** Title + optional subtitle/badge
- **Content:** Flexible content area
- **Footer:** Actions, metadata
- **Interactive card:** Entire card clickable, hover elevation

### Forms
- **Input:** Label above, placeholder inside, error below
- **Required indicator:** Asterisk on label, not placeholder
- **Validation:** Inline, on blur for single fields, on submit for form
- **Error display:** Red border + error message below field
- **Success state:** Green check icon in field

### Lists
- **Simple list:** Text rows with optional actions
- **Card list:** Cards in vertical stack or grid
- **Data table:** Headers, sortable columns, row actions
- **Empty state:** Illustration + message + CTA when no data

### Navigation
- **Top bar:** Logo left, nav center/right, user menu right
- **Sidebar:** Collapsible, icon + label, active indicator
- **Tabs:** Horizontal, underline active, badge for counts
- **Breadcrumbs:** Path display, clickable ancestors
- **Bottom bar (mobile):** 3-5 icon + label tabs

### Modals & Overlays
- **Dialog:** Centered, backdrop, title + content + actions
- **Bottom sheet (mobile):** Slides up from bottom, drag to dismiss
- **Popover:** Attached to trigger element, arrow pointing
- **Toast:** Brief notification, auto-dismiss, action link
- **Alert:** Important message requiring acknowledgment

## Component Architecture (React)

### Props Pattern
```typescript
interface ComponentProps {
  // Content
  children: React.ReactNode
  title?: string

  // Variants
  variant?: 'primary' | 'secondary' | 'ghost'
  size?: 'sm' | 'md' | 'lg'

  // State
  disabled?: boolean
  loading?: boolean

  // Callbacks
  onAction?: (id: string) => void

  // Style override (escape hatch)
  className?: string
}
```

### Composition over Configuration
```tsx
// Prefer composable parts
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
  </CardHeader>
  <CardContent>Content</CardContent>
  <CardFooter>
    <Button>Action</Button>
  </CardFooter>
</Card>

// Over monolithic props
<Card title="Title" content="Content" actionLabel="Action" />
```

## Accessibility Checklist per Component

- [ ] Semantic HTML element (button, nav, dialog, not div)
- [ ] ARIA role if custom element
- [ ] ARIA label if no visible text
- [ ] Keyboard operable (Enter, Space, Escape, Arrow keys)
- [ ] Focus visible and logical order
- [ ] State announced to screen readers (expanded, selected, disabled)
- [ ] Color not sole indicator of state
- [ ] Touch target 44x44px minimum
