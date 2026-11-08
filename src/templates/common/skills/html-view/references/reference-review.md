# Reference Review

> **Wiring only.** The HTML and CSS below show the controls and the export. For appearance, imitate the closest page in `../examples/` (see `../examples/INDEX.md`); never ship this skeleton's plain styling.

For `manual` autonomy, before the direction briefs are written: the human sees the visual references the scout gathered, keeps or drops each, and adds their own. Cards, not prose: a reference is judged by looking at it.

Build on `shell.md` and the card pattern in `card-review.md` (verdict radios, comment shown on drop). This file shows what differs.

## Output

```md
<!-- → specs/{feature}/gates/inspiration.md -->

## Human review

**Verdict:** ADJUST
**Reviewed:** 8 entries · 6 keep · 2 drop · 2 added

### Dropped

- **I3** — Too corporate for this audience.

### Added

- Apple (design language)
- https://www.aesop.com (site)

### Notes

Direction B should lean editorial, the way the magazine reference does.
```

Verdict: no drops, no additions → `PROCEED`; otherwise `ADJUST`; `STOP` always available as a bottom radio.

## Card markup

One card per entry in `inspiration.md`, id `I{n}`. Each card shows: name, kind and origin tags (`human`, `preferences`, `scout`, `wildcard`, `unverified` in the warn colour), the Borrow line, the Avoid line, and the cluster it was proposed for. Only two verdicts: keep (default) and drop; a comment box opens on drop. Anti-references get no thumbnail and a `Applies to every direction` tag.

There are no screenshots: the scout works from knowledge, so the Borrow line and `Why it is good` are the card's content.

```html
<article class="card" data-id="I3" data-verdict="keep">
  <div class="row" style="justify-content:space-between">
    <h2>
      I3 · Domaine example <span class="tag">site</span>
      <span class="tag ok">scout</span>
    </h2>
    <div class="verdicts" role="radiogroup" aria-label="Verdict for I3">
      <label
        ><input type="radio" name="v-I3" value="keep" checked /><span
          >Keep</span
        ></label
      >
      <label
        ><input type="radio" name="v-I3" value="drop" /><span>Drop</span></label
      >
    </div>
  </div>
  <p>
    <b>Borrow:</b> Layout: full-bleed hero, text over image · Type:
    high-contrast serif · Density: airy · Imagery: one large photograph
  </p>
  <p class="muted"><b>Avoid:</b> the brand mark; the stock photography</p>
  <p class="muted">Proposed for direction B</p>
  <div class="comment">
    <label for="c-I3">Why drop</label><textarea id="c-I3"></textarea>
  </div>
</article>
```

## Add box

After the cards, a textarea `id="add"`: "Add your own: one per line, a site URL, a product, a design language (Apple, Notion), a genre, or `not like …` for an anti-reference". Plus the general note `id="general"` and the gate radios from `card-review.md`.

## Export logic

Same `buildBody` pattern as `card-review.md`, except: only `### Dropped` (with the comment), `### Added` (each non-empty line of `#add`, trimmed, with a `(kind)` guess in parentheses: URL → site, `not like` → anti-reference, otherwise leave it to the scout), and `### Notes`. `**Reviewed:**` counts `n entries · k keep · d drop · a added`.

## Ingest

- **PROCEED** → record in `gates/inspiration.md`, continue to the UX passes.
- **ADJUST** → spawn `inspiration-scout` in REVISION mode with `### Dropped`, `### Added` and `### Notes`, re-render, present again (max 2 passes).
- **STOP** → stop.

## Rules

- Never hide an entry the human supplied; mark it and keep it first.
- Show the origin of every card; the human should see which references came from them and which from the scout.
- No network, no storage (see `shell.md`).
