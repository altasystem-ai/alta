---
title: "core/onboarding/onboarding.ts"
type: "reference"
outline: [2,3]
---

# `core/onboarding/onboarding.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/onboarding/onboarding.ts"><code>core/onboarding/onboarding.ts</code></a> · <code>npm run docs:gen</code></p>

The onboarding standard (alta.onboarding/0.2, reads 0.1): a guided chain of beats, played like a video game's tutorial. Each world can ship its own file (universes/&lt;id&gt;/onboarding.json); content/onboarding.json is the neutral fallback. A beat is one of: - say: the narrator speaks (one or more lines), the player continues. - quest: a quest of the Alta Quest Standard, played inside the guide. `auto` names a proof the game holds by itself ("app-open": this app running proves the install quests on a Mac; "hosted": a hosted world proves its arrival quest), and the quest completes on its own, step after step. `steps` gives the narrator a line per step and can ask for an input in place. - tour: the camera walks the player to things in the world while the narrator presents them; each stop can tick a step of a quest. The last played beat may name a quest to `track` once the guide ends. `cutscenes` (by quest uid) play when a quest completes, inside the guide or later (0.1; in 0.2 scenes live in alta.cinematics, see core/cinematics). 0.2 adds (PLAN-V2 §2.2): a step can show a setup plan card (`setup`) and play a scene (`cutscene`); a beat can move on once its run has started (`wait: "started"`); the proof "hosted". 0.2 also adds (ONBOARDING-V2 §4.4) a `host` condition on a beat and on a tour stop: where it is played (local, hosted, hosted-free, hosted-paid). An `auto` beat implies its host (app-open = local, hosted = hosted). The marketing axis is a file variant (onboarding.&lt;axis&gt;.json, see onboardingFor); a host mode is never a variant name. 0.3 adds `only` on a quest beat: the steps of the quest this guide shows, in quest order. The other steps are neither shown nor waited for by this guide (they stay steps of the quest: the quest itself is done only when they are). And `title` and `hint` on a step of a beat: what this guide calls the step, in place of the quest's own words, and `choices.<id>` and `inputs.<id>` (`label`, `hint`): what it calls the step's choices and the fields it asks.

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

### `beatShows` <Badge type="info" text="function" />

Does this beat's guide show (and wait for) this step of its quest? Every step, unless the beat names `only` (0.3).

```ts
function beatShows(b: Pick<Beat, "only"> | null | undefined, stepId: string): boolean
```

### `beatDone` <Badge type="info" text="function" />

Is a quest beat over for its guide? With `only`, when every step it shows that is required and present (on this
host, with these answers) is done; without it, when the quest is. `steps`: the quest's steps as evaluated.

```ts
function beatDone(b: Pick<Beat, "only">, questDone: boolean, steps: { id: string; done: boolean; optional?: boolean }[]): boolean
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
function checkOnboarding(o: any, questUids: Set<string>, sceneIds?: Set<string>, opts: { game?: Game; variant?: string } = {}): string[]
```

### `guideProofs` <Badge type="info" text="function" />

Quests proven by the guide itself: the `auto` quests of the beats this host plays that the player has already
reached (or all of them, once the guide is done).

```ts
function guideProofs(o: Onboarding, at: string | undefined, done: boolean, host?: Host): string[]
```
