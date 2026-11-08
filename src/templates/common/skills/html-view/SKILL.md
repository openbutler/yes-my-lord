---
name: html-view
description: Renders a markdown package (clarification round, requirements, prototype directions, architecture options, review diff) into one self-contained HTML view for a human to read, interact with, and export back as markdown. Load when a butler gate or a manual clarification round needs human input on something larger than a short list of choices.
---

# Skill: HTML View

Markdown is the record. HTML is the view.

Agents hand each other markdown (`requirements.md`, `butler-state.md`, `specs/index.md`) because it is cheap to read, grep, diff, and edit. Humans do not read 400-line markdown files. At the points where a human must look and decide, render the markdown into one disposable HTML page, let the human interact with it, and pull the decision back as markdown. The HTML is never the source of truth and no agent reads it except to take a screenshot.

## Question tool or HTML view?

Decide before rendering anything.

| Situation                                                                                        | Use                                                                                 |
| ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| 1–6 discrete choices, a yes/no, a short free-text answer                                         | The native `question` tool. It renders in the TUI and the web UI and needs no file. |
| Human must _read_ something (a requirements list, a diff, a comparison) before deciding          | HTML view, then a `question` call for the final choice                              |
| Human must _see_ something visual (prototype directions, layout, SVG data flow)                  | HTML view                                                                           |
| Human must edit many fields (a clarification round with 8 questions, each with a drafted answer) | HTML view with export                                                               |
| Autonomy is `auto`                                                                               | Neither. Write the gate report and continue.                                        |

Rule of thumb: if the content fits in a `question` call without losing anything, do not build a view. "`question`" means the host's structured-question tool: `question` in OpenCode, `AskUserQuestion` in Claude Code.

If the butler state has `Views: text`, never render a view: present the same content as markdown in the chat and use the question tool for the decision.

## Where views render

OpenCode opens a workspace `.html` file in place when the user clicks its link in chat:

- **Web UI** (`opencode pair`): a sandboxed `<iframe>` served from a blob URL. Inline JS runs. No origin, no storage, no relative URLs.
- **Desktop**: a real Chromium pane. `file://` works within workspace roots.
- **TUI**: the user opens the path in their own browser.

Design for the most restrictive case, the web iframe. Every constraint below follows from it.

## Look and feel

A view that looks like its markdown is a failed view. Humans stop reading past about a hundred lines of markdown; a page they will actually read has structure they can scan.

1. **Start from an example, not from a blank page.** `examples/INDEX.md` maps each touchpoint to a finished page (from Thariq Shihipar's html-effectiveness gallery, Apache-2.0). Read the closest one in full, then rebuild it with the real content. Copy its palette, type, spacing, cards, chips and tables. Do not use the HTML skeletons in `references/` for appearance: they only show the wiring.
2. **Never show markdown source as the page.** No `<pre>` or `<textarea>` holding the document. Headings become sections, tables become `<table>`, lists become lists or cards, severities and statuses become chips, long parts become `<details>`, flows become inline SVG (not a mermaid fence).
3. **Decision first.** The top of the page says what the human must decide and shows the summary that lets them decide; detail follows.
4. **Proportion.** A view stays under about 150 KB. For a diff show the changed hunks with a few lines of context, collapse lockfiles and generated files, and link long documents rather than pasting them.
5. **Check it.** Before presenting, run `node scripts/check-view.mjs specs/{feature}/views/{name}.html` (path relative to this skill). On FAIL, fix what it names and run it once more; if it still fails, say so in the one-line message.

## Rules

1. **One file, fully self-contained.** Inline all CSS and JS. No `<link>`, no external `<script src>`, no relative `<img src>` or `<iframe src>`, no web fonts. Inline SVG and data URIs are fine. A view that needs a second file is broken on the web.
2. **No network.** Nothing fetched at load or on click.
3. **No persistence.** `localStorage`, cookies, and `sessionStorage` are unavailable in the sandbox. If the user reloads, state is gone. Say so in the footer and keep views short enough that this is acceptable.
4. **Export is the only output.** Every view ends with an export button that produces markdown. The user copies it and pastes it into the chat. Nothing else leaves the page.
5. **Clipboard has a fallback.** `navigator.clipboard.writeText` is often blocked in the iframe. On failure, fall back to selecting a visible `<textarea>` and `document.execCommand("copy")`. Always show the textarea with the export text so the user can select it by hand.
6. **Export starts with a marker line.** First line of every export is `<!-- → specs/{feature}/{target-file}.md -->`. The ingesting agent uses it to know where the body goes.
7. **Neutral chrome when judging visuals.** When the page compares prototype directions or wireframes (G2s, G2a), its own styling stays grayscale and system-font so only the previews have color. Every other view follows the examples.
8. **Pre-fill with the agent's draft.** Fields are never empty. The strategist's drafted answer, the advisor's recommended option, and the planner's default scope are already filled in. The human edits or confirms.
9. **Keyboard reachable.** Every control is a native `<button>`, `<input>`, `<select>`, or `<textarea>` with a visible label. Tab order follows reading order.
10. **Disposable.** Views are regenerated from markdown each time. Never edit a view by hand to fix content; fix the markdown and re-render.

## File locations

| View       | Path                                |
| ---------- | ----------------------------------- |
| Every view | `specs/{feature}/views/{name}.html` |

(The wireframes and boards themselves, `prototype/{feature}/structure-{x}/wireframe.html` and `prototype/{feature}/direction-{x}/board.html`, are prototype-builder deliverables, not views; the G2a view compares them.)

Name views by gate or step: `clarification-round-2.html`, `g1-requirements.html`, `g2s-structures.html`, `g2a-directions.html`, `g2-prototype.html`, `design-tokens.html`, `inspiration.html`, `g3-architecture.html`, `g4-review.html`.

The direction board comparison is the one view that legitimately wants to embed other files. On the web it cannot. Boards are built as single static files (BOARD mode), so either show their screenshots as data URIs with a link to `direction-{x}/board.html`, or inline each board's body with scoped CSS. On desktop, `<iframe src="direction-a/board.html">` works and may be used as a progressive enhancement, but the inline fallback must still be present.

## Presenting a view

After writing the file, say exactly one line and stop:

```
📄 Open `specs/{feature}/views/g1-requirements.html` — review, then paste the export here.
```

Then make a `question` call if there is a discrete decision to capture (approve/adjust/stop, pick direction A/B/C). The view informs; the `question` tool records. In `manual` and `semi` autonomy this is a HARD STOP.

## Ingesting an export

When the user pastes text:

- **Starts with a marker line** → strip the marker, write the body verbatim to the file it names, then continue the playbook from that file. Do not rewrite or "clean up" the user's text.
- **No marker** → treat as free-text gate feedback. Record it in the gate report under `## Human feedback` and apply it.
- **No `**Verdict:**` line on a gate export** → not an approval. Treat it as feedback and ask for the verdict. A gate verdict is never defaulted.
- **Partial export** (some fields untouched) → the view emits untouched fields with their pre-filled default and the suffix `(default)`. Accept them as decisions.

## Templates

Each reference file defines the wiring of one kind of view: its inputs, its export format, and its controls. Appearance comes from `examples/` (see "Look and feel"); where a reference's CSS differs from an example, the example wins.

| File                             | Use for                                                                                                                                                                                                  |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `examples/INDEX.md` | Finished example pages to imitate for appearance, one per touchpoint. Read this before building any view. |
| `scripts/check-view.mjs` | Hard checks on a finished view (no markdown in `<pre>`, real styling, self-contained, export present, size). |
| `references/shell.md`            | Base page shell, footer, export button, clipboard fallback. Start here for every view.                                                                                                                   |
| `references/question-form.md`    | Clarification rounds. One card per question: severity, context, drafted answer, editable.                                                                                                                |
| `references/option-compare.md`   | Side-by-side options: concept directions, prototype directions, architecture options. Pick one, add a note.                                                                                              |
| `references/card-review.md`      | Lists the human must approve item by item: requirements at G1, tasks before implementation. Each card: approve / change / drop with a comment.                                                           |
| `references/token-sheet.md`      | Design system rendered as swatches, type scale, spacing, component variants and a contrast table; also the small token strip inside the G2a direction view. Optional colour tweaks export token changes. |
| `references/reference-review.md` | Visual references the scout named (manual autonomy only): card per reference with its Borrow line, keep/drop, add your own.                                                                              |
| `references/diff-review.md`      | G4 code review. Unified diff with severity-tagged margin notes the human can accept or dismiss.                                                                                                          |

## Playbook hooks

The butler team playbooks call this skill at these points:

| Playbook             | Step                                                          | Rendered by                               | View                                                                                                                                                                                                        |
| -------------------- | ------------------------------------------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `butler-product`     | Clarification round, `clarification_mode: manual` or `hybrid` | `product-planner` (returns `NEEDS_HUMAN`) | `question-form`, pre-filled with the strategist draft in `hybrid` → `product-answers-round-N.md`                                                                                                            |
| `butler-product`     | G1                                                            | butler                                    | `card-review` over `requirements.md` → `## Human review` in `gates/g1.md`                                                                                                                                   |
| `butler-design`      | Inspiration (manual autonomy only)                            | butler                                    | `reference-review` over `inspiration.md` → `## Human review` in `gates/inspiration.md`                                                                                                                      |
| `butler-design`      | G2s                                                           | butler                                    | `option-compare` over the wireframes, live scaled previews (the wireframe HTML in a sandboxed `srcdoc` iframe) plus each structure's matrix row → `structure-choice.md`                                     |
| `butler-design`      | G2a                                                           | butler                                    | `option-compare` over the direction boards, previews from `prototype-eval/{direction}/board-*.png` screenshots, plus a `token-sheet` token strip per direction from its seed tokens → `prototype-choice.md` |
| `butler-design`      | After `design-system` (chosen direction)                      | butler                                    | `token-sheet` full sheet from `design-tokens.md` → `## Human review` in `gates/design-tokens.md`                                                                                                            |
| `butler-design`      | G2                                                            | butler                                    | `card-review` over the full prototype's screens (screenshots per screen) → `## Human review` in `gates/g2.md`                                                                                               |
| `butler-engineering` | G3                                                            | butler                                    | `option-compare` over `## Options Considered` in `technical-design.md` → `architecture-choice.md`                                                                                                           |
| `butler-engineering` | G4                                                            | butler                                    | `diff-review` over the local diff + `code-reviewer` findings → `## Human review` in `gates/g4.md`                                                                                                           |

The butler renders gate views itself: a view is a disposable presentation of existing markdown, not a deliverable. The one exception is the clarification round, where the product-planner already holds the questions and the draft; it renders the view, returns `NEEDS_HUMAN`, and the butler presents it and writes the export back.

Each playbook step says: "Render with `html-view` (`{template}`), present, HARD STOP, ingest." Ingest rules per template are in the reference files.
