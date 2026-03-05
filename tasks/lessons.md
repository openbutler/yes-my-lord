# Lessons Learned

## Patterns

- Use `with { type: "text" }` imports for templates to embed them in compiled binaries
- Simple `{{var}}` replacement is sufficient — no need for Handlebars
- Deduplicate by destination path when multiple IDEs write to the same file (e.g., AGENTS.md)
