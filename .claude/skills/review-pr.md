# Skill: /review-pr

Review a pull request for correctness, style, and potential issues.

## Instructions

1. Get the PR details:
   - If given a PR number: `gh pr view <number>`
   - If on a branch: `gh pr view`
   - Read the PR description and linked issues
2. Review the full diff: `gh pr diff <number>`
3. Check CI status: `gh pr checks <number>`
4. Analyze the changes across these dimensions:

### Correctness
- Does the code do what the PR description claims?
- Are there edge cases that aren't handled?
- Could this introduce regressions?
- Are error paths handled properly?

### Code Quality
- Is the code readable and well-structured?
- Are there unnecessary complexity or abstractions?
- Does it follow the project's conventions?
- Are there any code smells (duplication, long functions, deep nesting)?

### Security
- Any hardcoded secrets or credentials?
- Input validation on user-facing endpoints?
- SQL injection, XSS, or other vulnerability patterns?

### Testing
- Are there tests for new functionality?
- Do existing tests still pass?
- Are edge cases covered?

### Performance
- Any obvious N+1 queries or unnecessary loops?
- Large allocations or memory leaks?
- Could this cause issues at scale?

5. Provide feedback in this format:

## Output Format

```markdown
## PR Review: #<number> — <title>

### Summary
<1-2 sentence overview of what this PR does>

### Verdict: APPROVE | REQUEST_CHANGES | COMMENT

### Issues Found
- **[Critical]** Description of blocking issue
- **[Warning]** Description of non-blocking concern
- **[Nit]** Minor style or preference suggestion

### What Looks Good
- Positive observations about the implementation

### Suggestions
- Specific, actionable improvements with code examples where helpful
```

6. Be constructive. Praise good patterns. Be specific about issues.
7. If asked to leave a review on GitHub: `gh pr review <number> --approve|--request-changes|--comment --body "..."`
