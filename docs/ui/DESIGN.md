# Alta UI: the component library of the chart standard

Status: built, version 0.x, not published. Catalogue: `COMPONENTS.md`. Designed here and not built: `@altasystem/ui-react`,
the command `alta ui` with its `registry.json` and `custom-elements.json` (§4.6), and `alta-repair-grants` with
`flows/repairs.ts`. Bound to `alta.chart/0.2` (`docs/standards/alta-chart-0.2.md`). First consumer: the game's right-side quest rail.

## 0. In one page

| Choice | Decision |
|---|---|
| Packages | `@altasystem/ui-core` (headless: pure state machines + `AltaClient`), `@altasystem/ui` (Custom Elements + CSS), later `@altasystem/ui-react` (generated wrappers). Scope `@altasystem`, like the existing `@altasystem/sdk` (not `@alta/…`: one scope on npm). |
| Where | `packages/ui-core/`, `packages/ui/`, next to `packages/sdk/`. `core/` does not move: both packages import it by path and bundle it, exactly as `packages/sdk/build.mjs` does today. |
| Rendering | Custom Elements, **light DOM**, no framework, no runtime dependency. Styling contract = `data-part` + `data-state` attributes + CSS custom properties. One exception: `<alta-secret-field>` keeps its `<input>` in a **closed shadow root**, styled through `::part()`. |
| Theming | One token file (`--aui-*`), two shipped themes (`galaxy`, `alta`), all library CSS inside `@layer aui` so any utility class or plain CSS wins without `!important`. Tailwind v4 theme file + v3 preset. Unstyled mode = do not import the CSS. `alta ui add <component>` (not built) copies the view source, never the logic or the secret primitive. |
| Motion | One spec, tokens only, driven by `data-state` changes in CSS. Logic never waits for an animation. `prefers-reduced-motion` and `data-motion="off"` remove movement. |
| Words | English and French built in ("tu" by default, addressing nobody with `register: "impersonal"`), neutral words (`words: "neutral"` outside the game), every string overridable by key. |
| Secrets | `SecretField` enforces AGENTS.md §2 by construction: no value getter, no event carries the value, the value is handed only to `AltaClient` through a module-private channel, cleared at once. |
| Transport | `AltaClient` over the existing routes (`/api/runs/*`, `/api/game`, `/api/save`, later `/api/charts/*`), same token header, injectable `fetch`, a `FakeAltaClient` for tests and the docs' live examples. |
| Version | `0.x` of both packages, always the same version = `alta.chart/0.2`. A contract test fails when a closed list of `core/` and a component's state list differ. |

## 1. What was checked in the code

The repository as it was before the library was written: the flows of `client/quests/` named here have since moved to it.

- The client is vanilla TypeScript + Vite, no framework (`client/main.ts`, `client/app/dom.ts` `el()`), a full-viewport
  canvas (`canvas#world`) and DOM overlays (`#guide`, `#panel` in `client/index.html`).
- Today's flows live in `client/quests/`: `run.ts` (1135 lines: the plan → agreement → run → proof machine as
  `StepRun.phase: "card" | "running" | "after" | "error"`, the poll loop, the sign-in live panel, undo, jobs,
  Terminal windows), `inputs.ts` (the form of `Step.inputs`, the secret field, `agreement()`), `choices.ts` (radio
  cards, greyed with reason, roving focus), `steps.ts` (`stepRow`), `card.ts` (`seal`, `statusIcon`). Logic, DOM and
  state are mixed in the same functions: this is what the library separates.
- Pure logic already exists in `core/` and is reused as is: `core/runs/signin.ts`, `card.ts`, `inputs.ts`,
  `executors.ts`, `core/platform/resources.ts`, `core/quests/standard.ts`.
- Server routes (`server/routes/index.mjs`, `runs.mjs`): `GET /api/runs`, `POST /api/runs/plan|run|direct|input|
  cancel|undo`, `GET /api/runs/waiting`, `POST /api/runs/waiting/show`, `GET /api/runs/:id`, `GET /api/game`,
  `GET|POST /api/save`, `GET /api/world`. Token in the header `X-Alta-Token` (`client/app/api.ts`, kept in
  `sessionStorage["alta.token"]`), exact Host and Origin (`server/http.mjs`). Run states: `running | ok | failed |
  cancelled`. Secrets travel only in the body of `/api/runs/run` and `/api/runs/secrets/check` (`secrets`) and `/api/runs/input`
  (`code`).
- CSP of the server: `script-src 'self'; style-src 'self' 'unsafe-inline'`. No remote script, no `eval`: the library
  ships plain ES modules and CSS files, no CSS-in-JS runtime, no constructed code.
- CSS today: variables on `:root` (`--bg`, `--panel`, `--ink`, `--accent`, `--ok`, `--warn`, `--bad`, `--q-radius`,
  `--q-glow`…, `client/styles/base.css`), re-dressed by each universe's `skin.css` (`universes/claw`,
  `ember`, `space`). The docs site has its own tokens named `--alta-*` (`docs-site/.vitepress/theme/tokens.css`):
  the library must not use that prefix.
- Motion today: `.bar i { transition: width .6s }`, `tickDraw .24s`, a 260 ms pause after a choice,
  `reducedMotion()` in `client/fx.ts`. The motion spec keeps these values.
- Packages: `packages/sdk` is built by a script with Vite's library mode, `core/` bundled in.
- Tests: vitest (node, no DOM library installed), Playwright with two servers on 8799/8798.

## 2. Packages

The layout as designed; `ls packages/ui-core/src/flows packages/ui/src/elements` shows the files there are now.

```
packages/
  ui-core/                      @altasystem/ui-core    headless, no DOM
    src/
      model.ts                  view types every machine reads (below)
      machine.ts                the tiny machine runtime (reducer + effects), ~80 lines
      flows/run.ts              plan → agreement → run → proof (+ install-first, undo, job, window)
      flows/signin.ts           the five kinds over the run flow
      flows/choice.ts           choices, resource gate, roving index
      flows/values.ts           the values form (kinds, problems, prefill)
      flows/repairs.ts          grants: tick, untick, pause, void
      flows/chain.ts            a quest as a step chain (which step is current, folded, locked)
      flows/rail.ts             rail size modes and widths
      client.ts                 AltaClient, Transport, errors
      secret.ts                 the private hand-over of a secret (section 7)
      strings/en.ts fr.ts       every sentence, by key
      motion.ts                 the motion tokens as numbers (for JS that must know a duration)
      testing/fake-client.ts    FakeAltaClient + scripted scenarios
      index.ts
  ui/                           @altasystem/ui         Custom Elements + CSS
    src/
      elements/<name>.ts        one file per element (view only: reads a machine, writes DOM)
      base.ts                   AltaElement: props, render scheduling, parts, classes, strings, events
      manifest.ts               one entry per component: tag, attributes, states, events, parts, files
      register.ts               customElements.define for all (one by one: `define`, exported by the package)
    styles/
      tokens.css                the token names and their neutral defaults
      base.css                  structure and states, `@layer aui`, only tokens
      motion.css                keyframes and transitions, only tokens
      themes/galaxy.css         the game's look
      themes/alta.css           the Alta System look
      tailwind.css              Tailwind v4: `@theme inline` + `@custom-variant`
    tailwind-preset.cjs         Tailwind v3
    registry.json               generated from manifest.ts, read by `alta ui add`
    custom-elements.json        generated, for editors
    harness/                    the test and screenshot page (not published)
  ui-react/                     later: generated from manifest.ts
```

### 2.1 What is imported from `core/` (nothing moves, nothing is copied)

| From | Used by | Names |
|---|---|---|
| `core/runs/card.ts` | run, signin, PlanCard, RunProgress | `PlanCard`, `CardItem`, `SigninLive`, `cardText`, `cardItems`, `reportLine`, `failReasons`, `knownReason`, `knownActivity`, `RunReport`, `LineMark` |
| `core/runs/signin.ts` | signin | `SIGNIN_FLOWS`, `LINK_FLOWS`, `FLOW_NEEDS`, `signinTool`, `defaultFlow`, `isAllowedLink` (the page checks the link again before it draws an anchor), `splitHosts` |
| `core/runs/inputs.ts` | values, SecretField | `INPUT_KINDS`, `Input`, `PlainInput`, `SecretInput`, `inputProblems`, `prefill`, `looksSecret`, `safePattern`, `NOT_PROBLEM`, `TEXT_MAX`, `SECRET_MAX`, `EMAIL_MAX` |
| `core/platform/resources.ts` | choice (ResourceGate), PlanCard cost | `Resources`, `Short`, `MachineSide`, `missing`, `mergeResources`, `shortText` |
| `core/platform/platform.ts` | choice, signin | `Host`, `OS`, `Need` |
| `core/quests/standard.ts` | chain, choice | `QuestView`, `StepView`, `Choice`, `choicesFor`, the step status helpers |
| `core/runs/executors.ts` | run | `executorInfo` (types only: `secret.via`, `progress`, `job`, `undo`) |
| `core/charts/*` | values, conditions, repairs, chain | `Value`, `Condition`, `CONDITION_STATES`, `REASONS`, `toCondition`, `REPAIR_KINDS`, `chartToQuests`, `widens` |

`ui-core/src/model.ts` re-exports the core's conditions and reasons. It declares the other chart shapes the machines read
(`ValueSpec`, `RepairView`, …) as structural types written from the spec.

### 2.2 What moves out of `client/` into `ui-core` (logic only)

| Before | Became |
|---|---|
| `client/quests/run.ts`: `StepRun`, `Plan`, `RunView`, `Flow`, the phase changes (`plan`, `agree`, poll, `after`, `error`, install-first, undo, job, Terminal window, `secretsComing`, `proofLate`) | `flows/run.ts`: `runMachine` |
| `client/quests/run.ts` lines ~520–610: the sign-in live panel key and its phases | `flows/signin.ts`: `signinMachine` |
| `client/quests/inputs.ts`: `startValues`, `planValues`, `say`, `fieldError`, `agreement` | `flows/values.ts` (`say` returns a string key, not a sentence) and `client.ts` (`agree`) |
| `client/quests/choices.ts`: order (recommended first), picked/dim, roving index, the 260 ms pick delay | `flows/choice.ts` |
| `client/quests/steps.ts`, `card.ts`: which step is current / folded / next, the seal and the status mark | `flows/chain.ts` |
| `client/app/api.ts`: `call` with the token | `client.ts`: `AltaClient` (the game keeps `api.ts` for its other calls and builds the client from the same token) |

The DOM code of those files was rewritten as elements in `packages/ui`, and the old files are deleted.

### 2.3 The machine runtime

No state-machine dependency (the repository has no runtime dependency and keeps it so). One shape for every flow:

```ts
interface Machine<S extends { state: string }, E, X> {
  initial(input): S
  reduce(s: S, e: E): { s: S; fx?: X[] }      // pure, total: an event that does not apply returns s unchanged
}
function run<S, E, X>(m: Machine<S, E, X>, input, perform: (fx: X, send: (e: E) => void) => void): Store<S, E>
interface Store<S, E> { get(): S; send(e: E): void; subscribe(fn: (s: S) => void): () => void; stop(): void }
```

- `reduce` is pure: unit tests are tables of `(state, event) → (state, effects)` with no clock and no network.
- Effects are data (`{ type: "plan", … }`, `{ type: "poll", id, afterMs }`, `{ type: "focus", part }`). The effect
  runner is the only code that touches `AltaClient` and timers; it is injected, so a test gives a fake.
- `S.state` is always one word of that flow's **closed list**; the element copies it to `data-state`.
- Every store has `stop()`: an element stops its machine in `disconnectedCallback` (polls end, secrets cleared).

### 2.4 Build and publish

- `packages/ui-core/build.mjs` and `packages/ui/build.mjs`, copies of the SDK's script: Vite library mode, ES
  modules, `core/` bundled, `tsc` for declarations. `ui` keeps `@altasystem/ui-core` external (peer dependency) so
  a page never loads two copies of the machines. CSS files are copied as they are (no preprocessor).
- `sideEffects`: `ui-core` false. `ui`: only `register.js` and `*.css`.
- The game does not use the built packages: `client/` imports `packages/ui/src` by path, as it imports `core/`.
  One source, one type check (`npx tsc --noEmit` at the root covers the packages; add them to `tsconfig.json`
  `include`).
- Size: no budget is checked. The build prints each file's size, gzipped too.

### 2.5 Versioning with the chart standard

- `@altasystem/ui-core` exports `CHART_SCHEMA = "alta.chart/0.2"`. Package `0.MINOR.x` follows the standard's
  `0.MINOR`. A new chart field that needs a new state, part or component is a minor of both.
- Closed lists are never retyped by hand in a component: they are imported (`SIGNIN_FLOWS`, `INPUT_KINDS`,
  `CONDITION_STATES`, `REPAIR_KINDS`). Where a component adds presentation states of its own, `manifest.ts`
  lists them and `tests/ui-contract.test.ts` checks: every core value has a rendering, every string key exists in
  `en` and `fr`, every state named in the CSS exists in the manifest.
- Breaking the styling contract (a `data-part` name, a token name, an event name) is a major. The manifest is the
  public API; `custom-elements.json` and the docs reference are generated from it.

## 3. Rendering layer: Custom Elements, light DOM

### 3.1 Why Custom Elements

The game has no framework and should not get one to draw a panel. A custom element is a browser primitive: the
vanilla game writes `<alta-quest-rail>`, a React, Vue or Svelte app writes the same tag, the VitePress docs render
live examples with no adapter. No virtual DOM is shipped: each element patches its own small tree (the pattern
`run.ts` already uses: nodes are kept, text and attributes are patched, so focus and typing survive a redraw).

### 3.2 Why light DOM (and not shadow DOM + `::part`)

| Need | Light DOM | Shadow DOM + `::part` |
|---|---|---|
| Tailwind utilities on inner nodes | work (classes reach the nodes; `data-[state=…]:` variants work) | do not cross the boundary; only `::part()` with arbitrary variants, no nested states |
| The game's universes (`skin.css` restyles `.cardChoice`, `.seal`…) | keep working with selectors | every universe would have to be rewritten with parts |
| `alta ui add` (copy and edit the markup) | natural | pointless: the style is locked inside |
| `aria-describedby`, `<label for>`, focus order across components | plain ids | broken across roots |
| Leaking page CSS into the component | possible | prevented |

The last line is the only loss, and `@layer aui` + `data-part` selectors of low specificity (`:where()`) handle it:
the library never styles by tag name or by a class a page might own. Decision: **light DOM**.

The styling contract in light DOM:

- every element sets `data-aui="<component>"` on itself and `data-part="<part>"` on each inner node of the public
  anatomy (names in `COMPONENTS.md`); CSS targets `:where([data-aui="plan-card"]) :where([data-part="action"])`;
- state is `data-state` on the host, plus a few orthogonal attributes (`data-kind`, `data-wait`, `data-size`,
  `data-condition`, `data-disabled`, `data-busy`), each a closed list;
- "slots" are named children: `<template data-slot="footer">` or any child with `data-slot="…"` is moved to the
  matching place at first render and kept across redraws. Unknown children are left where they are, after the
  component's own tree (so a wrapper can add anything).

### 3.3 The one exception: `<alta-secret-field>`

Its `<input type="password">` lives in a **closed shadow root**. Reasons: the value cannot be reached by
`document.querySelectorAll("input")`, `FormData`, a form library, a session-replay or analytics script that walks
the page, or another component by mistake; and a page's CSS cannot overlay or restyle it into something else. It is
styled with tokens (they inherit through the boundary) and `::part(input)`, `::part(label)`, `::part(hint)`,
`::part(error)`, `::part(reveal)`. With Tailwind: `[&::part(input)]:rounded-none`. Section 7 lists the guarantees.

### 3.4 The base class

`AltaElement` (about 150 lines) gives every element:

- typed properties reflected to attributes for strings, numbers and booleans; rich data (a `PlanCard`, a `Choice[]`)
  is a property only;
- `client` (an `AltaClient`), `lang`, `strings`, `classes`, `host` (the machine's `Host`) resolved from the element,
  else from the nearest `<alta-provider>` ancestor, else from `configure()` (the page-wide default);
- one render per microtask, patching kept nodes; `data-state` is written before the paint;
- events: `CustomEvent`, bubbling, composed, named `alta-<verb>` (`alta-agree`, `alta-done`, `alta-pick`), `detail`
  typed in the manifest, **never a secret**; cancelable where the page may veto (`alta-agree`, `alta-open-link`);
- `disconnectedCallback` stops the machine, clears timers and secrets.

Controlled or self-driving: every flow element works in two ways. Give it a `client` and a target (`quest` + `step`,
or `executor` + `args`) and it runs the whole flow itself. Or give it a `store` (a machine the page created) and it
only draws: this is how the rail shares one run between the step row and the world's HUD.

### 3.5 React later

`@altasystem/ui-react` is generated from `manifest.ts`: one `forwardRef` component per element that sets properties,
maps `onAgree` to `alta-agree`, and passes `className`. React 19 already sets properties on custom elements, so the
package is typing and ergonomics only. Not in this plan's must-haves.

## 4. Theming

### 4.1 Tokens

One file, `styles/tokens.css`, prefix `--aui-` (not `--alta-`, taken by the docs site). Three levels; a developer
normally touches only the first two.

```
reference   --aui-color-ink, -ink-soft, -muted, -surface, -surface-2, -raised, -line, -line-strong,
            -accent, -accent-ink, -ok, -warn, -bad, -info, -focus
            --aui-font-body, -font-display, -font-mono, --aui-text-xs … -xl, --aui-leading, --aui-weight-normal|strong
            --aui-space-1 … -8 (4 px grid), --aui-radius-none|sm|md|lg|pill, --aui-border, --aui-shadow-1|2, --aui-glow
semantic    --aui-condition-<state>   (unknown, unsupported, blocked, needs-input, planned, running, ready,
                                       drifted, repairing, failed)   one colour per chart condition
            --aui-action-bg|ink|line (primary), --aui-action-quiet-*, --aui-field-bg|ink|line|radius,
            --aui-card-bg|line|radius|shadow, --aui-step-mark-size|radius, --aui-rail-bg|line|width|width-wide
component   only where a universe already needs it: --aui-seal-*, --aui-choice-radius, --aui-bubble-radius
motion      --aui-dur-*, --aui-ease-*   (section 5)
```

### 4.2 The two shipped themes

| | `galaxy` | `alta` |
|---|---|---|
| Selector | `[data-aui-theme="galaxy"]` | `[data-aui-theme="alta"]` |
| Surfaces | dark, translucent panels, blur, glow | black / white / cream paper, hairlines, no glow, no blur |
| Corners | `--aui-radius-md: var(--q-step-radius, 14px)`, cards `var(--q-radius, 18px)` | every radius `0` |
| Type | the universe's `--body` / `--display` | Hanken Grotesk (body), Newsreader (display); the fonts are named, not bundled |
| Step mark | filled / outlined square (the approved rail mock), radius from the universe | sharp square |
| Motion | full spec, a small overshoot on success | same durations, no overshoot, no glow pulse |
| Light and dark | dark only | `data-aui-scheme`, `"light"` or `"dark"`, default follows `prefers-color-scheme` |

`galaxy` is written as **aliases to the game's existing variables** with fallbacks:
`--aui-color-accent: var(--accent, #f80); --aui-color-surface: var(--panel, #111); --aui-condition-ready: var(--q-proof, var(--ok, #6c6)); …`
So the three universes keep dressing the components through `skin.css` with no change, and the theme also works
outside the game. `alta` takes its values from the Alta System design system (`~/alta_system/alta-os/engine`, read
only: values are copied into `themes/alta.css` with the source file and date in a comment).

### 4.3 How a developer changes the look: four levels

1. **Tokens.** `:root { --aui-color-accent: #6d28d9; --aui-radius-md: 4px; }` or a whole theme file. Covers colours,
   type, spacing, corners, motion. Most projects stop here.
2. **Parts and states, in CSS or Tailwind.** Everything is reachable:
   ```css
   [data-aui="run-progress"][data-state="failed"] [data-part="line"] { font-weight: 600; }
   ```
   ```html
   <alta-plan-card class="data-[state=planned]:ring-2 [&_[data-part=action]]:rounded-none aui-running:opacity-80">
   ```
3. **Classes per part**, for utility-first projects that do not want selectors: a `classes` property (or
   `configure({ classes })` for the whole page). The classes are added to the part's node on every render.
   ```js
   configure({ classes: { "plan-card": { root: "border border-black bg-white" }, agreement: { action: "bg-black text-white px-4 py-2" } } })
   ```
4. **Own the markup.** `alta ui add plan-card` copies the element's view file and its CSS into the project
   (section 4.6). The copy imports its machine from `@altasystem/ui-core`: the developer changes how it looks and
   what it is made of, the flow and its safety rules stay those of the standard.

Slots (named children) sit between 2 and 4: replace the footer, the empty state or an icon without copying.

### 4.4 Layers and unstyled mode

- All library CSS is in `@layer aui.tokens, aui.base, aui.motion, aui.theme`. Anything not in a layer (a project's
  own CSS) wins over it, and Tailwind's `utilities` layer wins when the layer order is declared as the shipped
  `tailwind.css` does: `@layer aui, theme, base, components, utilities;`.
- Selectors use `:where()`: specificity 0, so one class is enough to override.
- **Unstyled** = import `@altasystem/ui` and no CSS file. Elements still render their anatomy, states, focus
  handling and ARIA; nothing is positioned or coloured. The two things that are behaviour and not look stay in JS:
  the rail's width (an inline custom property `--aui-rail-w` the developer may ignore) and `hidden` on closed parts.
- Imports: `@altasystem/ui/styles.css` (tokens + base + motion), then one theme, or neither.

### 4.5 Tailwind

- v4 (CSS-first): `@import "@altasystem/ui/tailwind.css";` It declares the layer order, maps tokens with
  `@theme inline` (`--color-aui-accent: var(--aui-color-accent)` → `bg-aui-accent`, `text-aui-ink`,
  `rounded-aui-md`, `duration-aui-base`, `ease-aui-enter`, `font-aui-display`) and adds variants:
  `@custom-variant aui-running (&[data-state="running"], [data-state="running"] &);` for every state of the closed
  lists, `aui-part-<name>` (`& [data-part="<name>"]`), `aui-condition-<state>`.
- v3: `presets: [require("@altasystem/ui/tailwind-preset.cjs")]`, the same names through `theme.extend` and a plugin
  for the variants.
- Both files are **generated** from `tokens.css` and `manifest.ts` (`packages/ui/build.mjs`), so a state or a token
  cannot exist without its Tailwind name.

### 4.6 `alta ui add` (the shadcn way)

Not built: `alta` has no `ui` command, and neither `registry.json` nor `custom-elements.json` is generated.

```
alta ui list                         the components, with what each one needs
alta ui add plan-card run-progress   copies into <project>/src/alta-ui/ (or the folder of alta-ui.json)
alta ui add quest-rail --css-only    only the CSS of a component (to restyle from the real one)
alta ui diff plan-card               what changed upstream since the copy (the copy keeps the version it came from)
```

- Source of truth: `packages/ui/registry.json` (generated): per component its files, the components it uses, the
  string keys it reads. The command lives in `tools/cli/src/ui.ts`; it copies files, rewrites the relative imports
  to `@altasystem/ui-core` and `@altasystem/ui/base`, and writes a header with the version.
- What is **not** copied: the machines, `AltaClient`, and the secret primitive. A copied `secret-field` is a thin
  wrapper around the package's own `<alta-secret-field>`: a project restyles it, it cannot weaken it by accident.
- A copied component is registered under the same tag by the project (`defineAlta("alta-plan-card", MyPlanCard)`),
  so it replaces the shipped one everywhere, the rail included.

## 5. Motion

One spec, in `styles/motion.css` (CSS) and `ui-core/src/motion.ts` (the same numbers, for the rare JS that must
know one). Movement always follows a `data-state` change; the machine never waits for it.

| Token | Value | Use |
|---|---|---|
| `--aui-dur-instant` | 80 ms | press feedback, focus ring |
| `--aui-dur-fast` | 140 ms | hover, small colour changes, a tag appearing |
| `--aui-dur-base` | 220 ms | a part entering or leaving, a step folding |
| `--aui-dur-mark` | 240 ms | the tick or the square of a step drawing itself (today's `tickDraw`) |
| `--aui-dur-pick` | 260 ms | the pause after a choice, before the flow moves on (today's value) |
| `--aui-dur-slow` | 360 ms | the rail changing size, the sheet moving, the toast |
| `--aui-dur-progress` | 600 ms | a progress bar reaching a new value (today's `.bar i`) |
| `--aui-ease-standard` | `cubic-bezier(.2, 0, 0, 1)` | size and position changes |
| `--aui-ease-enter` | `cubic-bezier(0, 0, 0, 1)` | things arriving |
| `--aui-ease-exit` | `cubic-bezier(.3, 0, 1, 1)` | things leaving |
| `--aui-ease-emphasis` | `cubic-bezier(.34, 1.56, .64, 1)` (galaxy), `standard` (alta) | success only |

Patterns (each one a named block in `motion.css`):

- **Enter**: opacity 0 → 1 and 8 px up, `base` / `enter`. **Exit**: opacity → 0, 4 px down, `fast` / `exit`. An
  element that must animate out is kept with `data-exit` until `animationend`, or 400 ms at most, then removed.
- **Fold / unfold** of a step: `grid-template-rows: 0fr → 1fr`, `base` / `standard`; content fades in 60 ms later.
- **Progress, known**: width, `progress` / `standard`, never backwards (a lower value is ignored until the run
  ends). **Unknown**: a 1.6 s sweep, linear, on the bar only. At 100 % the bar holds `fast`, then gives way to the
  proof line.
- **Waiting on a person** (a code to type, a link to open): no spinner. The mark pulses opacity 1 → .55, 1.8 s.
- **Success**: the step mark fills (`mark`, `emphasis`), the seal appears (`fast`), then the chain moves the current
  step (`base`). In sequence by CSS delays, total under 700 ms. The achievement toast enters after it.
- **Failure**: no shake. The mark turns to the failed colour (`fast`), the FAIL line enters as any part.
- **Greyed choice**: no movement at all; the reason is text.
- **Rail**: width `slow` / `standard` between sizes; none while dragging. Sheet on a phone: transform, `slow`.

Reduced motion (`@media (prefers-reduced-motion: reduce)`, or `data-motion="off"` on any ancestor, which the game
sets from its own setting): every duration token becomes `0ms` except opacity fades, capped at `instant`; no
translate, no scale, no sweep (the unknown progress shows a static striped bar and the words), no pulse, the pick
pause is 0, scrolling is not smooth. Nothing is conveyed by motion alone: every state also changes text and a mark.
Tested: Playwright with `reducedMotion: "reduce"` asserts computed `animation-name: none` and takes the shots.

## 6. Accessibility and languages

### 6.1 Accessibility (the rules every component follows; specifics in `COMPONENTS.md`)

- Target: WCAG 2.2 AA. Contrast is a test: each theme's token pairs (ink on surface, action ink on action, each
  condition colour on surface, the greyed text) are computed in `tests/ui-contrast.test.ts`: 4.5:1 for text, 3:1
  for marks and focus. Greyed is never done by opacity (today's rule in `quest.css` is kept).
- State is never colour alone: a mark shape and a word accompany every condition.
- Keyboard: everything a pointer does. One tab stop per composite (radio group, step chain, size control), arrows
  inside. A visible focus ring from `--aui-color-focus`, 2 px, offset 2 px, never removed.
- Focus on a state change: if focus was inside the component, it moves to the new primary action (or the new
  field); otherwise it is left alone. Never to the top of the page, never stolen from the world.
- Announcements: one polite live region per flow (`role="status"`), written at most once per second and only when
  the sentence changes (progress says "Downloading, 40 %" at 10 % steps). A failure is `role="alert"`. Secrets and
  codes typed by the person are never announced back.
- A greyed choice is `aria-disabled="true"` and stays focusable, with its reason in `aria-describedby`.
- Timeouts (a link that expires): the remaining time is said in words, with "Start again" when it ends.
- Target size 24 × 24 px at least, 44 px on touch. Text can be zoomed to 200 % and the rail reflows (at 320 CSS px
  it becomes the sheet).
- `forced-colors: active`: marks use `currentColor` and borders, no background-only meaning.
- Checked by the ARIA and keyboard assertions of the component tests (`tests/ui/`). No automatic audit (axe) runs.

### 6.2 Languages

- English and French ship in `ui-core/src/strings/`; French uses "tu" by default (the game's register);
  every other interface sets the impersonal register below. Keys are flat and stable:
  `signin.link.open`, `run.agree`, `choice.recommended`, `condition.state.Drifted`, `condition.reason.ResourcesShort`. The texts
  of conditions and reasons are read from `content/copy` (where the chart standard puts them) at build time, not
  written twice.
- Neutral words only (no universe word): the strings file is added to what `tests/purity.test.ts` reads.
- Language: the element's own `lang`, else the nearest `[lang]` ancestor, else `configure({ lang })`, else
  `document.documentElement.lang`, else `en`. An unknown language falls back to English key by key.
- Override: `configure({ strings: { fr: { "run.agree": "C'est parti" } } })`, or the `strings` property of one
  element. A new language is one object; a missing key falls back to English and is reported once in the console.
- Chart texts (`Text { en, fr }`) go through `cardText()`. Variables use `{name}`; plurals and numbers use
  `Intl.PluralRules` and `Intl.NumberFormat` (sizes: "16 GB" / "16 Go" come from `shortText()` unchanged).
- The game plugs its own `T()` in (`configure({ t })`): a universe's `copy` may then rename things as it does today.
- A style chooses among the shipped words (`ui-core/src/strings/variants.ts`), for an interface that is not the game:
  `register: "impersonal"` addresses nobody, in English and French: no "you", "tu" or "vous", no "I", French
  instructions in the infinitive (default `informal`: "tu"), `words: "neutral"` never names a quest, a
  world or the game (default `game`). Set by `configure({ register, words })`, by the `register` and `words`
  attributes of `<alta-provider>`, or headless by `configureStrings({ style })` and the fifth argument of `t()`. Each
  variant table holds only the sentences that change; a page's own `strings` still come first. Checked by
  `tests/ui-strings.test.ts` (every sentence that addresses the person has its impersonal one, no game word in the neutral tables).
- Text direction: logical properties everywhere (`inline-start`, `margin-inline`), so right-to-left is possible later;
  the rail sits at `inline-end`.

## 7. Security: the secret field

AGENTS.md §2, turned into properties of `<alta-secret-field>` and of the client. Used for the `secret` sign-in, the
code of `link-code`, a secret argument of an executor (`telegram_token`, `key`…), and nothing else.

| Guarantee | How it is built |
|---|---|
| A password field | the input is created by the component: `type="password"`. A "show" button switches to `text` only while held or for 10 s, off by default (`reveal` attribute), never for a `link-code` code on a shared screen setting |
| Not remembered | `autocomplete="off"` (and `new-password` is not used: nothing should be offered or saved), `autocapitalize="off"`, `autocorrect="off"`, `spellcheck="false"`, no `name`, no `id` reachable from the page, `data-1p-ignore`, `data-lpignore`, `data-form-type="other"`; never inside a `<form>` with an action (`form-action 'none'` is also the server's CSP) |
| Never prefilled | there is no `value` attribute or property setter; `prefill()` is never called for kind `secret` (as today) |
| Not readable by the page | closed shadow root; the element has **no `value` getter**; `input`/`change` events are stopped at the boundary and re-emitted as `alta-secret-change` with `{ filled: boolean, lengthOk: boolean }` only |
| Reaches only the owner's server | the value leaves through one module-private function (`takeSecret`, a `WeakMap` in `ui-core/secret.ts`, not exported from the package). Only `AltaClient.agree()` and `AltaClient.sendInput()` call it; `AltaClient.checkSecrets()` reads through its twin `copySecret`, which leaves the field filled. They accept **elements**, not strings: `client.agree(planId, { secretsFrom: { token: fieldEl } })` |
| Only in a body, once | the client puts it in the JSON body of `POST /api/runs/run` (`secrets`), `/api/runs/secrets/check` (`secrets`, asked to the service before the agreement) or `/api/runs/input` (`code`); never in a URL, a header, a plan (`/api/runs/plan` with `secrets` is refused by the server and never built by the client) |
| Only same origin, only safe transport | the client refuses to send a secret unless the request's origin is the page's own and the page is `https:` or loopback (`localhost`, `127.0.0.1`, `[::1]`); error `secret-origin`, nothing sent |
| Cleared after submit | a check leaves it for the agreement; the agreement and a code are taken and cleared in the same tick, before the request is awaited; also cleared on `disconnectedCallback`, on cancel, on `pagehide`, and after 10 minutes untouched |
| Never logged, saved or echoed | the machines' states and events have no field that can hold it (types: the secret never enters a reducer); errors thrown by the client are built from the status and the server's `error` word, never from the request; the component never renders the value or its length; nothing is written to `localStorage`, `sessionStorage`, the save or the URL |
| Not pasted elsewhere | `copy` and `cut` are prevented on the field; drag is disabled |
| An older server | answer 400 "secrets are not in this version" → state `unavailable`, the field is cleared, the tool's own login is offered (today's `secretsComing`) |
| The alternative stays | when the executor's `secret.via` includes `tool` or `terminal`, the flow shows "Use the tool's own login instead" |

What it cannot do, said plainly in the docs: it does not protect against a hostile script running in the same page
(the page is the owner's own, under a CSP of `script-src 'self'`), and an injected `fetch` (the test seam) sees the
body. That is why the seam is a constructor argument and never a global.

Tests:

- **Unit** (`tests/ui-secret.test.ts`): the reducers' types and a runtime scan: after a full scripted run with the
  secret `S3CR3T-…`, `JSON.stringify` of every state, every effect, every event detail and every thrown error does
  not contain it; the fake transport saw it exactly once, in the body of the right route.
- **Browser** (`tests/ui/secret.spec.ts`): the attributes above are present; `el.value` is `undefined`;
  `document.querySelector("input")` finds nothing; `page.content()` and the accessibility tree never contain the
  value; the URL, `localStorage`, `sessionStorage` and the console are clean; the network log shows one request with
  it, a POST to the same origin; the field is empty after submit, after cancel, and after the element is removed;
  a client built for another origin throws `secret-origin` and sends nothing.
- **Server side stays tested** where it is (`tests/secrets.test.ts`, `signin-cli.test.ts`): the library adds no route.
- **Repository rule**: a test greps `packages/ui*/src` for `type = "password"` / `type="password"`: only
  `secret-field.ts` may contain it. Any other component that needs a secret composes the field.

## 8. Transport: `AltaClient`

```ts
interface Transport { (path: string, init: { method: "GET" | "POST"; body?: string }): Promise<{ status: number; json: unknown }> }

createAltaClient({ baseUrl?: string /* default "" = same origin */, token?: string | (() => string), fetch?: typeof fetch }): AltaClient

interface AltaClient {
  executors(): Promise<ExecutorRow[]>                                        GET  /api/runs
  plan(t: { quest; step; values } | { executor; args }): Promise<Plan>       POST /api/runs/plan
  agree(planId, o: { executor; way?; secretsFrom? }): Promise<RunView>       POST /api/runs/run       { planId, agree: true, executor, secrets?, way? }
  checkSecrets(t, secretsFrom): Promise<Record<string, SecretChecked>>       POST /api/runs/secrets/check { executor, args, secrets }: nothing changes, the fields stay filled
  direct(t): Promise<RunView>                                                POST /api/runs/direct
  run(id): Promise<RunView>                                                  GET  /api/runs/:id       (polled: 1 s while running, 3 s while a job or a window goes, paused when the tab is hidden)
  sendInput(id, o: { codeFrom: SecretFieldHandle }): Promise<…>              POST /api/runs/input
  cancel(id), undo(id)                                                       POST /api/runs/cancel | undo
  waiting(), showWaiting()                                                   GET  /api/runs/waiting, POST /api/runs/waiting/show
  game(fresh?), save(), changeSave(changes), world()                         GET  /api/game, GET /api/save, POST /api/save/changes, GET /api/world
  // charts (server/routes/charts.mjs): chartConsent, chartAnswer, chartChangePlan, chartChange, chartInstall, chartUpdatePlan,
  // chartUpdate, chartHistory, chartRemove, … (packages/ui-core/src/client.ts lists them all)
}
```

- The header is `X-Alta-Token`, `Content-Type: application/json`, as `client/app/api.ts` does. In a hosted world
  the gateway signs the session and no token is needed: `token` is optional.
- Errors are one class, `AltaError { status, code, problems? }`, where `code` is the server's `error` word. The
  machines map known codes to states (`409` a run is already going → `queued`, `404 not in this version` →
  `unavailable`, `403 turned off` → `off`), never to raw text.
- One client per page is normal; elements find it through `<alta-provider>` or `configure({ client })`.
- `@altasystem/ui-core/testing`: `createFakeClient(scenario)` answers from a script (`plan → run running 0 % →
  40 % → ok → proof pass`, a link-code sign-in, a failure with FAIL lines, a job lost at restart, a greyed machine).
  The same scenarios drive the unit tests, the Playwright harness and the docs' live examples: an example in the
  docs never talks to a server.
- The library adds **no route and no executor**. Anything it shows is something the server already answers.

## 9. Tests (what "green" means for this library)

| Layer | Tool | What |
|---|---|---|
| Machines | vitest (node) | transition tables per flow; every state of the closed list is reachable and left; scripted scenarios against the fake client |
| Contract | vitest | manifest ↔ core closed lists ↔ strings (en, fr) ↔ CSS states ↔ Tailwind variants ↔ registry |
| Secrets | vitest + Playwright | section 7 |
| Contrast | vitest | token pairs of both themes |
| Components | Playwright, project `ui`, harness page served by Vite on its own port (`ALTA_UI_PORT`, default 8796; not 8799/8798, which other worktrees share) | each component × each state: DOM anatomy, `data-state`, ARIA, keyboard, events |
| Visual | Playwright `toHaveScreenshot` | component × state × theme (`galaxy`, `alta` light) × motion (on, reduced), at 1× on Chrome; baselines in `tests/ui/__shots__/` |
| Game | the existing e2e specs, updated | the rail plays the guide, a sign-in, a choice, an install with the fakes; phone viewport = sheet |
| Docs | `npm run docs:build`, `tests/docs-site.test.ts`, `docs-snippets.test.ts` | every copy-paste snippet of the UI section is compiled and mounted in the harness |

`AGENTS.md` §4 stays the bar for every commit: build, `tsc`, vitest, `check:content`, `docs:build`, Playwright.
