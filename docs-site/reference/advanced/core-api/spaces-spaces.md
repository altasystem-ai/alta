---
title: "core/spaces/spaces.ts"
type: "reference"
outline: [2,3]
---

# `core/spaces/spaces.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/spaces/spaces.ts"><code>core/spaces/spaces.ts</code></a> · <code>npm run docs:gen</code></p>

alta.spaces/0.1: the spaces of a machine (docs/standards/alta-spaces-0.1.md, RFC 0020). A space is a named partition of the machine: its chart instances, its connections, its place to talk. The file `~/.config/alta/spaces.json` is written by the server only; this module is the format, pure: the types, `spacesProblems` and `checkSpaces`, the scope of a chart and the problems of its `space` field (alta-chart-0.1 §3b), and the names an instance's objects take in the runtime (`runtimeName`, `altaServerName`). No disk, no clock, no network.

**Standards that cite this file**: [alta.chart/0.1: the Agent Chart](/reference/advanced/specs/alta-chart-0.1) · [alta.spaces/0.1: the spaces of a machine](/reference/advanced/specs/alta-spaces-0.1) · [alta.thread/0.1: threads between agents of one space](/reference/advanced/specs/alta-thread-0.1)

## Exports

### export … <Badge type="info" text="re-export" />

```ts
export { DEFAULT_SPACE, isSpaceId, RESERVED_SPACE_IDS, SPACE_ID };
```

### `SPACES_FORMAT` <Badge type="info" text="const" />

```ts
const SPACES_FORMAT = "alta.spaces/0.1"
```

### `MAX_SPACES` <Badge type="info" text="const" />

The most spaces a machine has (open question 7 of RFC 0020).

```ts
const MAX_SPACES = 16
```

### `SPACE_TITLE_MAX` <Badge type="info" text="const" />

```ts
const SPACE_TITLE_MAX = 60
```

### `MAX_TALK` <Badge type="info" text="const" />

The most channel groups of one space.

```ts
const MAX_TALK = 4
```

### `MAX_SPACE_SITES` <Badge type="info" text="const" />

The most sites one space's browser keeps.

```ts
const MAX_SPACE_SITES = 64
```

### `MACHINE_SCOPE` <Badge type="info" text="const" />

The words of a chart instance's scope: a space id, or `machine` (installed once per machine, in no space).

```ts
const MACHINE_SCOPE = "machine"
```

### `DEFAULT_SPACE_TITLE` <Badge type="info" text="const" />

The title the server gives `default` when it writes the file for the first time (the owner may rename it).

```ts
const DEFAULT_SPACE_TITLE = { en: "This machine", fr: "Cette machine" } as const
```

### `TALK_ID` <Badge type="info" text="const" />

The id of a channel group of a space.

```ts
const TALK_ID = /^[a-z][a-z0-9-]{0,31}$/
```

### `TALK_FOR` <Badge type="info" text="const" />

Which agents of the space a channel group is for.

```ts
const TALK_FOR = ["lead", "members", "all"] as const
```

### `TalkFor` <Badge type="info" text="type" />

```ts
type TalkFor = (typeof TALK_FOR)[number];
```

### `Talk` <Badge type="info" text="interface" />

```ts
interface Talk { id: string; title: string; provider: string; for: TalkFor }
```

### `SpaceChannel` <Badge type="info" text="interface" />

How the space uses a channel provider (RFC 0031 §3): what for (`talk`: the agents talk with the owner there; `read`:
they read its messages), and, for a provider that offers several, how its agents are laid out. Written by the server
only (`POST /api/spaces/<space>/channels/<provider>`).

```ts
interface SpaceChannel { provider: string; uses: Direction[]; layout?: ChannelLayout }
```

### `MAX_CHANNELS` <Badge type="info" text="const" />

The most channel providers one space says how it uses: one entry per channel provider of the table at most.

```ts
const MAX_CHANNELS = 8
```

### `SpaceSite` <Badge type="info" text="interface" />

A site signed in to in the agent's browser (RFC 0038 §2): when, and until when the browser keeps the session (its check's reading).

```ts
interface SpaceSite { host: string; at: string; expires?: string }
```

### `Space` <Badge type="info" text="interface" />

```ts
interface Space {
  id: string;
  /** The owner's own name for it: one line, 1 to 60 characters, shown as written. */
  title: string;
  createdAt: string;
  /** The space's default provider per need kind: read by `bind` before the owner's (alta-chart §4a, rule 4). */
  bindings?: Partial<Record<NeedKind, string>>;
  talk?: Talk[];
  /** How the space uses each channel provider (RFC 0031 §3). */
  channels?: SpaceChannel[];
  sites?: SpaceSite[];
  /** The folders of the owner's, under git, the space works on (RFC 0029 §2): written by the server only. */
  projects?: Project[];
}
```

### `Spaces` <Badge type="info" text="interface" />

```ts
interface Spaces { format: typeof SPACES_FORMAT; spaces: Space[] }
```

### `talkFor` <Badge type="info" text="function" />

The channel group of its space an instance's channel needs go to (RFC 0020 §8): the lead's instance, the first group
`for` `lead` or `all`; a member's, the first `for` `members` or `all`. Undefined when the space has none for it.

```ts
function talkFor(talk: readonly Talk[] | undefined, lead: boolean): Talk | undefined
```

### `talkOfInstance` <Badge type="info" text="function" />

The release's `talk` (RFC 0020 §8): `<need id>` → `<talk id>` for each channel need bound to the provider of the
instance's group. A need bound to another provider (`inbox`, …) keeps no group.

```ts
function talkOfInstance(talk: readonly Talk[] | undefined, lead: boolean, bindings: Readonly<Record<string, { kind: string; provider?: string; status: string }>>): Record<string, string>
```

### `talkAfterChange` <Badge type="info" text="function" />

The release's `talk` after its channel need `need` moved to `provider` (a provider change, RFC 0020 §8): that need
goes to the first group of its space for the instance's role (`talkFor`) among the groups of the new provider, and to
no group when the space has none of it. The other needs keep theirs.

```ts
function talkAfterChange(talk: readonly Talk[] | undefined, lead: boolean, kept: Readonly<Record<string, string>> | undefined, need: string, provider: string): Record<string, string>
```

### `defaultSpaces` <Badge type="info" text="const" />

The file of a machine where the owner never made a space: `default` alone.

```ts
const defaultSpaces = (createdAt: string, title: string = DEFAULT_SPACE_TITLE.en): Spaces => …
```

### `SpacesProblem` <Badge type="info" text="interface" />

One problem of a spaces file; `rule` is `spaces.format` or `spaces.id`.

```ts
interface SpacesProblem { rule: SpacesRule; field: string; msg: string }
```

### `SPACES_RULES` <Badge type="info" text="const" />

```ts
const SPACES_RULES = ["spaces.format", "spaces.id", "spaces.projects", "spaces.channels"] as const
```

### `SpacesRule` <Badge type="info" text="type" />

```ts
type SpacesRule = (typeof SPACES_RULES)[number];
```

### `formatSpacesProblem` <Badge type="info" text="const" />

```ts
const formatSpacesProblem = (p: SpacesProblem) => …
```

### `isOneLine` <Badge type="info" text="const" />

A title the owner wrote: one line, 1 to `max` characters, not only spaces.

```ts
const isOneLine = (x: unknown, max = SPACE_TITLE_MAX): x is string => …
```

### `spaceIdProblem` <Badge type="info" text="function" />

Why an id cannot name a space, or undefined when it can (the grammar, `--`, a trailing `-`, a reserved word).

```ts
function spaceIdProblem(id: unknown): string | undefined
```

### `spacesProblems` <Badge type="info" text="function" />

Every problem of a spaces file (empty = valid). `home`: the owner's home folder, when known (the server's): a
project's path is then checked to be inside it and not in a hidden folder of it.

```ts
function spacesProblems(doc: unknown, { home }: { home?: string } = {}): SpacesProblem[]
```

### `channelsProblems` <Badge type="info" text="function" />

The problems of a space's `channels` (RFC 0031 §3, rule `spaces.channels`): 1 to 8 entries, each a channel provider of
the table once, `uses` 1 or 2 of what that provider can be used for (its `directions`), each once, and `layout` only
for a provider that offers layouts, one of them.

```ts
function channelsProblems(list: unknown, at = "channels"): { field: string; msg: string }[]
```

### export … <Badge type="info" text="re-export" />

The layouts every channel provider of the table may be given (the closed list): `per-person`, `per-agent`.

```ts
export { CHANNEL_LAYOUTS };
```

### `checkSpaces` <Badge type="info" text="function" />

Problems of a spaces file, one line each (empty = valid): `<field>: <message> (<rule>)`.

```ts
function checkSpaces(doc: unknown, o: { home?: string } = {}): string[]
```

### `isScope` <Badge type="info" text="const" />

Is this the scope of an instance: a space id or `machine`?

```ts
const isScope = (x: unknown): x is string => …
```

### `instanceId` <Badge type="info" text="const" />

An instance's id: `<space or machine>/<chart>` (`atelier-nord/social-posts`, `machine/flows-inngest`).

```ts
const instanceId = (scope: string, chart: string) => …
```

### `parseInstanceId` <Badge type="info" text="function" />

The scope and chart of an instance's id, or null.

```ts
function parseInstanceId(id: unknown): { scope: string; chart: string } | null
```

### `MACHINE_KINDS` <Badge type="info" text="const" />

The kinds of chart always installed once per machine.

```ts
const MACHINE_KINDS = ["system", "runtime", "package", "skill"] as const
```

### `SPACE_KINDS` <Badge type="info" text="const" />

The kinds whose default scope is a space.

```ts
const SPACE_KINDS = ["agent", "team", "bundle"] as const
```

### `SCOPES` <Badge type="info" text="const" />

```ts
const SCOPES = ["space", "machine", "project"] as const
```

### `PROJECT_KINDS` <Badge type="info" text="const" />

The kinds that may say the scope `project` (RFC 0029 §3): installed once per project of a space.

```ts
const PROJECT_KINDS = ["module", "content"] as const
```

### `ChartScope` <Badge type="info" text="type" />

```ts
type ChartScope = (typeof SCOPES)[number];
```

### `ChartSpace` <Badge type="info" text="interface" />

A chart's `space` field (alta-chart-0.1 §3b).

```ts
interface ChartSpace {
  scope?: ChartScope;
  /** role → agent id: 1 to 4. */
  roles?: Record<string, string>;
  /** Roles another instance of the same space holds before this one installs. */
  requires?: string[];
  /** Shared MCP servers of the space another instance declares: `mcp:<server>`. */
  uses?: string[];
  /** A role of `roles`: where the machine's main agent holds it, the agent of that role is the main agent (RFC 0032). */
  main?: string;
}
```

### `SPACE_KEYS` <Badge type="info" text="const" />

```ts
const SPACE_KEYS = ["$comment", "scope", "roles", "requires", "uses", "main"] as const
```

### `MAIN_AGENT` <Badge type="info" text="const" />

The runtime's own main agent, as a holder of a role names it (RFC 0032).

```ts
const MAIN_AGENT = "main"
```

### `MAIN_TITLE` <Badge type="info" text="const" />

What the main agent is called when its chart gives it no name and none was chosen.

```ts
const MAIN_TITLE = Object.freeze({ en: "Main agent", fr: "Agent principal" })
```

### `mainName` <Badge type="info" text="function" />

The main agent's name (a system chart's `main.name`), in English and French: its words, or the value it names
(`"$name"`) as chosen at the install, the same in both languages; else the fixed word.

```ts
function mainName(main: { name?: unknown } | null | undefined, chosen: Record<string, unknown> = {}): { en: string; fr: string }
```

### `SPACE_ROLE` <Badge type="info" text="const" />

A role: a word of the author's, or `lead`.

```ts
const SPACE_ROLE = /^[a-z][a-z0-9-]{1,31}$/
```

### `LEAD_ROLE` <Badge type="info" text="const" />

```ts
const LEAD_ROLE = "lead"
```

### `RESERVED_ROLES` <Badge type="info" text="const" />

Never given as a role: a peer says `member` for "any member" (RFC 0023).

```ts
const RESERVED_ROLES = ["member"] as const
```

### `MAX_ROLES` <Badge type="info" text="const" />

```ts
const MAX_ROLES = 4
```

### `SPACE_USES` <Badge type="info" text="const" />

A `uses` entry: a shared MCP server of the space.

```ts
const SPACE_USES = /^mcp:([a-z][a-z0-9-]{0,27})$/
```

### `MACHINE_MCP` <Badge type="info" text="const" />

MCP servers a machine chart registers for every agent: never named by a chart of space scope (`chart.space-cross`).

```ts
const MACHINE_MCP = ["gbrain"] as const
```

### `MCP_SHARES` <Badge type="info" text="const" />

The values of a server's `share` (alta-chart §10a).

```ts
const MCP_SHARES = ["space"] as const
```

### `isRole` <Badge type="info" text="const" />

```ts
const isRole = (r: unknown): r is string => …
```

### `machineMcpNamed` <Badge type="info" text="function" />

The machine-wide MCP servers (MACHINE_MCP) an agent of the chart allows (`mcp.<server>.*`).

```ts
function machineMcpNamed(c: { agents?: unknown }): string[]
```

### `chartScope` <Badge type="info" text="function" />

A chart's scope: what it says, else `space` for an agent or a team chart that lists no `services`, no `hooks`
(one owner per port and label on a machine) and allows no machine-wide MCP server (`gbrain`), and `machine` for
every other chart, so that a chart written before spaces stays valid. A system, runtime, package or skill chart is
always `machine`.

```ts
function chartScope(c: { kind?: unknown; space?: unknown; services?: unknown; hooks?: unknown; agents?: unknown }): ChartScope
```

### `chartRoles` <Badge type="info" text="const" />

The roles a chart gives its agents (role → agent id), empty when it gives none.

```ts
const chartRoles = (c: { space?: unknown }): Record<string, string> => …
```

### `chartMainRole` <Badge type="info" text="const" />

The role whose agent is the machine's main agent where the main agent holds it (`space.main`, RFC 0032), or null.

```ts
const chartMainRole = (c: { space?: unknown }): string | null => …
```

### `mainRoles` <Badge type="info" text="function" />

The roles a system chart's main agent holds in the spaces (`main.roles`, RFC 0032): `{ default: <role> }`, empty when
it says none. Only `default` is read: the one space every machine has, whose runtime names are bare like the main agent's.

```ts
function mainRoles(c: { kind?: unknown; main?: unknown } | null | undefined): Record<string, string>
```

### `mainHolder` <Badge type="info" text="function" />

The machine chart's main agent as a holder in the checks of `scope` (RFC 0032 §2): a SpaceChart whose role is held by
the agent `main`, or null when no installed machine chart gives its main agent a role there.

```ts
function mainHolder(machineCharts: readonly ({ id: string; kind?: unknown; main?: unknown } | null | undefined)[], scope: string): SpaceChart | null
```

### `onMainAgents` <Badge type="info" text="function" />

The agents of `chart` that are the main agent in a space whose holders are `instances` (RFC 0032 §3): the agent of its
`space.main` role when the holder of that role there is the main agent. Empty otherwise.

```ts
function onMainAgents(chart: SpaceChart, instances: readonly SpaceChart[]): string[]
```

### `chartRequires` <Badge type="info" text="const" />

The roles a chart requires of another instance of its space.

```ts
const chartRequires = (c: { space?: unknown }): string[] => …
```

### `chartUses` <Badge type="info" text="const" />

The shared MCP servers a chart uses (`mcp:<server>` → `<server>`).

```ts
const chartUses = (c: { space?: unknown }): string[] => …
```

### `ChartSpaceProblem` <Badge type="info" text="interface" />

One problem of a chart's `space` (or of what a space bounds), as core/charts/chart.ts writes them.

```ts
interface ChartSpaceProblem { rule: string; field: string; msg: string }
```

### `chartSpaceProblems` <Badge type="info" text="function" />

The problems of a chart's `space` field and of what a scope forbids (rules `chart.space`, `chart.space-cross`,
`chart.name-dash`). The chart is read loosely: chart.ts checks its other fields.

```ts
function chartSpaceProblems(c: {
  kind?: unknown; space?: unknown; services?: unknown; hooks?: unknown; agents?: unknown; automations?: unknown; mcp?: unknown; flows?: unknown;
}): ChartSpaceProblem[]
```

### `RUNTIME_NAME_MAX` <Badge type="info" text="const" />

The longest runtime name of an agent or an automation key (a runtime's limit on an agent id and a config key), and
of an MCP server (a runtime may keep only the first 30 characters of a server's name in its tools' names).

```ts
const RUNTIME_NAME_MAX = 64
```

### `RUNTIME_SERVER_MAX` <Badge type="info" text="const" />

```ts
const RUNTIME_SERVER_MAX = 30
```

### `RUNTIME_AGENT_NAME` <Badge type="info" text="const" />

The grammar of an agent's name in the runtime: 64 characters at most, a space id, `--` and the id included.

```ts
const RUNTIME_AGENT_NAME = /^[a-z][a-z0-9-]{0,63}$/
```

### `ALTA_SERVER_NAME` <Badge type="info" text="const" />

The runtime name of an instance's Alta server: `alta-` and 10 hex digits.

```ts
const ALTA_SERVER_NAME = /^alta-[0-9a-f]{10}$/
```

### `runtimeName` <Badge type="info" text="function" />

The runtime name of an object of an instance (an agent, an automation key, an MCP server, a channel group): the id as
written in the machine scope and in `default`, `<space>--<id>` in any other space. An automation of a project instance
(its scope word `<space>@<project>`, RFC 0047) is `<space>--<project>--<key>`, its space named even when `default`.

```ts
function runtimeName(scope: string, id: string): string
```

### `spaceOfRuntimeName` <Badge type="info" text="function" />

The space and id a runtime name says, when it is the name of an object of a space other than `default`; else null.

```ts
function spaceOfRuntimeName(name: unknown): { space: string; id: string } | null
```

### `runtimeNamesTooLong` <Badge type="info" text="function" />

The runtime names of an instance that would be too long (RFC 0020 §5): an agent or an automation key over 64
characters, an MCP server of the chart over 30, once `<space>--` is put before it. Empty in the machine scope and in
`default` (the ids as written fit). The install of such an instance is refused (`NameTooLong`): a shorter space id.

```ts
function runtimeNamesTooLong(scope: string, c: { agents?: unknown; automations?: unknown; mcp?: unknown }): { kind: "agent" | "automation" | "mcp"; id: string; name: string; max: number }[]
```

### `runtimeCheck` <Badge type="info" text="function" />

A proof of an instance's part, as the runtime holds its objects (RFC 0020 §5): `agent { id }`, `automation { key }`,
`mcp { server }` and the agent of `skill { name, agent }` name the runtime name in a space other than `default` (an `all` list, each of its checks).
Any other check, and every check in the machine scope and in `default`, is returned as it is.

```ts
function runtimeCheck<K extends { type?: unknown }>(scope: string | undefined, k: K): K
```

### `onMainCheck` <Badge type="info" text="function" />

A proof of an instance whose agents in `onMain` are the main agent (RFC 0032 §3): `agent { id }` and the agent of
`skill { agent }` read `main` (each check of an `all` too). Any other check is returned as it is.

```ts
function onMainCheck<K extends { type?: unknown }>(onMain: readonly string[] | undefined, k: K): K
```

### `guardKey` <Badge type="info" text="function" />

The key of an instance's proof or part in the guard's state and in a round (`<chart>/<local>`, RFC 0020 §5): bare in
the machine scope and in `default`, as before spaces; `<space>/<chart>/<local>` in another space, so that two
instances of one chart never share a reading, an incident or a failure count.

```ts
function guardKey(scope: string | undefined, chart: string, local: string): string
```

### `altaServerName` <Badge type="info" text="function" />

The runtime name of the Alta server of one instance: `alta-` and the first 10 hex digits of sha256("&lt;scope&gt;/&lt;chart&gt;").

```ts
function altaServerName(scope: string, chart: string): string
```

### `SPACE_REFUSALS` <Badge type="info" text="const" />

The refusals of a route about a space or an instance (409 or 400, `reason`): a space not named on a machine of two
spaces or more, a space id taken, a role another instance holds, a role another instance requires, a shared server
declared another way, a scope changed by an upgrade; a machine of 16 spaces, a space whose instances are not removed
yet, a removal of `default`; a runtime name of the instance too long for the runtime (`runtimeNamesTooLong`).

```ts
const SPACE_REFUSALS = ["SpaceMissing", "SpaceExists", "SpacesFull", "RoleTaken", "RoleNeeded", "ConnectionDiffers", "ScopeChanged", …
```

### `SpaceRefusal` <Badge type="info" text="type" />

```ts
type SpaceRefusal = (typeof SPACE_REFUSALS)[number];
```

### `SpaceChart` <Badge type="info" text="type" />

What these functions read of a chart.

```ts
type SpaceChart = { id: string; kind?: unknown; space?: unknown; mcp?: unknown };
```

### `rolesOf` <Badge type="info" text="function" />

The holder of each role in a space (role → { chart, agent }), from its instances' charts; the first holder wins.

```ts
function rolesOf(instances: readonly SpaceChart[]): Record<string, { chart: string; agent: string }>
```

### `rolesTaken` <Badge type="info" text="function" />

The roles `chart` would take that another instance of the space already holds (`RoleTaken`, before anything is written).

```ts
function rolesTaken(chart: SpaceChart, instances: readonly SpaceChart[]): { role: string; chart: string; agent: string }[]
```

### `rolesMissing` <Badge type="info" text="function" />

The roles `chart` requires that no other instance of the space holds (`Blocked`, reason `RoleMissing`).

```ts
function rolesMissing(chart: SpaceChart, instances: readonly SpaceChart[]): string[]
```

### `rolesNeeded` <Badge type="info" text="function" />

The instances that require a role `chart` holds and that no other instance holds (`RoleNeeded`: removing it is refused).

```ts
function rolesNeeded(chart: SpaceChart, instances: readonly SpaceChart[]): { chart: string; role: string }[]
```

### `connectionsMissing` <Badge type="info" text="function" />

The shared servers `chart` uses that no other instance of the space declares with `share: "space"` (`ConnectionMissing`).

```ts
function connectionsMissing(chart: SpaceChart, instances: readonly SpaceChart[]): string[]
```

### `scopeChanged` <Badge type="info" text="const" />

`ScopeChanged` when a new version of a chart says another scope than the installed one (remove, then install).

```ts
const scopeChanged = (old: Parameters<typeof chartScope>[0], next: Parameters<typeof chartScope>[0]): boolean => …
```

### `connectionsDiffer` <Badge type="info" text="function" />

The shared servers `chart` declares that another instance of the space declares another way (`ConnectionDiffers`).

```ts
function connectionsDiffer(chart: SpaceChart, instances: readonly SpaceChart[]): { server: string; chart: string }[]
```

### `SPACE_ID_PATTERN` <Badge type="info" text="const" />

The space id an event or an instance pattern takes in a JSON Schema (the grammar, no `--`, no `-` at the end, not reserved).

```ts
const SPACE_ID_PATTERN = `^(?!(?:${RESERVED_SPACE_IDS.join("|")})$)(?!.*--)[a-z][a-z0-9-]{0,30}[a-z0-9]$`
```
