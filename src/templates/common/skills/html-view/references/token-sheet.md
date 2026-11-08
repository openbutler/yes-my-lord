# Token Sheet

> **Wiring only.** The HTML and CSS below show the controls and the export. For appearance, imitate the closest page in `../examples/` (see `../examples/INDEX.md`); never ship this skeleton's plain styling.

A design system rendered as it will actually look: swatches with hex and token names, a type scale set in the real font stack, spacing and radius samples, component variants, and a contrast table. Two uses:

| Use                                                                                 | Input                                                           | Output                                                                                        |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| **Token strip** (inside the G2a `option-compare` view)                              | a direction's `Seed tokens` block in `ui-design.md`             | small strip per direction column, no export of its own                                        |
| **Design system review** (full sheet, chosen direction only, after `design-system`) | `design-tokens.md` (fallback: the chosen board's `:root` block) | `specs/{feature}/views/design-tokens.html`, export → `specs/{feature}/gates/design-tokens.md` |

Build the full sheet on `shell.md`. This file shows the `<main>` content, the tweak controls, and `buildBody`. Agents never read the sheet; `design-tokens.md` stays the source.

## Token strip (G2a)

Put this above or below each direction's preview. Scope the variables on the wrapper so each direction renders in its own palette; fill the `--*` values from the seed block verbatim.

```html
<div
  class="strip"
  style="--bg:#F4EFE6; --surface:#FFFFFF; --text:#1F1B16; --muted:#7A7064; --accent:#8C2F39; --accent-2:#C9A227; --radius:10px; --font-display:Georgia,serif; --font-body:system-ui,sans-serif"
>
  <div class="sw-row">
    <span class="sw" style="background:var(--bg)" title="--bg #F4EFE6"></span>
    <span class="sw" style="background:var(--surface)"></span>
    <span class="sw" style="background:var(--text)"></span>
    <span class="sw" style="background:var(--muted)"></span>
    <span class="sw" style="background:var(--accent)"></span>
    <span class="sw" style="background:var(--accent-2)"></span>
  </div>
  <div
    class="spec"
    style="background:var(--bg);color:var(--text);padding:10px;border-radius:var(--radius)"
  >
    <div style="font:600 20px var(--font-display)">Display sample</div>
    <div style="font:14px var(--font-body);color:var(--muted)">
      Body text in the direction's voice.
    </div>
    <button
      type="button"
      style="margin-top:8px;background:var(--accent);color:#fff;border:0;border-radius:var(--radius);padding:6px 14px;font:600 13px var(--font-body)"
    >
      Primary
    </button>
  </div>
</div>
<style>
  .strip {
    margin: 8px 0;
  }
  .sw-row {
    display: flex;
    gap: 4px;
    margin-bottom: 6px;
  }
  .sw {
    flex: 1;
    height: 22px;
    border: 1px solid rgba(0, 0, 0, 0.12);
    border-radius: 4px;
  }
</style>
```

Keep it to six swatches, one display line, one body line, one button.

## Full sheet

Sections, in this order: **Color**, **Type**, **Spacing**, **Radius and shadow**, **Components**, **Contrast**. Everything is driven by CSS variables on one wrapper `#sheet`, set from `design-tokens.md`. Use the stack names exactly as written; if a web font is named, show the fallback and add a small grey note "web font not loaded in this view".

```html
<style>
  #sheet {
    background: var(--bg);
    color: var(--text);
    font-family: var(--font-body);
    padding: 20px;
    border-radius: 8px;
    border: 1px solid var(--line);
  }
  #sheet h3 {
    font:
      600 11px ui-monospace,
      monospace;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--muted);
    margin: 22px 0 10px;
  }
  .swatches {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }
  .swatch {
    width: 96px;
  }
  .swatch .chip {
    height: 56px;
    border-radius: var(--radius);
    border: 1px solid rgba(0, 0, 0, 0.12);
  }
  .swatch code {
    display: block;
    font-size: 11px;
    color: var(--muted);
    margin-top: 4px;
  }
  .swatch input[type="color"] {
    width: 100%;
    height: 22px;
    margin-top: 4px;
    padding: 0;
    border: 0;
    background: none;
  }
  .typerow {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 16px;
    padding: 4px 0;
  }
  .typerow code {
    font-size: 11px;
    color: var(--muted);
    white-space: nowrap;
  }
  .space {
    display: flex;
    align-items: flex-end;
    gap: 10px;
  }
  .space i {
    display: block;
    background: var(--accent);
    height: 14px;
    border-radius: 2px;
  }
  .space span {
    display: block;
    font:
      11px ui-monospace,
      monospace;
    color: var(--muted);
    text-align: center;
    margin-top: 4px;
  }
  .variants {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 12px;
    align-items: center;
  }
  .btn {
    font: 600 14px var(--font-body);
    padding: 9px 16px;
    border-radius: var(--radius);
    border: 2px solid transparent;
    cursor: default;
  }
  .btn.primary {
    background: var(--accent);
    color: #fff;
  }
  .btn.secondary {
    background: var(--surface);
    color: var(--text);
    border-color: var(--text);
  }
  .btn.ghost {
    background: transparent;
    color: var(--text);
    opacity: 0.8;
  }
  .btn.hover {
    filter: brightness(0.92);
  }
  .btn.disabled {
    opacity: 0.4;
  }
  .field {
    font: 14px var(--font-body);
    padding: 8px 10px;
    border-radius: var(--radius);
    border: 1px solid var(--muted);
    background: var(--surface);
    color: var(--text);
    width: 100%;
    box-sizing: border-box;
  }
  .field.focus {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }
  .field.error {
    border-color: #b3261e;
  }
  .ccard {
    background: var(--surface);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    padding: 14px;
  }
</style>

<section id="sheet">
  <h3>Color</h3>
  <div class="swatches" id="swatches"></div>

  <h3>Type</h3>
  <div class="typerow">
    <span style="font:600 32px var(--font-display)">Display 32</span
    ><code>--font-display · 32/600</code>
  </div>
  <div class="typerow">
    <span style="font:600 20px var(--font-display)">Heading 20</span
    ><code>--font-display · 20/600</code>
  </div>
  <div class="typerow">
    <span style="font:15px var(--font-body)"
      >Body 15 regular, the voice of most screens.</span
    ><code>--font-body · 15/400</code>
  </div>
  <div class="typerow">
    <span
      style="font:13px var(--muted-font, var(--font-body));color:var(--muted)"
      >Caption 13 muted</span
    ><code>--text-caption</code>
  </div>

  <h3>Spacing</h3>
  <div class="space" id="space"></div>

  <h3>Radius and shadow</h3>
  <div class="variants">
    <div class="ccard">Card · radius + shadow</div>
    <div
      style="background:var(--surface);border-radius:calc(var(--radius) * 2);padding:14px;border:1px solid rgba(0,0,0,.1)"
    >
      Large radius
    </div>
  </div>

  <h3>Components</h3>
  <div class="variants">
    <button type="button" class="btn primary">Primary</button>
    <button type="button" class="btn primary hover">Primary · hover</button>
    <button type="button" class="btn primary disabled" aria-disabled="true">
      Primary · disabled
    </button>
    <button type="button" class="btn secondary">Secondary</button>
    <button type="button" class="btn ghost">Ghost</button>
    <input class="field" value="Default input" aria-label="Default input" />
    <input
      class="field focus"
      value="Focused input"
      aria-label="Focused input"
    />
    <input class="field error" value="Error input" aria-label="Error input" />
  </div>

  <h3>Contrast</h3>
  <table id="contrast"></table>
</section>
```

Render rows from the token list with a short script. State forcing (`hover`, `focus`, `disabled`) is done with classes, because real hover cannot be shown statically for every variant.

```html
<script>
  (function () {
    var TOKENS = [
      /* {name:"--accent", value:"#8C2F39", role:"Primary action"} … from design-tokens.md */
    ];
    var SPACE = [4, 8, 12, 16, 24, 32, 48];
    var COLORS = TOKENS.filter(function (t) {
      return /^#|^rgb|^hsl/.test(t.value);
    });
    var sheet = document.getElementById("sheet");
    var originals = {};

    COLORS.forEach(function (t) {
      originals[t.name] = t.value;
      sheet.style.setProperty(t.name, t.value);
      var d = document.createElement("div");
      d.className = "swatch";
      d.innerHTML =
        '<div class="chip" style="background:var(' +
        t.name +
        ')"></div><code>' +
        t.name.replace("--", "") +
        "<br>" +
        t.value +
        "</code>" +
        '<input type="color" id="tw-' +
        t.name.slice(2) +
        '" aria-label="Adjust ' +
        t.name +
        '" value="' +
        toHex(t.value) +
        '">';
      document.getElementById("swatches").appendChild(d);
    });
    SPACE.forEach(function (n) {
      var s = document.createElement("div");
      s.innerHTML = '<i style="width:' + n + 'px"></i><span>' + n + "</span>";
      document.getElementById("space").appendChild(s);
    });

    function toHex(v) {
      return /^#[0-9a-f]{6}$/i.test(v) ? v : "#000000";
    }
    function lum(hex) {
      var c = [1, 3, 5].map(function (i) {
        var x = parseInt(hex.substr(i, 2), 16) / 255;
        return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    }
    function ratio(a, b) {
      var l1 = lum(a),
        l2 = lum(b);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    }
    function current(name) {
      var i = document.getElementById("tw-" + name.slice(2));
      return i ? i.value : originals[name];
    }

    var PAIRS = [
      ["--text", "--bg", "Body on page"],
      ["--text", "--surface", "Body on surface"],
      ["--muted", "--bg", "Muted on page"],
      ["#FFFFFF", "--accent", "Button label on accent"],
    ];
    function renderContrast() {
      var rows = "<tr><th>Pair</th><th>Ratio</th><th>AA</th></tr>";
      PAIRS.forEach(function (p) {
        var fg = p[0].charAt(0) === "#" ? p[0] : current(p[0]),
          bg = p[1].charAt(0) === "#" ? p[1] : current(p[1]);
        if (!/^#[0-9a-f]{6}$/i.test(fg) || !/^#[0-9a-f]{6}$/i.test(bg)) return;
        var r = ratio(fg, bg);
        rows +=
          "<tr><td>" +
          p[2] +
          "</td><td>" +
          r.toFixed(2) +
          ":1</td><td><span class='tag " +
          (r >= 4.5 ? "ok" : "bad") +
          "'>" +
          (r >= 4.5 ? "pass" : "fail") +
          "</span></td></tr>";
      });
      document.getElementById("contrast").innerHTML = rows;
    }
    renderContrast();

    document.addEventListener("input", function (e) {
      if (e.target.id && e.target.id.indexOf("tw-") === 0) {
        sheet.style.setProperty("--" + e.target.id.slice(3), e.target.value);
        renderContrast();
      }
    });

    window.__view.setBody(function () {
      var changed = COLORS.filter(function (t) {
        return (
          current(t.name).toLowerCase() !== toHex(t.value).toLowerCase() &&
          /^#/.test(t.value)
        );
      });
      var verdict = document.querySelector("input[name=verdict]:checked");
      var v = verdict
        ? verdict.value
        : changed.length || val("note")
          ? "ADJUST"
          : "APPROVE";
      var out = "## Human review\n\n**Verdict:** " + v + "\n\n";
      if (changed.length) {
        out +=
          "### Token changes\n" +
          changed
            .map(function (t) {
              return "- `" + t.name + "`: " + t.value + " → " + current(t.name);
            })
            .join("\n") +
          "\n\n";
      }
      out += "### Notes\n" + (val("note") || "(none)") + "\n";
      return out;
    });
  })();
</script>
```

Below the sheet add the usual controls: verdict radios (`name=verdict`: APPROVE / ADJUST / STOP; unchecked is derived) and a `<textarea id="note">` for notes such as "headings too heavy" or "needs a dark mode pair".

Tweak mode is for taste adjustments only. The `<input type=color>` controls change the sheet live so the human sees the effect; nothing is saved to disk.

## Export

```md
<!-- → specs/{feature}/gates/design-tokens.md -->

## Human review

**Verdict:** ADJUST

### Token changes

- `--accent`: #8C2F39 → #A63A45

### Notes

Primary button feels heavy; try a lighter accent and keep contrast AA.
```

## Ingest

- **APPROVE** → record in `gates/design-tokens.md`, continue.
- **ADJUST** → spawn `design-system` in REVISION mode with the `### Token changes` (apply exactly, then re-check contrast and derived tokens) and `### Notes`, re-render, present again (max 2 passes).
- **STOP** → stop.

## Rules

- Swatch values and type specimens come from the tokens file; never invent a token the file lacks.
- Components shown use only token variables. If a component needs a colour that has no token, flag it in the notes instead of hard-coding it silently.
- Show the contrast table always; a failing pair is a defect the design-system agent must fix before the human sees the sheet.
- The sheet must work with no network, no storage, and no external fonts (see `shell.md`).
