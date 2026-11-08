# Question Form

> **Wiring only.** The HTML and CSS below show the controls and the export. For appearance, imitate the closest page in `../examples/` (see `../examples/INDEX.md`); never ship this skeleton's plain styling.

For clarification rounds in `clarification_mode: manual` or `hybrid`. One card per question. Each card shows the severity, the context the clarifier gave, and the answer the product-strategist drafted. The human edits the draft or leaves it. The export is a complete `product-answers-round-N.md` in the format the ux-researcher already consumes.

Build on `shell.md`. This file only shows the `<main>` content and the `buildBody` function.

## Input

`specs/{feature}/product-questions-round-{N}.md` plus the strategist's draft answers (either from `product-answers-round-{N}.draft.md` or generated in the same step).

Each question maps to one card:

| Field           | Source                                        |
| --------------- | --------------------------------------------- |
| id              | `PQ-{n}`                                      |
| severity        | HIGH / MEDIUM / LOW from the question heading |
| question        | heading text                                  |
| context         | the `Context:` paragraph                      |
| draft decision  | strategist `**Decision:**`                    |
| draft rationale | strategist `**Rationale:**`                   |

## Output

Target: `specs/{feature}/product-answers-round-{N}.md`

```md
<!-- → specs/{feature}/product-answers-round-2.md -->

# Product Answers — Round 2

Answered by: human (edited strategist draft)

### PQ-1: Should the app work offline?

**Decision:** Yes, read-only offline; writes queue and sync when back online.
**Rationale:** Field users lose signal routinely. (default)
**Impact on UX Research:** Add offline state to every write screen.

### PQ-2: ...
```

A field the human did not touch carries ` (default)` after its text so the ingesting agent knows it was the strategist's answer accepted as-is.

## Card markup

```html
<p class="muted">
  Round {{round}} · {{count}} questions · drafted by product-strategist, edit
  anything you disagree with.
</p>

<article class="card" data-q="PQ-1">
  <div class="row">
    <h2>PQ-1 · Should the app work offline?</h2>
    <span class="tag bad">HIGH</span>
  </div>
  <p class="muted">
    Context: Field technicians reported intermittent connectivity in 60% of
    interviews. The current design assumes a live connection for every write.
  </p>

  <label for="PQ-1-decision">Decision</label>
  <textarea
    id="PQ-1-decision"
    data-initial="Yes, read-only offline; writes queue and sync when back online."
  >
Yes, read-only offline; writes queue and sync when back online.</textarea>

  <label for="PQ-1-rationale">Rationale</label>
  <textarea
    id="PQ-1-rationale"
    data-initial="Field users lose signal routinely."
  >
Field users lose signal routinely.</textarea>

  <label for="PQ-1-impact"
    >Impact on UX research
    <span class="muted">(optional, strategist left blank)</span></label
  >
  <textarea id="PQ-1-impact" data-initial=""></textarea>
</article>
```

Severity → tag class: HIGH `bad`, MEDIUM `warn`, LOW `ok`.

Order cards HIGH first. Put a summary line at the top: "3 HIGH · 2 MEDIUM · 1 LOW".

## Export logic

```html
<script>
  window.__view.setBody(function () {
    var out = [
      "# Product Answers — Round {{round}}",
      "",
      "Answered by: human (edited strategist draft)",
      "",
    ];
    document.querySelectorAll("article.card[data-q]").forEach(function (card) {
      var id = card.dataset.q;
      var title = card
        .querySelector("h2")
        .textContent.replace(/^PQ-\d+\s*·\s*/, "");
      out.push("### " + id + ": " + title, "");
      ["decision", "rationale", "impact"].forEach(function (k) {
        var el = document.getElementById(id + "-" + k);
        var v = el.value.trim();
        var untouched = v === (el.dataset.initial || "").trim();
        var label =
          k === "decision"
            ? "Decision"
            : k === "rationale"
              ? "Rationale"
              : "Impact on UX Research";
        if (!v && k === "impact") return;
        out.push(
          "**" + label + ":** " + v + (untouched && v ? " (default)" : ""),
        );
      });
      out.push("");
    });
    return out.join("\n");
  });
</script>
```

## Hybrid and manual mode behaviour

In `hybrid` the strategist drafts every answer and the human only confirms. The same view works; the butler tells the user "all drafts are filled in, export as-is if you agree." Ingest treats a fully-`(default)` export as confirmation and records `Answered by: human (confirmed strategist draft)`.

In `manual` there is no draft: render the same cards with empty textareas (no `data-initial`), change the subtitle to "answer each question; be brief, the planner fills in the details", and emit `Answered by: human`. Leave the rationale and impact fields present but optional; the product-planner infers them when blank.

The view is rendered by the `product-planner`, which then returns `NEEDS_HUMAN` to the butler; the butler presents it, writes the export to `product-answers-round-{N}.md`, and resumes the planner.

## When not to use

A round with 1–3 LOW questions and one-line answers fits the `question` tool. Only render this view for rounds with HIGH questions or more than three questions.
