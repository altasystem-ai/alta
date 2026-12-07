---
title: "core/onboarding/onboarding.ts"
type: "reference"
outline: [2,3]
---

# `core/onboarding/onboarding.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/onboarding/onboarding.ts"><code>core/onboarding/onboarding.ts</code></a> · <code>npm run docs:gen</code></p>

The onboarding standard (alta.onboarding/0.2, reads 0.1): a guided chain of beats, played like a video game's tutorial. Each world can ship its own file (universes/&lt;id&gt;/onboarding.json); content/onboarding.json is the neutral fallback. A beat is one of: - say: the narrator speaks (one or more lines), the player continues. - quest: a quest of the Alta Quest Standard, played inside the guide. `auto` names a proof the game holds by itself ("app-open": this app running proves the install quests on a Mac; "hosted": a hosted world proves its arrival quest), and the quest completes on its own, step after step. `steps` gives the narrator a line per step and can ask for an input in place. - tour: the camera walks the player to things in the world while the narrator presents them; each stop can tick a step of a quest. The last played beat may name a quest to `track` once the guide ends. `cutscenes` (by quest uid) play when a quest completes, inside the guide or later (0.1; in 0.2 scenes live in alta.cinematics, see core/cinematics). 0.2 adds (PLAN-V2 §2.2): a step can show a setup plan card (`setup`) and play a scene (`cutscene`); a beat can move on once its run has started (`wait: "started"`); the proof "hosted". 0.2 also adds (ONBOARDING-V2 §4.4) a `host` condition on a beat and on a tour stop: where it is played (local, hosted, hosted-free, hosted-paid). An `auto` beat implies its host (app-open = local, hosted = hosted). The marketing axis is a file variant (onboarding.&lt;axis&gt;.json, see onboardingFor); a host mode is never a variant name. 0.3 adds `only` on a quest beat: the steps of the quest this guide shows, in quest order. The other steps are neither shown nor waited for by this guide (they stay steps of the quest: the quest itself is done only when they are). And `title` and `hint` on a step of a beat: what this guide calls the step, in place of the quest's own words, and `choices.<id>` and `inputs.<id>` (`label`, `hint`): what it calls the step's choices and the fields it asks. RFC 0003 §6: an entry of `only` may be a selector of what a `from` quest renders of a chart (`part:<id>`, `need:<id>`, `value:<id>`, `signin:<id>`, `ready`), expanded against the quest's generated steps (`beatShown`).

**Standards that cite this file**: [alta.onboarding/0.2: the guide](/reference/advanced/specs/alta-onboarding-0.2) · [alta.onboarding/0.3: a guide that shows some steps of a quest, in its own words](/reference/advanced/specs/alta-onboarding-0.3)

## Exports

### `OnbStep` <Badge type="info" text="interface" />

```ts
interface OnbStep {
  say?: Text; sayDone?: Text; input?: { saves: string; placeholder?: Text; ask?: Text };
  /** Id of an element of /api/setup: the step shows its plan card. */
  setup?: string;
  /** Id of a scene (cinematics.scenes) played on this step. */
  cutscene?: string;
  /** 0.3: what this guide calls the step, in place of the quest's title (an interface with its own words). */
  title?: Text;
  /** 0.3: the line under the step, in place of the quest's hint. */
  hint?: Text;
  /** 0.3: what this guide calls the step's choices, by choice id, in place of the quest's label and hint. */
  choices?: Record<string, OnbWords>;
  /** 0.3: what this guide calls the fields the step asks (`inputs`), by input id, in place of the quest's label and hint. */
  inputs?: Record<string, OnbWords>;
}
```

### `OnbWords` <Badge type="info" text="interface" />

A guide's own words for a choice or a field of a step (0.3).

```ts
interface OnbWords { label?: Text; hint?: Text }
```

### `OnbStop` <Badge type="info" text="interface" />

```ts
interface OnbStop { walk: string; say: Text; tick?: string; /** Where this stop is played (0.2). */ host?: HostCond }
```

### `Beat` <Badge type="info" text="interface" />

```ts
interface Beat {
  id: string;
  kind: "say" | "quest" | "tour";
  say?: Text | Text[];
  quest?: string;
  auto?: "app-open" | "hosted";
  steps?: Record<string, OnbStep>;
  stops?: OnbStop[];
  /** Line said once the quest of this beat is done. */
  done?: Text;
  track?: string;
  /** "started": the guide moves on as soon as the run is started (0.2). */
  wait?: "done" | "started";
  /** Where this beat is played (0.2). Absent: everywhere, or the host its `auto` implies. */
  host?: HostCond;
  /**
   * The steps of the quest this guide shows, in the quest's order (0.3). The others are neither shown nor waited for
   * by this guide. Absent: every step of the quest.
   */
  only?: string[];
}
```

### `Cutscene` <Badge type="info" text="interface" />

A short video played when a quest completes (in the guide or later). Skipping it shows its recap as text,
 so the player always learns what was just done and why it matters. Without a video, the recap plays as a
 narrated card.

```ts
interface Cutscene { video?: string; title: Text; recap: Text[] }
```

### `Onboarding` <Badge type="info" text="interface" />

```ts
interface Onboarding { schema: "alta.onboarding/0.1" | "alta.onboarding/0.2" | "alta.onboarding/0.3"; narrator: string; beats: Beat[]; cutscenes?: Record<string, Cutscene> }
```

### `AUTO_PROOFS` <Badge type="info" text="const" />

```ts
const AUTO_PROOFS = new Set(["app-open", "hosted"])
```

### `ONBOARDING_SCHEMAS` <Badge type="info" text="const" />

```ts
const ONBOARDING_SCHEMAS = ["alta.onboarding/0.1", "alta.onboarding/0.2", "alta.onboarding/0.3"] as const
```

### `HOST_VARIANT_NAMES` <Badge type="info" text="const" />

Names a variant can never take: the host mode is a condition inside the file, not a file of its own.

```ts
const HOST_VARIANT_NAMES: readonly string[]
```

### `beatHost` <Badge type="info" text="function" />

The host a beat is played on: its own `host`, else the one its `auto` proof implies, else everywhere.

```ts
function beatHost(b: Beat): HostCond | undefined
```

### `beatsFor` <Badge type="info" text="function" />

The beats this host plays, in file order.

```ts
function beatsFor(o: Onboarding, host: Host | undefined): Beat[]
```

### `stopsFor` <Badge type="info" text="function" />

The stops of a tour this host plays.

```ts
function stopsFor(b: Beat, host: Host | undefined): OnbStop[]
```

### `resumeAt` <Badge type="info" text="function" />

Where the guide resumes on this host: the saved beat if it is played here, else the first played beat after it in
the file (null: the guide ends). An unknown or absent beat resumes at the first played beat.

```ts
function resumeAt(o: Onboarding, at: string | undefined, host: Host | undefined): Beat | null
```

### `SELECTOR_KINDS` <Badge type="info" text="const" />

The kinds of selector that take an id; `ready` takes none.

```ts
const SELECTOR_KINDS = ["part", "need", "value", "signin"] as const
```

### `Selector` <Badge type="info" text="type" />

```ts
type Selector = { kind: (typeof SELECTOR_KINDS)[number]; id: string } | { kind: "ready" };
```

### `GENERATED_STEP` <Badge type="info" text="const" />

The ids `chartToQuests` gives the steps of an install (RFC 0003 §2).

```ts
const GENERATED_STEP = /^(consent|requires-.+|need-.+|value-.+|signin-.+|part-.+|ready-\d+)$/
```

### `selectorOf` <Badge type="info" text="function" />

What an entry of `only` is: a selector (`part:<id>`, `need:<id>`, `value:<id>`, `signin:<id>`, `ready`), a step id
(undefined), or null when it is neither (an unknown kind, an ill-formed id). `ready` is always the selector.

```ts
function selectorOf(x: unknown): Selector | null | undefined
```

### `QuestFrom` <Badge type="info" text="interface" />

The `from` of a quest (RFC 0003 §4), as a guide reads it: what share of a chart the quest renders.

```ts
interface QuestFrom { chart: string; parts?: string[]; signins?: string[]; needs?: string[]; values?: string[]; ready?: true }
```

### `fromOf` <Badge type="info" text="const" />

The quest's `from`, when it has one.

```ts
const fromOf = (q: unknown): QuestFrom | undefined => …
```

### `fromNames` <Badge type="info" text="function" />

Does a `from` name what the selector names?

```ts
function fromNames(f: QuestFrom, s: Selector): boolean
```

### `SelectorChart` <Badge type="info" text="type" />

A chart as the selectors read it: its main agent's name, its needs, its values.

```ts
type SelectorChart = Pick<Chart, "id"> & { main?: { name?: unknown }; needs?: unknown; values?: Record<string, Value> | unknown };
```

### `selectorSteps` <Badge type="info" text="function" />

The steps of a quest a selector shows, in the quest's order (RFC 0003 §6):
  part:&lt;id&gt;   part-&lt;id&gt;
  need:&lt;id&gt;   need-&lt;id&gt;, the sign-ins of the providers its step offers that are there, its sites
              (signin-need-&lt;id&gt;-site-&lt;n&gt;), part-bind-need-&lt;id&gt;
  value:&lt;id&gt;  value-&lt;id&gt;, and part-main when the main agent's name references that value (with the chart; without
              it, when value-&lt;id&gt; is the last value step before part-main: the order of RFC 0003 §3 puts it there)
  signin:&lt;id&gt; signin-&lt;id&gt;
  ready       every ready-&lt;n&gt;

```ts
function selectorSteps(s: Selector, steps: readonly StepLikeOfQuest[], chart?: SelectorChart): string[]
```

### `beatShown` <Badge type="info" text="function" />

The steps of its quest a beat shows: null when it shows them all (no `only`). A step id stands for itself; a
selector, on a quest with `from`, for the steps it expands to (selectorSteps). When a generated step of a quest that
carries `consent` is shown, `consent` is too: a guide never skips what the chart asks for.

```ts
function beatShown(b: Pick<Beat, "only"> | null | undefined, quest?: { steps?: readonly StepLikeOfQuest[] } | null, chart?: SelectorChart): Set<string> | null
```

### `beatShows` <Badge type="info" text="function" />

Does this beat's guide show (and wait for) this step of its quest? Every step, unless the beat names `only` (0.3).
`quest`: the beat's quest as served, needed when `only` holds selectors (RFC 0003 §6).

```ts
function beatShows(b: Pick<Beat, "only"> | null | undefined, stepId: string, quest?: { steps?: readonly StepLikeOfQuest[] } | null, chart?: SelectorChart): boolean
```

### `beatDone` <Badge type="info" text="function" />

Is a quest beat over for its guide? With `only`, when every step it shows that is required and present (on this
host, with these answers) is done; without it, when the quest is. `steps`: the quest's steps as evaluated; `quest`:
the quest as served (its selectors are expanded against it).

```ts
function beatDone(b: Pick<Beat, "only">, questDone: boolean, steps: { id: string; done: boolean; optional?: boolean }[], quest?: { steps?: readonly StepLikeOfQuest[] } | null): boolean
```

### `generatedOf` <Badge type="info" text="function" />

Does a generated step id belong to what `f` names (so a selector of it can show it, on some machine)? `consent` and
`requires-<chart>` belong to a quest with `from` that names anything. With the chart: a provider's sign-in belongs to
a named need whose kind and `accept` take that provider, `part-main` to the value the main agent's name references.

```ts
function generatedOf(id: string, f: QuestFrom, chart?: SelectorChart): boolean
```

### `catchUpAt` <Badge type="info" text="function" />

One state for the guide and the quest panel: the quests' own (the engine's proofs). When the player went ahead in
the quest panel (a later beat's quest is done), the guide catches up: it goes to the first beat whose quest is not
done, with the lines just before it, so the narrator never talks about a step already behind. A quest beat not
done yet is never left. Pure.

```ts
function catchUpAt(list: Beat[], at: number, done: (uid: string) => boolean): number
```

### `inGuideWords` <Badge type="info" text="function" />

A quest step as this guide says it (0.3): its choices and the fields it asks with the guide's `label` and `hint` in
place of the quest's, by id. Ids, rules and what is saved do not change; without words, the step itself.

```ts
function inGuideWords<S extends { choices?: readonly unknown[] | null; inputs?: readonly unknown[] | null }>(step: S, own: Pick<OnbStep, "choices" | "inputs"> | null | undefined): S
```

### `variantOk` <Badge type="info" text="const" />

Is this a variant name a file may carry? (A host mode never is.)

```ts
const variantOk = (v: string | null | undefined): v is string => …
```

### `onboardingFor` <Badge type="info" text="function" />

The file to play: the first that exists, in this order (GAPS G01, PLAN-V4 §3). Pure.
  universes/&lt;u&gt;/onboarding.&lt;v&gt;.json → universes/&lt;u&gt;/onboarding.json → content/onboarding.&lt;v&gt;.json → content/onboarding.json
A variant named after a host mode is ignored.

```ts
function onboardingFor(files: Record<string, unknown>, universe: string, variant?: string | null): { path: string; onboarding: unknown } | null
```

### `checkOnboarding` <Badge type="info" text="function" />

Problems of an onboarding file, against the quests of the game (and the scene ids of the cinematics, when known).
Empty when it can be played. The 0.2 fields are refused in a 0.1 file. With `opts.game`, every beat played on a
reference host must name a quest that host can play; with `opts.variant`, the name of the file's variant.

```ts
function checkOnboarding(o: any, questUids: Set<string>, sceneIds?: Set<string>, opts: { game?: Game; variant?: string; charts?: readonly SelectorChart[] } = {}): string[]
```

### `guideProofs` <Badge type="info" text="function" />

Quests proven by the guide itself: the `auto` quests of the beats this host plays that the player has already
reached (or all of them, once the guide is done).

```ts
function guideProofs(o: Onboarding, at: string | undefined, done: boolean, host?: Host): string[]
```
