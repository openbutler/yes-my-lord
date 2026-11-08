---
name: butler-design
description: Butler playbook for running the Design Team (design-planner, inspiration scout, ui-designer UX passes and structure candidates, black-and-white wireframes, gate G2s Structure choice, one designer model per style direction, direction boards, gate G2a, visual spec, design-system, handoff check H2, ux-to-prompts, one full prototype, improvement loop, gate G2). Load only when the butler starts the Design Team at Level 3 or 4.
---

# Butler Playbook: Design Team

The Design Team creates visual and interaction design from approved requirements. It works in three stages split by human choices: first the UX passes and several structurally different **black-and-white wireframes** (one static page each) so the human picks a layout at **G2s**; then **style boards** (one per design model, on the chosen layout) so the human picks a look and feel at **G2a**; then the visual spec, tokens, prompts, and **one full prototype** for the chosen direction, approved at **G2**. Structure and style are decided separately because a wireframe is cheap to judge (no colour to distract) and models given the same layout still differ in palette, type, and imagery. Every spawn prompt starts with "You are running in AUTONOMOUS mode as part of the Design Team. Do NOT stop for human approval." and includes the feature name.

Scope `ideate` stops after G2a.

### Formats

The `Formats` setting (`both` default · `desktop` · `phone`, asked at kickoff, stored in `butler-state.md`) decides which frames are drawn and checked. Include `Formats: {value}` in every spawn prompt of this playbook that goes to `ui-designer`, `prototype-builder`, or `prototype-evaluator` (BOARD and FULL modes; the wireframe checker reads the frames themselves). The frame plan in `shared-screens.md` is the single source for wireframes and boards:

| Formats   | Frame plan                                             | Full prototype widths | Review screenshots |
| --------- | ------------------------------------------------------ | --------------------- | ------------------ |
| `both`    | at most 3 mobile frames (402) + 1 desktop frame (1440) | 375, 402, 1280, 1440  | 1440 and 402       |
| `desktop` | at most 4 desktop frames (1440)                        | 1280, 1440            | 1440               |
| `phone`   | at most 4 mobile frames (402)                          | 375, 402              | 402                |

If the human changes `Formats` mid-run, run `ui-designer` SHARED mode again to rewrite the frame plan, then rebuild the wireframes or boards that exist (the choice already made at a gate stands; only its frames are redrawn). Scopes `design`, `architecture`, and `full` continue to G2.

## Steps

| #   | Agent                                                                                                                                                           | Reads                                                                                                                   | Writes                                                                                                                                       |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `design-planner` (include `Pipeline level: {N}`)                                                                                                                | `requirements.md`, `ux-research.md`                                                                                     | `design-tasks.md`                                                                                                                            |
| 1b  | `inspiration-scout` (below), **started in the same turn as steps 1 and 2**                                                                                      | `idea.md`, `ux-research.md`, `requirements.md`, `~/.yes-my-lord/user/preferences.md`, the human's `Inspiration` setting | `inspiration.md`                                                                                                                             |
| 2   | `ui-designer` in **UX mode** ("complete the 6 passes; no colours, no visual specifications")                                                                    | `ux-research.md`, `requirements.md`, `~/.yes-my-lord/user/preferences.md` (the passes do not need the references)       | `ui-design.md` (passes 1–6)                                                                                                                  |
| 2.1 | After step 2 **and** step 1b are done, two `ui-designer` spawns **in parallel**: **STRUCTURES mode** (include `Structures: {S}`, `Formats`) and **SHARED mode** | `ui-design.md`, `inspiration.md`, `requirements.md`                                                                     | `ui-design.md` (`## Structure candidates`: divergence matrix) + `structure-briefs/structure-{a..f}.md`; `direction-briefs/shared-screens.md` |
| 2a  | `prototype-builder` in **WIREFRAME mode**, one per structure (below)                                                                                            | its `structure-briefs/structure-{x}.md` + `shared-screens.md`                                                           | `prototype/{feature_name}/structure-{a..f}/wireframe.html` + `structure.md`                                                                  |
| 2b  | Wireframe checks + structure distinctness check, then **Gate G2s Structure choice** (below)                                                                     | wireframes                                                                                                              | `prototype-eval.md`, `structure-choice.md`, `gates/g2s.md`                                                                                   |
| 2c  | `ui-designer` in **STYLE mode** (include `Directions: {N}`, `Formats`; "write `## Style candidates` on the chosen structure")                                   | `ui-design.md`, `structure-choice.md`, `inspiration.md`, the chosen wireframe                                           | `ui-design.md` (adds `## Style candidates`: skeletons)                                                                                       |
| 2d  | `ui-designer` in **DIRECTION mode**, one per direction, each on its own design model (below)                                                                    | its style skeleton, the other skeletons (names and axes only), `shared-screens.md`, the chosen structure brief          | `direction-briefs/direction-{a..e}.md` (one self-contained style brief per direction)                                                        |
| 3   | `prototype-builder` in **BOARD mode**, one per direction (below)                                                                                                | its `direction-briefs/direction-{x}.md`, `shared-screens.md`, the chosen `wireframe.html`                               | `prototype/{feature_name}/direction-{a..e}/board.html` + `direction.md`                                                                      |
| 4   | Board checks + style distinctness check + advisor rubric, then **Gate G2a** (below)                                                                             | boards, screenshots                                                                                                     | `prototype-eval.md`, `prototype-choice.md`, `gates/g2a.md`                                                                                   |
| 5   | `ui-designer` in **VISUAL mode** ("write the Visual Specifications for the chosen direction", include `Formats`)                                                | `ui-design.md`, `prototype-choice.md`, the chosen `board.html` + `direction.md`                                         | `ui-design.md` (adds `## Visual Specifications`)                                                                                             |
| 6   | `design-system` ("extract and formalize all design tokens from the UI design and the chosen board")                                                             | `ui-design.md`, chosen `board.html`                                                                                     | `design-tokens.md`                                                                                                                           |
| 7   | `ux-to-prompts` ("self-contained build prompts with tokens baked in")                                                                                           | `ui-design.md`, `design-tokens.md`                                                                                      | `build-prompts.md`                                                                                                                           |
| 8   | `prototype-builder` in **FULL mode** for the chosen direction only                                                                                              | `build-prompts.md`, chosen `board.html`                                                                                 | `prototype/{feature_name}/direction-{x}/` (screens, states, shared)                                                                          |

**After step 6:** with `Views: html` and autonomy `manual`/`semi`, render `html-view` (`token-sheet`) → `specs/{feature_name}/views/design-tokens.html` from `design-tokens.md`, give the path in one line (`🎨 Design system — open \`specs/{feature_name}/views/design-tokens.html\`, adjust colours if you like, paste the export here.`) and ask with the question tool: looks right / adjust / stop. This is a quick confirmation, not a gate: skip it in `auto`(note the contrast table result in the gate report instead). A pasted export goes to`gates/design-tokens.md`; ADJUST → `design-system`REVISION with`### Token changes`and`### Notes` (max 2 passes). Failing contrast rows must be fixed before the sheet is shown. Then run Handoff check H2 (section at the end of this skill; only if the scope includes architecture or implementation) before building the full prototype.

### Design models (one direction per model)

Rewording the prompt barely changes one model's design (Design Creativity Bench, Kombai, Oct 2026: "differentiating the prompt does not differentiate the design"), while different labs' models do differ, and every model meets the brief (>90%), so the choice of model is about diversity. So each direction is designed by a different model, **one model per lab** (two models from the same lab tend to resemble each other), and `Design models` in `butler-state.md` lists them in order (A, B, C…). The number of directions equals the number of models (2–5; at Level 3–4 the human's pick decides, the default is the recommended mix).

| Model ID                          | Lab       | Provider    | Originality* | Cost per design*                                                                          |
| --------------------------------- | --------- | ----------- | ------------ | ----------------------------------------------------------------------------------------- |
| `github-copilot/gpt-6.1-sol`      | OpenAI    | Copilot     | .642         | ~$0.46                                                                                    |
| `github-copilot/grok-4.7`         | xAI       | Copilot     | .643         | ~$0.59 (slowest in a measured run: about 3× the others per board; not in the default mix) |
| `github-copilot/gemini-3.8-flash` | Google    | Copilot     | .637         | ~$0.12                                                                                    |
| `opencode-go/qwen3.8-max`         | Alibaba   | opencode-go | .623         | ~$0.31                                                                                    |
| `opencode-go/minimax-m3`          | MiniMax   | opencode-go | .587         | n/a                                                                                       |
| `opencode-go/glm-5.3`             | Zhipu     | opencode-go | .579         | n/a                                                                                       |
| `opencode-go/deepseek-v4.1-flash` | DeepSeek  | opencode-go | .576         | n/a                                                                                       |
| `github-copilot/gpt-6-astra`      | OpenAI    | Copilot     | .646         | ~$2.56 (same lab as Sol: pick one)                                                        |
| `github-copilot/claude-fable-5.1` | Anthropic | Copilot     | n/a          | n/a (list price $10/$50 per M tokens)                                                     |
| `github-copilot/gemini-4-argon`   | Google    | Copilot     | n/a          | n/a (list price $2/$10; same lab as Gemini Flash: pick one)                               |
| `github-copilot/kimi-k3`          | Moonshot  | Copilot     | n/a          | n/a (list price $3/$15)                                                                   |

\* Design Creativity Bench, a vendor study (Kombai): originality = how different a model's designs are from other labs' models on the same prompt; cost is a median per design. Treat as a prior, not a verdict; the human's eye at G2a is the judge.

**Recommended mix** (3, one per lab, all on GitHub Copilot, chosen to keep credit use low): `gpt-6.1-sol`, `kimi-k3`, `gemini-3.8-flash`. **Premium mix** (4, about 10× the cost): `gpt-6-astra`, `claude-fable-5.1`, `kimi-k3`, `gemini-4-argon`. Cheaper, spread-out alternatives from other providers: `qwen3.8-max`, `minimax-m3`. These are optional per-direction model overrides; connect the listed provider(s) to use them. "Choose the models myself" → a follow-up multi-select over the table; "Other" accepts any `provider/model` id. Rules: max 5; if two chosen models share a lab, warn in one line and let the human keep them; the configured advisor model (`anthropic/claude-fable-5-1`) also scores the boards, so if a Claude model designs a direction too, say so in the gate report and, in `auto`, let the advisor score that direction last and name it. Before spawning, print one cost line: `{N} designers + {N} boards ≈ ${sum of the cost column where known; otherwise list price × about 60k tokens per design} (estimate)`.

**Spawning a designer on a model:** pass the model to the host's spawn call (`model: provider/model` on the `subagent` tool in OpenCode). If the host rejects the argument or the model fails to start, retry that direction once on the agent's default model and record `Designed by: {default model} (fallback; requested {model})` in the brief header and the G2a report. Hosts with a fixed list of spawn models (Claude Code: opus / sonnet / haiku) use those, or the default for all; then say plainly that diversity comes from the skeleton axes only.

### Step 1b: inspiration

Directions diverge when each starts from different real references. Spawn `inspiration-scout` (RESEARCH mode) **in the same turn as `design-planner` and the UX-mode `ui-designer`** (three parallel spawns; the UX passes do not need the references, only STRUCTURES mode does, so the scout costs no wall time unless it is the slowest of the three). Spawn it with:

```
You are running in AUTONOMOUS mode as part of the Design Team. Do NOT stop for human approval.
Feature: {feature_name}   Directions: {N}
Human inspiration: {the `Inspiration` setting from butler-state.md, verbatim, or "none"}
Output: specs/{feature_name}/inspiration.md
```

The human can supply inspiration as sites, products, design languages ("Apple", "Notion"), genres, or anti-references ("not like a SaaS landing page"); the scout treats each by kind and keeps human entries verbatim. The scout works from knowledge (no web search, no screenshots); a reference it cannot recall with confidence is marked unverified, never invented.

- `auto` and `semi`: no stop here. The references surface at the structure choice (each structure cites its references) and again at the direction choice, where the human can say "drop {X}" or "more like {X}"; "drop {X}" removes the entry and redoes the structures or directions that cite it (`inspiration-scout` REVISION, then the affected `ui-designer` REVISION).
- `manual` (Views `html`): when the scout finishes, wait for the UX passes too, then render `html-view` (`reference-review`) → `specs/{feature_name}/views/inspiration.html`, one card per entry with its Borrow line, keep/drop, and an "add inspiration" box; export target `gates/inspiration.md`. One-line `📄 Open \`specs/{feature_name}/views/inspiration.html\` — keep or drop the references, add your own, then paste the export here.`, HARD STOP. Ingest the export; any `### Dropped`or`### Added`→`inspiration-scout`REVISION, re-render once (max 2 passes).`Views: text`: list the entries in chat with the question tool for keep/drop/add.

### Step 2: structures, wireframes, and Gate G2s

**UX passes, then structures and shared screens in parallel.** Spawn `ui-designer` in UX mode **on its default model** (the passes are analysis, not invention): it writes the six passes only and names the key screens and their required sections in Pass 2. Then spawn, **in parallel**, `ui-designer` in **STRUCTURES mode** with `Structures: {S}` (5 at Level 3, 6 at Level 4; it writes a longlist of about 10 layout ideas first, then selects {S} of them: "explore, then select") and `ui-designer` in **SHARED mode** (include `Formats`; this is transcription and composition from the passes and the dataset). STRUCTURES writes `## Structure candidates`: a **divergence matrix** with one row per structure (A–F) and the columns Archetype, Navigation (desktop / mobile), Section order of the main screen, Hero pattern, Density, Image-slot treatment, Persistent-action placement. Rules the matrix must satisfy (check them yourself before continuing; one REVISION if broken): no two structures share the same value on more than 2 of the 7 columns; at least one has no hero image slot, one is dense, one is sparse; each structure cites 1–2 real reference sites or product genres (the `Layout`/`Density` Borrow lines of `inspiration.md` where present). It also writes `structure-briefs/structure-{a..f}.md` (at most 1.5 KB each, self-contained: archetype, per-screen section order with rough proportions, navigation, persistent action, image-slot treatment, density) SHARED writes `direction-briefs/shared-screens.md` (the copy deck, required elements, and frame plan, at most 4 key screens in the primary language). Shared screens list the **required sections but not their order**; each structure decides the order. Splitting the work keeps the serial step short; both take screen and section names from Pass 2, so they agree.

**Wireframes (step 2a).** Spawn one `prototype-builder` per structure, in parallel, with the spawn's model set to `anthropic/claude-sonnet-5-5#low` (the layout is decided by the structure brief, so a grey-box page needs neither a strong model nor long thinking; in a measured run reasoning was the main cost of the step. If W4 shows builders drifting from their briefs, raise it to `#medium`). The builder writes the file once and does **not** screenshot or test it; step 2b is the only check.

```
You are running in AUTONOMOUS mode as part of the Design Team. Do NOT stop for human approval.
WIREFRAME mode. Feature: {feature_name}   Structure: {A | B | C | D | E | F} — "{archetype}"
Read ONLY: specs/{feature_name}/structure-briefs/structure-{a|b|c|d|e|f}.md and specs/{feature_name}/direction-briefs/shared-screens.md
Output: prototype/{feature_name}/structure-{a|b|c|d|e|f}/wireframe.html and structure.md (3 lines: archetype, what is distinctive, trade-off).
Follow the WIREFRAME mode rules in your instructions: write the file once, no screenshots, no tests. Frames carry data-frame and data-width attributes. Aim for 20 KB.
```

**Wireframe checks and Gate G2s (step 2b).**

1. Spawn `prototype-evaluator` in **WIREFRAME mode** once for all structures. It does not use a browser: it reads each `wireframe.html` and runs `grep` and `wc` (single file, greyscale, frames and copy deck, follows its structure brief, size at most 25 KB) and records each structure's section sequence in `prototype-eval.md` (wireframe round). Failures → **one** `prototype-builder` WIREFRAME REVISION per failing structure with the exact failing items (still "write once, no screenshots"), then re-check only those structures; still failing → report it and move on.
2. **Structure distinctness:** spawn `prototype-evaluator` in **DISTINCT mode** with `Scope: structure` on the evaluator's default model over every pair of structures, from the wireframe files and the section sequences (no images). It judges composition only (section order, hero pattern, navigation, density, image-slot treatment) and returns DISTINCT or SIMILAR per pair; results go under `## Distinctness (structure)`. SIMILAR pairs are flagged at G2s; in `auto`, run one `ui-designer` REVISION on the later structure ("differ from {X} on section order and hero pattern"), rebuild its wireframe, re-check once.
3. In `auto` only (never in `manual`/`semi`, where the human chooses), consult the advisor (checkpoint DONE) with the matrix, the structure briefs, the section sequences and the rubric: **Fit to IA** (the Pass 2–3 screens and primary action are clear), **Clarity** (one obvious next action per screen), **Distinctness** (a real alternative), **Risk** (how far from conventions, and is it justified), 1–5 each; it names a pick and a runner-up.
4. Apply the gate protocol for **G2s** (report `gates/g2s.md`; hard checks: every structure has `wireframe.html` + `structure.md`, 0 wireframe failures). In `manual`/`semi`, present:

```
🧱 Structure choice — which layout should we style?

ui-design.md — 6 UX passes, {S} structure candidates
prototype/{feature_name}/structure-{a..}/wireframe.html — black-and-white, one page each
   A "{archetype}" — {one-line difference}   checks: {ok|n failing}
   B "{archetype}" — ...
Distinctness: {all layouts differ | A and C share the same composition}
```

With `Views: html`, render first: `html-view` (`option-compare`) → `specs/{feature_name}/views/g2s-structures.html`, one column per structure: its matrix row, the wireframe itself as a scaled live preview (an `<iframe sandbox srcdoc>` holding the wireframe's HTML, no scripts needed), the `structure.md` lines, a link to the wireframe, and the references it cites (name, Why it is good, link); export target `structure-choice.md`. Add the line `📄 Open \`specs/{feature_name}/views/g2s-structures.html\` — compare the layouts, pick one, then paste the export here.` under the package, then ask with the question tool: structure A–F, "mix" (name which parts of which), or "none, try again".

**`manual`/`semi`: HARD STOP until the human chooses.** Ingest a pasted export as `structure-choice.md` (chosen, chosen by, runner-up, why); a question-tool answer: write it yourself. In `auto`, the advisor's pick is recorded (`chosen by: advisor`). "Mix" → one `prototype-builder` WIREFRAME build from a combined brief you write into `structure-briefs/structure-{next letter}.md` (re-check, re-present; max 2 passes). "None" → `ui-designer` REVISION on `## Structure candidates` with the human's words, rebuild all wireframes, re-present (max 1 pass, then ask what they have in mind). The human may reverse the choice later; if so, redo steps 2c onward.

**Style skeletons (step 2c).** Spawn `ui-designer` in STYLE mode with `Directions: {N}` (N = number of design models). On the chosen structure it writes `## Style candidates`: N **skeletons**, each with Mood, **Style axes** (Hue family · Value light/mid/dark · Type class · Imagery mode · Depth), References (as `inspiration.md` entry ids), and Risk; no hex values yet. Rules (verify before continuing; one REVISION if broken): any two skeletons differ on at least 3 of the 5 axes; at least one avoids the domain's default hue family (the skeleton names that default); every human or preferences inspiration entry is used by at least one skeleton; at least one safe and one risky direction.

Then, step 2d, spawn **N `ui-designer` runs in parallel, each with its own model**:

```
You are running in AUTONOMOUS mode as part of the Design Team. Do NOT stop for human approval.
DIRECTION mode. Feature: {feature_name}   Direction: {A | B | C | D | E} — "{name}"   Designed by: {model id}
Read: the `### {letter}` skeleton in specs/{feature_name}/ui-design.md `## Style candidates`, the entries it cites in specs/{feature_name}/inspiration.md (plus every anti-reference), the names and axes lines (only) of the other skeletons, specs/{feature_name}/structure-choice.md and the chosen structure brief and wireframe, specs/{feature_name}/direction-briefs/shared-screens.md.
Output: specs/{feature_name}/direction-briefs/direction-{a|b|c|d|e}.md
Follow the DIRECTION mode rules in your instructions: the layout structure is fixed by the chosen wireframe; make your direction visibly different from the others in palette, type, imagery mode, and depth. Reference shared-screens.md and the wireframe by path; do not copy them into the brief.
```

If only one design model is available (single host model), run 2d once per skeleton on that model.

### Step 3: direction boards

**Each direction is its own pipeline, and the pipelines run in parallel:** build its board (on its own model) → evaluate it → one revision if checks fail → re-check. Start each direction's evaluator the moment _its_ builder finishes; never wait for the other boards. Only the style distinctness check, the advisor, and Gate G2a need all directions.

**Resuming after a pause or crash:** before spawning anything, list the child sessions and the files that already exist (`direction-{x}.md`, `board.html`). Resume an interrupted builder or evaluator by its own session id with a one-paragraph "state on disk" note (what exists, what is missing); never relaunch a direction whose output file is complete, and never run two builders on the same direction.

A board is **one self-contained HTML file** per direction: the chosen structure rendered in that direction's style. At most 4 key screens (those in `shared-screens.md`), default state only, in the product's primary language only (no locale variants), exactly the frames of the frame plan in `shared-screens.md`, inline CSS, **no JavaScript**, with the brief's `Seed tokens` copied verbatim into `:root`. Section order and placement follow the chosen `wireframe.html`; style may change proportions, spacing, radius, and alignment inside blocks. Target 30–50 KB: one build pass plus one craft pass by the builder. It must look like a designed page, not a wireframe in colour: the brief's real fonts are loaded from a single Google Fonts link, and the imagery is drawn with care. It exists to judge look and feel in under a minute, not to click through. Build **one board per direction (the number of design models)** from the briefs, in parallel, **each on its direction's own design model, at medium reasoning effort** (spawn with `model: {model}#medium`, or `#high` for a model that has no medium variant; the model that wrote its brief; the builder draws the imagery and sets the craft, so one builder for every board makes the boards share one hand). Spawn with `model: {that model}`; if the model fails to start or its first file fails checks D1–D3 after one revision, rebuild that board once on the builder's default model and record `Built by: {default model} (fallback; requested {model})` in `direction.md`. Otherwise record `Built by: {model}` there:

```
You are running in AUTONOMOUS mode as part of the Design Team. Do NOT stop for human approval.
BOARD mode. Feature: {feature_name}   Direction: {A | B | C | D | E} — "{direction name}"   Formats: {both|desktop|phone}
Read ONLY: specs/{feature_name}/direction-briefs/direction-{a|b|c|d|e}.md (intent, style spec with seed tokens and visual rules), specs/{feature_name}/direction-briefs/shared-screens.md (key screens with copy), and the chosen wireframe named in specs/{feature_name}/structure-choice.md (layout reference)
Output: prototype/{feature_name}/direction-{a|b|c|d|e}/board.html and direction.md (3 lines: name, mood, what makes it different).
Follow the BOARD mode rules in your instructions.
```

**Regenerating one direction with another model** (the human asks "redo direction B with {model}", or you benchmark models): the brief is the frozen input. Spawn the same `prototype-builder` prompt with the model the human names (an agent variant or `model:` override, depending on the host), `Output: prototype/{feature_name}/direction-{x}/board-{label}.html` so the original stays, then run the board checks on it and show both side by side (`option-compare` with one column per file). The human keeps whichever they prefer; if it is the new one, copy it over `board.html`. Never change the brief between runs. To redo a direction with another _designer_ model instead ("redo B with {model}"), run DIRECTION mode again for that skeleton on the new model with `Output: direction-briefs/direction-{x}-{label}.md`, build its board as `direction-{x}/board-{label}.html`, check it, and show both side by side; update `Design models` if the human keeps the new one.

### Step 4: board checks and Gate G2a

1. For each direction, as soon as its board exists, spawn **one** `prototype-evaluator` in **BOARD mode** for that direction only (round 1; several run at the same time, each writing its own `specs/{feature_name}/prototype-eval/{direction}.md`, which you merge into `prototype-eval.md` (board round)): static checks (no script, key screens present, no external resource other than Google Fonts) and one run of the checker script `.opencode/skills/butler-design/scripts/shoot-board.mjs` (screenshots, console, overflow, font loading; no LLM-written browser scripts), saved under `specs/{feature_name}/prototype-eval/{direction}/`. Any failure → one `prototype-builder` BOARD REVISION for that direction with the exact items, re-check once (still inside that direction's pipeline); still failing → report it on the board and move on.

   **Straggler rule:** when every direction but one has finished its pipeline, wait for the last one at most twice the median build time of the others (at least 6 minutes). Then go on to the distinctness check, the advisor and G2a without it, say plainly at G2a which direction is late and why (builder still running or failed), and add it to the view if it finishes before the human decides. In `auto`, record the late direction as `not scored`.

2. **Style distinctness check** (2 or more directions): spawn `prototype-evaluator` in **DISTINCT mode** with `Scope: style` on the evaluator's default model with every pair of overview screenshots. Layout is fixed by the chosen structure, so it judges colour (hue family and value), type class, imagery mode, and depth, not composition or content, and returns DISTINCT or SIMILAR per pair with one reason; results go in `prototype-eval.md` under `## Distinctness (style)`. A SIMILAR pair is shown to the human at G2a with a one-line warning; in `auto`, run one DIRECTION REVISION on the later direction ("differ from {X} on hue family and imagery mode"), rebuild its board, re-check once, and report what remains.
3. Consult the advisor (checkpoint DONE) with the screenshot paths and this rubric, scored 1–5 per direction, plus a one-line reason each: **Design quality** (hierarchy, spacing, contrast, typographic rhythm), **Originality** (a recognisable point of view, not a template), **Craft** (alignment, consistent radii/shadows/weights, realistic content), **Fit to IA** (the key screens and affordances from Passes 2–3 are recognisable). Subtract for **slop**: purple-on-white gradient cards, identical-looking cards everywhere, generic hero + three feature tiles, placeholder copy, emoji as icons, stock illustration vibes. The advisor names a pick and a runner-up. No advisor → skip, the human judges.
4. Apply the gate protocol for **G2a** (report `gates/g2a.md`; hard checks: every direction has `board.html` + `direction.md`, key screens present, 0 board failures, screenshots exist). In `manual`/`semi`, present:

```
🎨 Direction choice — which look should get the full prototype?

ui-design.md — 6 UX passes, {N} key screens, {K} direction candidates
prototype/{feature_name}/direction-{a..}/board.html — one static page each
   A "{name}" — {mood line}   designed by {model}   inspired by: {reference names}   checks: {ok|n failing}   advisor: {score}/20
   B "{name}" — ...
Advisor pick: {X} — {one-line reason}
Distinctness: {all directions look different | A and C look alike (same palette family and imagery)}
```

With `Views: html`, render first: `html-view` (`option-compare`) → `specs/{feature_name}/views/g2a-directions.html`, one column per direction: the `direction.md` lines, the designer model and lab, its references (names with the Borrow line), the overview screenshot as a data URI with the per-frame crops below, the token strip from its seed tokens (`token-sheet`), the advisor's four scores and reason, a link to `prototype/{feature_name}/direction-{x}/board.html`; pre-select the advisor's pick; export target `prototype-choice.md`. Add the line `📄 Open \`specs/{feature_name}/views/g2a-directions.html\` — compare, pick one, then paste the export here.` under the package, then ask with the question tool: direction A/B/C(/D/E), "mix" (name which parts of which), "more like {reference}" (say which direction), or "none, try again".

**`manual`/`semi`: HARD STOP until the human chooses.** Ingest a pasted export as `prototype-choice.md` (chosen, chosen by, runner-up, why). A question-tool answer: write `prototype-choice.md` yourself. In `auto`, the advisor's pick is recorded (`chosen by: advisor`). "Mix" → spawn one `prototype-builder` BOARD mode with the mix brief as a new direction, re-check, re-present (max 2 passes). "More like {X}" (X = a site, product, or design language, optionally for one direction) → `inspiration-scout` ADD mode for X (`origin: human`, assigned to that direction's cluster, or the closest fit), then `ui-designer` REVISION on that skeleton's references and DIRECTION mode again for that letter on the same model, rebuild its board as the new `board.html` (keep the old one as `board-prev.html`), check it, re-present (counts toward the same max of 2 passes). "None" → spawn `ui-designer` in REVISION mode on `## Style candidates` (the skeletons) with the human's words, re-run step 2d and rebuild all boards, re-present (max 1 pass, then ask the human what they have in mind).

Update `specs/index.md`: status 🟡 In Progress, phase Design. **If the scope is `ideate`, stop here** and tell the human, in plain words, that they can continue with "also design it" (full prototype of the chosen direction) or "also build it" (through to code).

### Step 8: the full prototype

One direction only, the one in `prototype-choice.md`:

```
You are running in AUTONOMOUS mode as part of the Design Team. Do NOT stop for human approval.
FULL mode. Feature: {feature_name}   Direction: {X} — "{direction name}" (chosen at G2a)   Formats: {both|desktop|phone}
Read: specs/{feature_name}/build-prompts.md, design-tokens.md, and prototype/{feature_name}/direction-{x}/board.html (the visual reference you must match)
Output directory: prototype/{feature_name}/direction-{x}/
Output: screens/*.html (one file per screen per state), shared/, index.html. Keep board.html and direction.md in place.
```

## Step 9: Team lead review

Spawn `design-planner` for its Phase 2 (Team Lead Review): "Feature: {feature_name}. Pipeline level: {N}. Review all Design Team deliverables, the chosen board, and the full prototype, and write specs/{feature_name}/design-team-review.md." The planner uses its own review format and verdict logic. At Levels 1–3 the advisor verdict replaces its own review (see its instructions).

- **PASS** → step 10.
- **RESTART** → re-run the named agent in REVISION mode with the feedback, then repeat step 9 (max 2).
- **ESCALATE** → involve the human.

## Step 10: Prototype check loop

Measurable checks, not scores:

```
loop (max 3 rounds):
  1. Spawn prototype-evaluator (FULL mode, with `Formats`) for the direction and round: it writes specs/{feature_name}/prototype-eval.md with pass/fail checks and screenshots
  2. 0 failures → stop
  3. Spawn prototype-builder in REVISION mode with the exact failing items from the report: fix ONLY those, change nothing else
  4. Re-evaluate. Failures decreased → continue. Same or more → stop and report; do not loop again
```

When the checks are done, consult the advisor (checkpoint DONE) for the visual judgment: send the paths of the screenshots in `specs/{feature_name}/prototype-eval/` **and the board screenshot**, and ask for hierarchy, polish, personality, consistency with `ui-design.md` and `design-tokens.md`, and fidelity to the chosen board, naming concrete flaws. Apply its `ADJUST` fixes through one more builder revision and evaluation round if needed. If no advisor is available, leave visual judgment to the human at G2.

## Step 11: Gate G2 — Prototype review

Apply the gate protocol (report `gates/g2.md`). In `manual` and `semi`, present:

```
🖥️ Prototype review — is the full prototype right, or what should change?

design-tasks.md — [N tasks]
ui-design.md — [6 passes + visual spec for direction {X} "{name}"]
design-tokens.md — [N tokens]
build-prompts.md — [N screen prompts]
prototype/{feature_name}/direction-{x}/ — [N screens, M states, checks: {failures} failing]
Team lead review: {PASS/details}

Open the prototype in your browser (run: bun serve prototype/).
```

With `Views: html`, render first: `html-view` (`card-review`) → `specs/{feature_name}/views/g2-prototype.html`, one card per screen: the screenshots at the widths of the review column in the Formats table above from `specs/{feature_name}/prototype-eval/` as data URIs, the states it has, a link to the screen file; keep/change/drop per screen, general note, gate radios; export target `gates/g2.md`. Add the line `📄 Open \`specs/{feature_name}/views/g2-prototype.html\` — review each screen, then paste the export here.` under the package, then ask with the question tool: approve / adjust / switch direction / stop.

**`manual`/`semi`: HARD STOP until the human decides.** Ingest a pasted `## Human review` block into `gates/g2.md`. In `auto`, the advisor judges per the gate protocol. If the scope is `design`, stop here.

- **adjust** → turn `### Changes` / `### Dropped` (or the human's words) into specific items, spawn `prototype-builder` in REVISION mode (or `ui-designer` / `design-system` if the spec is wrong), re-run step 9 if a spec changed, re-render, present again (max 2 passes).
- **switch direction** ("build B instead") → update `prototype-choice.md` (chosen by: human, reversed at G2), then redo steps 5–11 for the new direction.

Update `specs/index.md`: status 🟡 In Progress, phase Design.

## Handoff check H2 (Levels 3–4)

Run it after `design-system`, when the scope includes architecture or implementation, before building the full prototype. Critic: `architect`. Reads: `ui-design.md`, `design-tokens.md` (buildable? detailed enough?). Author who revises: `ui-designer` or `design-system`.

Spawn the critic with: "CRITIQUE mode. Do NOT edit the documents. Feature: {feature_name}. Read: {documents}. Write `specs/{feature_name}/{document}.critique.md` with: Assessment (1–2 sentences); Gaps Found (checklist, each with why it matters); Suggestions; Scores 1–5 for Completeness, Consistency, Clarity, Actionability; Verdict: ACCEPT | REVISE | MAJOR_REVISE."

- `ACCEPT` → continue.
- `REVISE` → spawn the author in REVISION mode with the critique. **Level 3: one round only**, do not re-critique after the revision. **Level 4: check again (max 2 rounds).**
- `MAJOR_REVISE`, or (Level 4) not `ACCEPT` after 2 rounds → in `auto` ask the advisor; if it answers `STOP`, ask the human. In `manual`/`semi`, ask the human.
