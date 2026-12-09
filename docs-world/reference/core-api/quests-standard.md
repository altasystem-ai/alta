---
title: "core/quests/standard.ts"
type: "reference"
outline: [2,3]
---

# `core/quests/standard.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/quests/standard.ts"><code>core/quests/standard.ts</code></a> · <code>npm run docs:gen</code></p>

Quests in the Alta Quest Standard (schema alta.game/0.3, reads 0.1 and 0.2): branches &gt; acts &gt; quests &gt; steps, skills, read-only checks, quest types with their life cycles (campaign, instant, daily, repeatable, repair, system, personal). 0.3 adds what a step asks before it acts (`inputs`, core/runs/inputs.ts), references in `run.args`, why a step stays with the player (`human`) and a step proven by a later one (`provenBy`). Every 0.3 field is optional, so a 0.2 file evaluates the same; `checkGame` refuses the 0.3 fields in a file that declares 0.1 or 0.2. This module computes, from the check results, the world, the clock and the game's save, what is done, what is next and how much xp and which skills the owner has. It never runs anything: checks are run by the server, read-only; `entity`, `world`, `mission` and `item` checks are resolved here from what the client already holds. The clock is injected (Context.now, Context.tzOffsetMin): every test can play days and weeks in a few lines. The xp of non-campaign quests lives only in Save.log, written by record() and turnIn() (pure functions that return a new save): evaluate() stays a pure reading of the state. The steps and checks a quest is made of (Step, Choice, Check, checkProblems, ...) are the protocol's: they live in core/steps/ and are re-exported here for the game's code.

**Standards that cite this file**: [alta.game/0.2: quests, types and cycles](/reference/specs/alta-game-0.2) · [alta.game/0.3: steps that act, ask and say why](/reference/specs/alta-game-0.3) · [Resources in the World app's formats](/reference/specs/world-resources) · [The World app's standards](/reference/specs/world-standards)

## Exports

### export … <Badge type="info" text="re-export" />

```ts
export type { ArgValue, Input, InputKind } from "../runs/inputs";
```

### export … <Badge type="info" text="re-export" />

```ts
export type { OS } from "../platform/platform";
```

### export … <Badge type="info" text="re-export" />

```ts
export { t, type Lang, type Text } from "../steps/text";
```

### export … <Badge type="info" text="re-export" />

```ts
export {
  CHECK_TYPE_IDS, RENDERER_CHECKS, checkTypeIds, isCheckType, PERMISSIONS, ACCOUNT_SCOPES, CHANNEL_STATES, BIN_NAME, INSTALL_PARTS, PART_INPUTS,
  MINDS, SIGNIN_MINDS, EMBEDDINGS_PROVIDERS, EMBEDDINGS_MODELS, checkKey, checkProblems, type Check, type CheckResult, type Mind,
} from "../steps/checks";
```

### export … <Badge type="info" text="re-export" />

```ts
export { SEEN_KEY, WORLD_CHECK_TYPES, WORLD_CHECK_TYPE_IDS, registerWorldChecks } from "../world/checks";
```

### export … <Badge type="info" text="re-export" />

```ts
export { WORLD_STEP_KINDS, WORLD_STEP_KIND_IDS, registerWorldStepKinds, type MissionSpec } from "../world/steps";
```

### export … <Badge type="info" text="re-export" />

```ts
export {
  HUMAN_REASONS, STEP_KINDS, CTA_MAX, LEAD_MAX, choicesFor, stepResources, command,
  type Choice, type HumanReason, type RunSpec, type Step,
} from "../steps/step";
```

### `QuestType` <Badge type="info" text="type" />

```ts
type QuestType = "campaign" | "daily" | "repeatable" | "instant" | "repair" | "system" | "personal";
```

### `QUEST_TYPES` <Badge type="info" text="const" />

```ts
const QUEST_TYPES: readonly QuestType[]
```

### `Reset` <Badge type="info" text="interface" />

Reset of a daily quest: local time, no streak, no penalty.

```ts
interface Reset { every: "day" | "week"; at?: string /* "HH:MM", default "04:00" */; weekday?: 1 | 2 | 3 | 4 | 5 | 6 | 7 }
```

### `Repeat` <Badge type="info" text="interface" />

Repeatable: turned in as often as wanted, with an optional cooldown and cap.

```ts
interface Repeat { cooldownS?: number; max?: number }
```

### `Origin` <Badge type="info" text="interface" />

Where a quest that is not written in a branch comes from.

```ts
interface Origin { kind: "item" | "entity" | "probe" | "task"; ref: string; since?: string /* ISO */ }
```

### `isSceneKey` <Badge type="info" text="const" />

A `seen` key that names a scene the player watches or skips ("trailer", "trailer:&lt;world&gt;", "intro:&lt;uid&gt;",
"outro:&lt;uid&gt;", "scene:&lt;id&gt;"). Any other key ("heard:…", "played:…", "read:…", "ran:…", "asked:…", "tour:…") is
marked by the game itself when the step's own action succeeded: its run, its message to the agent, or the guide's
stop that visits it.

```ts
const isSceneKey = (key: string) => …
```

### `QuestDef` <Badge type="info" text="interface" />

```ts
interface QuestDef {
  id: string;
  uid: string;
  act: number;
  giver: string;
  main?: boolean;
  title: Text;
  summary?: Text;
  quote?: Text;
  why?: Text;
  ask?: Text;
  requires?: string[] | null;
  level?: number;
  reward: { xp: number; skills?: string[] };
  steps: Step[];
  type?: QuestType;          // absent = "campaign"
  reset?: Reset;             // required for daily
  repeat?: Repeat;           // allowed for repeatable
  origin?: Origin;           // required for repair and personal
  target?: string;           // linked entity id
  expires?: string;          // ISO
  support?: Support;
  /**
   * 0.3: its action steps come from a chart's install plan (RFC 0003 §4, core/charts/plan.ts; rendered by `renderFrom`,
   * core/quests/from-chart.ts). An entry of `steps` whose id is a generated id (`isGeneratedStepId`,
   * core/charts/plan-ids.ts) gives words to the generated step; any other entry is an own step.
   */
  from?: QuestFrom;
  /**
   * Set by the renderer (core/quests/from.ts expandFrom), never in a file: the chart of `from` cannot be installed
   * here (a condition reason and one line); the quest is shown with it, never done.
   */
  fromBlocked?: { reason: string; detail: string };
}
```

### `QuestFrom` <Badge type="info" text="interface" />

What a quest renders of a chart (RFC 0003 §4): the chart's id, and the parts, sign-ins (the chart's own `signins`),
needs and values it names, and `ready: true` for the chart's ready proofs. Each comes with its generated steps.

```ts
interface QuestFrom { chart: string; parts?: string[]; signins?: string[]; needs?: string[]; values?: string[]; ready?: true }
```

### `FROM_KEYS` <Badge type="info" text="const" />

```ts
const FROM_KEYS = ["chart", "parts", "signins", "needs", "values", "ready"] as const
```

### `FROM_WORDS` <Badge type="info" text="const" />

The fields a quest's entry for a generated step may give (words only), and those of one of its choices or inputs.

```ts
const FROM_WORDS = ["id", "title", "hint", "ask", "choices", "inputs"] as const
```

### `FROM_ITEM_WORDS` <Badge type="info" text="const" />

```ts
const FROM_ITEM_WORDS = ["id", "label", "hint"] as const
```

### `Skill` <Badge type="info" text="interface" />

```ts
interface Skill { id: string; title: Text; desc?: Text; agent?: string; after?: string; place?: { angle: number; radius: number } }
```

### `Act` <Badge type="info" text="interface" />

```ts
interface Act { id: number; title: Text; sub?: Text; level?: number; /** An unavailable quest of an optional act does not block. */ optional?: boolean }
```

### `Branch` <Badge type="info" text="interface" />

```ts
interface Branch {
  id: string; version: string; price?: string; requires?: string[]; title: Text; summary?: Text; why?: Text;
  planned?: { quests: number; skills: number } | null; constellation?: { color?: number[] } | null;
  acts: Act[]; skills: Skill[]; quests: QuestDef[];
  item?: string;
  generated?: boolean;       // reserved ids: "_repair", "_system", "_personal"
  support?: Support;
}
```

### `Game` <Badge type="info" text="interface" />

```ts
interface Game { schema: "alta.game/0.1" | "alta.game/0.2" | "alta.game/0.3" | string; langs: Lang[]; branches: Branch[] }
```

### `QuestFragment` <Badge type="info" text="interface" />

Quests added to an existing branch (content/quests/*.json, or a store item).

```ts
interface QuestFragment { schema: "alta.quests/0.2" | "alta.quests/0.3"; branch: string; acts?: Act[]; skills?: Skill[]; quests: QuestDef[] }
```

### `GAME_SCHEMAS` <Badge type="info" text="const" />

```ts
const GAME_SCHEMAS = ["alta.game/0.1", "alta.game/0.2", "alta.game/0.3"] as const
```

### `FRAGMENT_SCHEMAS` <Badge type="info" text="const" />

```ts
const FRAGMENT_SCHEMAS = ["alta.quests/0.2", "alta.quests/0.3"] as const
```

### `versionOf` <Badge type="info" text="const" />

The version a game or fragment file declares, as a number (0.1, 0.2, 0.3), or 0 when unknown.

```ts
const versionOf = (schema: unknown): number => …
```

### `LogEntry` <Badge type="info" text="interface" />

```ts
interface LogEntry { n: number; xp: number; last: string; period?: string }
```

### `Save` <Badge type="info" text="interface" />

```ts
interface Save {
  v?: 2;
  /** Key "uid/step", or "uid@period/step" for daily and repeatable quests. */
  ticked?: Record<string, true>;
  answers?: Record<string, string>;
  /** What was accomplished: the only source of xp for non-campaign quests. */
  log?: Record<string, LogEntry>;
  /** Repair incidents, by entity id (or origin ref). */
  incidents?: Record<string, { since: string; doneAt?: string }>;
  tasks?: { id: string; title: string; done?: boolean; at: string }[];
  /** Cutscenes and trailers already seen ("trailer:<universe>", "intro:<uid>"). */
  seen?: Record<string, true>;
}
```

### `Context` <Badge type="info" text="interface" />

```ts
interface Context {
  game: Game;
  os: OS;
  checks: Record<string, CheckResult>;
  provenQuests: Record<string, string>;
  save: Save;
  now?: number;
  /** Local time minus UTC, in minutes (Paris in winter: 60). Default: the runtime's. */
  tzOffsetMin?: number;
  world?: WorldState;
  /** Missions by step key, in the current period. */
  missions?: Record<string, "out" | "ok" | "failed">;
  items?: Record<string, "installed" | "disabled" | "archived">;
  host?: Host;
}
```

### `StepStatus` <Badge type="info" text="type" />

```ts
type StepStatus = "done" | "declared" | "open" | "failing";
```

### `StepView` <Badge type="info" text="interface" />

```ts
interface StepView {
  step: Step; key: string; status: StepStatus; check?: CheckResult; answer?: string;
  /** A step not done yet that this machine is too small for: the reason, naming what is missing (`resources`). */
  short?: Text;
}
```

### `QuestStatus` <Badge type="info" text="type" />

```ts
type QuestStatus = "locked" | "open" | "active" | "done" | "cooldown" | "unavailable";
```

### `QuestView` <Badge type="info" text="interface" />

```ts
interface QuestView {
  quest: QuestDef;
  branch: Branch;
  status: QuestStatus;
  steps: StepView[];
  done: number;
  total: number;
  missing: string[];
  proven?: string;
  xp: number;
  type: QuestType;
  /** Current period key (daily: the day or week; repeatable: the round). */
  period?: string;
  /** When the daily quest resets, or the cooldown ends (ms). */
  resetsAt?: number;
  /** How many times it was accomplished (log). */
  count: number;
  /** A campaign quest done once whose proof fell back: xp kept, to redo. */
  reopened?: boolean;
  /** A repeatable quest whose steps are all done: it can be turned in. */
  ready?: boolean;
  /** Why the quest cannot be played on this host. */
  unavailable?: { reason: string; detail: string };
}
```

### `LEVELS` <Badge type="info" text="const" />

```ts
const LEVELS = [0, 180, 420, 750, 1150, 1600, 2100, 2700, 3400]
```

### `STEP_XP` <Badge type="info" text="const" />

```ts
const STEP_XP = 10
```

### `XP` <Badge type="info" text="const" />

Constants of the life cycles (PLAN-V2 §2.1).

```ts
const XP = { repair: 40, system: 20, personal: 5, personalPerDay: 25, repeatableMax: 30, instantMin: 10, instantMax: 30, dailyPerBranch: 60, } as const
```

### `INCIDENT_MERGE_MS` <Badge type="info" text="const" />

A new incident on the same entity within this time is the same incident (no second xp).

```ts
const INCIDENT_MERGE_MS = 24 * 3600 * 1000
```

### `typeOf` <Badge type="info" text="const" />

```ts
const typeOf = (q: QuestDef): QuestType => …
```

### `stepKey` <Badge type="info" text="function" />

```ts
function stepKey(q: QuestDef, s: Step, period?: string)
```

### `nowOf` <Badge type="info" text="const" />

```ts
const nowOf = (ctx: { now?: number }) => …
```

### `tzOf` <Badge type="info" text="const" />

```ts
const tzOf = (ctx: { now?: number; tzOffsetMin?: number }) => …
```

### `periodOf` <Badge type="info" text="function" />

The period a reset is in at `now`: its key ("2026-12-05", or "w2026-11-30" for a week) and when it ends (ms).

```ts
function periodOf(r: Reset, now: number, tzOffsetMin: number): { key: string; endsAt: number }
```

### `dayOf` <Badge type="info" text="const" />

The local day of `now` (midnight to midnight), for daily caps.

```ts
const dayOf = (now: number, tzOffsetMin: number) => …
```

### `allQuests` <Badge type="info" text="function" />

```ts
function allQuests(game: Game): { q: QuestDef; b: Branch }[]
```

### `levelOf` <Badge type="info" text="function" />

```ts
function levelOf(xp: number)
```

### `unavailableOn` <Badge type="info" text="function" />

Why a quest cannot be played on this host (undefined: it can). Used by the validators of the guide.

```ts
function unavailableOn(q: QuestDef, b: Branch, host: Host)
```

### `evaluate` <Badge type="info" text="function" />

Every quest's state, the skills owned, xp and level. Done quests unlock the ones that require them.

```ts
function evaluate(ctx: Context)
```

### `Evaluation` <Badge type="info" text="type" />

```ts
type Evaluation = ReturnType<typeof evaluate>;
```

### `record` <Badge type="info" text="function" />

Writes into the history what the evaluation shows as accomplished: instant, daily (once per period), personal
(capped per day), repair and system (once per incident), and campaign quests (frozen xp) unless
`campaign: false`. Opens and closes repair incidents. Pure: returns the new save and the xp gained.

```ts
function record(ctx: Context, ev: Evaluation, opts: { campaign?: boolean } = {}): { save: Save; gained: { uid: string; xp: number }[] }
```

### `turnIn` <Badge type="info" text="function" />

Turns in a repeatable quest whose steps are all done: one more in the history, its ticks of that round purged.

```ts
function turnIn(ctx: Context, v: QuestView): Save
```

### `upgradeSave` <Badge type="info" text="function" />

A save without `v` is read as is; its history is rebuilt for the campaign quests already done.

```ts
function upgradeSave(ctx: Context): Save
```

### `upgradeGame` <Badge type="info" text="function" />

Brings a game file (0.1, 0.2 or 0.3) to the shape the evaluator reads, in memory, without writing anything. Throws
on another schema. A 0.1 file becomes 0.2; a 0.2 or 0.3 file keeps its version, because the version says which
rules `checkGame` applies (a 0.2 file has no `human` on its manual steps). Every 0.3 field is optional: a 0.2 file
evaluates the same as the same file declared 0.3 (tested on content/branches.json).

```ts
function upgradeGame(g: unknown): Game
```

### `mergeFragments` <Badge type="info" text="function" />

Adds fragments to the branches they name. A fragment for an unknown branch, or a repeated uid, is left out.

```ts
function mergeFragments(g: Game, fragments: QuestFragment[]): Game
```

### `checkGame` <Badge type="info" text="function" />

Problems of a game file (empty = playable). Covers the rules of 0.1, 0.2 and 0.3, by the version it declares. 
 `generated`: uids of quests the game generates from a chart (`chartToQuests`): they may write a chart's values.

```ts
function checkGame(g: Game, o: { generated?: ReadonlySet<string> } = {}): string[]
```

### `checkFragment` <Badge type="info" text="function" />

Problems of a quest fragment against the game it joins (empty = it can be merged). `generated`: the fragment comes
from `chartToQuests` (never from a file): its value steps write the chart's release (`saves: "values.<id>"`).

```ts
function checkFragment(f: QuestFragment, g: Game, o: { generated?: boolean } = {}): string[]
```

### `nextQuest` <Badge type="info" text="function" />

The quest to show first: a main quest in progress, else the first open main quest, else any open one.

```ts
function nextQuest(views: QuestView[]): QuestView | undefined
```

### `allChecks` <Badge type="info" text="function" />

Every distinct check of the game.

```ts
function allChecks(game: Game): Check[]
```

### `serverChecks` <Badge type="info" text="const" />

The checks the server runs (the others are resolved here; item and host are run by both).

```ts
const serverChecks = (game: Game) => …
```

### export … <Badge type="info" text="re-export" />

```ts
export type { EntityKind };
```
