# User Journey Mapping

## Journey Map Structure

### Stages
Break the experience into sequential stages:
1. **Awareness** — user discovers the product/feature
2. **Consideration** — user evaluates if it solves their problem
3. **Action** — user performs the key task
4. **Retention** — user returns and continues using
5. **Advocacy** — user recommends to others

### Per Stage, Document:
- **Actions:** What the user does
- **Thoughts:** What they're thinking
- **Emotions:** How they feel (frustrated, confident, confused)
- **Touchpoints:** Where the interaction happens
- **Pain points:** What goes wrong or causes friction
- **Opportunities:** How to improve the experience

## Happy Path vs Edge Cases

### Happy Path
The ideal flow when everything goes right:
```
Entry → Discovery → Key Action → Confirmation → Success
```

### Edge Cases to Map
- First-time user vs returning user
- Error states and recovery
- Slow connection / timeout
- Incomplete information
- Permission denied
- Empty states (no data yet)

## Emotional Mapping

Track emotional state through the journey:

```
😊 Confident    ────╮
😐 Neutral      ────┤──── ╭────
😟 Frustrated   ────╯     │
                Step1  Step2  Step3  Step4
```

Key moments:
- **Peak moments:** Where delight happens
- **Pit moments:** Where frustration peaks
- **End moment:** Last impression (most remembered)

## Flow Diagramming

Use this format for documenting flows:

```
[Start] → [Decision Point]
              ├── Yes → [Action A] → [Result]
              └── No  → [Action B] → [Redirect]
```

## Best Practices

- Map the CURRENT journey before designing the ideal one
- Include emotional states — they reveal design opportunities
- Focus on the user's perspective, not the system's
- Identify the "moment of truth" — the make-or-break interaction
- Keep journeys to one page — if too complex, break into sub-journeys
