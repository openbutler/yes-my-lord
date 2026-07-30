# Skill: /commit

Create a well-structured git commit for staged changes.

## Instructions

1. Run `git status` to see all staged and unstaged changes.
2. Run `git diff --cached` to review what will be committed.
3. If nothing is staged, stage the relevant files (never use `git add .` blindly).
4. Run `git log --oneline -5` to match the repository's commit style.
5. Analyze the changes and determine the commit type:
   - `feat` — new feature
   - `fix` — bug fix
   - `refactor` — code restructuring without behavior change
   - `docs` — documentation only
   - `test` — adding or updating tests
   - `chore` — maintenance, dependencies, config
   - `ci` — CI/CD changes
6. Draft a concise commit message: `type(scope): description`
   - The description should explain **why**, not just **what**
   - Keep the first line under 72 characters
   - Add a body paragraph if the change is non-trivial
7. Never commit files that contain secrets (.env, credentials, keys).
8. Create the commit. Do not push unless explicitly asked.
9. Run `git status` after to confirm the commit succeeded.

## Format

```
type(scope): short description

Optional body explaining the motivation and context.
What changed and why, not how.
```

## Examples

```
feat(auth): add OAuth2 login flow with Google provider
fix(api): handle null response from payment gateway
refactor(db): extract query builder into reusable module
```
