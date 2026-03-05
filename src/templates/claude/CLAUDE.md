# {{projectName}}

@AGENTS.md

## Project Overview

{{projectName}} is a {{language}} project.

<!-- Describe what this project does, who it's for, and why it exists. -->

## Tech Stack

- **Language**: {{language}}
- **Runtime**: <!-- e.g. Node.js 22, Python 3.12, Go 1.22 -->
- **Framework**: <!-- e.g. Next.js, FastAPI, Gin -->
- **Database**: <!-- e.g. PostgreSQL, SQLite, none -->
- **Package Manager**: <!-- e.g. npm, pnpm, bun, pip, cargo -->

## Project Structure

```
├── src/           # Application source code
├── tests/         # Test files
├── docs/          # Documentation
└── scripts/       # Build and utility scripts
```

## Conventions

### Code Style
- Follow the existing codebase patterns
- Use the project's configured linter and formatter
- Prefer explicit over implicit
- Write self-documenting code; add comments only for "why", not "what"

### Naming
- Files: kebab-case
- Variables/functions: camelCase (JS/TS) or snake_case (Python/Go/Rust)
- Constants: UPPER_SNAKE_CASE
- Types/Classes: PascalCase

### Git
- Conventional commits: `type(scope): description`
- Types: feat, fix, refactor, docs, test, chore, ci
- Keep commits atomic and focused

## Workflow

1. Read this file and AGENTS.md before starting work
2. Check `tasks/todo.md` for current priorities
3. Plan before implementing (use plan mode for non-trivial work)
4. Write tests alongside code
5. Verify changes work before marking complete
6. Update `tasks/lessons.md` after any corrections

## Build & Run

```bash
# Install dependencies
# <package-manager> install

# Run development server
# <package-manager> run dev

# Run tests
# <package-manager> test

# Build for production
# <package-manager> run build
```

## Testing

- Write tests for new features and bug fixes
- Maintain existing test coverage
- Run the full test suite before committing
