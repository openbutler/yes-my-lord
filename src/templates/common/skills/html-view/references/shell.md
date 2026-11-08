# Shell

> **Wiring only.** The HTML and CSS below show the controls and the export. For appearance, imitate the closest page in `../examples/` (see `../examples/INDEX.md`); never ship this skeleton's plain styling.

Base page every view starts from. It provides: a neutral header, a content slot, a footer with the "no persistence" notice, and the export block (button + visible textarea + clipboard fallback).

Copy the whole file, replace `{{...}}` placeholders, and put the view-specific markup inside `<main>` and the view-specific export logic inside `buildExport()`.

## Constraints baked in

- Single file. No `<link>`, no external `<script>`, no web fonts. System font stack only.
- No storage APIs. Nothing is saved; the footer says so.
- Clipboard: tries `navigator.clipboard.writeText`, falls back to `execCommand("copy")` on the visible textarea, and the textarea is always visible so manual select-all works in the worst case.
- Export begins with the marker line `<!-- → {{target_path}} -->`.
- Grayscale chrome so the shell never competes with content.

## Template

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{{title}} — {{feature}}</title>
    <style>
      :root {
        --fg: #1a1a1a;
        --fg-muted: #6b6b6b;
        --bg: #fff;
        --bg-alt: #f6f6f6;
        --line: #dcdcdc;
        --focus: #1a1a1a;
        --ok: #2f6f3e;
        --warn: #8a6d1f;
        --bad: #9b2c2c;
      }
      @media (prefers-color-scheme: dark) {
        :root {
          --fg: #ececec;
          --fg-muted: #9a9a9a;
          --bg: #141414;
          --bg-alt: #1e1e1e;
          --line: #333;
          --focus: #ececec;
        }
      }
      * {
        box-sizing: border-box;
      }
      html,
      body {
        margin: 0;
        background: var(--bg);
        color: var(--fg);
        font:
          15px/1.5 system-ui,
          -apple-system,
          "Segoe UI",
          Roboto,
          sans-serif;
      }
      header,
      main,
      footer {
        max-width: 960px;
        margin: 0 auto;
        padding: 0 20px;
      }
      header {
        padding-top: 28px;
        padding-bottom: 12px;
        border-bottom: 1px solid var(--line);
      }
      header h1 {
        font-size: 20px;
        margin: 0 0 4px;
        font-weight: 600;
      }
      header p {
        margin: 0;
        color: var(--fg-muted);
        font-size: 13px;
      }
      main {
        padding-top: 20px;
        padding-bottom: 32px;
      }
      footer {
        padding: 20px;
        border-top: 1px solid var(--line);
        color: var(--fg-muted);
        font-size: 13px;
      }
      .card {
        border: 1px solid var(--line);
        border-radius: 6px;
        padding: 14px 16px;
        margin-bottom: 14px;
        background: var(--bg);
      }
      .card h2 {
        font-size: 15px;
        margin: 0 0 6px;
        font-weight: 600;
      }
      .muted {
        color: var(--fg-muted);
      }
      label {
        display: block;
        font-size: 13px;
        color: var(--fg-muted);
        margin: 10px 0 4px;
      }
      input[type="text"],
      textarea,
      select {
        width: 100%;
        font: inherit;
        color: var(--fg);
        background: var(--bg-alt);
        border: 1px solid var(--line);
        border-radius: 4px;
        padding: 8px 10px;
      }
      textarea {
        min-height: 72px;
        resize: vertical;
      }
      button {
        font: inherit;
        padding: 8px 14px;
        border-radius: 4px;
        border: 1px solid var(--fg);
        background: var(--fg);
        color: var(--bg);
        cursor: pointer;
      }
      button.secondary {
        background: transparent;
        color: var(--fg);
      }
      button:focus-visible,
      input:focus-visible,
      textarea:focus-visible,
      select:focus-visible {
        outline: 2px solid var(--focus);
        outline-offset: 2px;
      }
      .row {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
        align-items: center;
      }
      .tag {
        display: inline-block;
        font-size: 12px;
        padding: 1px 8px;
        border-radius: 999px;
        border: 1px solid var(--line);
        color: var(--fg-muted);
      }
      .tag.ok {
        color: var(--ok);
        border-color: var(--ok);
      }
      .tag.warn {
        color: var(--warn);
        border-color: var(--warn);
      }
      .tag.bad {
        color: var(--bad);
        border-color: var(--bad);
      }
      #export {
        margin-top: 28px;
        border-top: 1px dashed var(--line);
        padding-top: 20px;
      }
      #export textarea {
        min-height: 160px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 13px;
      }
      #export-status {
        font-size: 13px;
        color: var(--fg-muted);
        min-height: 1.5em;
      }
    </style>
  </head>
  <body>
    <header>
      <h1>{{title}}</h1>
      <p>
        {{feature}} · {{step}} · generated {{date}} from
        <code>{{source_path}}</code>
      </p>
    </header>

    <main>
      <!-- VIEW CONTENT GOES HERE -->

      <section id="export" aria-labelledby="export-heading">
        <h2 id="export-heading" style="font-size:15px;margin:0 0 8px">
          Export
        </h2>
        <div class="row">
          <button type="button" id="export-copy">Copy as markdown</button>
          <button type="button" class="secondary" id="export-refresh">
            Refresh preview
          </button>
          <span id="export-status" role="status" aria-live="polite"></span>
        </div>
        <label for="export-text">Export text — paste this into the chat</label>
        <textarea id="export-text" readonly spellcheck="false"></textarea>
      </section>
    </main>

    <footer>
      Nothing on this page is saved. If you reload, your edits are gone. Copy
      the export before leaving.
    </footer>

    <script>
      (function () {
        var TARGET = "{{target_path}}";

        // VIEW-SPECIFIC: return the markdown body (without the marker line).
        function buildBody() {
          return "";
        }

        function buildExport() {
          return (
            "<!-- → " +
            TARGET +
            " -->\n" +
            buildBody().replace(/\s+$/, "") +
            "\n"
          );
        }

        var ta = document.getElementById("export-text");
        var status = document.getElementById("export-status");
        var copyBtn = document.getElementById("export-copy");
        var ready = function () {
          return true;
        };
        var needMsg = "";

        function refresh() {
          var ok = ready();
          copyBtn.disabled = !ok;
          if (!ok) {
            ta.value = "";
            status.textContent = needMsg;
            return;
          }
          status.textContent = "";
          ta.value = buildExport();
        }

        function fallbackCopy() {
          ta.focus();
          ta.select();
          try {
            return document.execCommand("copy");
          } catch (e) {
            return false;
          }
        }

        function copy() {
          refresh();
          var text = ta.value;
          function done(ok) {
            status.textContent = ok
              ? "Copied. Paste it into the chat."
              : "Could not copy automatically — the text is selected below, press Ctrl/Cmd+C.";
            if (!ok) {
              ta.focus();
              ta.select();
            }
          }
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(
              function () {
                done(true);
              },
              function () {
                done(fallbackCopy());
              },
            );
          } else {
            done(fallbackCopy());
          }
        }

        document.getElementById("export-copy").addEventListener("click", copy);
        document
          .getElementById("export-refresh")
          .addEventListener("click", refresh);
        document.addEventListener("input", refresh);
        document.addEventListener("change", refresh);
        refresh();

        window.__view = {
          refresh: refresh,
          setBody: function (fn) {
            buildBody = fn;
            refresh();
          },
          // Block the export until the human has made a required choice (a gate verdict).
          requireDecision: function (fn, message) {
            ready = fn;
            needMsg = message;
            refresh();
          },
        };
      })();
    </script>
  </body>
</html>
```

## Hooking in view logic

A view that needs a deliberate choice before it can be exported (every gate verdict) calls `window.__view.requireDecision(fn, message)`: while `fn()` is false the copy button is disabled and the export text is empty.

Templates replace `buildBody()` either by editing it in place or by calling `window.__view.setBody(fn)` from a second inline `<script>` placed after the shell script. The second form keeps the shell unchanged across views.

```html
<script>
  window.__view.setBody(function () {
    // read the DOM, return markdown
  });
</script>
```

## Helpers that recur

Small functions worth inlining in any view that needs them:

```js
function val(id) {
  var el = document.getElementById(id);
  return el ? el.value.trim() : "";
}
function checked(name) {
  var el = document.querySelector('input[name="' + name + '"]:checked');
  return el ? el.value : "";
}
// Emit a field with its default marker when the user left it alone.
function field(label, current, initial) {
  var untouched = current === initial;
  return "**" + label + ":** " + current + (untouched ? " (default)" : "");
}
```

## Severity tags

Use the shell's `.tag` classes consistently across views so severity reads the same everywhere:

| Class      | Meaning                        |
| ---------- | ------------------------------ |
| `tag ok`   | approved / low / pass          |
| `tag warn` | medium / needs change / adjust |
| `tag bad`  | high / blocking / drop         |
