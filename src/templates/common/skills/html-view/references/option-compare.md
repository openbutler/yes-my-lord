# Option Compare

> **Wiring only.** The HTML and CSS below show the controls and the export. For appearance, imitate the closest page in `../examples/` (see `../examples/INDEX.md`); never ship this skeleton's plain styling.

Side-by-side comparison when the human picks one of 2–5 options: concept directions during ideation, wireframe structures at G2s, style directions at G2a, architecture options at G3. Each option gets a column with the same row structure so the human compares like with like. The advisor's recommendation is pre-selected. The export writes a `*-choice.md` file.

Build on `shell.md`. This file shows the `<main>` content and `buildBody`.

## Variants

| Use                           | Input                                                                                 | Target                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Wireframe structures (G2s)    | `prototype/{feature}/structure-*/`, `prototype-eval.md`, the matrix in `ui-design.md` | `specs/{feature}/structure-choice.md` — saved as `specs/{feature}/views/g2s-structures.html`; previews are the greyscale wireframes embedded as `<iframe sandbox srcdoc="…">` (HTML-escaped, no scripts; the page is 1440 px wide, so render the iframe at 1440 × 900 inside a clipped box scaled to the column width), with a link to the file for the full page, plus the matrix row as a small table |
| Prototype directions (G2a)    | `prototype/{feature}/direction-*/`, `prototype-eval.md`                               | `specs/{feature}/prototype-choice.md` — saved as `specs/{feature}/views/g2a-directions.html`                                                                                                                                                                                                                                                                                                            |
| Architecture options (G3)     | `technical-design.md` options section                                                 | `specs/{feature}/architecture-choice.md`                                                                                                                                                                                                                                                                                                                                                                |
| Concept directions (ideation) | `ux-research.md` concept section                                                      | `specs/{feature}/concept-choice.md`                                                                                                                                                                                                                                                                                                                                                                     |

## Output

```md
<!-- → specs/{feature}/prototype-choice.md -->

# Prototype Choice

**Chosen:** B — Studio
**Chosen by:** human
**Runner-up:** A — Oceanic

## Why

Denser layout fits power users; A felt generic.

## Adjustments to carry forward

- Keep A's empty-state illustrations.
```

`Chosen by` is `human` when the human changed the selection or added a note, `human (confirmed advisor)` when the export matches the advisor's pre-selection untouched.

## Layout

A column grid, one column per option, horizontally scrollable on narrow screens. Rows are identical across columns.

```html
<style>
  .grid {
    display: grid;
    grid-template-columns: repeat({{n}}, minmax(260px, 1fr));
    gap: 14px;
    overflow-x: auto;
  }
  .opt {
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 14px;
  }
  .opt.selected {
    border-color: var(--fg);
    box-shadow: 0 0 0 1px var(--fg) inset;
  }
  .opt h2 {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .opt .preview {
    border: 1px solid var(--line);
    border-radius: 4px;
    overflow: hidden;
    margin: 10px 0;
    background: #fff;
  }
  .opt .preview img,
  .opt .preview svg {
    display: block;
    width: 100%;
    height: auto;
  }
  .opt dl {
    margin: 10px 0 0;
    font-size: 13px;
  }
  .opt dt {
    color: var(--fg-muted);
    margin-top: 8px;
  }
  .opt dd {
    margin: 2px 0 0;
  }
  .scores td {
    padding: 2px 8px 2px 0;
    font-size: 13px;
  }
</style>

<p class="muted">
  {{n}} directions · advisor recommends <strong>B</strong> · pick one and add a
  note.
</p>

<div class="grid" role="radiogroup" aria-label="Directions">
  <article class="opt" data-id="A">
    <h2>
      <input type="radio" name="choice" id="choice-A" value="A — Oceanic" />
      <label
        for="choice-A"
        style="display:inline;margin:0;color:inherit;font-size:inherit"
        >A — Oceanic</label
      >
    </h2>
    <p class="muted">Calm, spacious, blue-led. Best for first-time users.</p>

    <div class="preview">
      <!-- PREVIEW: see "Previews" below -->
    </div>

    <table class="scores" aria-label="Evaluation A">
      <tr>
        <td>Checks</td>
        <td><span class="tag ok">12/12</span></td>
      </tr>
      <tr>
        <td>Design</td>
        <td>4/5</td>
      </tr>
      <tr>
        <td>Originality</td>
        <td>2/5</td>
      </tr>
      <tr>
        <td>Craft</td>
        <td>4/5</td>
      </tr>
    </table>

    <dl>
      <dt>Strengths</dt>
      <dd>Clear hierarchy, strong empty states.</dd>
      <dt>Risks</dt>
      <dd>Reads as generic SaaS.</dd>
      <dt>Full prototype</dt>
      <dd><a href="direction-a/index.html">direction-a/index.html</a></dd>
    </dl>
  </article>
  <!-- repeat per option -->
</div>

<label for="note">Why this one? What to carry over from the others?</label>
<textarea
  id="note"
  placeholder="Optional. Anything here is recorded verbatim."
></textarea>
```

Pre-select the advisor's pick with `checked` on its radio and `class="opt selected"`. Toggle `.selected` on change.

## Previews

For prototype directions, add the **token strip** from `token-sheet.md` under each preview, filled from the direction's `Seed tokens` in `ui-design.md`, so palette and type read at a glance.

The preview block is the hard part because the web UI renders this file in a sandboxed iframe where relative URLs do not resolve. Use one of these, in order of preference:

1. **Inline screenshot as data URI.** `<img alt="Direction A, home screen" src="data:image/png;base64,...">`. Taken by prototype-evaluator (it already screenshots every direction into `prototype-eval/`). Keep to one key screen per option at ~800px wide, compressed, or the file balloons.
2. **Inline the direction's markup.** Copy the `<body>` of the direction's `index.html` into a `<div class="inline-proto">` and scope its CSS by prefixing selectors with `.opt[data-id=A] .inline-proto`. Works when directions are static HTML with no JS (BOARD-mode prototypes).
3. **Progressive iframe.** `<iframe src="direction-a/index.html" loading="lazy" title="Direction A"></iframe>` placed _after_ a data-URI fallback image, with a tiny script that hides the image on iframe `load`. On the web the iframe stays blank and the image stays visible; on desktop or a system browser the live prototype appears.

Never ship a preview that is _only_ an iframe.

The "Full prototype" link is still useful: in the web UI the user clicks it in the chat message instead, so also list the direction paths in the agent's one-line presentation when the view is served on the web.

## Export logic

```html
<script>
  (function () {
    var ADVISOR = "B — Oceanic"; // {{advisor_pick}}
    var opts = document.querySelectorAll(".opt");
    document.addEventListener("change", function () {
      opts.forEach(function (o) {
        o.classList.toggle("selected", o.querySelector("input").checked);
      });
    });

    window.__view.setBody(function () {
      var picked = document.querySelector('input[name="choice"]:checked');
      var chosen = picked ? picked.value : "";
      var runner = "";
      opts.forEach(function (o) {
        var v = o.querySelector("input").value;
        if (v !== chosen && !runner) runner = v;
      });
      var note = document.getElementById("note").value.trim();
      var confirmed = chosen === ADVISOR && !note;
      return [
        "# {{title}}",
        "",
        "**Chosen:** " + (chosen || "(none selected)"),
        "**Chosen by:** " + (confirmed ? "human (confirmed advisor)" : "human"),
        "**Runner-up:** " + runner,
        "",
        "## Why",
        note || "(no note)",
        "",
      ].join("\n");
    });
  })();
</script>
```

Runner-up defaults to the first non-chosen option in display order; display options in the advisor's ranked order so this is meaningful.

## Architecture variant

Same grid. Replace the preview with an inline SVG of the data flow (hand-drawn boxes and arrows are fine; keep it under 40 nodes). Replace the scores table with the architect's trade-off rows: complexity, cost, time to first deploy, lock-in. Add a `dt`/`dd` pair for "Reversibility" since that is usually the deciding factor.

## Then record it

After the human pastes the export, the butler still makes one `question` call — "Proceed with B?" — so the choice is captured in the session as a structured answer, not only in a file.
