# Visual Hierarchy & Layout Composition

## Hierarchy Principles

### Size & Scale
Larger elements draw attention first. Use size to establish importance:
- **Hero/Primary:** Largest — page titles, key metrics, primary CTA
- **Secondary:** Medium — section headings, supporting content
- **Tertiary:** Smallest — metadata, timestamps, helper text

### Color & Contrast
High contrast draws attention. Use strategically:
- **Primary actions:** Brand color, high contrast
- **Secondary actions:** Muted, lower contrast
- **Disabled/Inactive:** Reduced opacity, minimal contrast
- **Destructive:** Red/destructive token, clear warning

### Spacing & Proximity
Related items are grouped closely, unrelated items are spaced apart:
- **Tight (4-8px):** Related elements (icon + label, avatar + name)
- **Medium (16-24px):** Components within a section
- **Wide (32-48px):** Between sections
- **Extra wide (64-96px):** Between major page areas

### Typography Weight
Font weight creates hierarchy without changing size:
- **Bold (700):** Headings, important labels
- **Semibold (600):** Subheadings, emphasis
- **Regular (400):** Body text, descriptions
- **Light (300):** Use sparingly, captions only

## Layout Patterns

### Z-Pattern (Marketing/Landing Pages)
Eye moves: top-left → top-right → bottom-left → bottom-right
```
[Logo]──────────────[Navigation/CTA]
    ╲
     ╲
      ╲
[Content]───────────[Action/CTA]
```

### F-Pattern (Content-Heavy Pages)
Eye moves: top-left across, then scans down the left edge
```
[████████████████████████]  ← Full scan
[██████████              ]  ← Shorter scan
[████                    ]  ← Even shorter
[██                      ]  ← Scanning left edge
```

### Grid Layouts
- **12-column grid** for complex layouts (dashboards, admin)
- **6-column grid** for content-focused pages
- **Single column** for mobile and focused tasks (forms, articles)

## Section Design

### Hero Section
- Clear value proposition (H1)
- Supporting description (1-2 sentences)
- Primary CTA (single, prominent)
- Optional secondary CTA
- Visual element (image, illustration, video)

### Feature Section
- Section heading (H2)
- 2-4 feature cards in grid
- Icon + title + description per card
- Consistent card sizing

### Social Proof
- Testimonials or logos
- Specific results ("50% faster", "10k users")
- Real names and photos where possible

### CTA Section
- Repeat the value proposition
- Single primary action
- Remove distractions — minimal navigation
