# Keyboard Navigation Patterns

## Universal Keyboard Interactions

| Key | Action |
|-----|--------|
| Tab | Move focus to next interactive element |
| Shift + Tab | Move focus to previous interactive element |
| Enter | Activate button, link, or submit form |
| Space | Activate button, toggle checkbox, select option |
| Escape | Close modal, dropdown, popover |
| Arrow keys | Navigate within composite widgets |

## Component-Specific Patterns

### Dropdown Menu
| Key | Action |
|-----|--------|
| Enter / Space | Open menu, activate item |
| Arrow Down | Move to next item |
| Arrow Up | Move to previous item |
| Home | Move to first item |
| End | Move to last item |
| Escape | Close menu, return focus to trigger |
| Character key | Jump to item starting with that letter |

### Tabs
| Key | Action |
|-----|--------|
| Arrow Left/Right | Switch between tabs |
| Home | Go to first tab |
| End | Go to last tab |
| Tab | Move focus into tab panel content |

### Modal Dialog
| Key | Action |
|-----|--------|
| Tab | Cycle through focusable elements inside modal |
| Escape | Close modal |
| Focus trap | Tab never leaves the modal while open |

### Data Table
| Key | Action |
|-----|--------|
| Arrow keys | Navigate cells |
| Enter | Activate cell action / enter edit mode |
| Escape | Exit edit mode |

## Focus Management

### Focus Visible
```css
/* Only show focus ring for keyboard users */
:focus-visible {
  outline: 2px solid hsl(var(--primary));
  outline-offset: 2px;
}

/* Remove outline for mouse users */
:focus:not(:focus-visible) {
  outline: none;
}
```

### Focus Trap (Modals)
Keep focus within the modal while open:
```typescript
function trapFocus(element: HTMLElement) {
  const focusable = element.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  )
  const first = focusable[0] as HTMLElement
  const last = focusable[focusable.length - 1] as HTMLElement

  element.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  })
}
```

### Focus Restoration
When closing a modal/overlay, return focus to the trigger:
```typescript
const triggerRef = useRef<HTMLButtonElement>(null)

function openModal() {
  // triggerRef holds the button that opened the modal
  setOpen(true)
}

function closeModal() {
  setOpen(false)
  triggerRef.current?.focus() // restore focus
}
```

## Skip Links
Allow keyboard users to skip navigation:
```html
<a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:bg-background focus:p-2">
  Skip to main content
</a>
```

## Tab Order Best Practices

- Follow visual reading order (left-to-right, top-to-bottom)
- Never use `tabindex` > 0 (disrupts natural order)
- Use `tabindex="0"` to make non-interactive elements focusable
- Use `tabindex="-1"` for programmatic focus (not in tab order)
- Group related controls logically
- Remove hidden/invisible elements from tab order
