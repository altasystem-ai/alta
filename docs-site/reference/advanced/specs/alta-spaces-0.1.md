---
title: "alta.spaces/0.1: the spaces of a machine"
type: "reference"
---

# alta.spaces/0.1: the spaces of a machine

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-spaces-0.1.md"><code>docs/standards/alta-spaces-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/spaces/space-id.ts`](/reference/advanced/core-api/spaces-space-id) (the id of a space), [`core/spaces/spaces.ts`](/reference/advanced/core-api/spaces-spaces) (the file, `spacesProblems`, `checkSpaces`,
the scope of a chart, `chartSpaceProblems`, the runtime names `runtimeName` and `altaServerName`, the checks of roles
and connections), [`core/system/document.ts`](/reference/advanced/core-api/system-document) (a space in the machine's document), [`core/events/events.ts`](/reference/advanced/core-api/events-events) (the `space`
of an event), [`docs/standards/schemas/alta.spaces.schema.json`](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.spaces.schema.json); on the owner's server [`server/spaces/`](https://github.com/altasystem-ai/alta/tree/main/server/spaces) (the file on disk,
the migration, where a space's files are) and [`server/routes/spaces.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/spaces.mjs). Tests: [`tests/spaces.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/spaces.test.ts),
[`tests/spaces-server.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/spaces-server.test.ts). Examples:
[`examples/spaces/spaces.json`](https://github.com/altasystem-ai/alta/blob/main/examples/spaces/spaces.json), [`examples/system/system-spaces.json`](https://github.com/altasystem-ai/alta/blob/main/examples/system/system-spaces.json), [`examples/chart-agent/space-lead`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-agent/space-lead),
[`examples/chart-agent/social-posts`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-agent/social-posts); refused ones in [`examples/spaces/_refused/`](https://github.com/altasystem-ai/alta/tree/main/examples/spaces/_refused). Proposal: RFC 0020
(`rfcs/0020-spaces-and-chart-instances.md`). A space's projects (section 9): [`core/projects/`](https://github.com/altasystem-ai/alta/tree/main/core/projects), [`server/spaces/store.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/spaces/store.mjs),
[`server/projects/`](https://github.com/altasystem-ai/alta/tree/main/server/projects), [`examples/chart-module/alta-architecture`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-module/alta-architecture), [`tests/projects.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/projects.test.ts), [`tests/projects-context.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/projects-context.test.ts); proposals RFC 0029
(`rfcs/0029-projects.md`) and RFC 0042 (`rfcs/0042-projects-context.md`, the context of a project).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project
and is announced in the changelog.

A machine holds one or more **spaces**: named partitions, each with its chart instances, its connections and its place
to talk. The protocol never says what a space is for: its title is the owner's own word. A machine where the owner
never made another space has one space, `default`.

**What a space keeps apart, and what it does not.** Each instance's files, its knowledge, its connections and Alta's
own tools (knowledge, threads, decisions, events) are per space: Alta's own server holds every call to the space of
the instance's token (section 8, Alta's own server of an instance). The runtime's own tools are not narrowed by a
space: installing a chart in a space changes nothing in the runtime's settings and adds nothing to an agent's tool
policy beyond its chart's own ([alta-runtime-0.1](alta-runtime-0.1) §2.2a). On a runtime whose session tools reach
every agent's conversations (OpenClaw today), an agent of a space can list, read and write the sessions of the owner's
other agents and of the agents of other spaces through them, unless its chart denies them.

## 1. Words

| Word | Meaning |
|---|---|
| space | a named partition of one machine; its id never changes |
| scope | where a chart is installed: in a space (`space`), once per machine (`machine`), or once per project of a space (`project`) ([alta-chart-0.1](alta-chart-0.1) §3b) |
| project | a folder of the owner's, under git, that one space works on (section 9) |
| instance | one install of a chart in one scope, written `<space or machine>/<chart>` |
| role | a word a chart gives one of its agents in its space (`space.roles`): `lead`, or a word of the author's |
| lead | the agent that speaks for its space to the owner |
| member | every other agent of a space; `member` is never given as a role |
| runtime name | the name an object of an instance takes in the runtime (section 5) |

## 2. The id of a space

```
SpaceId: ^[a-z][a-z0-9-]{1,31}$, with no "--" and no "-" at the end
         reserved: machine (the machine scope), all, any, spaces, charts, member
         default: always exists, always first
```

`isSpaceId` ([`core/spaces/space-id.ts`](/reference/advanced/core-api/spaces-space-id)) says whether a word is a space id; `spaceIdProblem` says why it is not.

## 3. The file

The spaces are one file, written only by the server, atomically, mode 600: `~/.config/alta/spaces.json`.

```
Spaces { format: "alta.spaces/0.1", spaces: Space[] }        1 to 16 spaces; the first is "default"
Space {
  id: SpaceId                                   never changes once written
  title: string                                 the owner's own name for it: one line, 1 to 60 characters
  createdAt: ISO date
  bindings?: { <need kind>: <provider id> }     the space's default provider per need kind
  talk?: Talk[]                                 its channel groups, 1 to 4
  channels?: Channel[]                          what it uses each channel provider for, 1 to 8 (RFC 0031)
  sites?: { host, at: ISO date, expires?: ISO date }[]   the sites signed in to in the space's browser, 64 at most
  projects?: Project[]                          its projects, 1 to 32 (section 9)
}
Talk { id: ^[a-z][a-z0-9-]{0,31}$, title: string, provider: <channel provider id>, for: "lead" | "members" | "all" }
Channel { provider: <channel provider id>, uses: ("talk" | "read")[], layout?: "per-person" | "per-agent" }
```

```json
{ "format": "alta.spaces/0.1",
  "spaces": [
    { "id": "default", "title": "This machine", "createdAt": "2026-03-02T09:00:00Z" },
    { "id": "atelier-nord", "title": "Atelier Nord", "createdAt": "2026-12-14T10:12:00Z",
      "bindings": { "channel": "telegram" },
      "talk": [{ "id": "main", "title": "Atelier Nord", "provider": "telegram", "for": "all" }],
      "channels": [{ "provider": "telegram", "uses": ["talk"], "layout": "per-person" }],
      "sites": [{ "host": "www.instagram.com", "at": "2026-12-14T10:40:00Z" }] }
  ] }
```

- A binding names a need kind and a provider of that kind ([alta-chart-0.1](alta-chart-0.1) §4a). A group's
  provider is a channel provider. A site is one host, no wildcard.
- **A site signed in to** (RFC 0038). When the step `browser.signin { site }` of an instance succeeds, the server
  writes the site in the instance's space (`setSite`): `at` when it was done, `expires` the latest expiry of the
  persistent cookies the agent's browser keeps for it, when it can tell. A site already there is replaced. The
  machine's document lists each site with its state under the connection `sites/<space>`
  ([alta-system-1](alta-system-1) §3b).
- The file never holds a secret, a group's address or a site's session: those stay in the runtime and the browser.
- The server writes `default` the first time it starts, with the title "This machine" (« Cette machine » in French),
  which the owner may change. `default` is never removed.
- `alta lint` detects the file by its `format` and checks it (`checkSpaces`).
- **A space's bindings.** `bind` (alta-chart-0.1 §4a, rule 4) reads the space's choice of a kind before the owner's
  default. The server writes `bindings.<kind>` when a need step of the instance that holds the role `lead` is
  answered (`setSpaceBinding`); `none` is never written.
- **A channel group.** An instance's channel needs bound to the group's provider go to the first group `for` `lead`
  or `all` (the lead's instance) or `members` or `all` (a member's) (`talkFor`, `talkOfInstance`); its release keeps
  `talk: { <need id>: <talk id> }`. The bot's connection step (`channel.connect`) then takes `space` and `talk`, with
  no DM pairing (the group's people are allowed by the group step), then the step `need-<need id>-group`
  (`channel.group`) routes the group to the instance's agent (the one whose `channel` is the need, else the first):
  a topic of its own, made once by the bot and named after the agent (`topic: "new"`). The adapter keeps the group
  under `runtimeName(space, talk id)` (the bind's `args.group`, alta-runtime-0.1 §3): the first run finds it from the
  /start the owner sends in it, a later instance uses it again. Its proof reads `channel { id, group, agent }`.
- **Adding a group.** `POST /api/spaces/<space>/talk { id, title, provider, for }` (capability `install`; `alta space
  talk <space> <id> --title "<title>" --provider <id> --for lead|members|all`) adds a group at the end of the space's
  `talk`: 404 for a space not on the machine, 400 for a group the file's check refuses, 409 `TalkExists`, `TalkFull`,
  and `TalkUnsupported` for a second group of one provider when the machine's runtime cannot keep several (its
  adapter does not take the step `channel.group` for that provider; `inbox` needs nothing to connect and always
  can). A group added later changes no release: an instance installed before keeps its `talk`.
- **What a channel is used for, and its layout** (`channels`, RFC 0031). A space keeps, per channel provider, what it
  uses it for: `talk` (where the agents talk with the owner), `read` (messages the agents read), or both; and, for a
  provider that lists `layouts` ([alta-chart-0.1](alta-chart-0.1) §4a), how its agents are laid out: `per-person`
  (one group per person, a topic per agent; the first, the default) or `per-agent` (a private chat per agent, one bot
  each). `provider` is a channel provider of the table, each once; `uses` is 1 or 2 of the provider's `directions`,
  each once; `layout` is only for a provider that has layouts, one of them. It keeps the choice and runs nothing:
  connecting a bot, pairing, making the groups and topics stay the provider's sign-ins and executors. The machine's
  document mirrors it in `spaces[].channels` and lists the connection ([alta-system-1](alta-system-1) §3b).
- **Setting a channel's use.** `POST /api/spaces/<space>/channels/<provider> { uses, layout? }` (capability
  `install`; `alta space channel <space> <provider> --uses talk,read [--layout per-person|per-agent]`) replaces the
  provider's entry, or takes it out with `uses: []` (`--uses ,`): `200 { space: { id, channels } }`, 400 with the
  file's problems (`spaces.channels`), 404 for a space not on the machine.
- **Changing an instance's group.** Before its release is Ready, `POST /api/charts/answer { id, space, need, talk }`
  sends a channel need of the instance to another group of its space (the need step's "change"): 400 when the group is
  not in the space or its provider is not the one the need is bound to. After Ready the group stays; the instance is
  removed and installed again to change it.

## 4. A chart's scope and roles

A chart says its scope and the roles of its agents in its field `space` ([alta-chart-0.1](alta-chart-0.1) §3b):

- A `system`, `runtime`, `package` or `skill` chart is always of the machine scope.
- An `agent` or `team` chart is of space scope by default, unless it lists `services` or `hooks` or its agents allow
  a server the machine registers for every agent (`gbrain`): those are of the machine scope, so that a chart written
  before spaces stays valid. Every other kind is of the machine scope unless it says `"scope": "space"`
  (`chartScope`).
- An instance is `<space>/<chart>` (`atelier-nord/social-posts`), or `machine/<chart>` (`instanceId`,
  `parseInstanceId`). A space holds one instance of a chart id at most.
- A role is held by one agent of a space at most, and an agent holds one role at most. A chart that `requires` a role
  waits until another instance of its space holds it.
- **The machine's main agent holds a role of `default`** (RFC 0032). When the installed machine chart (kind `system`)
  says `main.roles: { "default": "<role>" }`, the functions below read the instances of `default` with the main agent
  first, as the holder of that role (`mainHolder`: `{ chart: <machine chart>, agent: "main" }`). A member chart that
  requires it is satisfied; a chart that gives that role to an agent of its own is refused (`RoleTaken`, said "the role
  lead of default is held by the main agent of `<chart>`"), unless its `space.main` names that role: then its agent of
  that role is the main agent there (`onMainAgents`). The server records such agents at the consent in the release's
  `main` (`["<agent id>"]`), and later plans, the guard, the threads and the flows read the record: the part
  `agent.create` and its undo run with `main: true`, the proofs `agent { id }` and `skill { agent }` read `main`
  (`onMainCheck`), and the agent's runtime name is `main`. An upgrade or a rollback that would move an instance onto
  the main agent, or off it, is refused (`MainChanged`): it is removed, then added again. An instance of `default`
  recorded before the machine chart gave its main agent the role keeps its own agent; the document names the main
  agent as the holder.
- A server of a chart with `mcp.<server>.share: "space"` is registered once for its space; another instance names it
  in `space.uses` (`mcp:<server>`).

What the server checks of a space before an install, an upgrade or a removal, pure functions over the instances of the
space, each read from its chart (`SpaceChart { id, kind, space, mcp }`):

| Function | Answer | Said as |
|---|---|---|
| `rolesTaken` | the roles a chart would take that another instance of its space holds (or the main agent, unless the chart's `space.main` lends its agent to it) | refusal `RoleTaken`, condition reason `RoleTaken`, a catalog row greyed (`blocked: { reason: "RoleTaken" }`) |
| `onMainAgents` | the agents of a chart that are the main agent in its space (its `space.main` role, held by the main agent) | the release's `main`; the catalog row's `onMain` |
| `rolesMissing` | the roles a chart requires that no other instance of its space holds | condition `Blocked`, reason `RoleMissing` |
| `rolesNeeded` | the roles of an instance that another instance of its space requires | refusal `RoleNeeded` (a removal) |
| `connectionsMissing` | the shared servers a chart uses that no instance of its space declares | condition `Blocked`, reason `ConnectionMissing` |
| `connectionsDiffer` | the shared servers a chart declares another way than an instance of its space | refusal `ConnectionDiffers` |
| `scopeChanged` | a new version whose scope differs from the installed one | refusal `ScopeChanged` |
| `runtimeNamesTooLong` | the runtime names of an instance that do not fit the runtime (section 5) | refusal `NameTooLong` (an install) |

The refusals (`SPACE_REFUSALS`) are `SpaceMissing` (a space is needed and none is given, or it does not exist),
`SpaceExists` (a space with that id exists), `SpacesFull` (16 spaces already), `RoleTaken`, `RoleNeeded`,
`ConnectionDiffers`, `ScopeChanged`, `InstancesLeft` (a space whose charts are not all removed yet), `DefaultSpace`
(`default` is never removed), `NameTooLong` (a runtime name of the instance would be too long, section 5),
`ProjectExists`, `ProjectsFull`, `ProjectPathTaken`, `ProjectPathRefused` and `ProjectMissing` (section 9),
`TalkExists` (a channel group with that id is in the space), `TalkFull` (4 groups already) and `TalkUnsupported` (a
second group of a provider the machine's runtime cannot keep several groups of, section 3), and `MainChanged` (an
upgrade or a rollback that would move an instance onto the main agent, or off it, section 4).

## 5. Names in the runtime

The runtime knows no space. Each object of an instance takes a **runtime name** (`runtimeName`):

| Scope | An agent, an automation key, an MCP server, a channel group |
|---|---|
| the machine scope, and the space `default` | the id as written (`writer`) |
| any other space | `<space>--<id>` (`atelier-nord--writer`) |

- A space id has no `--`, and an agent id, an automation key, an MCP server id, a role or a flow id never holds one
  (`chart.name-dash`): a runtime name says its space without doubt (`spaceOfRuntimeName`).
- A runtime name of an agent or an automation key is **64 characters at most**, the space id and `--` included
  (`RUNTIME_AGENT_NAME`, `^[a-z][a-z0-9-]{0,63}$`); the runtime name of a chart's own MCP server is **30 at most**
  (`RUNTIME_SERVER_MAX`). These are the runtime's limits (OpenClaw keeps the first 64 characters of an agent id, refuses
  a longer config key, and cuts a server's part of a tool's name to 30). An install whose names would not fit is
  refused with the names and their lengths (`runtimeNamesTooLong`, 409 `NameTooLong`): the owner installs it in a
  space with a shorter id. No name is shortened or mapped.
- **The install plan names the space, the server the names.** In a space other than `default`, the plan gives each
  step of a part that acts on the runtime (`agent.create`, `agent.archive`, `skill.install`, `flow.add`, `flow.remove`,
  `mcp.add`, `mcp.remove`, `alta.connect`, `alta.disconnect`) the argument `space`; the server resolves the runtime
  names from it in what it hands the adapter (`RenderInput.agent` and its automations' keys, `McpInput.name`,
  alta-runtime-0.1 §3), and the owner label carries the space. The proofs of the plan name the runtime names too
  (`runtimeCheck`: `agent { id }`, `automation { key }`, `mcp { server }`, and each check of an `all`), and every
  check of the plan that reads an instance's record names its space (`chart { id, space }`, `need { id, chart, space }`,
  `alta-mcp { chart, space }`: the consent's record, a value or a need answered, a chart required there), so that two
  instances' results never share a key. A chart writes only its ids, never a runtime name, and never `space`. The
  guard reads every instance the same way, and keeps its readings under `guardKey` (`<chart>/<id>` in the machine scope
  and in `default`, `<space>/<chart>/<id>` elsewhere).
- **The plan of an instance is named by its instance.** A client asks for the install plan of an instance not
  installed yet as `<space>/<chart>` (a bare `<chart>` is the machine scope's or `default`'s), and an app that renders
  the plans keeps them apart by instance; a part step of an instance's plan writes its condition into that instance's
  record, never into the record of the same chart in another space.
- **Alta's own server** of an instance is `alta-` and the first 10 hex digits of `sha256("<space or machine>/<chart>")`
  (`altaServerName`): `atelier-nord/social-posts` is `alta-5b6da94d4a`, `machine/flows-inngest` is `alta-0d5c4c777b`.
  A chart never names a server id that starts with `alta-` (`chart.mcp-alta`).

## 6. In the other formats

- **The machine's document** ([alta-system-1](alta-system-1)) lists every space with its two axes, the roll-up of
  its releases, who holds each role and the roles missing; every release and todo says its `space` (a space id or
  `machine`), and an object's id holds it (`<target>/<space or machine>/<chart>/<kind>/<local id>`).
- **An event** ([alta-event-0.1](alta-event-0.1) §1) says the space it happened in, in its envelope, never in
  `data`.
- **A chart** says its scope and roles, and may use the render marks `space` and `space_title`
  ([alta-chart-0.1](alta-chart-0.1) §3b, §9).

## 7. On the owner's server

**Where a space's files are** ([`server/spaces/paths.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/spaces/paths.mjs)):

```
~/.config/alta/spaces.json                                         the spaces (section 3)
~/.local/state/alta/charts/<chart>/release.json                    an instance of the machine scope (alta-chart §14)
~/.local/state/alta/spaces/<space>/charts/<chart>/release.json     an instance of a space, with its releases/<n>.json
~/.local/state/alta/spaces/<space>/                                what the server keeps about a space
~/.local/share/alta/spaces/<space>/                                what the agents and the owner wrote for it
~/.local/share/archive/<date>/spaces/<space>/                      what a removal puts away (nothing is deleted)
```

A release record says its scope in `space` (a space id, or `machine`). A record replaced or removed of an instance of a
space other than `default` goes to `~/.local/share/archive/<date>/spaces/<space>/alta-charts/<chart>/`.

**The routes**, behind the server's token and the exact Host and Origin checks; a demo server refuses them (403):

```
POST /api/spaces                      { id, title }   201 { space }     capability install; 409 SpaceExists, SpacesFull
POST /api/spaces/<space>/title        { title }       200 { space }     capability install
POST /api/spaces/<space>/channels/<provider>  { uses, layout? }  200 { space: { id, channels } }  capability install
POST /api/spaces/<space>/remove/plan  {}              200 { plan }      read only
POST /api/spaces/<space>/remove       { digest }      200 { removed }   capability install; 409 Stale, InstancesLeft
```

- Every `/api/charts/*` route that takes `{ id }` takes `space` (a space id, or `machine`); `GET /api/charts` and
  `GET /api/charts/history` take `?space=<id>`. A chart of the machine scope is found there whatever space is named; a
  chart of space scope is installed in the space named, else `default`; with two spaces or more, an install or its
  consent that names none answers 400 `SpaceMissing`. The catalog of a space says each chart's `scope`, `blocked`
  (`Blocked`, `RoleMissing` or `ConnectionMissing`) when its space lacks what it needs, or `RoleTaken` when it would
  take a role another holder has (the main agent, in `default`): greyed, never hidden, with the words of `detail`;
  `roles` (`{ <role>: <agent id> }`, the chart's `space.roles`) for a chart of space scope that gives its agents a role
  there: `lead`, or the author's words; a chart without it adds a member; and `onMain` (`["<agent id>"]`) for a chart
  whose agent is, or would be, the main agent there (section 4): a page offers it as the main agent's option.
- The plan of a space's removal lists its instances, members first and the lead last, each removed with its own plan
  (`POST /api/charts/remove { id, space }`), then the space's own steps: its folders moved to the archive, then the
  space leaves the file. `digest` is the sha256 of the plan as canonical JSON. The removal itself is refused while an
  instance is left (`InstancesLeft`). Once the space left the file, its standing agreements end (journaled `ended`,
  alta-decisions-0.1 §3) and its open decisions close as `gone` at the next build of the queue (their sources name a
  space no longer on the machine), even those an instance's own removal left; `removed.agreementsEnded` says how many
  agreements ended.
- `alta status --space <id>` shows one space; with two spaces or more, `alta status` groups the releases by space.

**Once, at the first start of a server that reads spaces** (`migrateSpaces`, idempotent; never in a demo): the file is
written with `default`; each release record of a chart of space scope moves with its history to
`spaces/default/charts/<chart>/` and gains `space: "default"`, a record of the machine scope gains `space: "machine"`;
a grant of a chart moved gains `space: "default"`; the guard's object keys get the scope segment. No runtime object is
touched: `default` keeps bare names.

## 8. Rules

| Id | Says | Fix |
|---|---|---|
| `spaces.format` | the file: its `format`, an unknown key, a title (one line, 1 to 60), a date, `bindings`, `talk`, `sites`, more than 16 spaces, `default` missing or not first | Let the server write the file |
| `spaces.id` | a space id outside the grammar, reserved, holding `--`, ending with `-`, or listed twice | Choose another id |
| `spaces.channels` | a space's `channels`: more than 8, an unknown key, a provider that is not a channel provider or listed twice, `uses` empty, holding a word twice or one the provider cannot do, a `layout` the provider does not have | Let the server write the file; `alta space channel` changes it |
| `spaces.projects` | a project: its keys, its id (grammar, reserved, twice in a space), its title, its date, its path (not absolute, not normal, outside the home, the home, hidden, the same as or inside another project's), its context (its keys, instructions over 8000 characters, a file that is not a relative path of the folder or is hidden, more than 24 files, an agent not `<chart>/<agent>`, more than 16 agents, an entry twice, empty), more than 32 | Let the server write the file; `alta project` changes it |

The rules of a chart's `space` (`chart.space`, `chart.space-cross`, `chart.name-dash`, `chart.mcp-alta`) are on
[alta-chart-0.1](alta-chart-0.1); `system.space` is on [alta-system-1](alta-system-1). Each rule has its fix
and its anchor on the errors page (`packages/sdk/src/rules.ts`).

## 8. Alta's own server of an instance

Code: [`server/alta-mcp/`](https://github.com/altasystem-ai/alta/tree/main/server/alta-mcp) (the server, `tokens.mjs`, `as.mjs`, `loader.mjs`, `connect.mjs`, `check.mjs`, the tool files
in `tools/`), [`core/charts/mcp.ts`](/reference/advanced/core-api/charts-mcp) (`altaToolsOf`, `altaPart`, `altaAlive`), [`core/runtimes/tools.ts`](/reference/advanced/core-api/runtimes-tools) (`ALTA_SERVED`,
`altaUnits`). Tests: [`tests/alta-mcp.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/alta-mcp.test.ts).

Every tool Alta serves to agents (the events, alta-event-0.1 §7; the knowledge, alta-knowledge-0.1 §4; the threads,
alta-thread-0.1) is served by the owner's server over MCP's streamable HTTP, at `POST /mcp`, on the loopback only. It
is registered once **per instance** whose agents allow one of its tools, by the generated part `alta`
([alta-chart-0.1](alta-chart-0.1) §10a), under the instance's runtime name (§5), with a token of its own:

```
~/.local/state/alta/charts/<chart>/alta-token.json                  a chart of the machine scope
~/.local/state/alta/spaces/<space>/charts/<chart>/alta-token.json   an instance of a space
  { "hash": "sha256:<64 hex>", "at": "<ISO date>" }                 mode 600; never the token
```

- **The token tells the space and the chart.** A token is 32 random bytes, made by `alta.connect`, given once to the
  runtime's secret store; the server keeps its sha256 only, and reads the space and the chart from the folder of the
  record that matches, never from the record's text or a call. No tool takes a space or a chart. A space no longer in
  the spaces file, or a record taken away (`alta.disconnect`, the undo of `alta.connect`), stops its token at once. A
  chart of the machine scope gets one too: its calls carry no space, and the tools of a space refuse it.
- **What is checked before a message is read**: the peer and the Host are this machine's loopback and the server's
  port, no `Origin`, `Authorization: Bearer <token>` of an instance whose chart is installed (else 401), a JSON body of
  1 MiB at most. `GET` and `DELETE` answer 405: no stream, no session. A demo server serves none.
- **Which tools.** A tool is listed and answers only when an agent of the instance allows it (`mcp.alta.<tool>`, or
  the Alta tool it gives). Every argument is checked against the tool's schema; every text that leaves is cleaned of
  secrets.
- **Which agent.** A tool that records an author takes `as`, an agent of the instance that allows the tool: required
  when several do, checked, not proven. Refusals, as a tool error with its `code`: `NotAllowed` (no agent of the
  instance allows it), `AgentUnknown` (`as` names no such agent), `AgentMissing` (several agents allow it, `as` not
  given).
- **A tool file** of [`server/alta-mcp/tools/`](https://github.com/altasystem-ai/alta/tree/main/server/alta-mcp/tools) exports a list of `{ tool, name, description, inputSchema, handler(ctx,
  args) }`: `tool` an Alta tool of `ALTA_SERVED` or `mcp.alta.<name>`, `name` its MCP name, `ctx` `{ home, space,
  chart, instance, agent, now }` from the token. A handler answers a JSON value, or throws `{ code, message }` that the
  agent reads.
- **Its address** is `http://127.0.0.1:<port>/mcp`, the port of the owner's server, written in the runtime once by
  `alta.connect`. It stays valid across restarts because the owner's server listens on the port the machine keeps
  (`--port kept`, [alta-server-0.1](alta-server-0.1), "The kept port"): the Mac app and `./play.sh` start it so.
- **Its proof** is the check `alta-mcp { chart? }`: the owner's server holds a token for the instance, and the runtime
  holds the server under its runtime name at the address of the owner's server now (`mcp { server, url }`; in a guard
  round, its own process, the kept port). A runtime that holds another address (the server ran on another port) fails
  it: the part `alta` drifts (`PartDrift`) and the machine's document has the todo `part-alta` ("Connect Alta's
  tools"), whose step writes the address of now. The tools answer only while the owner's server runs.

## 9. Projects

A **project** is a folder of the owner's, under git, that one space works on (a site, an app, an API). A space lists
its projects in the spaces file; a chart of scope `project` is installed once per project
([alta-chart-0.1](alta-chart-0.1) §3b). Code: [`core/projects/project.ts`](/reference/advanced/core-api/projects-project) (the type, `projectsProblems`,
`projectPathProblem`, `projectInstanceId`), [`core/projects/kits.ts`](/reference/advanced/core-api/projects-kits) (the kits), [`core/projects/chart.ts`](/reference/advanced/core-api/projects-chart) (the rules of a
project chart); on the server [`server/spaces/store.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/spaces/store.mjs) (the projects in the file, the path read on the disk),
[`server/projects/`](https://github.com/altasystem-ai/alta/tree/main/server/projects) (a project instance's scope, the kits on disk), [`server/exec/project-kit.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/exec/project-kit.mjs),
[`server/checks/project.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/checks/project.mjs), [`server/checks/project-kit.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/checks/project-kit.mjs), [`server/alta-mcp/tools/projects.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/alta-mcp/tools/projects.mjs).

```
Project {
  id: ProjectId        the grammar of SpaceId (section 2), same reserved words; once in its space
  title: string        the owner's own name: one line, 1 to 60 characters
  path: string         absolute, real (no link), inside the owner's home, the top of a git work tree (holds .git)
  createdAt: ISO date
  context?: ProjectContext   what its sessions share (below; RFC 0042)
}
ProjectContext {             at least one of the three
  instructions?: string      the owner's own text: 1 to 8000 characters
  files?: string[]           1 to 24 files of the folder: relative paths, `/` between segments, no empty, `.` or `..`
                             segment, no segment that starts with a dot, 200 characters at most, each once
  agents?: string[]          1 to 16 agents of the space, each `<chart>/<agent>`, each once
}
```

```json
{ "id": "atelier-nord", "title": "Atelier Nord", "createdAt": "2026-12-14T10:12:00Z",
  "projects": [{ "id": "site", "title": "Site", "path": "/Users/me/code/atelier-site", "createdAt": "2026-12-14T11:00:00Z",
    "context": { "instructions": "The site is in French. Prices come from docs/prices-2027.md, never from the code.",
                 "files": ["docs/prices-2027.md"], "agents": ["team-lead/director"] } }] }
```

- **A path belongs to one project of one space.** The same real path, or a folder inside or around a registered one,
  in any space, is refused (409 `ProjectPathTaken`). The home folder itself, a folder outside it, a folder in a hidden
  folder of the home (Alta's own folders, a runtime's, an agent's workspace are there), a link, a path that goes
  through a link and a folder without `.git` are refused (400 `ProjectPathRefused`). `ProjectExists`: the space has a
  project with that id; `ProjectsFull`: 32 already.
- **The folder stays the owner's.** Registering reads it (a directory, holding `.git`) and writes nothing in it.
  Removing a project never moves, archives or deletes the folder.
- **No path leaves the owner's page.** Only `GET /api/spaces/<space>/projects` returns it. The machine's document
  ([alta-system-1](alta-system-1)), events, decisions and Alta's tools say a project's id and title.

**The context of a project** (RFC 0042; `contextProblems`, `contextFileProblem`, `contextText` in
[`core/projects/project.ts`](/reference/advanced/core-api/projects-project)) is what every session started in the project is given with its first turn: the owner's
instructions, and the context files by their path in the session's folder (the project's) with their size. The
files are named, never copied: the server reads a size, never a file's text, and the agent reads the files itself
with its own tools. `agents` are agents of the space's instances the owner says work on the project: a page offers
them first when a session starts there; a project chart still declares no agent. How the context reaches the agent
is the verb `session.prompt`'s `context` ([alta-runtime-0.1](alta-runtime-0.1) §3.4): the server sends it once,
with the first turn of `POST /api/sessions { project }` ([runs-routes-checks](runs-routes-checks), "Sessions"). The
context is in the spaces file and in that turn only: never in the machine's document, an event, a decision, the run
journal or a log.

**A project instance** is written `<space>/<chart>@<project>` (`projectInstanceId`): `@` is in no id's grammar. A
project holds one instance of a chart id at most. Its records:

```
~/.local/state/alta/spaces/<space>/projects/<project>/charts/<chart>/release.json        its release
~/.local/state/alta/spaces/<space>/projects/<project>/charts/<chart>/releases/<n>.json   its history
~/.local/share/alta/kits/<kit>/<commit>/                                                 a kit's pinned files, shared
```

A record of a project instance says `space` and `project`. Inside the server its scope is the word
`<space>@<project>` ([`server/spaces/paths.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/spaces/paths.mjs)); the guard keys its readings `<space>@<project>/<chart>/<id>`. No
document says that word.

**The routes**, behind the token and the exact Host and Origin checks; a demo server refuses the writes (403) and
answers the reads from the example space ([`content/demo/projects.demo.json`](https://github.com/altasystem-ai/alta/blob/main/content/demo/projects.demo.json)):

```
GET  /api/spaces/<space>/projects                            200 { projects: [{ id, title, path, createdAt, context?, instances: [{ chart, removing? }] }] }
GET  /api/spaces/<space>/projects/<project>/context          200 { context: { instructions, files: [{ path, size? | missing? }], agents } }
POST /api/spaces/<space>/projects/<project>/context { instructions?, files?, agents? }
                                                             200 { context }    capability install; what is left out stays, an
                                                             empty text or list takes that part out; 400 ContextRefused,
                                                             ContextFileRefused, NoAgent
GET  /api/spaces/<space>/projects/<project>/files[?dir=<path>]
                                                             200 { dir, entries: [{ name, kind: "dir" | "file", size? }], more? }
                                                             one folder of the project, read only; 404 NoFolder
POST /api/spaces/<space>/projects  { id, title, path }       201 { project }    capability install
POST /api/spaces/<space>/projects/<project>/title { title }  200 { project }    capability install
POST /api/spaces/<space>/projects/<project>/remove/plan {}   200 { plan }       read only
POST /api/spaces/<space>/projects/<project>/remove { digest } 200 { removed: { space, id } }   capability install; 409 Stale, InstancesLeft
```

- A context file is accepted when it is a regular file of the project's folder, reached through no link, and no
  segment of its path looks like a secret (the test of `chart.value-secret`): else `ContextFileRefused`. An agent is
  accepted when it is one of the space's (`NoAgent`). `GET …/files` gives names and sizes, never a file's text, and
  leaves out hidden entries, links and names that look like a secret; 500 entries at most (`more: true` beyond).
- Every `/api/charts/*` route that takes `space` takes `project` too (the reads `?project=<id>`). A project chart named
  with no project answers 400 `ProjectMissing`; a project its space does not have, 404; a project given for a chart of
  another scope, 400. The answers then say `space` and `project`. The catalog says `scope: "project"` and, per project
  where the chart is installed, `projects: [{ project, version, removing? }]`.
- `space.requires` of a project chart is resolved in the project's space (`Blocked`, `RoleMissing`).
- The plan of a project's removal lists its instances (each removed with its own plan, `POST /api/charts/remove { id,
  space, project }`), then the project leaves the file (`project.leave`); the folder is `kept`. The plan of a space's
  removal lists the instances of its projects first, and its projects leave the file with the space.
- `alta project add <id> --space <space> --title "<title>" --path <dir>`, `alta project list --space <space>`,
  `alta project rename <id> --space <space> "<title>"`, `alta project remove <id> --space <space> [--yes]`;
  `alta install <chart> --space <space> --project <id>`.

**A kit** is what a project chart installs into the folder: a pinned set of files whose installer the engine knows, a
closed list in code (`PROJECT_KITS`, [`core/projects/kits.ts`](/reference/advanced/core-api/projects-kits)), never named by a download:

```
ProjectKit {
  source: { git, commit }      pinned; fetched once per commit into ~/.local/share/alta/kits/<kit>/<commit>/
  install: argv                constant, run in the project's folder; {kit} and {path} stand for the two folders
  generate?: argv              the kit's adapter
  check: argv                  read only: exit 0 when the kit is in place and consistent
  marker: path                 a JSON file the kit writes in the folder, with its version
  generated?: path             a file only `generate` writes (never `install`): the check needs it too
  hooks?: path                 set as the repository's core.hooksPath after the install
  tools: { <mind provider>: <tool word> }
  run: { <tool word>: { argv, verified, output, permissions? } }   how the team is started once, headless
                               (project.run): constant words, the request on standard input; only a verified entry
                               runs. permissions { file, allow, deny }: the team's own permission rules (its settings
                               file in the project, permissions.allow / deny), each checked (a tool name, a pattern of
                               plain words, 64 a list at most), passed after the two flags: a headless run in a folder
                               never trusted ignores the folder's settings
  toolList?: { file, template } the tool list Alta seeds once, while it is still the template byte for byte
  reads: { backlog?, decisions?, reports?, questions?, models? }   where project.read reads each, inside the folder
}
```

The one kit is `alta-architecture` (commit `db6ee958a2adf3ed27e29d21e10f9626334e45ed`, version 4.2.1): `install`
`python3 {kit}/scripts/install {path} --apply`, `generate` `python3 agents-structure/adapters/generate.py`, `check`
the same with `--check`, marker `agents-structure/.alta.json`, generated `agents-structure/docs/agent-registry.md` (the
kit's own `--check` reads the consistency of what is generated, not whether it was), hooks `agents-structure/hooks`, tool list
`agents-structure/adapters/tools.json` (template `core/file-templates/tools.json`), tools `claude` → `claude-code`,
`codex` → `codex`, `gemini` → `gemini-cli`, run `claude-code` (verified): `claude -p --output-format json
--permission-mode acceptEdits --append-system-prompt <note>` (`HEADLESS_NOTE`: nobody answers while the run goes, so a
question for the owner ends it). `kitTableProblems` refuses a run argv that is not plain words, that holds a
placeholder (the request is never an argument) or that skips the team's permissions (`bypassPermissions`,
`--dangerously-skip-permissions`).

**Starting the team.** The executor `project.run { space, project, request, tool? }` (capability `projects`, given
when the server starts: `--allow-projects`, off by default; always a plan card; `spends: "model"`; risk
`risk.project-run`, high) runs the kit's coding tool once in the project's folder, as the owner, on a request of 1 to
4000 characters of plain text. It needs a project instance whose kit is in place (what the check `project-kit` reads),
else its card is `blocked` and the run refuses. The tool is `tool`, else the first tool of the project's own tool list
whose run is verified; a tool whose run is not verified is `unsupported`. The request goes on the tool's standard
input, never on its argv and never in a file. The run takes 60 minutes at most and can be cancelled. Its result says
the tool's final text (8 KB at most, never the folder's path or the home), whether it ends on a question for the owner
(a team that waits for its launch interview does: a normal end), and the git state after (`branch`, `changed`,
`commit`, `committed`). The run journal says its `space` and `project`; its record is kept in
`~/.local/state/alta/spaces/<space>/projects/<project>/runs/<run>.json`, never the request. An agent never starts it.
`alta project ask <id> --space <space> "<request>"` (or `--file <path>`) shows the card, asks the owner's yes (or
`--yes`), follows the run and prints its result.

**Reading projects.** Two Alta tools, served by an instance's own Alta server (section 8), the space read from its
token: `project.list {}` (each project of the space: `id`, `title`, `kit { id, version }` when one is installed, its
instances `{ chart, version, sync, health }`) and `project.read { project, what, report? }`, `what` one of `backlog`,
`decisions`, `reports` (the last 20 `{ name, title, at }`, and the text of the one named), `questions` (what the
reports list under "Questions or points to decide"), `models`, `git` (`{ branch, commits, clean }`). Files are read
only under the kit's `reads`, never through a link, at most 64 KB a call; a file whose name or text looks like a secret
is never returned (`Secret`); a project of another space is `NotFound`; never a path. There is no tool that writes
in a project.

