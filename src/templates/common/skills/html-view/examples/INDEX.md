# Example views

Real, finished pages to imitate. Pick the closest one, read it (the whole file, it is short), and rebuild it with the content at hand. Do not start from a blank page and do not paste markdown into a `<pre>`.

Source: <https://github.com/ThariqS/html-effectiveness> (Apache-2.0, Copyright 2026 Anthropic PBC; license in `LICENSE`). Files are unmodified copies. Companion post: "Using Claude Code: The Unreasonable Effectiveness of HTML".

| Touchpoint | Start from | Borrow |
| --- | --- | --- |
| G1 requirements, task list before implementation | `16-implementation-plan.html` | summary strip of key facts, numbered sections with a one-line intro, milestone timeline, inline SVG data flow, risk table with severity chips, open questions as cards with an owner |
| G1 per-item approve / change / drop, any list the human triages | `18-editor-triage-board.html` | one card per item, filter chips, a toolbar with a "copy as markdown" export |
| Clarification rounds, decisions to collect | `unknowns-06-interview.html` | one question card at a time, options with a consequence line, a decisions table, a ready-to-paste reply |
| G3 architecture options | `01-exploration-code-approaches.html` | options side by side with the same rows, trade-offs called out inline, a recommendation block |
| G4 code review | `03-code-review-pr.html` | what-this-changes summary, risk map, files with an annotated diff, severity-tagged margin notes, next steps |
| Design tokens | `05-design-system.html` | swatches with copyable hex, type scale, spacing ruler, component specimens |

## What they all share (the part to keep)

- One light page, system fonts only, a warm neutral palette (ivory background, near-black text, one accent, soft borders), serif headings, monospace for labels and code.
- A short header: an eyebrow (what this is), a title, and the prompt or question in a box.
- The decision first. The page opens with what the human must decide and the summary that lets them decide, then the detail.
- Structure the eye can scan: numbered sections, a strip of 3–4 facts, tables for comparisons, chips for severity and status, collapsed blocks for the long parts.
- Inline SVG for flows and data paths instead of ASCII or a mermaid fence.
- Narrow screens work: grids collapse to one column, tables scroll sideways.

## What to change for this pipeline

- Keep the export rules in `SKILL.md`: a marker first line, a visible textarea fallback for the clipboard, no persistence, no network.
- Replace the sample data (the fictional "Acme" product) with the real content from the markdown. Keep every requirement id, task id and finding id visible so the export can name them.
- Keep the page proportionate. A 12 KB requirements file does not need a 180 KB page: show the changed hunks of a diff with a few lines of context, collapse lockfiles and generated files, and link long documents instead of pasting them.
