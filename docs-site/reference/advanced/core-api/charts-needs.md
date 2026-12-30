---
title: "core/charts/needs.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/needs.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/needs.ts"><code>core/charts/needs.ts</code></a> · <code>npm run docs:gen</code></p>

Needs of alta.chart/0.2 (docs/standards/alta-chart-extensions-0.2.md, "Needs"): a chart says it needs "a mind", "a channel", "a browser", "embeddings" (a way to index its memory), "rerank" (who ranks what its search finds), "a database", "speech" (a voice that reads text aloud) or "transcription" (voice notes turned into text) instead of naming Claude, Telegram, Chrome, Ollama or Postgres. The owner binds each kind once to a provider (their onboarding choices) and every chart reuses that binding unless it says otherwise. Agents, parts and proofs name the need ("need:mind"); the engine binds. Providers are a closed table here (like the sign-in tools): their services, sign-ins, proofs and repairs come from their row, never from a chart. Pure: no disk, no network.

**Standards that cite this file**: [The extensions of Alta to the Agent Chart](/reference/advanced/specs/alta-chart-extensions-0.2) · [alta.system/1: the state of a machine](/reference/advanced/specs/alta-system-1) · [Resources: what a step, a choice or an executor needs of the machine](/reference/advanced/specs/resources) · [Executors, run engine, routes, checks](/reference/advanced/specs/runs-routes-checks)

## Exports

### `NEED_KINDS` <Badge type="info" text="const" />

```ts
const NEED_KINDS = ["mind", "channel", "browser", "embeddings", "rerank", "database", "speech", "transcription"] as const
```

### `NeedKind` <Badge type="info" text="type" />

```ts
type NeedKind = (typeof NEED_KINDS)[number];
```

### `NEED_FEATURES` <Badge type="info" text="const" />

What a provider of each kind may offer (closed): a need asks for some with `features`.

```ts
const NEED_FEATURES: Readonly<Record<NeedKind, readonly string[]>>
```

### `NEED_ID` <Badge type="info" text="const" />

```ts
const NEED_ID = /^[a-z][a-z0-9-]{0,31}$/
```

### `NEED_KEYS` <Badge type="info" text="const" />

```ts
const NEED_KEYS = ["$comment", "kind", "why", "accept", "model", "tier", "features", "prefer", "default", "reuse", "optional", "apart", …
```

### `MIND_TIERS` <Badge type="info" text="const" />

How strong a model a mind need asks for (RFC 0028, closed): the agent is given the model of that tier of the
provider the need is bound to (`Provider.tiers`). A mind need with neither `tier` nor `model` takes `strong`.

```ts
const MIND_TIERS = ["light", "mid", "strong", "strongest"] as const
```

### `MindTier` <Badge type="info" text="type" />

```ts
type MindTier = (typeof MIND_TIERS)[number];
```

### `DEFAULT_TIER` <Badge type="info" text="const" />

```ts
const DEFAULT_TIER: MindTier
```

### `TIER_WORDS` <Badge type="info" text="const" />

How the consent step names a tier, after the provider: "Thinking with the Claude subscription, a strong model".

```ts
const TIER_WORDS: Readonly<Record<MindTier, Text>>
```

### `CONNECTION_KINDS` <Badge type="info" text="const" />

The connections of a machine (RFC 0031): each one is a channel (where the owner writes to the agents
and they answer), a source (where they read the owner's files, mail, calendar, notes; where they send files), an account
(an online service the owner signs in to: what they think, speak, transcribe or index with) or a part of the machine
(what runs on it: a local model, a database, a local browser or service). Closed lists.

```ts
const CONNECTION_KINDS = ["channel", "source", "account", "machine"] as const
```

### `ConnectionKind` <Badge type="info" text="type" />

```ts
type ConnectionKind = (typeof CONNECTION_KINDS)[number];
```

### `DIRECTIONS` <Badge type="info" text="const" />

What a source is used for: `read` (the agents read from it), `send` (they put files there).

```ts
const DIRECTIONS = ["read", "send"] as const
```

### `Direction` <Badge type="info" text="type" />

```ts
type Direction = (typeof DIRECTIONS)[number];
```

### `KIND_DIRECTIONS` <Badge type="info" text="const" />

The directions a connection of each kind may have: a source reads or receives. A channel, an account and a part of the machine have none: on a channel the agents read the messages sent to them and answer them, always.

```ts
const KIND_DIRECTIONS: Readonly<Record<ConnectionKind, readonly Direction[]>>
```

### `NEED_CONNECTION` <Badge type="info" text="const" />

The section of the machine's settings where a need kind's defaults are chosen (RFC 0031 §2): a channel's on its own
page; every other one (a mind, a voice, a transcription, embeddings, the ranking, a browser, a database) with the accounts. Where
one provider's connection is listed is `providerConnection`.

```ts
const NEED_CONNECTION: Readonly<Record<NeedKind, ConnectionKind>>
```

### `MAX_SITES` <Badge type="info" text="const" />

A browser need lists at most this many sites (one sign-in step each).

```ts
const MAX_SITES = 8
```

### `Need` <Badge type="info" text="interface" />

A need as written: `{}` or `true` is broad (any provider of its kind, the owner's own choice).

```ts
interface Need {
  kind?: NeedKind;
  why?: Text;
  accept?: string[];
  model?: string;
  /** A mind only, never with `model`: how strong a model the agent needs (RFC 0028). */
  tier?: MindTier;
  features?: string[];
  prefer?: string[];
  /** A candidate bound with no question when the owner has no default of the kind (rule 4b of `bind`, RFC 0005 §1). */
  default?: string;
  reuse?: "owner" | "ask";
  /** Another need of the chart, of the same kind: this one never goes with the provider that one goes with (RFC 0079). */
  apart?: string;
  optional?: boolean;
  /** A browser only: the sites where the agent must be signed in (host names, one sign-in step each). */
  sites?: string[];
  /** "$<value>": a choice value of the chart asks it, each answer naming a provider (RFC 0064, asked.ts). */
  from?: string;
}
```

### `NeedDecl` <Badge type="info" text="type" />

```ts
type NeedDecl = Need | true;
```

### `NeedOf` <Badge type="info" text="interface" />

A need with its kind known and its defaults filled.

```ts
interface NeedOf extends Need { id: string; kind: NeedKind; why: Text; reuse: "owner" | "ask"; optional: boolean }
```

### `NEED_WHY` <Badge type="info" text="const" />

The sentence the consent screen shows when a need has no `why`.

```ts
const NEED_WHY: Readonly<Record<NeedKind, Text>>
```

### `NEED_DATA` <Badge type="info" text="const" />

What leaves the machine through a provider of each kind (external.services `data`); for a browser, through its sites.

```ts
const NEED_DATA: Readonly<Record<NeedKind, "prompts" | "messages" | "browsing" | "files" | "audio">>
```

### `ProviderSignin` <Badge type="info" text="interface" />

```ts
interface ProviderSignin { id: string; use: "signin.cli" | "channel.connect" | "channel.pair-approve"; args: Record<string, string>; proof: Check; why: Text; requires?: string[] }
```

### `Provider` <Badge type="info" text="interface" />

```ts
interface Provider {
  id: string;
  kind: NeedKind;
  label: Text;
  features: readonly string[];
  /** Runs on the machine (or is the machine's own local inbox): nothing leaves it. */
  local: boolean;
  /** The engine's word for it (`alta-step --model` / `--channel`, the answers `default_model` and `channel`). */
  word: string;
  /**
   * Mind: the providers of a "provider/model" id it serves (a pinned `model`). Embeddings: the local models it pulls
   * (the targets of its `model.pull` repair), added to the chart's `models` when its row is carried.
   */
  models?: readonly string[];
  /**
   * The chart that puts it on the machine (its program, its service): a need bound to it adds that chart to the
   * chart's `requires.charts`, so the install puts it there first. Absent: nothing to install (or the setup does it).
   */
  chart?: string;
  /**
   * A mind that is not local: the model of each tier (RFC 0028), a reference of the engine's naming ("provider/model",
   * the naming of a need's `model`). Read from each provider's own model list; a change is a change of the engine.
   */
  tiers?: Readonly<Record<MindTier, string>>;
  /** Not local: the online service, generated in `external.services` when it is bound. */
  service?: { name: string; hosts: readonly string[]; account: "none" | "free" | "paid"; homepage?: string };
  /** What connects it, in order (each a generated sign-in step). Empty: nothing to connect. */
  signins: readonly ProviderSignin[];
  /** The read-only proof that it still works (cheap): the `need` proof becomes this one. Absent: always met. */
  proof?: Check;
  /** The repairs of that proof, from the closed list of repair kinds. */
  repairs: readonly { id: string; kind: string; args: Record<string, string> }[];
  /**
   * It works only beside some providers of another kind (RFC 0066): offered, and bound, only when the chart's need of
   * `kind` (else the owner's default of it) goes with one of `providers`. A need of such a kind follows the other one.
   */
  beside?: { kind: NeedKind; providers: readonly string[] };
  /** The absence of a service, not something the machine has: bound like any provider, never listed as a connection. */
  none?: true;
  /** A channel whose person is chosen when it is connected, with no pairing code. */
  names?: true;
  resources?: Resources;
  /** Can it be bound on a hosted machine? Default yes. */
  hosted?: boolean;
  /** Only on a hosted machine (the VM's own browser). */
  hostedOnly?: boolean;
  /** The systems it runs on (absent: any). */
  os?: readonly string[];
  /** What a machine of the owner must have (`gui`: a screen). */
  has?: readonly string[];
  /** What must have been found on the machine (`Host.found`, closed: `postgres`, a Postgres that is not Alta's own answers on the loopback). */
  found?: readonly string[];
  /**
   * Turned on by the owner only, never by default: out of the candidates unless the owner enabled it (a need that
   * names it in `accept` still counts it for lint and the catalogue's worst case). Bound with no question only when it
   * is the owner's own default; otherwise always asked. Its `consent` line is on every consent step that binds it.
   */
  optIn?: boolean;
  /** What the owner agrees to when it is bound, said on the consent step (an opt-in provider). */
  consent?: Text;
  /** A browser: where its sign-in steps happen ("in the agent's browser"). */
  signinWhere?: Text;
  /** How the consent step names the binding: "Thinking with <this>", "Messages sent <this>", "Memory indexed <this>". */
  phrase: Text;
  /**
   * A channel the guard can alert on by itself, with no runtime (RFC 0004 §5h): the `channel` word of the owner's
   * alert file (`~/.config/alta/alert.json`, read by the engine's sender `pulse.py tell`). Absent: not an alert channel.
   */
  alert?: string;
  /** A channel linked to the owner's own number (RFC 0041): the runtime knows the address, nobody is paired. */
  ownNumber?: true;
}
```

### `NO_PROVIDER` <Badge type="info" text="const" />

The closed table of providers. Order is the engine's recommendation order. 
 The pick of an optional need the owner leaves unticked: no provider (a release's `bindings`, a need step's choice).

```ts
const NO_PROVIDER = "none"
```

### `PROVIDERS` <Badge type="info" text="const" />

```ts
const PROVIDERS: readonly Provider[]
```

### `PROVIDER_IDS` <Badge type="info" text="const" />

```ts
const PROVIDER_IDS: readonly string[]
```

### `bindsRuntime` <Badge type="info" text="const" />

Is this provider bound into the runtime by the runtime's verb `bind` (alta-runtime §3)? Every mind: the runtime must
think with the provider the need is bound to, whatever it is (Claude or ChatGPT after their sign-ins, a model on this
machine with no sign-in), so changing the provider binds the new one the same way. A channel has its own steps; with
`primary` (a system chart's channel need, RFC 0041), a channel whose owner is known is bound too: the runtime then
sends the messages no conversation asked for (automations, alerts) to them there.

```ts
const bindsRuntime = (p: Provider | undefined, primary = false): boolean => …
```

### `runtimeCarries` <Badge type="info" text="const" />

Does the machine's runtime propose this provider (`carried`: its manifest's `provides`, alta-runtime §2)? A provider
that never goes through the runtime (the local inbox, a memory's search, a database) is always there.

```ts
const runtimeCarries = (p: Provider, carried: Setup["carried"]): boolean => …
```

### `RUNTIME_BOUND_MINDS` <Badge type="info" text="const" />

The providers of the executor `runtime.bind`: every mind, and with `primary` every channel whose owner is known.

```ts
const RUNTIME_BOUND_MINDS: readonly string[]
```

### `RUNTIME_BOUND_CHANNELS` <Badge type="info" text="const" />

```ts
const RUNTIME_BOUND_CHANNELS: readonly string[]
```

### `provider` <Badge type="info" text="const" />

```ts
const provider = (id: unknown) => …
```

### `ALERT_PROVIDERS` <Badge type="info" text="const" />

The providers the guard can alert on (their `alert` word), in the table's order.

```ts
const ALERT_PROVIDERS: readonly string[]
```

### `alertProvider` <Badge type="info" text="const" />

The provider of an alert file's `channel` word (telegram-bot → telegram); a channel no provider has: the word as is.

```ts
const alertProvider = (channel: string): string => …
```

### `providersOf` <Badge type="info" text="const" />

```ts
const providersOf = (kind: NeedKind) => …
```

### `providerConnection` <Badge type="info" text="const" />

The section of the machine's connections a provider is in (RFC 0031 §2, RFC 0038 §5), or undefined for an unknown id:
a channel provider is a channel; one that runs on this machine (`local`: a model, a database, a browser, a service,
even one that asks a password) a part of the machine; any other an account.

```ts
const providerConnection = (id: unknown): ConnectionKind | undefined => …
```

### `tierModel` <Badge type="info" text="function" />

The model an agent whose need is bound to `providerId` is given (RFC 0028 §5): the need's pinned `model`, else the
provider's model of the need's tier (`strong` by default). Undefined for a provider with no tiers (a model on this
machine: the runtime resolves it) or that is not a mind. For the `strong` tier the machine's own setting comes first
(`machineModelFirst`).

```ts
function tierModel(providerId: unknown, need: { model?: unknown; tier?: unknown } = {}): string | undefined
```

### `machineModelFirst` <Badge type="info" text="const" />

Does the model the machine is set on win over `tierModel`: the need pins none and asks for the default tier, `strong`,
which is the one a runtime is set on. The runtime's default model is then the agent's when it is one of the same
provider (`RenderInput.modelDefault`, alta-runtime §3).

```ts
const machineModelFirst = (need: { model?: unknown; tier?: unknown } = {}): boolean => …
```

### `sameMind` <Badge type="info" text="const" />

Are two model references (`provider/model`) of the same mind provider.

```ts
const sameMind = (a: unknown, b: unknown): boolean => …
```

### `needKindOf` <Badge type="info" text="function" />

The kind of a need: its `kind`, else its id (`mind`), else the prefix of its id (`mind-deep`).

```ts
function needKindOf(id: string, decl: unknown): NeedKind | undefined
```

### `inferredKind` <Badge type="info" text="function" />

The kind its id alone says, or undefined.

```ts
function inferredKind(id: string): NeedKind | undefined
```

### `choiceProvider` <Badge type="info" text="const" />

The provider of a kind an answer of the chart names: its id, or the engine's word for it (`local`, `openai`).

```ts
const choiceProvider = (kind: NeedKind, id: unknown): Provider | undefined => …
```

### `needsOf` <Badge type="info" text="function" />

The needs of a chart the engine binds, kinds known and defaults filled (a need of unknown kind is left out: lint
reports it; so is one a value of the chart asks, `from`: its answer binds it, asked.ts).

```ts
function needsOf(c: { needs?: unknown }): Record<string, NeedOf>
```

### `needRefOf` <Badge type="info" text="const" />

"need:&lt;id&gt;" → id, or undefined.

```ts
const needRefOf = (v: unknown): string | undefined => …
```

### `isNeedRef` <Badge type="info" text="const" />

```ts
const isNeedRef = (v: unknown) => …
```

### `checkNeedRefs` <Badge type="info" text="function" />

The needs a check names in its arguments (`model { mind: "need:mind" }`): each argument whose whole string is
`"need:<id>"`, in order, and those of each entry of an `all` (field `of[<i>].<field>`). A `need` check names its need
by `id` (its own form) and is not counted here.

```ts
function checkNeedRefs(k: unknown): { field: string; need: string }[]
```

### `withCheckArg` <Badge type="info" text="function" />

A check with one argument set: `field` as `checkNeedRefs` names it (`mind`, or `inputs.channel`, never inside `all`).

```ts
function withCheckArg<K>(k: K, field: string, v: unknown): K
```

### `providerWord` <Badge type="info" text="const" />

The engine's word of a provider (claude, codex, local, telegram, none): what a part is applied with when an argument
names the need it is bound to (`resolveRefs`), and what a `part` check compares with the part's marker.

```ts
const providerWord = (id: unknown): string | undefined => …
```

### `resolveCheckNeeds` <Badge type="info" text="function" />

A check with each `"need:<id>"` argument replaced by the provider id that need is bound to (`provider(id)`):
`model { mind: "need:mind" }` bound to `local` reads `model { mind: "local" }`. Undefined when a need it names has no
provider (unmet, or an optional need left out): the check does not apply.

```ts
function resolveCheckNeeds<K>(k: K, providerOf: (need: string) => string | undefined): K | undefined
```

### `mindOfModel` <Badge type="info" text="const" />

The provider of a "provider/model" id, among the minds.

```ts
const mindOfModel = (model: unknown) => …
```

### `candidates` <Badge type="info" text="function" />

The providers a need may take, from what it says alone (kind, accept, model, features): no machine, no owner. An
opt-in provider (`owner-chrome`) is one only when the owner enabled it or the need names it in `accept`.

```ts
function candidates(n: Pick<NeedOf, "kind" | "accept" | "model" | "features">, enabled: readonly string[] = []): Provider[]
```

### `Setup` <Badge type="info" text="interface" />

The owner's setup on this machine: their default per kind (onboarding answers), the providers already connected, the preset.

```ts
interface Setup {
  /** Their default provider per kind ("my install"). */
  owner?: Partial<Record<NeedKind, string>>;
  /** Providers already connected on this machine (their sign-in holds). */
  connected?: readonly string[];
  /** The preset "100% local": only providers that keep everything on the machine. */
  localOnly?: boolean;
  /** The owner's own pick per need ("change", or the preset "customise"). */
  picked?: Readonly<Record<string, string>>;
  /** Opt-in providers the owner turned on (`owner-chrome`); the owner's own default of a kind counts as turned on. */
  enabled?: readonly string[];
  /** The providers the machine's runtime proposes, by kind (its manifest's `provides`); a kind left out: every one. */
  carried?: Partial<Record<string, readonly string[]>>;
}
```

### `BindStatus` <Badge type="info" text="type" />

```ts
type BindStatus = "bound" | "connect" | "choose" | "unmet" | "skip";
```

### `Binding` <Badge type="info" text="interface" />

```ts
interface Binding {
  need: string; kind: NeedKind;
  status: BindStatus;
  /** The provider: bound, to connect, or preselected when the owner is asked. */
  provider?: string;
  /** Every provider the owner may pick, recommended first. */
  candidates: string[];
  /** The providers only this machine's resources leave out: shown greyed, never bound. */
  tooBig?: string[];
  /** The minds only the machine's runtime leaves out: shown greyed, never bound. */
  notCarried?: string[];
  /** What is known of a candidate already on the machine (`Host.facts`), per provider id: said on its choice. */
  facts?: Record<string, FoundFacts>;
  /** The rule of `bind` that decided (0: the owner's own pick). */
  rule: 0 | 2 | 3 | 4 | "4b" | 5 | 6;
  optional: boolean;
  /** Why no provider fits (rule 2). */
  reason?: Text;
  /** A browser: the sites where the agent must be signed in. */
  sites?: string[];
  /** A mind whose need writes `tier` (RFC 0028): how strong a model; absent, `strong` (or the pinned `model`). */
  tier?: MindTier;
  /** A mind whose need pins a model: that model (the consent step then names no tier). */
  model?: string;
}
```

### `ownerFromAnswers` <Badge type="info" text="function" />

The engine's answers file (~/.config/alta/onboarding.json) → the owner's default per kind (the owner profile):
`model` (the engine's own key for the mind: local, claude, codex), else `default_model` ("provider/model" or a word),
`channel` (telegram or none), `embeddings` (ollama, openai or voyage: the provider's word, RFC 0005 §1), `rerank`
(none or voyage, RFC 0066) and
`database` (own or existing, RFC 0015).

```ts
function ownerFromAnswers(a: Record<string, unknown> | null | undefined): Partial<Record<NeedKind, string>>
```

### `ownerAnswer` <Badge type="info" text="function" />

The keys of the engine's answers file that keep the owner's default of a kind (the inverse of ownerFromAnswers):
what a `system` chart's need step writes, and the machine's default when the owner changes it (RFC 0031 §6). The
browser is kept by its provider id, the voice and the transcription by their provider's word.

```ts
function ownerAnswer(kind: NeedKind, providerId: string): Record<string, string> | undefined
```

### `Beside` <Badge type="info" text="type" />

The provider of each kind a chart goes with, as far as it is known: what a provider that works `beside` one reads.

```ts
type Beside = Partial<Record<NeedKind, string>>;
```

### `worksBeside` <Badge type="info" text="const" />

Does this provider work with those the chart goes with (`beside`)? Yes while that kind has no provider yet.

```ts
const worksBeside = (p: Provider, going: Beside): boolean => …
```

### `besideReason` <Badge type="info" text="const" />

Why a provider is not offered here: it works with other providers of the kind it goes beside.

```ts
const besideReason = (p: Provider): Text => …
```

### `fitting` <Badge type="info" text="function" />

Rule 1 for one need: the candidates that also fit this machine and the owner's preset, recommended first.

```ts
function fitting(n: NeedOf, host?: Host, localOnly = false, enabled: readonly string[] = [], going: Beside = {}): Provider[]
```

### `hostHolding` <Badge type="info" text="function" />

The host as something already answered sees it: what its providers were found with counts as found. The Postgres an
installed chart keeps its data in may be stopped or too busy to answer when the machine is read; it stays the answer,
and its own proof says what is wrong. The same for its resources (`kept`): they are asked of a provider before it is
chosen. Once it is, a disk that filled up or a smaller machine never puts another one in its place (the memory
indexed on this machine by an online service). Never another provider in its place without a question.

```ts
function hostHolding<H extends Host | undefined>(host: H, answered: Readonly<Record<string, unknown>> | undefined): H
```

### `tooBig` <Badge type="info" text="function" />

The providers this machine is only too small for: they fit but for their `resources`. A need step keeps them in view,
greyed with what is missing (RFC 0018); nothing ever binds them.

```ts
function tooBig(n: NeedOf, host?: Host, localOnly = false, enabled: readonly string[] = [], going: Beside = {}): Provider[]
```

### `hostCarries` <Badge type="info" text="function" />

Can this host carry this provider: hosted or not, its system, a screen, its resources.

```ts
function hostCarries(p: Provider, host: Host): boolean
```

### `bind` <Badge type="info" text="function" />

Binds every need of a chart (pure). The first rule that applies:
1. candidates: right kind, inside `accept`, with the `features`, the pinned `model`, that this machine can carry and
   its runtime proposes (`carried`)
   and, with "100% local", local only; 2. none: unmet, with the reason (the chart is greyed, never hidden);
3. one candidate (pinned): bound when connected, else a connection; 4. `reuse` owner and the owner's default is
a candidate: bound, no question; 4b. the need's `default` is a candidate (the machine can carry it) and none of the
rules before applies: bound, no question (RFC 0005 §1); 5. another candidate already connected: proposed, preselected, one question;
6. nothing connected: a choice, recommended first by `prefer` then by the engine, then the connection.
The owner's own pick (`setup.picked`) comes before 3 when it is a candidate. An optional need asks for no connection
by itself: rules 3 to 6 keep only its candidates already connected (or that need none, or whose sign-ins are
those of a connected provider) and those another need of the chart goes with (bound, or to connect); with none, it
is left out (`skip`, "not connected yet"), unticked: the owner who ticks it picks a provider (rule 0), connected
then like any pick. `none`, picked: left out (rule 0). A kind whose providers work beside another kind's (`beside`:
the ranking, beside the embeddings) is bound after it: only the providers that go with it are candidates.

```ts
function bind(chart: { needs?: unknown }, setup: Setup = {}, machine?: Host): Record<string, Binding>
```

### `followingBindings` <Badge type="info" text="function" />

The providers of the needs that follow `need` (their kind works `beside` its own), once it goes with another one:
need id → provider. An owner's own choice stays when it still can; one that was the only possible (the ranking of a
memory indexed with Voyage AI) was nobody's choice, so the chart's rules bind it again.

```ts
function followingBindings(chart: { needs?: unknown }, setup: Setup, need: string, providerId: string, machine?: Host): Record<string, string>
```

### `canPick` <Badge type="info" text="const" />

Can the owner pick `p` for this need: one of its candidates, or `none` for an optional need (left unticked).

```ts
const canPick = (b: Binding, p: string): boolean => …
```

### `bindingValues` <Badge type="info" text="function" />

The provider each need goes with (bound, to connect, or preselected), as the `chosen` map keys "need:&lt;id&gt;".

```ts
function bindingValues(b: Record<string, Binding>): Record<string, string>
```

### `bindingWords` <Badge type="info" text="function" />

The words of one binding on the consent step: "Thinking with the Claude subscription, a strong model". No subject: a chart's title is
singular or plural ("The core agents"), so the words never take a verb that agrees with it.

```ts
function bindingWords(b: Binding): Text
```

### `factsWords` <Badge type="info" text="function" />

Something already on the machine in words, with what is known of it: "PostgreSQL 18, installed with Homebrew, on port
5432". Undefined when nothing is known.

```ts
function factsWords(name: string, f: FoundFacts | undefined): { en: string; fr: string } | undefined
```

### `bindingLines` <Badge type="info" text="function" />

One line per need for the consent step: "- Thinking with the Claude subscription · change". `words` false: no
"· change" (an interface that draws a Change control on the need step itself, RFC 0003 "How it is shown").

```ts
function bindingLines(b: Record<string, Binding>, words = true): { en: string[]; fr: string[] }
```

### `sitesOf` <Badge type="info" text="const" />

The sites of a browser need (the strings it lists), empty for another kind.

```ts
const sitesOf = (n: { kind?: NeedKind; sites?: unknown }): string[] => …
```

### `siteService` <Badge type="info" text="function" />

The online service of one site a browser need signs in to (external.services shape): the browser is local, the site is not.

```ts
function siteService(needId: string, site: string, index: number, optional = false)
```

### `SiteSignin` <Badge type="info" text="interface" />

A generated sign-in step of a browser need: one per site.

```ts
interface SiteSignin { id: string; need: string; provider: string; site: string; title: Text; hint: Text }
```

### `SIGNIN_BROWSER` <Badge type="info" text="const" />

The browser whose sites are signed in to by a window of its own and read by a check (RFC 0038 §2): the agent's own
(`browser.signin`, `browser { site }`). Another browser's sites are signed in to by hand, the owner's word proving it.

```ts
const SIGNIN_BROWSER = "agent-chrome"
```

### `siteSignins` <Badge type="info" text="function" />

"Sign in to mail.google.com in the agent's browser": one per site of a bound browser. The owner types their
password into the real site, in the bound browser; nothing passes through the engine. With the agent's own browser a
window of it opens on the site and its check reads the session it keeps (RFC 0038 §2); with another, the owner's
word proves it (the step says so).

```ts
function siteSignins(b: Binding): SiteSignin[]
```

### `needService` <Badge type="info" text="function" />

The online service a bound provider adds (external.services shape), or undefined for a local one.

```ts
function needService(needId: string, p: Provider, optional = false)
```
