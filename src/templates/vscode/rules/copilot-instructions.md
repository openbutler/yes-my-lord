# {{projectName}} — GitHub Copilot Instructions

## Project Context

{{projectName}} is a {{language}} project.

<!-- Describe what this project does so Copilot has context for suggestions. -->

## Code Guidelines

- Follow the existing codebase patterns and conventions
- Use the project's linter and formatter configuration
- Prefer explicit, readable code over clever one-liners
- Handle all error cases — never ignore errors silently
- Write self-documenting code; comments explain "why", not "what"

## Naming Conventions

- Files: kebab-case
- Variables/functions: camelCase (JS/TS) or snake_case (Python/Go/Rust)
- Constants: UPPER_SNAKE_CASE
- Types/Classes: PascalCase

## Testing

- Suggest tests alongside new code
- Follow existing test patterns in the project
- Cover edge cases and error paths
- Use descriptive test names that explain the expected behavior

## Things to Avoid

- Do not suggest code with `any` types or equivalent escape hatches
- Do not suggest adding new dependencies without need
- Do not generate overly abstract or over-engineered solutions
- Do not suggest patterns that differ from the existing codebase
- Do not include secrets, API keys, or credentials in suggestions

## Preferred Patterns

<!-- Document patterns you want Copilot to follow in this project. -->

## Tech Stack

- **Language**: {{language}}
- **Framework**: <!-- fill in -->
- **Testing**: <!-- fill in -->
- **Build Tool**: <!-- fill in -->
