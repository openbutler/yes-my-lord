# Information Architecture

## Content Organization Principles

### 1. Progressive Disclosure
Reveal information in layers:
- **Primary:** Essential, always visible
- **Secondary:** Important, one click away
- **Tertiary:** Supporting, available on demand

### 2. Grouping Strategies
- **By task:** Group by what users do (dashboard, settings, reports)
- **By topic:** Group by subject matter (products, users, billing)
- **By audience:** Group by user role (admin, member, guest)
- **By frequency:** Most-used items most accessible

### 3. Navigation Patterns

#### Flat Navigation
All top-level sections equally accessible. Best for < 7 sections.
```
[Home] [Products] [About] [Contact] [Blog]
```

#### Hierarchical Navigation
Nested structure with parent-child relationships. Best for complex apps.
```
Dashboard
├── Analytics
│   ├── Traffic
│   └── Conversions
├── Users
│   ├── Active
│   └── Invited
└── Settings
    ├── Profile
    └── Billing
```

#### Hub-and-Spoke
Central hub with deep-dive sections. Best for mobile and focused tasks.
```
        [Feature A]
            ↑
[Feature D] ← [Hub] → [Feature B]
            ↓
        [Feature C]
```

## Naming Conventions

- Use user language, not internal jargon
- Be specific: "Team Members" not "Resources"
- Be consistent: don't mix "Settings" and "Preferences"
- Test names with real users (card sorting)
- Keep labels to 1-2 words when possible

## Content Priority Matrix

| Content | Frequency | Importance | Placement |
|---------|-----------|------------|-----------|
| Primary CTA | Every visit | Critical | Above fold, prominent |
| Key metrics | Most visits | High | Dashboard, visible |
| Settings | Occasional | Medium | Menu, accessible |
| Help docs | Rare | Low | Footer, searchable |

## Mobile IA Considerations

- Fewer top-level items (5 max in tab bar)
- Use bottom sheet for secondary actions
- Prioritize content over navigation
- Consider thumb reach zones for primary actions
- Search as primary navigation for complex apps
