# Color Contrast & Visual Accessibility

## WCAG Contrast Requirements

| Element | AA (minimum) | AAA (enhanced) |
|---------|-------------|----------------|
| Normal text (< 24px) | 4.5:1 | 7:1 |
| Large text (≥ 24px or ≥ 18.66px bold) | 3:1 | 4.5:1 |
| UI components (borders, icons) | 3:1 | — |
| Non-text contrast (charts, graphs) | 3:1 | — |

## Color Independence

Never use color as the sole indicator:

```html
<!-- Bad — relies on color alone -->
<span style="color: red">Error</span>
<span style="color: green">Success</span>

<!-- Good — icon + text + color -->
<span class="text-destructive">⚠ Error: Invalid email</span>
<span class="text-success">✓ Saved successfully</span>
```

### Form Validation
```html
<!-- Bad — only red border -->
<input style="border-color: red" />

<!-- Good — red border + icon + error text -->
<input aria-invalid="true" class="border-destructive" />
<p class="text-destructive flex items-center gap-1">
  <AlertIcon /> Please enter a valid email
</p>
```

## Dark Mode Accessibility

Ensure contrast in both modes:

```css
:root {
  /* Light mode — dark text on light bg */
  --foreground: 220 20% 10%;    /* near black */
  --background: 220 20% 98%;    /* near white */
  /* Contrast: ~18:1 ✓ */
}

.dark {
  /* Dark mode — light text on dark bg */
  --foreground: 220 10% 92%;    /* near white */
  --background: 220 20% 8%;     /* near black */
  /* Contrast: ~15:1 ✓ */
}
```

### Common Dark Mode Mistakes
- Pure white text (#fff) on dark backgrounds — too harsh, use slightly muted
- Using the same muted colors — may not meet contrast in dark mode
- Forgetting to check semantic colors (error red on dark bg)
- Shadows invisible in dark mode — use borders or lighter backgrounds instead

## Visual Indicators Beyond Color

### Focus States
```css
:focus-visible {
  outline: 2px solid hsl(var(--primary));
  outline-offset: 2px;
  /* Works for all users, regardless of color perception */
}
```

### Links
```css
a {
  color: hsl(var(--primary));
  text-decoration: underline;
  /* Underline ensures links are identifiable without color */
}
```

### Selected/Active States
Use multiple indicators:
- Color change + bold weight
- Background color + border/underline
- Icon change + text change

## Reduced Motion

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

### What to Remove
- Decorative animations (floating elements, parallax)
- Auto-playing carousels and videos
- Page transition animations

### What to Keep (Simplified)
- Loading indicators (use static or minimal)
- State change feedback (instant, no animation)
- Scroll position changes (use `scroll-behavior: auto`)

## High Contrast Mode

```css
@media (prefers-contrast: high) {
  :root {
    --border: 0 0% 0%;          /* solid black borders */
    --muted: 0 0% 85%;          /* higher contrast muted */
    --muted-foreground: 0 0% 20%;
  }
}
```

## Testing Checklist

- [ ] All text meets AA contrast (4.5:1)
- [ ] All UI components meet 3:1 contrast
- [ ] Information not conveyed by color alone
- [ ] Focus indicators visible and clear
- [ ] Dark mode contrast verified
- [ ] Reduced motion preference respected
- [ ] High contrast mode supported
- [ ] Text readable at 200% zoom
- [ ] Content reflows at 320px width (no horizontal scroll)
