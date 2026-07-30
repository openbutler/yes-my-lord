# Micro-Interactions & Animation

## Animation Principles

### Purpose-Driven Motion
Every animation must serve one of these purposes:
- **Feedback:** Confirm a user action (button press, form submit)
- **Guidance:** Direct attention (scroll indicator, tooltip)
- **Status:** Communicate state (loading, success, error)
- **Delight:** Small moments of joy (completion celebration)

### Timing Guidelines
| Type | Duration | Use case |
|------|----------|----------|
| Instant | 100ms | Hovers, toggles, active states |
| Fast | 150-200ms | Dropdowns, tooltips, small reveals |
| Normal | 250-350ms | Page transitions, modal open/close |
| Slow | 400-500ms | Complex transitions, onboarding |

### Easing Curves
```css
/* Standard — most interactions */
transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);

/* Decelerate — entering elements */
transition-timing-function: cubic-bezier(0, 0, 0.2, 1);

/* Accelerate — exiting elements */
transition-timing-function: cubic-bezier(0.4, 0, 1, 1);

/* Bounce — playful feedback */
transition-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1);
```

## Common Micro-Interactions

### Button States
```css
.button {
  transition: all 150ms cubic-bezier(0.4, 0, 0.2, 1);
}
.button:hover {
  transform: scale(1.02);
  box-shadow: 0 4px 6px rgb(0 0 0 / 0.1);
}
.button:active {
  transform: scale(0.98);
}
```

### Card Hover
```css
.card {
  transition: transform 200ms, box-shadow 200ms;
}
.card:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 15px rgb(0 0 0 / 0.1);
}
```

### Focus Ring
```css
:focus-visible {
  outline: 2px solid hsl(var(--primary));
  outline-offset: 2px;
  border-radius: var(--radius);
}
```

### Loading States

#### Skeleton Screen
Pulsing placeholder that matches content layout:
```css
@keyframes skeleton-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
.skeleton {
  background: hsl(var(--muted));
  animation: skeleton-pulse 2s ease-in-out infinite;
  border-radius: var(--radius);
}
```

#### Spinner
For inline loading indicators:
```css
@keyframes spin {
  to { transform: rotate(360deg); }
}
.spinner {
  animation: spin 600ms linear infinite;
}
```

### Entrance Animations
```css
@keyframes fade-in-up {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
.animate-in {
  animation: fade-in-up 300ms cubic-bezier(0, 0, 0.2, 1);
}
```

## Accessibility

### Reduced Motion
Always respect user preference:
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

### Motion Guidelines
- No auto-playing animations that can't be paused
- No flashing content (3 flashes per second max)
- Provide alternative feedback for motion-based interactions
- Keep essential state changes visible without animation

## Performance

### GPU-Accelerated Properties
Only animate these for 60fps:
- `transform` (translate, scale, rotate)
- `opacity`

### Avoid Animating
These trigger layout/paint — expensive:
- `width`, `height`
- `margin`, `padding`
- `top`, `left`, `right`, `bottom`
- `border`, `box-shadow` (paint only, acceptable for small elements)

### will-change
Use sparingly for known animation targets:
```css
.will-animate {
  will-change: transform, opacity;
}
```
