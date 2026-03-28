---
name: design-system
description: Design system patterns — semantic tokens, color theory, typography scales, spacing systems, and component specifications. Use when creating or extending design tokens, establishing color palettes, defining typography hierarchies, or specifying component variants.
---

# Design System Patterns

## Overview

Systematic approaches to building maintainable, consistent design systems. Covers token architecture, color theory, typography, spacing, and component variant strategies.

## Quick References

- [color-systems.md](references/color-systems.md) - Color theory, palettes, and semantic tokens
- [typography-scales.md](references/typography-scales.md) - Type scales, font stacks, and hierarchy
- [spacing-systems.md](references/spacing-systems.md) - Spacing scales, grid systems, and layout tokens
- [component-specs.md](references/component-specs.md) - Component variant architecture with cva

## Core Principles

1. **Semantic tokens** — use `--primary` not `#3b82f6`
2. **System over styles** — define in the system, reference in components
3. **Dark mode native** — every token has a dark variant
4. **Minimal tokens** — fewer well-chosen tokens beat many unused ones
5. **Accessibility built-in** — all combinations meet WCAG AA
