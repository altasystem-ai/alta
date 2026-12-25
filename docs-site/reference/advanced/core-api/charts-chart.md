---
title: "core/charts/chart.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/chart.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/chart.ts"><code>core/charts/chart.ts</code></a> · <code>npm run docs:gen</code></p>

The Agent Chart (alta.chart/0.1, docs/standards/alta-chart-0.1.md): the one format of anything a person installs and configures on their own machine. A chart is data: it names executors, checks, sign-in tools and repair kinds from closed lists that live in code. Nothing in it is run as code, there is no templating language, and nothing is written before the owner agrees to a plan card. `checkChart(chart, env)` returns the problems, each written "&lt;field&gt;: &lt;message&gt; (&lt;rule id&gt;)"; empty means valid. The same function runs in `alta lint` and in the server before an install. `core/` reads no disk: the files of the chart folder are given by the caller (`env.files`).

**Standards that cite this file**: [alta.chart/0.1: the Agent Chart](/reference/advanced/specs/alta-chart-0.1)

## Exports

### `CHART_SCHEMA` <Badge type="info" text="const" />

```ts
const CHART_SCHEMA = "alta.chart/0.1"
```

### `agentSkills` <Badge type="info" text="function" />

The chart's own skills an agent gets for the chosen values (§9, RFC 0027): the slugs its entry lists, in its order,
each one a skill `{ slug, path }` of the chart whose `when` holds. A skill whose `when` does not hold is not wanted:
not given, not checked, not missing.

```ts
function agentSkills(chart: { agents?: unknown; skills?: unknown }, agent: unknown, chosen: Record<string, unknown> = {}): string[]
```

### `ChartKind` <Badge type="info" text="type" />

```ts
type ChartKind = "agent" | "team" | "module" | "package" | "skill" | "system" | "runtime" | "content" | "bundle";
```

### `CHART_KINDS` <Badge type="info" text="const" />

```ts
const CHART_KINDS: readonly ChartKind[]
```

### `isContentChart` <Badge type="info" text="const" />

A content chart (kind `content`) is data for an app and nothing else: its extensions (§3a). It has no part, agent,
sign-in or need, asks for no capability, writes nothing on the machine, and is local by construction.

```ts
const isContentChart = (c: { kind?: unknown } | null | undefined): boolean => …
```

### `RESERVED_IDS` <Badge type="info" text="const" />

```ts
const RESERVED_IDS = ["tests", "docs", "index"]
```

### `RESERVED_PREFIXES` <Badge type="info" text="const" />

Id prefixes kept for Alta's own charts (origin "alta") and the official repository's official publishers
 (docs/oss/MARKETPLACE-MODERATION.md#ids). The charts repository's check-pr keeps the same list.

```ts
const RESERVED_PREFIXES = ["alta-", "core-", "openclaw-", "claude-", "official-"] as const
```

### `reservedPrefix` <Badge type="info" text="const" />

```ts
const reservedPrefix = (id: string): string | undefined => …
```

### `SIGNIN_EXECUTORS` <Badge type="info" text="const" />

The connection executors a sign-in may use: they declare `secret` and connect an account or a device.

```ts
const SIGNIN_EXECUTORS = ["signin.cli", "setup.other-signin", "channel.connect", "channel.pair-approve", "connector.connect", "tablet.pair", "flow.secret"] as const
```

### `CHART_FLOW` <Badge type="info" text="const" />

A flow a chart ships: the folder `flows/<flow id>` of the chart.

```ts
const CHART_FLOW = /^flows\/([a-z][a-z0-9-]{1,40})$/
```

### `MAX_CHART_FLOWS` <Badge type="info" text="const" />

```ts
const MAX_CHART_FLOWS = 8
```

### `OWNER_RENDER_NAMES` <Badge type="info" text="const" />

`{{name}}` marks the engine replaces in an agent's text files when it renders the workspace (alta-chart §9, "Render
marks"): the owner marks always get a value on any machine; an engine mark only on a machine the engine set up, else
it stays as written (`chart.render-engine`, a warning in a community chart).

```ts
const OWNER_RENDER_NAMES = ["owner_slug", "owner_display", "language", "timezone", "home", "space", "space_title"] as const
```

### `ENGINE_RENDER_NAMES` <Badge type="info" text="const" />

```ts
const ENGINE_RENDER_NAMES = ["agents", "engine", "os_repo", "model_primary", "template_ref", "telegram_group", "telegram_topic"] as const
```

### export … <Badge type="info" text="re-export" />

The marks of a project instance (RFC 0029 §3): `project`, `project_title`; `project_path` only for executors (`chart.project-mark`).

```ts
export { PROJECT_RENDER_NAMES };
```

### `RENDER_NAMES` <Badge type="info" text="const" />

```ts
const RENDER_NAMES = [...OWNER_RENDER_NAMES, ...ENGINE_RENDER_NAMES, ...PROJECT_RENDER_NAMES] as const
```

### `HOOK_KINDS` <Badge type="info" text="const" />

```ts
const HOOK_KINDS = ["value", "section", "record", "addendum", "extend"] as const
```

### `NOT_A_PROOF` <Badge type="info" text="const" />

Check types of the protocol a chart's proof may not name: `answer` is the owner's answer, held by the renderer, not
a state of the machine. A check type an app registered (core/steps/checks.ts) is refused in a proof too: it reads what
the app holds. A proof names the server's read-only checks (and `host`).

```ts
const NOT_A_PROOF = ["answer"]
```

### `CHEAP_CHECKS` <Badge type="info" text="const" />

Check types that cost nothing (an `alive` proof may only use these): no model call, no network beyond 127.0.0.1 and
the tools' own status commands.

```ts
const CHEAP_CHECKS = ["identity", "module", "automation", "config", "file", "skill", "mcp", "service", "bin", "signin", "model", …
```

### `Duration` <Badge type="info" text="type" />

```ts
type Duration = string;
```

### `durationS` <Badge type="info" text="function" />

Seconds of a duration ("5m", "1h", "26h", "7d"), or null.

```ts
function durationS(d: unknown): number | null
```

### `Signin` <Badge type="info" text="interface" />

```ts
interface Signin {
  use: (typeof SIGNIN_EXECUTORS)[number];
  args?: Record<string, string | number | boolean>;
  proof: Check;
  why: Text;
  optional?: boolean;
  when?: When;
  requires?: string[];
}
```

### `Permissions` <Badge type="info" text="interface" />

```ts
interface Permissions {
  tools: { allow: string[]; deny: string[] };
  exec?: { mode: "deny" | "allowlist"; allow?: { bin: string }[] };
  /** Channels it may write to: a pinned kind (telegram, whatsapp, slack, discord) or a channel need ("need:<id>"). */
  channels?: string[];
}
```

### `ChartAgent` <Badge type="info" text="interface" />

```ts
interface ChartAgent {
  id: string; name: Text; emoji?: string; role?: AgentRole; domain?: string;
  /** One sentence of what the agent does, so an interface shows words (§9). */
  summary?: Text;
  files: string[];
  /** A mind need ("need:<id>"), or a pinned form: a value, an engine decision, an exact model. */
  model: string | { from: string } | { decision: string } | { id: string };
  fallbacks?: string[];
  /** A channel need ("need:<id>"), or a pinned channel. */
  channel?: string | { kind: "telegram" | "whatsapp" | "none"; session?: string };
  permissions: Permissions;
  wake?: string[];
  /** The chart's own skills this agent gets in its workspace: slugs of `skills[]` entries `{ slug, path }` (§9). */
  skills?: string[];
  /** The chart's plugins this agent gets: names of `plugins` (§10b). Their skills and servers' tools are added to its own. */
  plugins?: string[];
  /** Never written by a chart: this entry is the machine's main agent (core/plugins/expand.ts). */
  on?: "main";
  watch?: { function: string; controller: string; mother: string; watches: string[] };
  instance?: string[];
  when?: When;
  /** Origin alta only: what the engine's render of a core agent needs beyond these fields (its own contract). */
  engine?: Record<string, unknown>;
  /** Whom it may open a thread with, who may open one with it, the work it takes (§9, RFC 0023). */
  threads?: AgentThreads;
}
```

### `MainAgent` <Badge type="info" text="interface" />

The runtime's own main agent, as a system chart describes it (§9, "The main agent"). A closed object: `name` (a Text
or a reference "$&lt;id&gt;" to one text value) and `requires` (the parts its generated part `main` comes after). Written so that it can take more fields later (a mind need,
`model: "need:<id>"`) without breaking a chart.

```ts
interface MainAgent {
  name?: Text | string;
  /** What the generated part `main` requires: the chart's part that sets the main agent up, as a part's `requires`. */
  requires?: string[];
  /** The role the main agent holds in the space `default` (`{ "default": "lead" }`, RFC 0032). */
  roles?: Record<string, string>;
}
```

### `MAIN_KEYS` <Badge type="info" text="const" />

The fields `main` accepts.

```ts
const MAIN_KEYS = ["name", "requires", "roles"] as const
```

### `Automation` <Badge type="info" text="interface" />

```ts
interface Automation {
  key: string; title: Text; agent: string;
  /** Required unless an `x-<runtime>` block starts it (alta-runtime §7). */
  schedule?: { cron: string; tz: string } | { daily: string } | { every: Duration };
  message: string;
  /** The edition of the chart's `output` it makes (§9b). */
  edition?: string;
  spends: "none" | "model";
  /** Installed without it on a runtime that cannot schedule (alta-runtime §5.3). */
  optional?: true;
  when?: When;
  /** What only that runtime does (alta-runtime §7): `{ trigger: "automations/<key>.trigger.js" }`, origin alta only. */
  [ext: `x-${string}`]: { trigger?: string } | undefined;
}
```

### `SERVICE_PROTOCOLS` <Badge type="info" text="const" />

How a service with a port answers (§9): `http` an HTTP request, `tcp` a plain connection (a queue, a database).

```ts
const SERVICE_PROTOCOLS = ["http", "tcp"] as const
```

### `Service` <Badge type="info" text="interface" />

```ts
interface Service { id: string; label: PerOS<string>; port?: number; protocol?: (typeof SERVICE_PROTOCOLS)[number]; health?: Check; when?: When }
```

### `Hook` <Badge type="info" text="interface" />

```ts
interface Hook { kind: (typeof HOOK_KINDS)[number]; contract: 1; doc: string; args?: unknown; pattern?: string; default?: unknown; target?: string; field?: string; maxLines?: number; timeoutS?: number; heading?: string; when?: "render" }
```

### `Package` <Badge type="info" text="type" />

```ts
type Package =
  | { type: "chart" }
  | { type: "alta-module"; scripts: PerOS<{ install: string; check: string; checkArgs?: string[]; selftest?: string; download?: string }>; module?: Record<string, unknown> }
  | { type: "skill"; ref: string; version: string; sha256: string }
  | { type: "data" };
```

### `MAX_DOWNLOADS` <Badge type="info" text="const" />

At most this many files in a part's `downloads`.

```ts
const MAX_DOWNLOADS = 16
```

### `ChartPart` <Badge type="info" text="interface" />

```ts
interface ChartPart {
  id: string; title?: Text; do: string;
  args?: Record<string, string | number | boolean>;
  requires?: string[];
  when?: When;
  /** Where this part exists (core/platform/platform.ts `HostCond`): absent, everywhere. Elsewhere it counts as done for `requires`. */
  host?: HostCond;
  resources?: Resources;
  /** What it downloads: files under `~/`, there once the download is whole. All of them there, the add says nothing is left to download. */
  downloads?: string[];
  undo?: "auto" | "command" | "archive" | "none";
  /** More careful than the machine's repair policy, never less: what this part installed is asked, unless the owner gave a standing grant. Absent: the machine's policy. */
  repair?: "ask";
  proof: Check[];
}
```

### `AliveProof` <Badge type="info" text="interface" />

`part`: the part of this chart the proof watches (its failure offers that part's step); absent, the machine's policy applies.

```ts
interface AliveProof {
  id: string;
  /** What the proof says, in words; without it, the standard sentence of its check type (§12). */
  title?: Text;
  check: Check; every?: Duration; grace?: number; when?: When; repair?: string[]; part?: string }
```

### `Proofs` <Badge type="info" text="interface" />

```ts
interface Proofs { installed?: Check[]; ready: Check[]; alive?: AliveProof[] }
```

### `Requires` <Badge type="info" text="interface" />

```ts
interface Requires { alta?: string; runtime?: Record<string, string>; charts?: RequiredChart[] }
```

### `ChartPrivacy` <Badge type="info" text="type" />

```ts
type ChartPrivacy = "personal" | "shareable";
```

### `PRIVACY_KINDS` <Badge type="info" text="const" />

The kinds that may say `privacy`: what holds an owner's own words (agents, teams) or code they may share.

```ts
const PRIVACY_KINDS: readonly ChartKind[]
```

### `chartPrivacy` <Badge type="info" text="const" />

A chart's privacy: `shareable` only when it says so; absent means `personal`.

```ts
const chartPrivacy = (c: { privacy?: unknown }): ChartPrivacy => …
```

### `privacyFindings` <Badge type="info" text="function" />

```ts
function privacyFindings(text: string, keywords: readonly RegExp[] = []): string[]
```

### `SECRET_FILE` <Badge type="info" text="const" />

A file whose name says it holds secrets: `.env` (never its `.env.example`), a private key, a key store.

```ts
const SECRET_FILE = /(^|\/)(\.env(?!\.(example|sample|template)$)(\.[^/]*)?|\.netrc|\.npmrc|\.pypirc|id_(rsa|dsa|ecdsa|ed25519)|[^/]+\.(pem| …
```

### `CHART_CATEGORIES` <Badge type="info" text="const" />

Categories a chart may be listed under (closed, at most 3 per chart).

```ts
const CHART_CATEGORIES = ["assistant", "writing", "research", "media", "home", "work", "developer", "system"] as const
```

### `ChartCategory` <Badge type="info" text="type" />

```ts
type ChartCategory = (typeof CHART_CATEGORIES)[number];
```

### `Publisher` <Badge type="info" text="interface" />

Who publishes a chart: never an e-mail.

```ts
interface Publisher { id: string; name: string; url?: string }
```

### `SPDX_COMMON` <Badge type="info" text="const" />

SPDX identifiers most charts use; `LicenseRef-<name>` names the author's own terms. Others are a warning, not an error.

```ts
const SPDX_COMMON = ["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "MPL-2.0", "GPL-2.0-only", "GPL-2.0-or-later", …
```

### `isSpdx` <Badge type="info" text="function" />

Is a license an SPDX expression of the common identifiers (AND, OR, WITH, parentheses, LicenseRef-…)?

```ts
function isSpdx(license: unknown): boolean
```

### `CHART_STATUSES` <Badge type="info" text="const" />

`ready` (default), `draft` (listed, refused at install) or `soon` (announced: listed, never installable, RFC 0019).

```ts
const CHART_STATUSES = ["ready", "draft", "soon"] as const
```

### `ChartStatus` <Badge type="info" text="type" />

```ts
type ChartStatus = (typeof CHART_STATUSES)[number];
```

### `ChartPreview` <Badge type="info" text="interface" />

One preview of a chart (RFC 0019): a picture or a short sound of what it makes, a file of the chart folder that is
shown or played, never run. `when` follows the choice being made (a value, or the provider a need is bound to).
 
 `file` is one path, or one per language (`{ en, fr }`) when what it shows is written in words.

```ts
interface ChartPreview { file: Text; caption: Text; when?: When }
```

### `PREVIEW_KEYS` <Badge type="info" text="const" />

```ts
const PREVIEW_KEYS = ["$comment", "file", "caption", "when"] as const
```

### `MAX_PREVIEWS` <Badge type="info" text="const" />

At most this many previews; a picture weighs at most 512 KB, a sound 1 MB (about 30 seconds).

```ts
const MAX_PREVIEWS = 6
```

### `PREVIEW_IMAGE` <Badge type="info" text="const" />

```ts
const PREVIEW_IMAGE = /\.(png|webp)$/i
```

### `PREVIEW_AUDIO` <Badge type="info" text="const" />

```ts
const PREVIEW_AUDIO = /\.(opus|mp3)$/i
```

### `PREVIEW_IMAGE_MAX` <Badge type="info" text="const" />

```ts
const PREVIEW_IMAGE_MAX = 512 * 1024
```

### `PREVIEW_AUDIO_MAX` <Badge type="info" text="const" />

```ts
const PREVIEW_AUDIO_MAX = 1024 * 1024
```

### `previewKind` <Badge type="info" text="const" />

A preview's kind, from its file's extension; undefined when it is neither a picture nor a sound.

```ts
const previewKind = (file: unknown): "image" | "audio" | undefined => …
```

### `Chart` <Badge type="info" text="interface" />

```ts
interface Chart {
  schema: typeof CHART_SCHEMA;
  id: string; version: string; kind: ChartKind; status?: ChartStatus;
  title: Text; summary: Text; why?: Text; author: string; license: string; price: "free" | "paid";
  origin: "alta" | "community"; verified?: boolean; source?: ChartSource;
  /** Who may see it: `personal` (the default: the owner's own, kept private) or `shareable` (may be published). */
  privacy?: ChartPrivacy;
  /** What it needs of the network at run time (§8, "External services and locality"). Absent: not declared. */
  locality?: Locality;
  /** The online services it talks to. */
  external?: External;
  publisher?: Publisher;
  /** A connector (§3c, RFC 0031): what installing it connects the machine to. Never listed as a card. */
  connects?: Connects;
  homepage?: string;
  keywords?: string[];
  categories?: ChartCategory[];
  /** A .png or .webp file of the chart, 256 KB at most. */
  icon?: string;
  /** What changed in this version, in plain words. */
  changes?: Text;
  /** What the chart makes, shown before it is added (RFC 0019): files of the chart, each following a choice or not. */
  previews?: ChartPreview[];
  support: Support; resources?: Resources;
  requires?: Requires;
  capabilities: Capability[];
  /** What it needs, by kind (a mind, a channel), bound by the owner to a provider (section "Needs"). */
  needs?: Record<string, NeedDecl>;
  values?: Record<string, Value>;
  /** Values shown together: one screen of the add, one block of the chart's page (RFC 0055). */
  groups?: ValueGroup[];
  signins?: Record<string, Signin>;
  agents?: ChartAgent[];
  /** `title`: the skill's name in words; without it, the name written in its `SKILL.md` (§9). `when`: a skill of its
   *  own that its agents get only while a value holds (a mission turned on); a pinned skill's part has its own `when`. */
  skills?: (({ slug: string; path: string; when?: When; /** The plugin it comes from, and whether it holds programs: never written by a chart. */ plugin?: string; programs?: true } | { ref: string; version: string; sha256: string }) & { title?: Text })[];
  automations?: Automation[];
  /** The events its agents and programs say (alta-event-0.1): each is `chart.<chart id>.<name>` on the machine. */
  events?: ChartEventDecl[];
  /** The flows it ships (alta-flow-0.1): folders of the chart, `flows/<flow id>`, each added by a part `flow.add`. */
  flows?: string[];
  /** The knowledge of its space (alta-knowledge-0.1 §3): the blocks its agents may propose, the blocks they read, the kinds of documents they write. */
  knowledge?: Knowledge;
  /** What an agent settles with the owner in a conversation once the chart is installed (RFC 0056). */
  personalize?: Personalize;
  /** What it makes, in blocks Alta lays out: a page, a message, a speech (RFC 0057). */
  output?: Output;
  services?: Service[];
  uses?: string[];
  /** Local models the chart pulls (the targets of its `model.pull` repairs). */
  models?: string[];
  hooks?: Record<string, Hook>;
  package?: Package;
  /** The MCP servers it gives its agents (§10a): each installed by a generated part `mcp-<server>`. */
  mcp?: McpServers;
  /** The Agent Plugins it gives its agents (§10b), each in its folder `plugins/<name>/`. */
  plugins?: Record<string, ChartPlugin>;
  parts: ChartPart[];
  proofs: Proofs;
  repairs?: Repair[];
  /** Kind `runtime` only: the adapter this chart installs (alta-runtime §8). */
  runtime?: string;
  /** Kind `system` only: the runtime's own main agent, which the runtime already has (never created nor removed). */
  main?: MainAgent;
  /** Data for apps, by app id (§3a): read by the app that registers it, never by the protocol; never run. */
  extensions?: Record<string, Record<string, unknown>>;
  /** Installed per space or once per machine, and the roles it gives its agents in its space (§3b, RFC 0020). */
  space?: ChartSpace;
  review?: { reviewer?: { at: string; verdict: "pass" | "warn"; note?: Text }; guardian?: { at: string; touches: string[] } };
}
```

### `ChartFile` <Badge type="info" text="interface" />

One file of the chart folder, as the caller read it: its size, its text when it is a text file, and whether it is a link that leaves the folder.

```ts
interface ChartFile {
  size: number; text?: string; escapes?: boolean;
  /** A file of a plugin whose first bytes are those of a program (core/plugins/plugin.ts `runs`). */
  runs?: boolean;
}
```

### `ChartEnv` <Badge type="info" text="interface" />

```ts
interface ChartEnv {
  /** Executors this build knows (default: the closed list). */
  executors?: readonly ExecutorInfo[];
  /** The validators of the extensions this reader knows (default: those registered, core/charts/extensions.ts). */
  extensions?: readonly ExtensionValidator[];
  /** What the caller gives each app's validator, by app id (opaque to the protocol: an app's own environment). */
  apps?: Record<string, unknown>;
  /** The files of the chart folder, by relative path ("chart.json", "agents/brief/SOUL.md"…). Absent: files are not checked. */
  files?: Record<string, ChartFile>;
  /** The name of the folder that holds chart.json (must equal the id). */
  folder?: string;
  /** Other charts known (installed, or of the same catalog): for cycles of `requires.charts` and services. */
  others?: readonly (Pick<Chart, "id" | "requires" | "services"> & Partial<Pick<Chart, "kind" | "version" | "space" | "hooks" | "agents">>)[];
  /** The owner's private keyword list (one expression per line of their local file), applied to a shareable chart. */
  privacyKeywords?: readonly RegExp[];
}
```

### `ChartProblem` <Badge type="info" text="interface" />

A problem, before it is written as one line.

```ts
interface ChartProblem { rule: string; field: string; msg: string; level?: "warning" }
```

### `formatChartProblem` <Badge type="info" text="const" />

```ts
const formatChartProblem = (p: ChartProblem) => …
```

### `chartRuleOf` <Badge type="info" text="const" />

The rule id at the end of a problem line, or undefined.

```ts
const chartRuleOf = (line: string) => …
```

### `chartTexts` <Badge type="info" text="function" />

Every Text of a chart (any `{ en, fr }` object outside its extensions), with its field, in the order of the file.

```ts
function chartTexts(c: unknown): [string, { en: string; fr: string }][]
```

### `addressWords` <Badge type="info" text="function" />

The words of a Text that address the reader (§3, "Texts address nobody"): French tu and vous (an error), English
you and your (a warning). Empty: the text addresses nobody.

```ts
function addressWords(t: { en?: unknown; fr?: unknown }): { fr: string[]; en: string[] }
```

### `safePath` <Badge type="info" text="const" />

A path inside the chart: relative, with `/`, never `..`, never absolute.

```ts
const safePath = (p: unknown) => …
```

### `rootFolder` <Badge type="info" text="const" />

The folder of Alta's charts that are a whole folder of the Alta OS repository, not named after their id: the system
chart (found by its kind `system`) is `engine/`, the core agents `agents/`. Undefined for any other chart.

```ts
const rootFolder = (c: Pick<Chart, "id" | "kind" | "origin">): string | undefined => …
```

### `agentDir` <Badge type="info" text="const" />

Where an agent's files are, in its chart folder: agents/&lt;id&gt;/, or &lt;id&gt;/ for the core agents (the folder agents/ itself).

```ts
const agentDir = (c: Pick<Chart, "id" | "origin">, agent: string) => …
```

### `chartProblems` <Badge type="info" text="function" />

The structured problems of a chart (and its warnings, `level: "warning"`).

```ts
function chartProblems(input: unknown, env: ChartEnv = {}): ChartProblem[]
```

### `checkChart` <Badge type="info" text="function" />

Problems of a chart, one line each, warnings left out (empty = valid).

```ts
function checkChart(c: unknown, env: ChartEnv = {}): string[]
```

### `chartWarnings` <Badge type="info" text="function" />

Warnings of a chart, one line each.

```ts
function chartWarnings(c: unknown, env: ChartEnv = {}): string[]
```

### `widenings` <Badge type="info" text="function" />

What a new version adds that the owner never agreed to: a capability, a tool, an exec entry, a channel, a sign-in, a
peer, a task or a higher limit of an agent's threads,
a repair (its id, kind and target), an online service, a host, a kind of data that leaves the machine, or a less local `locality`. A widening always needs the consent screen again and is never applied in the background.

```ts
function widenings(old: Chart, next: Chart): string[]
```

### `widens` <Badge type="info" text="const" />

```ts
const widens = (old: Chart, next: Chart) => …
```

### `partHere` <Badge type="info" text="function" />

Is this part on this host: its `when` holds, its `host` holds, and its executor runs on this system. A part that is
not counts as done for `requires` (alta-chart §11). No host: every host (its step then carries `host`).

```ts
function partHere(p: ChartPart, chosen: Record<string, unknown>, host?: Host): boolean
```

### `partOrder` <Badge type="info" text="function" />

The parts that hold for these values (and this host), in the order they run: `requires` first, then the order of the list.

```ts
function partOrder(c: Chart, chosen: Record<string, unknown> = {}, host?: Host): ChartPart[]
```
