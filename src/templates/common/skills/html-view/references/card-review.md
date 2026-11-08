# Card Review

> **Wiring only.** The HTML and CSS below show the controls and the export. For appearance, imitate the closest page in `../examples/` (see `../examples/INDEX.md`); never ship this skeleton's plain styling.

For lists the human approves item by item: requirements at G1, the engineering task list before implementation starts, a feature list before a long build. Each item is a card with three verdicts — keep, change, drop — and a comment box that opens when the verdict is not "keep". The export is a gate feedback block the butler applies to the source file.

Build on `shell.md`. This file shows the `<main>` content and `buildBody`.

## Variants

| Use                      | Input                                              | Target                                           |
| ------------------------ | -------------------------------------------------- | ------------------------------------------------ |
| G1 requirements          | `requirements.md` user stories + EARS requirements | `specs/{feature}/gates/g1.md`                    |
| Pre-implementation tasks | `engineering-tasks.md`                             | `specs/{feature}/gates/g3.md` (or `g3-tasks.md`) |
| Feature list check       | `feature_list.md` / `requirements.md`              | `specs/{feature}/gates/g4.md`                    |

## Output

```md
<!-- → specs/{feature}/gates/g1.md -->

## Human review

**Verdict:** ADJUST
**Revision:** 4 (AKS)
**Reviewed:** 14 items · 11 keep · 2 change · 1 drop

### Changes

- **US-3** — Make export optional, not required for v1.
- **REQ-E2** — Error copy should name the field, not say "invalid input".

### Dropped

- **US-7** — Out of scope; this is the admin console.

### General note

Good shape. Reorder so onboarding comes before dashboard.
```

The verdict is always chosen by the human: three radios at the bottom, none pre-selected, and the export stays disabled until one is chosen (`window.__view.requireDecision`, see `shell.md`). The page shows a suggestion (all keep → `PROCEED`; any change or drop → `ADJUST`) but never applies it, so an untouched page cannot be exported as an approval. `**Revision:**` copies the source file's own revision line (for example `Revision 4`) or its date: a gate report collects several dated review blocks, and each one must say which version it judged.

## Card markup

Group cards under their source headings (`## User stories`, `## Requirements`) so the structure matches the markdown. Every card has a stable id taken from the source (`US-3`, `REQ-E2`, `T-12`).

```html
<style>
  .verdicts {
    display: flex;
    gap: 6px;
  }
  .verdicts label {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin: 0;
    padding: 4px 10px;
    border: 1px solid var(--line);
    border-radius: 999px;
    cursor: pointer;
    color: var(--fg);
  }
  .verdicts input {
    margin: 0;
  }
  .verdicts input:checked + span {
    font-weight: 600;
  }
  .card[data-verdict="change"] {
    border-color: var(--warn);
  }
  .card[data-verdict="drop"] {
    border-color: var(--bad);
    opacity: 0.85;
  }
  .card .comment {
    display: none;
  }
  .card[data-verdict="change"] .comment,
  .card[data-verdict="drop"] .comment {
    display: block;
  }
  .summary {
    position: sticky;
    top: 0;
    background: var(--bg);
    padding: 8px 0;
    border-bottom: 1px solid var(--line);
    margin-bottom: 14px;
    z-index: 1;
  }
</style>

<div class="summary row" role="status" aria-live="polite">
  <span id="count-keep" class="tag ok">14 keep</span>
  <span id="count-change" class="tag warn">0 change</span>
  <span id="count-drop" class="tag bad">0 drop</span>
</div>

<h2 style="font-size:16px;margin:18px 0 10px">User stories</h2>

<article class="card" data-id="US-3" data-verdict="keep">
  <div class="row" style="justify-content:space-between">
    <h2>US-3 · Export a report</h2>
    <div class="verdicts" role="radiogroup" aria-label="Verdict for US-3">
      <label
        ><input type="radio" name="v-US-3" value="keep" checked /><span
          >Keep</span
        ></label
      >
      <label
        ><input type="radio" name="v-US-3" value="change" /><span
          >Change</span
        ></label
      >
      <label
        ><input type="radio" name="v-US-3" value="drop" /><span
          >Drop</span
        ></label
      >
    </div>
  </div>
  <p>
    As a manager, I want to export the weekly report as PDF so that I can share
    it in the Monday meeting.
  </p>
  <p class="muted">
    Acceptance: PDF matches on-screen layout; generated in under 5 s; includes
    date range in filename.
  </p>
  <div class="comment">
    <label for="c-US-3">What should change / why drop</label>
    <textarea id="c-US-3"></textarea>
  </div>
</article>
```

For requirements written in EARS, show the EARS sentence as the body and the linked story id as a muted line (`Traces to: US-3`). For tasks, show the task's `Verify:` line as the muted line — it is what the human is really approving.

## Export logic

```html
<script>
  (function () {
    var REVISION = "{{revision}}"; // from the source file, e.g. "4 (AKS)"
    var cards = document.querySelectorAll(".card[data-id]");

    function checked(name) {
      var el = document.querySelector('input[name="' + name + '"]:checked');
      return el ? el.value : "";
    }

    function sync() {
      var n = { keep: 0, change: 0, drop: 0 };
      cards.forEach(function (c) {
        var v = c.querySelector("input[type=radio]:checked").value;
        c.dataset.verdict = v;
        n[v]++;
      });
      ["keep", "change", "drop"].forEach(function (k) {
        document.getElementById("count-" + k).textContent = n[k] + " " + k;
      });
      document.getElementById("suggested").textContent =
        "(suggested: " + (n.change || n.drop ? "ADJUST" : "PROCEED") + ")";
      return n;
    }
    document.addEventListener("change", sync);
    sync();

    window.__view.requireDecision(function () {
      return !!checked("gate");
    }, "Choose a gate verdict below to enable the export.");

    window.__view.setBody(function () {
      var n = sync();
      var changes = [],
        drops = [];
      cards.forEach(function (c) {
        var id = c.dataset.id;
        var v = c.dataset.verdict;
        var note = (document.getElementById("c-" + id) || {}).value || "";
        note = note.trim() || "(no comment)";
        if (v === "change") changes.push("- **" + id + "** — " + note);
        if (v === "drop") drops.push("- **" + id + "** — " + note);
      });
      var verdict = checked("gate");
      var general = document.getElementById("general").value.trim();
      var out = [
        "## Human review",
        "",
        "**Verdict:** " + verdict,
        "**Revision:** " + REVISION,
        "**Reviewed:** " +
          cards.length +
          " items · " +
          n.keep +
          " keep · " +
          n.change +
          " change · " +
          n.drop +
          " drop",
        "",
      ];
      if (changes.length) out.push("### Changes", changes.join("\n"), "");
      if (drops.length) out.push("### Dropped", drops.join("\n"), "");
      if (general) out.push("### General note", general, "");
      return out.join("\n");
    });
  })();
</script>
```

## Bottom block

```html
<div class="card">
  <label for="general">General note (ordering, missing items, tone)</label>
  <textarea id="general"></textarea>
  <label
    >Gate verdict (required)
    <span class="muted" id="suggested"></span></label
  >
  <div class="verdicts" role="radiogroup" aria-label="Gate verdict">
    <label
      ><input type="radio" name="gate" value="PROCEED" /><span
        >Approve</span
      ></label
    >
    <label
      ><input type="radio" name="gate" value="ADJUST" /><span
        >Request changes</span
      ></label
    >
    <label
      ><input type="radio" name="gate" value="STOP" /><span>Stop</span></label
    >
  </div>
</div>
```

Leave the gate radios unchecked. A verdict is a decision, so it is never defaulted or derived.

## Ingest

The butler appends the export to the gate report, then:

- No `**Verdict:**` line → not an approval. Treat the text as feedback and ask for the verdict.
- `PROCEED` → continue.
- `ADJUST` → re-spawn the owning agent (ux-researcher for requirements, engineering-planner for tasks) with the `### Changes` and `### Dropped` blocks as the only instructions, then re-render this view for a second pass. Max 2 passes before escalating.
- `STOP` → stop and surface the general note.
