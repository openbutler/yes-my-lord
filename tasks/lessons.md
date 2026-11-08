# Lessons Learned

## Patterns

- Use `with { type: "text" }` imports for templates to embed them in compiled binaries
- Simple `{{var}}` replacement is sufficient — no need for Handlebars
- Deduplicate by destination path when multiple IDEs write to the same file (e.g., AGENTS.md)
- A rule scoped by a label gets bypassed by relabelling (the "no tests that read config" rule was sidestepped by tagging "policy tests" as `backend`): scope rules by what is verified (the file), not by the task's category.
- A feature's Level does not set the cost of every request made inside it: size each follow-up on its own, and scale the checks and reviews to the files it changes (a config rename must not rerun the backend and frontend suites).
- An agent told to "ask decisions with the question tool" will turn the human's questions into decision popups and never answer them: say explicitly that a question gets a plain-text answer first, and that a question typed inside a popup is a question, not an answer to re-ask.
- When migrating model providers, preserve the requested model version rather than silently substituting a nearby version; confirm the exact provider/model ID.
