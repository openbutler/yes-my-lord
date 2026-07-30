# Mobile-First Responsive Design

## Breakpoint Strategy

| Breakpoint | Width | Target | Approach |
|-----------|-------|--------|----------|
| Base | < 640px | Small phones | Default styles (mobile-first) |
| sm | 640px+ | Large phones | Minor adjustments |
| md | 768px+ | Tablets | Layout shifts |
| lg | 1024px+ | Laptops | Multi-column |
| xl | 1280px+ | Desktops | Max-width content |
| 2xl | 1536px+ | Large screens | Optional enhancements |

## Mobile-First Principles

### Content Priority
On mobile, vertical space is premium. Prioritize:
1. Primary action / key content
2. Supporting information
3. Navigation (hamburger / bottom nav)
4. Secondary content (collapsible)
5. Footer content

### Touch Interface Requirements
- **Touch targets:** 44x44px minimum (iOS), 48x48px (Android)
- **Touch spacing:** 8px minimum between interactive elements
- **Thumb zones:** Place primary actions in bottom-center area
- **No hover-only interactions:** Everything must work with tap
- **Swipe gestures:** Use for secondary actions only (delete, archive)

### Typography Scaling
```css
/* Mobile-first type scale */
.hero    { font-size: 2.25rem; }  /* text-4xl */
.h1      { font-size: 1.875rem; } /* text-3xl */
.h2      { font-size: 1.5rem; }   /* text-2xl */
.body    { font-size: 1rem; }     /* text-base — never smaller */

/* Desktop enhancement */
@media (min-width: 1024px) {
  .hero  { font-size: 4.5rem; }   /* text-7xl */
  .h1    { font-size: 3rem; }     /* text-5xl */
  .h2    { font-size: 2.25rem; }  /* text-4xl */
}
```

## Common Responsive Patterns

### Stack → Grid
Mobile: single column stack. Desktop: multi-column grid.
```
Mobile:          Desktop:
[Card 1]         [Card 1] [Card 2] [Card 3]
[Card 2]
[Card 3]
```

### Sidebar → Bottom Sheet
Mobile: content in bottom sheet or modal. Desktop: persistent sidebar.
```
Mobile:          Desktop:
[Content]        [Sidebar] | [Content]
[─Bottom─]
[─Sheet──]
```

### Tabs → Dropdown
Mobile: dropdown or horizontal scroll tabs. Desktop: full tab bar.

### Table → Cards
Mobile: card layout with key data. Desktop: full data table.

## Navigation Patterns

### Mobile Navigation
- **Bottom tab bar:** 3-5 primary destinations
- **Hamburger menu:** Secondary navigation
- **Bottom sheet:** Contextual actions
- **Swipe navigation:** Between sibling pages

### Desktop Navigation
- **Top navbar:** Primary + secondary links
- **Sidebar:** Complex apps with many sections
- **Breadcrumbs:** Deep hierarchies

## Performance Considerations

- **Responsive images:** Use `srcset` and `sizes`
- **Lazy loading:** Below-fold content
- **Reduce motion:** Respect `prefers-reduced-motion`
- **Font loading:** `font-display: swap` to prevent invisible text
- **Critical CSS:** Inline above-fold styles
