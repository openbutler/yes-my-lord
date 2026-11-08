# Diff Review

> **Wiring only.** The HTML and CSS below show the controls and the export. For appearance, imitate the closest page in `../examples/` (see `../examples/INDEX.md`); never ship this skeleton's plain styling.

For G4. The human reads the change set with the code-reviewer's findings pinned in the margin next to the lines they refer to, and accepts or dismisses each finding. The export becomes the human section of `gates/g4.md` and the list of findings the implementer must still fix.

Build on `shell.md`. This file shows the `<main>` content and `buildBody`.

## Input

- `git diff {base}` (working tree against the `Base commit` in `butler-state.md`; the implementer does not commit) plus untracked files from `git ls-files --others --exclude-standard` shown as new files, rendered per file.
- Code-reviewer findings from `implementation-scores.md` or the latest `code-review-*.md`, each with: id, severity (HIGH/MEDIUM/LOW), file, line, message, suggested fix.
- The hard-check table from the gate (tests, typecheck, lint, coverage) shown read-only at the top.

Keep the diff to what a human will actually read: collapse files with no findings by default, cap at ~2,000 changed lines; beyond that, split into two views by directory.

## Output

```md
<!-- → specs/{feature}/gates/g4.md -->

## Human review

**Verdict:** ADJUST
**Findings:** 6 total · 4 accepted · 1 dismissed · 1 added

### Must fix (accepted)

- **R-1** [HIGH] `src/api/export.ts:42` — Unvalidated `format` param reaches the shell command.
- **R-3** [MEDIUM] `src/ui/Report.tsx:118` — Loading state never clears on error.

### Dismissed

- **R-4** [LOW] `src/lib/date.ts:9` — Style nit; keep as is. — _human: matches surrounding code_

### Added by human

- **H-1** [MEDIUM] `src/api/export.ts:60` — Filename should include the date range per US-3.

### General note

Ship after R-1 and R-3.
```

The verdict is chosen by the human, never derived: the page suggests `ADJUST` when a HIGH is accepted or a finding was added, otherwise `PROCEED`, but the export stays disabled until one of the three gate radios is chosen (`window.__view.requireDecision`, as in `card-review.md`). Add `**Revision:**` with the base commit or the date of the diff so the gate report can tell reviews apart.

## Layout

Two columns per file: diff on the left (monospace, line numbers, +/- colouring kept to subtle backgrounds), findings on the right aligned to their line. On narrow screens findings stack under the hunk.

```html
<style>
  .file {
    margin-bottom: 22px;
  }
  .file > summary {
    cursor: pointer;
    font-weight: 600;
    padding: 6px 0;
  }
  .file .meta {
    font-weight: 400;
    color: var(--fg-muted);
    font-size: 13px;
    margin-left: 8px;
  }
  .hunk {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(220px, 1fr);
    gap: 12px;
    margin: 8px 0;
  }
  @media (max-width: 760px) {
    .hunk {
      grid-template-columns: 1fr;
    }
  }
  pre.diff {
    margin: 0;
    font:
      12.5px/1.45 ui-monospace,
      SFMono-Regular,
      Menlo,
      monospace;
    border: 1px solid var(--line);
    border-radius: 4px;
    overflow-x: auto;
  }
  pre.diff div {
    display: grid;
    grid-template-columns: 3.5em 1fr;
  }
  pre.diff .ln {
    color: var(--fg-muted);
    text-align: right;
    padding: 0 8px;
    user-select: none;
  }
  pre.diff .add {
    background: rgba(47, 111, 62, 0.12);
  }
  pre.diff .del {
    background: rgba(155, 44, 44, 0.12);
  }
  pre.diff .hit {
    outline: 1px solid var(--warn);
  }
  .finding {
    border: 1px solid var(--line);
    border-radius: 4px;
    padding: 8px 10px;
    margin-bottom: 8px;
    font-size: 13px;
  }
  .finding[data-sev="HIGH"] {
    border-left: 3px solid var(--bad);
  }
  .finding[data-sev="MEDIUM"] {
    border-left: 3px solid var(--warn);
  }
  .finding[data-sev="LOW"] {
    border-left: 3px solid var(--line);
  }
  .finding[data-state="dismissed"] {
    opacity: 0.55;
  }
  .finding .why {
    display: none;
  }
  .finding[data-state="dismissed"] .why {
    display: block;
  }
</style>

<table class="scores" aria-label="Hard checks">
  <tr>
    <td>Tests</td>
    <td><span class="tag ok">142 pass</span></td>
    <td>Typecheck</td>
    <td><span class="tag ok">clean</span></td>
    <td>Lint</td>
    <td><span class="tag warn">3 warnings</span></td>
    <td>Coverage</td>
    <td><span class="tag ok">84%</span></td>
  </tr>
</table>

<details class="file" open>
  <summary>
    src/api/export.ts <span class="meta">+38 −4 · 2 findings</span>
  </summary>

  <div class="hunk">
    <pre
      class="diff"
    ><div><span class="ln">40</span><span>  const format = req.query.format;</span></div
><div class="add hit" id="L-src-api-export-42"><span class="ln">42</span><span>+ exec(`convert --to ${format} ${path}`);</span></div
><div><span class="ln">43</span><span>  return send(res, out);</span></div></pre>

    <div class="margin">
      <article
        class="finding"
        data-id="R-1"
        data-sev="HIGH"
        data-state="accepted"
        data-file="src/api/export.ts"
        data-line="42"
      >
        <div class="row" style="justify-content:space-between">
          <strong>R-1 <span class="tag bad">HIGH</span></strong>
          <label
            style="margin:0;display:inline-flex;gap:4px;align-items:center;color:inherit"
          >
            <input type="checkbox" class="accept" checked /> accept
          </label>
        </div>
        <p style="margin:6px 0">
          Unvalidated <code>format</code> param reaches the shell command.
        </p>
        <p class="muted" style="margin:0">
          Fix: allow-list formats; never interpolate into exec.
        </p>
        <div class="why"><label>Why dismiss</label><textarea></textarea></div>
      </article>
    </div>
  </div>
</details>
```

Files with zero findings use `<details class="file">` without `open`. Hunks are limited to the finding's line ± 6 lines of context; the human can open the file in the editor for more.

Each `.hit` line has an id of the form `L-{file-with-dashes}-{line}` so a finding's heading can link to it with `href="#L-..."`.

## Adding a finding

One block at the bottom, repeatable:

```html
<div class="card" id="added">
  <h2>Add a finding</h2>
  <div class="row">
    <select id="add-sev" aria-label="Severity">
      <option>HIGH</option>
      <option selected>MEDIUM</option>
      <option>LOW</option>
    </select>
    <input
      type="text"
      id="add-loc"
      placeholder="src/file.ts:60"
      aria-label="Location"
      style="flex:1"
    />
  </div>
  <label for="add-msg">What's wrong</label>
  <textarea id="add-msg"></textarea>
  <button type="button" class="secondary" id="add-btn">Add</button>
  <ul id="added-list" style="padding-left:18px;margin:10px 0 0"></ul>
</div>
```

```js
var added = [];
document.getElementById("add-btn").addEventListener("click", function () {
  var msg = val("add-msg");
  if (!msg) return;
  added.push({
    id: "H-" + (added.length + 1),
    sev: val("add-sev"),
    loc: val("add-loc"),
    msg: msg,
  });
  var li = document.createElement("li");
  li.textContent =
    added[added.length - 1].id +
    " [" +
    val("add-sev") +
    "] " +
    val("add-loc") +
    " — " +
    msg;
  document.getElementById("added-list").appendChild(li);
  ["add-loc", "add-msg"].forEach(function (id) {
    document.getElementById(id).value = "";
  });
  window.__view.refresh();
});
```

## Export logic

```html
<script>
  (function () {
    function val(id) {
      var el = document.getElementById(id);
      return el ? el.value.trim() : "";
    }
    var BASE = "{{base_commit}}"; // the Base commit from butler-state.md, or the diff date
    var findings = document.querySelectorAll(".finding[data-id]");

    function checked(name) {
      var el = document.querySelector('input[name="' + name + '"]:checked');
      return el ? el.value : "";
    }
    window.__view.requireDecision(function () {
      return !!checked("gate");
    }, "Choose a gate verdict below to enable the export.");

    document.addEventListener("change", function () {
      findings.forEach(function (f) {
        f.dataset.state = f.querySelector(".accept").checked
          ? "accepted"
          : "dismissed";
      });
      var hint = document.getElementById("suggested");
      if (hint) {
        var high = document.querySelectorAll('.finding[data-state="accepted"][data-sev="HIGH"]').length;
        hint.textContent = "(suggested: " + (high || added.length ? "ADJUST" : "PROCEED") + ")";
      }
    });

    window.__view.setBody(function () {
      var acc = [],
        dis = [],
        highAccepted = false;
      findings.forEach(function (f) {
        var line =
          "- **" +
          f.dataset.id +
          "** [" +
          f.dataset.sev +
          "] `" +
          f.dataset.file +
          ":" +
          f.dataset.line +
          "` — " +
          f.querySelector("p").textContent.trim();
        if (f.dataset.state === "accepted") {
          acc.push(line);
          if (f.dataset.sev === "HIGH") highAccepted = true;
        } else {
          var why = f.querySelector(".why textarea").value.trim();
          dis.push(line + (why ? " — *human: " + why + "*" : ""));
        }
      });
      var add = added.map(function (a) {
        return "- **" + a.id + "** [" + a.sev + "] `" + a.loc + "` — " + a.msg;
      });
      var verdict = checked("gate"); // required: see requireDecision
      var general = val("general");
      var out = [
        "## Human review",
        "",
        "**Verdict:** " + verdict,
        "**Revision:** " + BASE,
        "**Findings:** " +
          (findings.length + add.length) +
          " total · " +
          acc.length +
          " accepted · " +
          dis.length +
          " dismissed · " +
          add.length +
          " added",
        "",
      ];
      if (acc.length) out.push("### Must fix (accepted)", acc.join("\n"), "");
      if (dis.length) out.push("### Dismissed", dis.join("\n"), "");
      if (add.length) out.push("### Added by human", add.join("\n"), "");
      if (general) out.push("### General note", general, "");
      return out.join("\n");
    });
  })();
</script>
```

Reuse the general-note + gate-verdict block from `card-review.md` at the bottom.

## Ingest

- `PROCEED` → mark the feature complete in `butler-state.md` and `specs/index.md`.
- `ADJUST` → the `### Must fix` and `### Added by human` blocks become the implementer's task list for one more round (append to `engineering-tasks.md` as change tasks, `Change-N` under `## Change tasks`, with `Verify:` lines). Dismissed findings are recorded so the code-reviewer does not raise them again. Re-run the implementation loop, then re-render this view. Max 2 passes.
- `STOP` → stop; surface the general note.
