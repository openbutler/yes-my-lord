# Spacing Systems

## 8px Base Grid

All spacing derives from an 8px base unit:

| Token | Value | Tailwind | Usage |
|-------|-------|----------|-------|
| space-0.5 | 2px | p-0.5 | Minimal spacing |
| space-1 | 4px | p-1 | Tight inline (icon gap) |
| space-2 | 8px | p-2 | Compact padding (badges) |
| space-3 | 12px | p-3 | Input padding |
| space-4 | 16px | p-4 | Default component padding |
| space-5 | 20px | p-5 | Medium padding |
| space-6 | 24px | p-6 | Card padding |
| space-8 | 32px | p-8 | Section gaps |
| space-10 | 40px | p-10 | Large gaps |
| space-12 | 48px | p-12 | Section padding (mobile) |
| space-16 | 64px | p-16 | Section padding (desktop) |
| space-20 | 80px | p-20 | Large section padding |
| space-24 | 96px | p-24 | Hero padding |

## Component Spacing Guidelines

### Cards
```
Padding: space-6 (24px)
Gap between cards: space-4 (16px) mobile, space-6 (24px) desktop
Internal element gap: space-3 (12px)
```

### Forms
```
Label to input: space-2 (8px)
Between fields: space-4 (16px)
Input padding: space-3 horizontal, space-2 vertical
Error message gap: space-1 (4px)
Form sections: space-8 (32px)
```

### Buttons
```
Padding (sm): space-2 (8px) vertical, space-3 (12px) horizontal
Padding (md): space-2.5 vertical, space-4 (16px) horizontal
Padding (lg): space-3 vertical, space-6 (24px) horizontal
Button group gap: space-2 (8px)
```

### Navigation
```
Nav item padding: space-2 vertical, space-4 horizontal
Nav gap: space-1 (4px)
Sidebar width: 240-280px
Top bar height: 56-64px
```

## Section Spacing

| Section type | Mobile padding | Desktop padding |
|-------------|---------------|-----------------|
| Hero | py-12 (48px) | py-24 (96px) |
| Content section | py-8 (32px) | py-16 (64px) |
| CTA section | py-10 (40px) | py-20 (80px) |
| Footer | py-8 (32px) | py-12 (48px) |

## Border Radius Scale

| Token | Value | Usage |
|-------|-------|-------|
| rounded-sm | 4px | Small elements, badges, chips |
| rounded-md | 6px | Buttons, inputs |
| rounded-lg | 8px | Cards, modals |
| rounded-xl | 12px | Large cards, dialogs |
| rounded-2xl | 16px | Hero sections, feature cards |
| rounded-full | 9999px | Avatars, pills, circular buttons |

## Shadow Scale

| Token | Value | Usage |
|-------|-------|-------|
| shadow-xs | 0 1px 2px 0 rgb(0 0 0 / 0.05) | Subtle lift |
| shadow-sm | 0 1px 3px 0 rgb(0 0 0 / 0.1) | Buttons, inputs |
| shadow-md | 0 4px 6px -1px rgb(0 0 0 / 0.1) | Cards, dropdowns |
| shadow-lg | 0 10px 15px -3px rgb(0 0 0 / 0.1) | Modals, popovers |
| shadow-xl | 0 20px 25px -5px rgb(0 0 0 / 0.1) | Full-page overlays |

## Layout Containers

```css
/* Max-width container */
.container {
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 16px; /* mobile */
}

@media (min-width: 768px) {
  .container { padding: 0 32px; }
}

@media (min-width: 1024px) {
  .container { padding: 0 48px; }
}
```
