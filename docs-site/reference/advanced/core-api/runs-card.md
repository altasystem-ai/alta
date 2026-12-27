---
title: "core/runs/card.ts"
type: "reference"
outline: [2,3]
---

# `core/runs/card.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/runs/card.ts"><code>core/runs/card.ts</code></a> · <code>npm run docs:gen</code></p>

The plan card an executor's `plan` returns (POST /api/runs/plan → `card`), as the page reads it, and the words of a run's report lines. The server's executors (server/exec/*.mjs) build the card; a renderer (&lt;alta-plan-card&gt;, an app's own panel) draws it the same way for every executor. Nothing here runs anything. What the owner sees first: the title, the short list of what gets installed or changed (`items`: a name and a few words each), and two chips (`duration`, `size`). The long `body`, the exact `command`, `writes` and the undo are folded under "Details". An executor without `items` falls back to its `writes`. What the run leaves as it is (`kept`) is listed the same way, under its own heading. An executor that reports progress has `phases`: its milestones in order, which the run's progress names (`RunProgress`) and the page shows as the run's parts.

**Standards that cite this file**: [Executors, run engine, routes, checks](/reference/advanced/specs/runs-routes-checks)

## Exports

### `CardText` <Badge type="info" text="type" />

A text of a card: one string (English, or a name the same in every language), or `{ en, fr }`.

```ts
type CardText = string | { en: string; fr?: string; [lang: string]: string | undefined };
```

### `CardItem` <Badge type="info" text="interface" />

One thing the run installs or changes, in the owner's words: "Postgres" / "where the memory lives".

```ts
interface CardItem {
  /** What the run knows it by, when a page lets the owner choose among the items (`channel.topics`: an agent). */
  id?: string;
  /** What it is: a program, a setting, a folder (one to four words). */
  name: CardText;
  /** Why, in two to five words. */
  what?: CardText;
  /** Already there: the run only checks it (shown ticked). */
  done?: boolean;
}
```

### `CardTodo` <Badge type="info" text="interface" />

One thing a person does in the service itself before the run can go (create a group, add the bot): something no program
may do for them. The executor's plan reads whether it is done; planning again reads it again.

```ts
interface CardTodo {
  /** A word of the executor's own (`a-z`, `0-9`, `-`), unique in the list. */
  id: string;
  /** Seen done by the executor's own reading of the service, never declared by the person. */
  done: boolean;
  /** What to do, as an instruction addressed to nobody ("Create a group in Telegram"). */
  title: CardText;
  /** Where to tap, in one or two short sentences. */
  text?: CardText;
  /**
   * The service says nothing of this one alone: it is seen done with the next one (a group is known once the bot is in
   * it). The page lets the person go on to the next one by themselves.
   */
  unseen?: boolean;
  /** The service opened at the right place: an `https:` address, or a chat app's own `tg:` one. */
  link?: { url: string; label: CardText };
}
```

### `CardPhase` <Badge type="info" text="interface" />

One milestone of a run, in order (the card's `phases`, from the executor table: core/runs/executors.ts). `weight`
is its share of the whole run relative to the others (default 1): the percentage of the run is counted from it.

```ts
interface CardPhase {
  /** A word of the executor's own (`a-z`, `0-9`, `-`), unique in the list: what the run's progress names. */
  id: string;
  /** What happens in this milestone, in a few words, in every language ("Postgres and the brain"). */
  title: CardText;
  /** Its share of the run, relative to the others (a positive number; default 1). */
  weight?: number;
}
```

### `RunProgress` <Badge type="info" text="interface" />

Where a run is (the run view's `progress`, server/runs/engine.mjs): the phase going now (an id of the card's
`phases`) and the percentage of the WHOLE run (0 to 100, never going back), counted by the server from the phases'
weights and the share of the current phase the executor reported. `at`: when it last moved.

```ts
interface RunProgress { phase: string; percent: number; at?: string }
```

### `PlanCard` <Badge type="info" text="interface" />

```ts
interface PlanCard {
  /** What happens, in one line (the card's head). */
  title?: CardText;
  /** The same in English, for the logs (never shown before `title`). */
  summary?: string;
  /** What happens, in a few sentences: folded under "Details" when `items` says it. */
  body?: CardText;
  /** The short list of what is installed or changed (at most 12 shown). */
  items?: CardItem[];
  /** What the run leaves as it is, the same way as `items`, under a "kept" heading (at most 12 shown). */
  kept?: CardItem[];
  /**
   * What a person does in the service first, in order. While one is not done the card is `blocked` with it, so that no
   * run waits for a person; a page shows the first one not done, and plans again to see it done.
   */
  todo?: CardTodo[];
  /**
   * The run's milestones, in order (set by the server from the executor table, never by an executor's plan): the
   * run's progress names one of them, and the page shows them as the run's parts.
   */
  phases?: CardPhase[];
  /** How long it takes, roughly ("5 to 20 min"): a chip. */
  duration?: CardText;
  /** What it downloads, roughly ("about 1 GB"): a chip. */
  size?: CardText;
  /** The exact command (under "Details"). */
  command?: string;
  /** What it writes on the machine, one line each (under "Details"; the list when there are no `items`). */
  writes?: CardText[];
  /** One short line the person must know before agreeing (macOS asks for the password in its own window): shown
   *  under the action, outside "Details". */
  notice?: CardText;
  /** The verb on the button that agrees, one to three words ("Start clean"); else the executor's kind says it
   *  (Install, Sign in…). A step's own `cta` comes first. */
  cta?: CardText;
  /** The one sentence a brief card says under the step's title; else the items still to install, or the title.
   *  A step's own `lead` comes first. */
  lead?: CardText;
  /** It cannot run now, and why. */
  blocked?: CardText;
  /**
   * With `blocked`: a person does it somewhere else first (adding a bot to a server), on this page of the service. The
   * caller plans again to see it done: no run waits for a person.
   */
  waits?: { url: string; label: CardText };
  /** With `blocked`: an argument to pick first, and the values found (the servers the bot is on). */
  choices?: { arg: string; options: { value: string; label: string }[] };
  /** The place it acts on (the server of a chat service), and its page. */
  on?: { name: string; url?: string };
  /** With `blocked`: a pairing code comes first (`channel.pair-approve`): nobody is paired on the channel. */
  pairs?: true;
  /**
   * It can never run as asked, and why (an alert channel for a provider that has no alert form): the step is
   * `Unsupported` (alta-chart §14), not a failure; the engine refuses its run (409 `unsupported`).
   */
  unsupported?: CardText;
  /**
   * The run of this executor still going (its id), set by the engine: the page follows that run instead of the card
   * (docs/standards/runs-routes-checks.md, plan card).
   */
  following?: string;
  /** It is already done: the run only checks. */
  already?: CardText | boolean;
  undo?: { how: "auto" | "command" | "archive" | "none"; command?: string; text?: CardText };
  /** The optional arguments this machine needs typed (a first account's address): a page shows those fields only. */
  fill?: string[];
  /** Those fields themselves, for a page that plays the action with no step (a sign-in from System's lists). */
  asks?: Input[];
  missing?: { pkg?: string; workflow?: string; executor?: string; args?: Record<string, string>; text?: CardText };
  capture?: { kind: "audio"; required?: boolean; maxSeconds?: number };
  /** The words to read aloud while it records; in both languages when any will do (the page says them in its own). */
  read?: CardText | null;
  /** The ways it can run, the first being the default: "page" (here), "terminal" (a Terminal window on this Mac). */
  ways?: string[];
  /** The command a Terminal window would run (the other way), under "Details". */
  terminalCommand?: string;
  /** A sign-in (signin.cli): the tool, its flow, its names and the hosts its link may point at. */
  signin?: { tool: string; flow: string; label: CardText; product: string; hosts: string[]; secret?: "password" };
}
```

### `SigninLive` <Badge type="info" text="interface" />

What a sign-in run going shows the owner (the run view's `live`, server/exec/signin-cli.mjs): its phase, the link
(already checked by the server against the step's hosts), a device code to type on the provider's page, and the
key of a problem with a pasted code. A QR code to scan with a phone (`qr`, phase `qr`: a PNG data URL, as a channel's
link gives it, channel.connect WhatsApp), replaced each time it is renewed.

```ts
interface SigninLive {
  flow: string;
  phase: "starting" | "link" | "code" | "checking" | "device" | "email" | "qr";
  label?: CardText; product?: string;
  url?: string; host?: string; code?: string; problem?: string; qr?: string;
}
```

### `cardText` <Badge type="info" text="function" />

A card's text in a language (English when that language is not written).

```ts
function cardText(x: CardText | undefined | null, lang: string): string
```

### `cardItems` <Badge type="info" text="function" />

What the card lists first: its `items`, else one item per line of `writes`.

```ts
function cardItems(card: PlanCard): CardItem[]
```

### `cardKept` <Badge type="info" text="function" />

What the run leaves as it is (at most 12).

```ts
function cardKept(card: PlanCard): CardItem[]
```

### `phasePercent` <Badge type="info" text="function" />

The percentage of the whole run when `phase` is going and `within` percent of it is done (0 to 100): the weights
of the phases before it, plus that share of its own, over the weights of all. An unknown phase gives null.

```ts
function phasePercent(phases: readonly CardPhase[], phase: string, within = 0): number | null
```

### `PhaseState` <Badge type="info" text="type" />

The state of one phase of a run: done, going now, or still to do.

```ts
type PhaseState = "done" | "running" | "todo";
```

### `PhasePart` <Badge type="info" text="interface" />

One phase of a run as the page shows it: its title in the reader's language and its state.

```ts
interface PhasePart { id: string; name: string; state: PhaseState }
```

### `phaseParts` <Badge type="info" text="function" />

The parts of a run, from its card's `phases` and its progress: the phases before the one going are done, the one
going is running, the rest to do; all done once the run `ended` well. Before any progress, nothing is going yet
(all to do). Without phases, none.

```ts
function phaseParts(card: PlanCard | undefined | null, progress: { phase?: string } | undefined | null, lang = "en", ended = false): PhasePart[]
```

### `phaseNow` <Badge type="info" text="function" />

The phase going now (its id and title in the reader's language), or null before any progress or for an unknown id.

```ts
function phaseNow(card: PlanCard | undefined | null, progress: { phase?: string } | undefined | null, lang = "en"): { id: string; title: string } | null
```

### `LineMark` <Badge type="info" text="type" />

The status of a report line: done, a warning, failed, or a plain line.

```ts
type LineMark = "ok" | "warn" | "fail" | "todo" | "note";
```

### `ReportLine` <Badge type="info" text="interface" />

One line of a run's report, in words: its mark and its text without the engine's code ("OK  R10 x  the model answers").

```ts
interface ReportLine { mark: LineMark; text: string }
```

### `reportLine` <Badge type="info" text="function" />

A report line of the Alta install engine (`<KIND> <where> <text>`, where = a sub-step id and a short name, padded
with spaces) or of Homebrew (`==> …`, `Error: …`), in words: the code prefix stripped, the first letter up. Any
other line is kept as it is.

```ts
function reportLine(raw: string): ReportLine
```

### `RunReport` <Badge type="info" text="interface" />

A finished run as the page reads it: its result and its log.

```ts
interface RunReport {
  result?: { error?: string; fails?: { text?: string }[]; steps?: { kind?: string; text?: string }[] } | null;
  log?: { msg: string }[];
}
```

### `failReasons` <Badge type="info" text="function" />

What stopped a run, in its own words (English, as the program gave it): the Alta install engine's FAIL lines
(`result.fails`, else its FAIL report lines: `engine` true, running the same command again would stop the same way),
else the FAIL lines of the run's log and of its error (the base installer's "FAIL Only 17 GB free…"), colours and
codes stripped, each once.

```ts
function failReasons(run: RunReport | null | undefined): { reasons: string[]; engine: boolean }
```

### `Reason` <Badge type="info" text="interface" />

A known reason a program gives (in English), as the key of a sentence the page says in the owner's language
(`run.why.<key>` in content/copy/&lt;lang&gt;/runs.json) and its values. The raw words stay under "Details". Unknown
words give null: the page says them as they are in English, or a plain sentence in another language.

```ts
interface Reason { key: string; vars?: Record<string, string> }
```

### `knownReason` <Badge type="info" text="function" />

```ts
function knownReason(text: string): Reason | null
```

### `Activity` <Badge type="info" text="interface" />

What a run is doing, read from a line of its log while it runs: only a fallback, for a run that has not named a
phase of its card yet (`RunProgress`; the phase's title is what the page says first). A line of a run still going is
never said as a reason it stopped (knownReason is for failures only). The key of a phrase in the owner's language
(`run.doing.<key>`, `run.doing.<key>.pct` when the program gave its own percentage), and that percentage. Unknown
lines give null.
  model     the local model downloading: the engine's "downloading qwen3:4b in the background", "waiting for … to
            finish downloading", "downloading the local model qwen3:4b: 45%", or `ollama pull`'s own lines
  download  anything else downloading ("==&gt; Downloading …", "Pulling …")

```ts
interface Activity { key: string; pct?: number }
```

### `knownActivity` <Badge type="info" text="function" />

```ts
function knownActivity(text: string): Activity | null
```
