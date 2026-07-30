# Typography Scales

## Type Scale (Major Third — 1.25 ratio)

| Token | Size | Mobile | Desktop | Usage |
|-------|------|--------|---------|-------|
| text-xs | 0.75rem | 12px | 12px | Badges, footnotes |
| text-sm | 0.875rem | 14px | 14px | Captions, labels |
| text-base | 1rem | 16px | 16px | Body text (minimum) |
| text-lg | 1.125rem | 18px | 18px | Lead paragraphs |
| text-xl | 1.25rem | 20px | 20px | Card titles |
| text-2xl | 1.5rem | 24px | 24px | H3 sections |
| text-3xl | 1.875rem | 30px | 30px | H2 page sections |
| text-4xl | 2.25rem | 36px | 36px | H1 mobile |
| text-5xl | 3rem | — | 48px | H1 desktop |
| text-6xl | 3.75rem | — | 60px | Hero desktop |
| text-7xl | 4.5rem | — | 72px | Display desktop |

## Line Height

| Context | Line height | Usage |
|---------|-------------|-------|
| Tight | 1.1 - 1.2 | Headings, display text |
| Normal | 1.4 - 1.5 | UI labels, short text |
| Relaxed | 1.6 - 1.75 | Body text, paragraphs |
| Loose | 1.8 - 2.0 | Small text that needs readability |

## Font Weight Hierarchy

Use maximum 3 weights for consistency:
- **Bold (700):** Headings, emphasis, primary labels
- **Semibold (600):** Subheadings, active states, secondary emphasis
- **Regular (400):** Body text, descriptions, form inputs

Avoid: Light (300), Thin (100) — poor readability on screens.

## Font Stack Recommendations

### Sans-Serif (Most Apps)
```css
font-family: 'Inter', ui-sans-serif, system-ui, -apple-system, sans-serif;
```

### Monospace (Code/Data)
```css
font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, monospace;
```

### Serif (Editorial/Premium)
```css
font-family: 'Merriweather', ui-serif, Georgia, serif;
```

## Responsive Typography

### Fluid Type (Modern Approach)
```css
/* Clamp between mobile and desktop sizes */
.hero { font-size: clamp(2.25rem, 5vw, 4.5rem); }
.h1   { font-size: clamp(1.875rem, 4vw, 3rem); }
.h2   { font-size: clamp(1.5rem, 3vw, 2.25rem); }
```

### Breakpoint-Based (Simple Approach)
```css
.h1 { font-size: 1.875rem; } /* 30px mobile */

@media (min-width: 1024px) {
  .h1 { font-size: 3rem; }   /* 48px desktop */
}
```

## Readability Rules

- **Minimum body text:** 16px (prevents zoom on iOS)
- **Maximum line length:** 65-75 characters
- **Paragraph spacing:** Equal to line height
- **Letter spacing:** -0.02em for large headings, 0 for body
- **Text alignment:** Left-aligned for body (not justified)
