# Color Systems & Theory

## Color Psychology

Choose primary colors based on brand intent:

| Color | Associations | Best for |
|-------|-------------|----------|
| Blue | Trust, professionalism, calm | SaaS, finance, healthcare |
| Purple | Creativity, luxury, innovation | Creative tools, premium products |
| Green | Growth, nature, success | Health, sustainability, finance |
| Red | Energy, urgency, passion | Sales, entertainment, food |
| Orange | Enthusiasm, warmth, creativity | Social, creative, startups |
| Yellow | Optimism, attention, caution | Education, children, warnings |
| Black/Dark | Premium, sophisticated, modern | Luxury, fashion, tech |

## Color Harmony Types

### Complementary (High Contrast)
Opposite on color wheel. Strong visual impact.
- Primary: 220° (blue) → Accent: 40° (orange)
- Use for CTAs that need to stand out

### Analogous (Harmonious)
Adjacent colors. Calm, cohesive feel.
- Primary: 220° (blue) → Accent: 190° (cyan)
- Use for professional, understated designs

### Triadic (Balanced)
120° apart. Vibrant but balanced.
- Primary: 220° → Accent1: 340° → Accent2: 100°
- Use for playful, diverse interfaces

### Monochromatic (Unified)
Same hue, different saturation/lightness.
- Primary: 220° 91% 55% → Accent: 220° 91% 75%
- Use for minimal, focused designs

## HSL Token Architecture

Always use HSL — easier to create consistent palettes:

```css
:root {
  /* Brand — choose based on psychology + harmony */
  --primary: 220 91% 55%;
  --primary-foreground: 0 0% 100%;
  --accent: 190 90% 50%;
  --accent-foreground: 0 0% 100%;

  /* Neutral — slight hue tint from primary */
  --background: 220 20% 98%;
  --foreground: 220 20% 10%;
  --muted: 220 15% 92%;
  --muted-foreground: 220 10% 45%;
  --card: 0 0% 100%;
  --card-foreground: 220 20% 10%;
  --border: 220 15% 88%;

  /* Semantic — standard across all themes */
  --destructive: 0 84% 60%;
  --success: 142 76% 36%;
  --warning: 38 92% 50%;
  --info: 199 89% 48%;
}

.dark {
  --background: 220 20% 8%;
  --foreground: 220 10% 92%;
  --muted: 220 15% 18%;
  --muted-foreground: 220 10% 60%;
  --card: 220 20% 12%;
  --card-foreground: 220 10% 92%;
  --border: 220 15% 22%;
}
```

## Contrast Requirements

| Element | WCAG AA | WCAG AAA |
|---------|---------|----------|
| Normal text (< 24px) | 4.5:1 | 7:1 |
| Large text (≥ 24px or 18.66px bold) | 3:1 | 4.5:1 |
| UI components & graphics | 3:1 | — |
| Non-text contrast | 3:1 | — |

## Gradient Patterns

```css
:root {
  --gradient-primary: linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)));
  --gradient-subtle: linear-gradient(180deg, hsl(var(--background)), hsl(var(--muted)));
  --gradient-glow: radial-gradient(circle, hsl(var(--primary) / 0.15), transparent);
}
```

## Common Mistakes

- Using raw hex values in components instead of tokens
- Forgetting dark mode variants
- Not checking contrast ratios
- Using too many colors (stick to 2-3 brand + neutrals + semantic)
- Relying on color alone to convey meaning
